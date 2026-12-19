# Tasks — Standards Alignment, Provenance & Offline OER Ingestion

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1:** Create `db/standards-catalog.json` (Grade 3–5 CA CCSS Math/ELA, CA NGSS, CA HSS mapped to `shared/skills.js` IDs) and `db/sources.json` (commercial-safe non-SA registry) (`REQ-1`, `REQ-2`).
- [ ] **Task 2:** Create `scripts/sync-catalog-js.js` and generate `file://`-safe `db/standards-catalog.js` (`window.ArcadeDB.standardsCatalog`) and `db/sources.js` (`window.ArcadeDB.sources`); update `shared/skills.js` `standards[]` mappings (`REQ-1`, `REQ-2`).
- [ ] **Task 3:** Extend `scripts/validate-db.js` and `scripts/check-all.js` with `standard`/`source` validation, `.json`/`.js` sync verification, gradual-backfill coverage reporting, `skillId` parity check, and CAASPP/CAST wording & distractor lint (`REQ-4`, `REQ-5`).
- [ ] **Task 4:** Add `profile.standardStats` (`{ attempts, correct, lastSeen }`), `recordSession({ standardBreakdown })`, `getStandardStats()`, and `mergeProfiles()` support in `shared/profile.js` (`REQ-7`, `REQ-8`).
- [ ] **Task 5:** Update `index.html` to load `db/standards-catalog.js` and `db/sources.js`, add the Hub footer **Credits & OER Sources** attribution modal, and add row-level **Standards Mastery** drill-down (with `skillStats` fallback) inside the Parent Report collapsible breakdown table (`REQ-3`, `REQ-7`, `REQ-8`).
- [ ] **Task 6:** Build `scripts/ingest/common.js` and all 5 offline CLI ingestion adapters (`illustrative-math.js`, `openscied.js`, `datamuse-wordnet.js`, `gutenberg-reading.js`, `nasa-loc.js`) with offline `--dry-run` fixtures under `scripts/ingest/fixtures/` (`REQ-6`).
- [ ] **Task 7:** Run pilot OER ingestion batches (WordNet/Datamuse vocab into `db/word-quest-bank.js` and Project Gutenberg reading passages into `db/reading-bank.js`), verify 100% `standard`/`source` compliance on `readingBank`, `starMarket`, and `usStatesBank`, and confirm zero cross-grade leakage (`REQ-4`, `REQ-6`, `REQ-8`).
- [ ] **Task 8:** Run full verification (`node --check`, `node scripts/validate-db.js`, `node scripts/check-all.js`, all 5 `scripts/ingest/*.js --dry-run` runs, and `file://` Hub smoke test) and audit every `REQ-1`–`REQ-8` (`REQ-8`).
