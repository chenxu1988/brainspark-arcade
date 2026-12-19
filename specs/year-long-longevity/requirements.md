# Requirements — Year-Long Practice Longevity

- **Slug:** `year-long-longevity`
- **Status:** `Approved`
- **Tracking:** `TASKS.md (CURRIC-2) / Linear (FEN-48)`

## Goal

Sustain 180 days/grade of daily curriculum practice (~2,700–3,600 encounters/grade) across Math, ELA, Science, and History without bank exhaustion by expanding parameterized `Question Templates`, tagging procedural math tiers with California `standard` codes, adding Leitner-style `Mastery Schedule` spaced repetition in `shared/profile.js`, and providing an adaptive pacing contract in `shared/game-shell.js`.

## Functional Requirements

- **REQ-1 (Parameterized `Question Templates` — ELA, Science & History `db/*.js`):**
  Expand template-driven question generation into ELA (`db/word-quest-bank.js`, `db/reading-bank.js`), Science (`db/science-bank.js`), and History (`db/history-bank.js`, `db/us-states-bank.js`) using declarative `Question Templates` with variable slots, grade-scoped (`3 | 4 | 5`) parameter sets, and deterministic distractor generation. Every template must carry `grade`, `standard`, and `source` tags conforming to `CURRIC-1` (`window.ArcadeDB.standardsCatalog` / `db/sources.json`), and expand into enough distinct permutations (combined with static banks and procedural math) to support 180 days/grade of daily play.

- **REQ-2 (Procedural Math Tier Standard Tagging — `games/*` & `db/*`):**
  Tag every procedural math generator tier/mode across `astro-math`, `fraction-dash`, `life-math`, and `logic-patterns` with canonical `standard` codes from `CURRIC-1`'s `db/standards-catalog.json` (`window.ArcadeDB.standardsCatalog`) and `"arcade-original"` `source` provenance. Each generated question must emit its resolved `standard` code so end-of-session telemetry passes accurate `standardBreakdown` counts to `ArcadeProfile.recordSession({ standardBreakdown })` and updates `profile.standardStats[code]`.

- **REQ-3 (Leitner-Style `Mastery Schedule` Spaced Repetition — `shared/profile.js`):**
  Add a Leitner-style `Mastery Schedule` in `shared/profile.js` under `profile.masterySchedule` (separate from existing `profile.mastery` game-grade medal ranks, normalized in `normalizeProfile()`, and merged cleanly in `mergeProfiles()`). Track 5 discrete Leitner boxes with escalating intervals (`1, 3, 7, 14, 30` days), keyed at the tier/standard level for procedural math and at the item/template level for static/template banks, with a 500-entry cap (evict oldest mastered Box 5 entries first). Advance box on correct recall, demote/reset on miss, compute `nextDueAt` dates, and expose helpers to query due/overdue entries by `gameId` and `grade`.

- **REQ-4 (Adaptive Pacing Contract — `shared/game-shell.js`):**
  Add an opt-in adaptive pacing contract in `shared/game-shell.js` (`ArcadeShell`) that blends up to 50% due/overdue `Mastery Schedule` entries with fresh static/template/procedural items in normal runs (compositing cleanly with `weaknessFocus` and `fastTrack` via `ArcadeProfile.isFastTrackActive` / `ArcadeShell.isSkillFastTracked`), and prioritizes due/overdue entries alongside `missedLog` in Smart Review (`?practice=missed`). Games opting in must receive paced item selection without duplicating scheduling math, while preserving existing timer and `stopSpeech()` teardown on pause, restart, and `returnToMenu()`.

- **REQ-5 (Template & Tier Validation — `scripts/validate-db.js`):**
  Extend `scripts/validate-db.js` to validate `Question Templates` across ELA, Science, and History banks: verify `standard` and `source` compliance against `db/standards-catalog.json` and `db/sources.json`, ensure non-empty slot expansions, run CAASPP/CAST wording and distractor lint on expanded template samples, and verify procedural math tier `standard` mappings exist in `db/standards-catalog.json`.

- **REQ-6 (Platform, `file://`, Zero-Build & Grade Isolation Boundaries):**
  All runtime files (`shared/*`, `db/*`, `games/*`) must remain zero-build vanilla HTML/CSS/JS safe under `file://` and static HTTP, store all persistent state exclusively via `shared/profile.js`, enforce strict Grade 3/4/5 isolation with zero cross-grade leakage, keep gameplay HUDs free of standards/attribution clutter, and pass `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- **New Games or DOK 3–4 Mechanics:** Building new games (e.g., `TRIAGE-13` Spelling Bee) or new DOK 3–4 interaction mechanics is out of scope.
- **v2.0 Retention Meta-Loop (`RETENT-1`):** 1-click **Daily Mission**, **Sticker Board / Trophy Room**, and 180-day Star Economy rebalancing are tracked separately under `RETENT-1`.
- **Live Runtime Quiz/OER APIs:** No runtime `fetch()` calls to external standards, vocabulary, or LLM endpoints (`PLAT-1` offline/Chromebook rule).
- **Cloud Sync / Teacher Portal (`ARCH-4`, `PERF-2`):** Remote profile sync adapters, Parent PIN, and classroom dashboards are out of scope (only local `mergeProfiles()` compatibility is required).

## Open Questions

- None (all 3 Gate 1 questions resolved and incorporated into `REQ-3` and `REQ-4`).
