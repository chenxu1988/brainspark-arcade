# Design — Standards Alignment, Provenance & Offline OER Ingestion

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`CURRIC-1` establishes the static curriculum governance, provenance, offline OER ingestion, and Parent Report standards-visibility layer for the zero-build `file://` Arcade:

1. **Canonical JSON + `file://`-Safe JS Wrappers:** `db/standards-catalog.json` and `db/sources.json` act as canonical machine-readable registries for Node validation and ingestion scripts. `scripts/sync-catalog-js.js` emits IIFE-wrapped `db/standards-catalog.js` (`window.ArcadeDB.standardsCatalog`) and `db/sources.js` (`window.ArcadeDB.sources`) so `index.html` loads both via `<script>` tags with zero `fetch()` CORS issues under `file://`.
2. **Skills Bridge (`shared/skills.js`):** Each of the 19 canonical Skill Areas populates its `standards[]` array from the catalog, keeping `ArcadeSkills.getSkillForStandard(code)` deterministic and offline-safe.
3. **Standards Telemetry (`shared/profile.js`):** `profile.standardStats[code]` records lightweight `{ attempts, correct, lastSeen }` counters via `ArcadeProfile.recordSession({ standardBreakdown })`, leaving `profile.skillStats` (19 Skill Areas) and future `profile.mastery` (`CURRIC-2` Leitner schedule) decoupled.
4. **Staged Offline Ingestion (`scripts/ingest/`):** Five standalone Node CLI adapters normalize OER content into grade-isolated (`3 | 4 | 5`), license-verified staging JSON/JS blocks with `--dry-run` fixtures, never imported by runtime HTML/JS.
5. **Hub UI (`index.html`):** Footer opens a **Credits & OER Sources** modal from `window.ArcadeDB.sources`; Parent Report adds a row-level **Standards Mastery** drill-down inside the existing collapsible 19-skill table, falling back to `skillStats` accuracy when `standardStats[code]` has 0 attempts.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/standards-catalog.json` | Create | Canonical Grade 3–5 CA CCSS/NGSS/HSS standards catalog |
| `db/standards-catalog.js` | Create | Generated IIFE wrapper attaching `window.ArcadeDB.standardsCatalog` |
| `db/sources.json` | Create | Canonical commercial-safe OER & original source registry |
| `db/sources.js` | Create | Generated IIFE wrapper attaching `window.ArcadeDB.sources` |
| `scripts/sync-catalog-js.js` | Create | Generates `db/standards-catalog.js` and `db/sources.js` from `.json` |
| `shared/skills.js` | Modify | Populate `standards[]` per skill; keep `getSkillForStandard(code)` |
| `shared/profile.js` | Modify | Add `profile.standardStats`, `recordSession({ standardBreakdown })`, `getStandardStats()`, `mergeProfiles()` merge |
| `index.html` | Modify | Load catalog/sources `.js`; add **Credits & OER Sources** modal + Parent Report **Standards Mastery** drill-down |
| `scripts/validate-db.js` | Modify | Validate `standard`/`source` IDs, gradual-backfill coverage report, CAASPP/CAST wording & distractor lint, `.json`/`.js` sync check |
| `scripts/check-all.js` | Modify | Verify `db/standards-catalog.json` `skillId` values exist in `shared/skills.js` |
| `scripts/ingest/common.js` | Create | Shared license guard, grade-isolation check, CAASPP lint, and JSON/JS emitter |
| `scripts/ingest/illustrative-math.js` | Create | Illustrative Math (`CC BY 4.0`) CLI adapter + `--dry-run` fixture |
| `scripts/ingest/openscied.js` | Create | OpenSciEd (`CC BY 4.0`) CLI adapter + `--dry-run` fixture |
| `scripts/ingest/datamuse-wordnet.js` | Create | Datamuse + WordNet (`BSD`/`Datamuse`) vocab CLI adapter + `--dry-run` fixture |
| `scripts/ingest/gutenberg-reading.js` | Create | Project Gutenberg (`Public Domain`) passage CLI adapter + `--dry-run` fixture |
| `scripts/ingest/nasa-loc.js` | Create | NASA/NOAA/USGS/LoC (`Public Domain`) fact CLI adapter + `--dry-run` fixture |
| `scripts/ingest/fixtures/*.json` | Create | Offline dry-run fixtures for all 5 ingestion adapters |
| `db/reading-bank.js` | Modify | Verify 100% `standard`/`source` compliance + add 1 pilot Project Gutenberg batch |
| `db/word-quest-bank.js` | Modify | Add 1 pilot WordNet/Datamuse Grade 3–5 vocab batch tagged with `standard`/`source` |
| `db/star-market-bank.js` / `db/us-states-bank.js` | Verify | Confirm 100% `standard`/`source` compliance against catalog & registry |

## Canonical Contracts (`CURRIC-1` & `CURRIC-2` Seam)

### 1. `db/standards-catalog.json` Schema
```json
{
  "version": 1,
  "updatedAt": "2026-12-19",
  "standards": [
    {
      "code": "3.NF.1",
      "framework": "CA-CCSS-Math",
      "grade": 3,
      "domain": "NF",
      "shortTitle": "Unit fractions as parts of a whole",
      "skillId": "math_fractions"
    }
  ]
}
```
- `framework` enum: `"CA-CCSS-Math" | "CA-CCSS-ELA" | "CA-NGSS" | "CA-HSS"`.
- `grade` enum: `3 | 4 | 5`.
- `code`: Canonical uppercase-normalized identifier (e.g., `"3.NF.1"`, `"RL.4.1"`, `"5-PS1-2"`, `"HSS.5.9"`).
- `skillId`: Must match an ID in `window.ArcadeSkills.SKILLS`.

### 2. `db/sources.json` Schema
```json
{
  "version": 1,
  "sources": [
    {
      "id": "arcade-original",
      "name": "LAUSD Grade 3+ Arcade Original",
      "license": "Arcade Original",
      "commercialSafe": true,
      "attributionRequired": false,
      "attributionText": "",
      "url": "",
      "notes": "Authored directly for this project."
    }
  ]
}
```
- `validate-db.js` rejects any `source` ID missing from `db/sources.json` or having `commercialSafe !== true` or `license` matching `/BY-NC|BY-SA/i`.

### 3. Item-Level `standard` & `source` Tag Contract (`db/*.js` -> `CURRIC-2`)
Every tagged item or template in `db/*.js` uses:
- `source`: string ID matching `db/sources.json` (e.g., `"project-gutenberg"`, `"illustrative-math"`).
- `standard`: one of:
  - `string`: single code, e.g. `"RL.3.1"` or `"4-PS3-2"` (item must match `grade`).
  - `string[]`: multi-standard alignment, e.g. `["3.OA.8", "3.NBT.2"]`.
  - `object`: grade-keyed map for multi-grade items (e.g. `usStatesBank`: `{ "3": "HSS.3.1", "4": "HSS.4.1", "5": "HSS.5.9" }`).

## Data & State Model

- **Persistent state (`shared/profile.js`):**
  - `profile.standardStats`: `{ [standardCode]: { attempts: number, correct: number, lastSeen: ISOString } }`.
  - `normalizeProfile()` initializes `standardStats: {}` and sanitizes `attempts >= 0`, `0 <= correct <= attempts`.
  - `recordSession({ standardBreakdown })`: accepts optional `{ [code]: { correct, total } }`, increments `attempts` by `total`, `correct` by clamped `correct`, updates `lastSeen` to `sessionDate.toISOString()`.
  - `mergeProfiles(local, remote)`: merges keys with `Math.max` on `attempts` and `correct` (clamped `correct <= attempts`) and latest ISO timestamp on `lastSeen`.
  - `getStandardStats(code, { profile })`: returns `{ attempts, correct, accuracy, lastSeen }`.
- **Runtime state & cleanup invariants:**
  - `index.html` **Credits & OER Sources** modal opens/closes via `aria-hidden`, supports `Esc` close, and creates no background timers or audio.
  - Parent Report **Standards Mastery** drill-down renders synchronously from `window.ArcadeDB.standardsCatalog` + `ArcadeProfile.getStandardStats()` / `getSkillPerformance()` fallback.

## Verification Plan

- Syntax checks: `node --check` on all new/modified `.js` files (`shared/skills.js`, `shared/profile.js`, `scripts/sync-catalog-js.js`, `scripts/validate-db.js`, `scripts/check-all.js`, `scripts/ingest/*.js`, `db/*.js`).
- Catalog sync & DB validation: `node scripts/sync-catalog-js.js --check` and `node scripts/validate-db.js` (verifies 100% compliance on `readingBank`, `starMarket`, `usStatesBank`, valid-if-present on legacy banks, coverage summary, and CAASPP lint).
- Full repo check: `node scripts/check-all.js`.
- Ingestion dry-run smoke: run each `scripts/ingest/*.js --dry-run` and verify emitted records pass `validate-db` schema/license checks.
- Manual `file://` smoke check: open `index.html` via `file://`, verify **Credits & OER Sources** modal and Parent Report **Standards Mastery** drill-down.
