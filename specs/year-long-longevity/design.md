# Design — Year-Long Practice Longevity

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`CURRIC-2` layers parameterized content generation, procedural math standards telemetry, Leitner spaced repetition, and adaptive session pacing onto the existing zero-build `file://` Arcade without changing game HUD layouts or requiring runtime APIs:

1. **Parameterized `Question Templates` (`db/*.js`):** Extend the template pattern established in `db/logic-patterns-bank.js` and `db/star-market-bank.js` into ELA (`db/word-quest-bank.js`, `db/reading-bank.js`), Science (`db/science-bank.js`), and History (`db/history-bank.js`, `db/us-states-bank.js`). Each bank exposes grade-scoped (`3 | 4 | 5`) templates with variable slots, deterministic seeded expansion, and `CURRIC-1` `standard` + `source` tags.
2. **Procedural Math Tier Tagging (`games/*`):** Tag each procedural tier/mode in `astro-math`, `fraction-dash`, `life-math`, and `logic-patterns` with canonical `standard` codes from `window.ArcadeDB.standardsCatalog` (`db/standards-catalog.json`) and `"arcade-original"` `source`, feeding `standardBreakdown` into `ArcadeProfile.recordSession()`.
3. **Leitner `Mastery Schedule` (`shared/profile.js`):** Store spaced-repetition state in `profile.masterySchedule` (distinct from `profile.mastery` game-grade medals) using 5 boxes (`1, 3, 7, 14, 30` days), capped at 500 entries with oldest-mastered Box 5 eviction first, and merged deterministically in `mergeProfiles()`.
4. **Adaptive Pacing Contract (`shared/game-shell.js`):** Provide `ArcadeShell.buildPacedQueue()` / `createPacer()` so opted-in games blend up to 50% due/overdue Leitner items with fresh/template items in normal runs (compositing with `weaknessFocus` and `fastTrack`), and prioritize due/overdue + `missedLog` items in Smart Review (`?practice=missed`).

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/word-quest-bank.js` | Modify | Add Grade 3–5 ELA `Question Templates` (`wordQuestTemplates`) + deterministic expander tagged with `standard`/`source` |
| `db/reading-bank.js` | Modify | Add Grade 3–5 comprehension stem `Question Templates` (`readingTemplates`) for passage-based inference/evidence/vocab |
| `db/science-bank.js` | Modify | Add Grade 3–5 CA NGSS `Question Templates` (`scienceTemplates`) covering Physical, Life, and Earth & Space |
| `db/history-bank.js` | Modify | Add Grade 3–5 CA HSS `Question Templates` (`historyTemplates`) covering Civics, California/US History, and Timelines |
| `db/us-states-bank.js` | Modify | Add template builders (`usStatesTemplates`) for region, capital, landmark, and neighbor comparisons |
| `games/astro-math/game.js` | Modify | Tag procedural math tiers (`add_sub`, `multiplication`, `division`, `order_of_ops`) with `standard` codes and emit `standardBreakdown` |
| `games/fraction-dash/game.js` | Modify | Tag procedural fraction tiers (`compare`, `equiv`, `add_sub`, `improper`) with `standard` codes and emit `standardBreakdown` |
| `games/life-math/game.js` | Modify | Tag procedural time/money/area/perimeter modes with `standard` codes and emit `standardBreakdown` |
| `games/logic-patterns/game.js` | Modify | Emit `standardBreakdown` from procedural/template items and connect adaptive pacer |
| `games/word-quest/game.js` | Modify | Consume expanded `wordQuestTemplates`, record `masterySchedule` outcomes + `standardBreakdown`, use adaptive pacer |
| `games/science-explorer/game.js` | Modify | Consume expanded `scienceTemplates`, record `masterySchedule` outcomes + `standardBreakdown`, use adaptive pacer |
| `games/castle-siege/game.js` | Modify | Consume expanded `historyTemplates`, record `masterySchedule` outcomes + `standardBreakdown`, use adaptive pacer |
| `games/story-detective/game.js` | Modify | Consume `readingTemplates`, record `masterySchedule` outcomes + `standardBreakdown`, use adaptive pacer |
| `games/us-states/game.js` | Modify | Consume `usStatesTemplates`, record `masterySchedule` outcomes + `standardBreakdown`, use adaptive pacer |
| `shared/profile.js` | Modify | Add `profile.masterySchedule`, 5-box Leitner helpers, 500-entry eviction, `recordSession({ scheduleUpdates })`, `mergeProfiles()` merge |
| `shared/game-shell.js` | Modify | Add adaptive pacing contract (`buildPacedQueue` / `createPacer`) blending due Leitner items + fresh items + `weaknessFocus`/`fastTrack` |
| `scripts/validate-db.js` | Modify | Validate `Question Templates` schemas, slot expansions, `standard`/`source` tags, CAASPP lint on expanded samples, and math tier codes |
| `scripts/check-all.js` | Modify | Run `CURRIC-2` unit checks for Leitner intervals, 500-entry eviction, `mergeProfiles()`, and `ArcadeShell` pacing ratios |

## Canonical Contracts

### 1. `Question Template` Schema (`db/*.js`)
Each subject bank exports an additive template array/helper alongside its existing static array (preserving backward compatibility):
```js
{
  id: "wq_g4_prefix_un_re",
  grade: 4, // 3 | 4 | 5 (strict isolation)
  standard: "L.4.4b", // must exist in db/standards-catalog.json for grade
  source: "arcade-original", // must exist in db/sources.json (commercialSafe: true)
  skillId: "ela_vocabulary",
  slots: {
    prefix: ["un-", "re-", "pre-", "dis-"],
    root: [{ word: "lock", meaning: "fasten", ... }]
  },
  expand(rng) // or declarative build(params, rng) -> { id, grade, standard, source, prompt, choices[4], answer, explanation }
}
```
- **Deterministic Expansion:** `expand(seed)` or `build(params, rng)` produces standard 4-choice items (`choices.length === 4`, unique choices, `choices.includes(answer)`), tagged with `templateId`, `grade`, `standard`, and `source`.

### 2. Procedural Math Tier `standard` Mapping
Procedural generators tag each generated problem with a `standard` code matching `db/standards-catalog.json` for the active `grade`:
- **`astro-math`:** Addition/Subtraction (`3.NBT.2`, `4.NBT.4`, `5.NBT.7`), Multiplication (`3.OA.7`, `4.NBT.5`, `5.NBT.5`), Division (`3.OA.7`, `4.NBT.6`, `5.NBT.6`), Order of Operations (`5.OA.1`).
- **`fraction-dash`:** Unit/Visual & Equivalence (`3.NF.1`, `3.NF.3`, `4.NF.1`), Comparison (`4.NF.2`), Operations & Mixed (`4.NF.3`, `5.NF.1`, `5.NF.2`).
- **`life-math`:** Time (`3.MD.1`), Money/Measurement (`4.MD.2`, `5.MD.1`), Area & Perimeter (`3.MD.7`, `4.MD.3`, `5.MD.5`).
- **`logic-patterns`:** Number/Shape Patterns (`3.OA.9`, `4.OA.5`, `5.OA.3`).
- Every answered procedural problem increments `standardBreakdown[item.standard]` (`{ correct, total }`) and updates `masterySchedule` at key `${gameId}:g${grade}:${standard}`.

### 3. `profile.masterySchedule` Schema & Leitner Rules (`shared/profile.js`)
- **Intervals:** `LEITNER_INTERVAL_DAYS = [1, 3, 7, 14, 30]` for Boxes `1..5`.
- **Entry Shape (`profile.masterySchedule[scheduleKey]`):**
  ```js
  {
    key: "word_quest:g4:wq_g4_prefix_un_re", // item/template key or "${gameId}:g${grade}:${standard}" for procedural math
    gameId: "word_quest",
    grade: 4, // 3 | 4 | 5
    standard: "L.4.4b",
    skillId: "ela_vocabulary",
    box: 2, // 1..5
    streak: 2,
    correctCount: 3,
    missCount: 1,
    lastReviewedAt: "2026-12-19T12:00:00.000Z",
    nextDueAt: "2026-12-22T12:00:00.000Z"
  }
  ```
- **Transitions:**
  - On **correct**: `box = Math.min(5, prev.box + 1)`, `streak += 1`, `nextDueAt = sessionDate + LEITNER_INTERVAL_DAYS[box - 1] days`.
  - On **miss**: `box = Math.max(1, prev.box - 1)` (or `1` if `box <= 2`), `streak = 0`, `nextDueAt = sessionDate + 1 day`.
- **500-Entry Cap & Eviction:** If `Object.keys(profile.masterySchedule).length > 500` after updates, evict **Box 5** entries with the oldest `lastReviewedAt` first; if still > 500, evict lowest-priority oldest `lastReviewedAt` entries.
- **Sync Merge (`mergeProfiles(local, remote)`):** Union keys; for matching keys, keep the entry with the newer `lastReviewedAt` (tie-breaking on higher `correctCount + missCount`), then enforce the 500-entry eviction cap.

### 4. Adaptive Pacing Contract (`shared/game-shell.js`)
`ArcadeShell.buildPacedQueue(options)` accepts `{ gameId, grade, count, dueItems, missedItems, freshItems, skillIds, practiceMode, rng }`:
- **Normal Run (`!practiceMode`):**
  1. Filter `dueItems` from `ArcadeProfile.getDueScheduleItems({ gameId, grade, now })` sorted by most overdue first.
  2. Cap due/overdue Leitner items at `Math.floor(count * 0.5)` (up to 50% of session).
  3. Fill remaining slots from `freshItems` (static + expanded `Question Templates` + procedural), respecting `ArcadeProfile.pickWeightedSkill()` when `weaknessFocus` is enabled and skipping mastered/fast-tracked tiers when `ArcadeShell.isSkillFastTracked()` is active (unless due for Box 5 review).
  4. Deduplicate by item/template key and preserve grade isolation (`item.grade === grade`).
- **Smart Review (`practiceMode === true` / `?practice=missed`):**
  1. Prioritize `missedLog` items for `gameId` + overdue `masterySchedule` items first, then backfill with `freshItems` if the pool is smaller than `count`.

## Data & State Model

- **Persistent state (`localStorage` / `ArcadeProfile`):**
  - `profile.masterySchedule`: `{ [scheduleKey]: ScheduleEntry }` (max 500 entries).
  - `profile.standardStats` (`CURRIC-1`): updated simultaneously via `recordSession({ standardBreakdown, scheduleUpdates })`.
  - `profile.mastery`: untouched (remains game-grade medal ranks `'bronze' | 'silver' | 'gold'`).
- **Runtime state:**
  - Each game session builds a single paced queue on `onStart(grade)` / `onRestart(grade)` and accumulates `standardBreakdown` and `scheduleUpdates` in local session state until `recordSession()` on end.
- **Cleanup invariants:**
  - `ArcadeShell` `pause()`, `restart()`, `end()`, and `returnToMenu()` continue to call `clearAllTimers()` and `stopSpeechNow()` identically; adaptive pacing introduces zero background timers or intervals.

## Verification Plan

- **Syntax checks:** `node --check` on all modified `db/*.js`, `shared/*.js`, `games/*/game.js`, and `scripts/*.js`.
- **Database & Template validation:** `node scripts/validate-db.js` (verifies template schemas, non-empty slot expansions, `standard`/`source` catalog alignment, and CAASPP lint on expanded samples).
- **Full suite:** `node scripts/check-all.js` (includes new assertions for 5-box Leitner intervals `[1,3,7,14,30]`, 500-entry Box-5-first eviction, `mergeProfiles()`, and `ArcadeShell.buildPacedQueue()` 50% due cap + Smart Review priority).
- **Manual `file://` smoke check:** Open Hub and 2–3 representative games (1 procedural math, 1 template ELA/Science, 1 Smart Review) via `file://`, complete a run, and confirm `profile.masterySchedule` and `profile.standardStats` update with zero console errors.

## Arcade Parity Checklist

- [x] Works via `file://` (no ES module CORS issues, no build step)
- [x] Strict grade isolation (Grade 3 / 4 / 5 pools never leak or fall back across grades)
- [x] Shared HUD parity (`🏠 Hub`, `⏸️ Pause`, audio/TTS toggles — no standards/SRS clutter in HUD)
- [x] `togglePause()`, `returnToMenu()`, and game-over clear pending timers and call `stopSpeech()`
- [x] Content banks and templates validated in `scripts/validate-db.js`
