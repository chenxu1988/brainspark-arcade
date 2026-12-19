# Tasks — Year-Long Practice Longevity

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1 (`shared/profile.js`):** Implement `profile.masterySchedule` (5-box Leitner intervals `[1, 3, 7, 14, 30]` days, 500-entry cap evicting oldest mastered Box 5 entries first), `normalizeProfile()` / `mergeProfiles()` support, `getDueScheduleItems()`, and `recordSession({ scheduleUpdates })`. (`REQ-3`, `REQ-6`)
- [ ] **Task 2 (`shared/game-shell.js`):** Implement `ArcadeShell.buildPacedQueue()` adaptive pacing contract (up to 50% due/overdue Leitner items + fresh/template items in normal runs, compositing with `weaknessFocus` and `fastTrack`, and prioritizing due + `missedLog` items in Smart Review). (`REQ-4`, `REQ-6`)
- [ ] **Task 3 (`db/word-quest-bank.js`, `db/reading-bank.js`):** Add Grade 3–5 ELA `Question Templates` and deterministic expanders tagged with `CURRIC-1` `standard` and `source` IDs. (`REQ-1`, `REQ-6`)
- [ ] **Task 4 (`db/science-bank.js`, `db/history-bank.js`, `db/us-states-bank.js`):** Add Grade 3–5 CA NGSS and CA HSS `Question Templates` and deterministic expanders tagged with `CURRIC-1` `standard` and `source` IDs. (`REQ-1`, `REQ-6`)
- [ ] **Task 5 (`games/astro-math/game.js`, `games/fraction-dash/game.js`, `games/life-math/game.js`, `games/logic-patterns/game.js`):** Tag all procedural math tiers/modes with canonical `standard` codes from `window.ArcadeDB.standardsCatalog`, emit `standardBreakdown` + tier-level `scheduleUpdates`, and integrate `ArcadeShell.buildPacedQueue()` where applicable. (`REQ-2`, `REQ-4`, `REQ-6`)
- [ ] **Task 6 (`games/word-quest/game.js`, `games/science-explorer/game.js`, `games/castle-siege/game.js`, `games/story-detective/game.js`, `games/us-states/game.js`):** Wire `Question Templates`, `ArcadeShell.buildPacedQueue()`, and `recordSession({ standardBreakdown, scheduleUpdates })` with clean pause/restart/`returnToMenu()` teardown. (`REQ-1`, `REQ-3`, `REQ-4`, `REQ-6`)
- [ ] **Task 7 (`scripts/validate-db.js`, `scripts/check-all.js`):** Add template schema/expansion/CAASPP-lint validation, procedural math tier `standard` checks, and unit tests for Leitner intervals, 500-entry Box-5-first eviction, `mergeProfiles()`, and `buildPacedQueue()`. (`REQ-5`, `REQ-6`)
- [ ] **Task 8 (Verification):** Run `node --check` on all modified JS files, `node scripts/validate-db.js`, `node scripts/check-all.js`, and perform a manual `file://` smoke check across procedural math, template ELA/Science, and Smart Review runs. (`REQ-1`–`REQ-6`)
