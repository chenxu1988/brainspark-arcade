# Requirements — Standards Alignment, Provenance & Offline OER Ingestion

- **Slug:** `standards-oer-ingestion`
- **Status:** `Approved`
- **Tracking:** `TASKS.md` (`CURRIC-1`) / Linear (`FEN-48`)

## Goal

Align all Grade 3–5 curriculum banks to official California frameworks (CA CCSS, CA NGSS, CA HSS) with commercial-safe provenance tracking, automated validation and CAASPP-style quality linting, staged offline OER ingestion scripts, and a Parent Report Standards Mastery drill-down—while keeping every game zero-build and `file://` safe.

## Functional Requirements

- **REQ-1 (California Standards Catalog — `db/standards-catalog.json` & `db/standards-catalog.js`):**
  Provide an authoritative Grade 3–5 standards catalog in `db/standards-catalog.json` (canonical for Node scripts) and emit a `file://`-safe `db/standards-catalog.js` wrapper (`window.ArcadeDB.standardsCatalog`) for browser `<script>` loading. Source offline from the Learning Commons Knowledge Graph and California Department of Education (CA CDE) frameworks, covering CA CCSS Math (`OA`, `NBT`, `NF`, `MD`, `G`), CA CCSS ELA (`RL`, `RI`, `RF`, `W`, `SL`, `L`), CA NGSS (`3-PS2`, `3-LS1..4`, `3-ESS2..3`, `4-PS3..4`, `4-LS1`, `4-ESS1..3`, `5-PS1..2`, `5-LS1..2`, `5-ESS1..3`, `3-5-ETS1`), and CA HSS (`3.1–3.5`, `4.1–4.5`, `5.1–5.9`). Each entry specifies `{ code, framework, grade, domain, shortTitle, skillId }` where `skillId` maps to a canonical ID in `shared/skills.js` (`window.ArcadeSkills`). Populate `shared/skills.js` `standards[]` from this catalog so `ArcadeSkills.getSkillForStandard(code)` resolves every cataloged standard.

- **REQ-2 (Commercial-Safe Source Registry — `db/sources.json` & `db/sources.js`):**
  Provide a machine-readable provenance registry in `db/sources.json` and emit a `file://`-safe `db/sources.js` wrapper (`window.ArcadeDB.sources`) for browser `<script>` loading. Restrict `commercialSafe: true` entries strictly to non-ShareAlike, commercial-compatible licenses (`Public Domain`, `CC0-1.0`, `CC BY 4.0`, `MIT`, `BSD`, `Datamuse`, `Arcade Original`). Explicitly reject `CC BY-NC`, `CC BY-SA`, and unlicensed scraped sources. Each entry specifies `{ id, name, license, commercialSafe, attributionRequired, attributionText, url, notes }`.

- **REQ-3 (Hub Attribution Modal — `index.html`):**
  Add an accessible **Credits & OER Sources** modal opened from the Hub footer in `index.html`. Render required attributions (`attributionRequired: true`) from `window.ArcadeDB.sources` (`db/sources.js`) safely under `file://` with no runtime `fetch()`, keeping all game HUDs free of attribution clutter.

- **REQ-4 (Standards & Provenance Validation with Gradual Backfill — `scripts/validate-db.js`):**
  Extend `scripts/validate-db.js` to load `db/standards-catalog.json` and `db/sources.json` and enforce:
  1. Every item declaring `standard` (string, array, or grade-keyed map) must match a valid `code` and `grade` in `db/standards-catalog.json`.
  2. Every item declaring `source` must match an approved `commercialSafe: true` ID in `db/sources.json`.
  3. Already-tagged banks (`readingBank`, `starMarket`, `usStatesBank`) must maintain 100% `standard` and `source` compliance (pilot backfill verified).
  4. Partially tagged or untagged legacy banks (`wordQuestBank`, `scienceBank`, `historyBank`, `fractionBank`, `logic.templates`, `elaWords`, `dinoSentences`) must fail on any invalid `standard`/`source` IDs and print a per-bank `standard`/`source` coverage summary (gradual backfill).
  5. Every `skillId` in `db/standards-catalog.json` must exist in `shared/skills.js`, and `db/*.json` vs generated `db/*.js` wrappers must stay in sync.

- **REQ-5 (CAASPP/CAST Wording & Distractor Lint — `scripts/validate-db.js`):**
  Add deterministic quality lint rules in `scripts/validate-db.js` across `db/*.js` banks:
  1. Reject banned meta-choices (`"All of the above"`, `"None of the above"`, `"Both A and B"`, or case-insensitive equivalents) and empty/whitespace-only choices.
  2. Flag extreme distractor length skew (e.g., correct answer > 2.5x longer than shortest distractor when length >= 20 chars) and missing `explanation` fields on OER-tagged items as warnings/errors with exact bank and item indices.

- **REQ-6 (Staged Offline OER Ingestion Pipeline — `scripts/ingest/`):**
  Build developer-only offline Node CLI scripts under `scripts/ingest/` (never executed by the browser runtime) for all 5 approved commercial-safe source families, each with an offline `--dry-run` fixture mode plus 1–2 verified pilot OER batches integrated into `db/*.js`:
  1. Illustrative Mathematics (`CC BY 4.0`) task/standard metadata.
  2. OpenSciEd (`CC BY 4.0`) NGSS phenomena and item stems.
  3. Datamuse API and Princeton WordNet (`WordNet` BSD-compatible license) for Grade 3–5 vocabulary, definitions, synonyms/antonyms, and morphological families.
  4. Project Gutenberg (`Public Domain`) for grade-leveled reading passages (`70–110`, `100–150`, and `130–180` word bounds for Grades 3, 4, and 5).
  5. NASA / NOAA / USGS / Library of Congress (`Public Domain`) for Science and History facts/media metadata.
  Each script must output staged reviewable JSON or `db/*.js` records tagged with `grade` (`3 | 4 | 5`), `standard`, and `source`, enforce zero cross-grade duplicates, and be verifiable via `scripts/validate-db.js`.

- **REQ-7 (Standards Mastery Telemetry & Parent Report Drill-Down — `shared/profile.js`, `index.html`):**
  Add lightweight per-standard counters in `shared/profile.js` (`profile.standardStats[code] = { attempts, correct, lastSeen }`) populated via `ArcadeProfile.recordSession({ standardBreakdown })` and merged cleanly in `mergeProfiles()`. Surface **Standards Mastery** exclusively inside the Hub **Parent Report** modal (never in kid gameplay HUDs) as a row-level drill-down inside the collapsible 19-skill breakdown table, showing each standard's `code`, `shortTitle`, and mastery accuracy/attempts (falling back to the parent `skillStats` accuracy when `standardStats[code]` has 0 attempts for untagged legacy items), while keeping **Skill Area** as the driver of the Triage Board and **Fast Track**.

- **REQ-8 (Platform, `file://` & Grade Isolation Boundaries):**
  All runtime files (`index.html`, `shared/*`, `db/*`) must remain zero-build vanilla HTML/CSS/JS safe under `file://` and static HTTP, store any student state strictly via `shared/profile.js` (`ArcadeProfile`), preserve strict Grade 3/4/5 isolation in `db/*.js` with zero cross-grade leakage, and pass `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- **Template-Driven Question Generation (`CURRIC-2`):** Parameterized `Question Templates` across ELA, Science, and History, and procedural math tier tagging are excluded from `CURRIC-1`.
- **Leitner Spaced Repetition (`CURRIC-2`):** `Mastery Schedule` (`profile.mastery`), due/overdue scheduling intervals, and adaptive pacing in `shared/game-shell.js` are excluded from `CURRIC-1`.
- **Live Runtime APIs:** No runtime `fetch()` calls to Learning Commons, Datamuse, or external quiz/standards APIs (`PLAT-1` offline/Chromebook rule).
- **Non-Commercial or ShareAlike Sources:** No ingestion from `CC BY-NC`, `CC BY-SA` (e.g., Wikipedia/Wiktionary), ReadWorks, CommonLit, or proprietary textbook sites.
- **New Games or DOK 3–4 Mechanics:** New curriculum games and DOK 3–4 mechanics identified in `docs/research/ca-standards-gate-gap-matrix.md` are tracked separately.

## Open Questions

- None (all 4 Gate 1 questions resolved and incorporated into `REQ-1`–`REQ-7`).
