# Design — Student Performance Tracking, Parent Report & Adaptive Focus

- **Spec:** `./requirements.md`
- **Status:** `Approved` (synthesized from Wayfinder `FEN-71`–`FEN-77`)

## Architecture Overview

Pure zero-build vanilla HTML/CSS/JS extension layered onto the existing `shared/` facades (`file://` safe, no ES modules, no build step):

1. **`shared/skills.js` (`window.ArcadeSkills`)** — single static registry of 19 canonical **Skill Areas**, cross-game launch priority list, and optional `standards: []` + `getSkillForStandard(code)` bridge for future `FEN-48` (`CURRIC-1`/`CURRIC-2`).
2. **`shared/profile.js` (`window.ArcadeProfile`)** — owns `profile.skillStats`, `profile.settings.{weaknessFocus, fastTrack}`, `recordSession()` breakdown ingestion, `getSkillPerformance()` / `getAllSkillPerformance()`, `getSkillWeights()` / `pickWeightedSkill()`, `isFastTrackActive(skillId, activeGrade)` (with 85%/75% hysteresis), and idempotent `mergeProfiles()`. Standalone and testable with zero runtime dependency on `window.ArcadeSkills`.
3. **`index.html` + `shared/ui.css`** — Hub **Focus Pick** / **Fast Track ⚡** card badges, upgraded **Parent Report** modal (Variant A **Triage Action Board**), `role="switch"` **Control Cards**, **Building Your Learning Map** early state, and collapsible 19-skill table. Prototype reference lives on git branch `prototype/fen-75-parent-report` (commit `baa2b34`).
4. **All 12 games (`games/*/game.js` + minimal HTML hooks)** — runtime `skillBreakdown` emission into `recordSession()`, `mixed`-mode weighted selection for 6 multi-skill games, 50/50 `grade + 1` **Fast Track** routing for G3/G4, and concrete Grade 5 challenge-tier parameters.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `shared/skills.js` | Create | Canonical 19 **Skill Areas** registry (`window.ArcadeSkills`) + `getSkillForStandard(code)` bridge |
| `shared/profile.js` | Modify | `profile.skillStats`, `settings.{weaknessFocus, fastTrack}`, status/trend math, weighting & Fast Track hysteresis helpers, `mergeProfiles()` |
| `shared/ui.css` | Modify | Styles for Variant A Triage Board, Control Cards, `role="switch"`, trend pills, **Focus Pick** / **Fast Track ⚡** badges |
| `index.html` | Modify | Load `shared/skills.js`, Hub card badges (**Focus Pick**, **Fast Track ⚡**), upgraded **Parent Report** modal |
| `games/astro-math/{index.html,game.js}` | Modify | Add `mixed` topic, Boss telemetry, weighted selection, G3->G4 / G4->G5 / G5 challenge tier |
| `games/star-market/game.js` | Modify | Runtime `skillBreakdown`, weighted `mixed` orders, `order.grade = grade + 1` decimal unlock, G5 challenge tier |
| `games/life-math/game.js` | Modify | Runtime `skillBreakdown`, weighted `mixed`, G5 `isChange` guard fix & challenge tier |
| `games/word-quest/game.js` | Modify | Runtime `skillBreakdown`, weighted `mixed`, G5 challenge tier |
| `games/science-explorer/game.js` | Modify | Runtime `skillBreakdown`, weighted `mixed`, G5 challenge tier |
| `games/castle-siege/game.js` | Modify | Runtime `skillBreakdown`, weighted `mixed`, G5 challenge tier |
| `games/fraction-dash/game.js` | Modify | `math_fractions` emission, unhide `[data-grade4plus="1"]` on G4 boosted orders, G5 challenge tier |
| `games/logic-patterns/game.js` | Modify | `math_logic_patterns` emission, G3/G4 50/50 Fast Track, G5 challenge tier |
| `games/story-detective/game.js` | Modify | `ela_reading` emission, 1–2/3 `grade + 1` passages for G3/G4 Fast Track, G5 challenge tier |
| `games/us-states/game.js` | Modify | Fix `getGradeParam(5)` string bug, `social_geography` emission, G3/G4 Fast Track pools, G5 `strictSpelling` |
| `games/plane-game/game.js` | Modify | `ela_typing_spelling` emission (accuracy-based, `grade: null` for `scifi`/`custom`), G5 speed/length tier |
| `games/dino-game/game.js` | Modify | `ela_typing_spelling` emission (accuracy-based), G5 longest-sentences/timed tier |
| `scripts/check-all.js` | Modify | Validate emitted `skillId` literals against `shared/skills.js` and verify `shared/skills.js` syntax |

## Canonical Skill Taxonomy (`shared/skills.js`)

| Subject | `skillId` | Label | Source Games / Modes |
|---------|-----------|-------|----------------------|
| Math | `math_add_sub` | Addition & Subtraction | `astro_math`: `addsub` |
| Math | `math_multiplication` | Multiplication | `astro_math`: `multiply` |
| Math | `math_division` | Division | `astro_math`: `divide` |
| Math | `math_order_of_ops` | Order of Operations | `astro_math`: `orderops` |
| Math | `math_fractions` | Fractions | `fraction_dash`: all modes |
| Math | `math_place_value` | Place Value & Decimals | `star_market`: `place_value` |
| Math | `math_word_problems` | Word Problems | `star_market`: `word_problem` |
| Math | `math_time_money` | Time & Money | `life_math`: `time`, `money` |
| Math | `math_area_perimeter` | Area & Perimeter | `life_math`: `area_build`, `perim_calc` |
| Math | `math_logic_patterns` | Logic & Patterns | `logic_patterns`: all stations |
| ELA | `ela_reading` | Reading Comprehension | `story_detective`: `inference`, `evidence`, `main_idea` |
| ELA | `ela_vocabulary` | Vocabulary & Context | `word_quest`: `context`, `synonyms`, `affixes` |
| ELA | `ela_grammar` | Grammar | `word_quest`: `grammar` |
| ELA | `ela_typing_spelling` | Typing & Spelling Fluency | `plane`, `dino` (accuracy only) |
| Science | `science_earth_space` | Earth & Space | `science_explorer`: `solar`, `watercycle` |
| Science | `science_life` | Life Science | `science_explorer`: `foodchain` |
| Science | `science_physical` | Physical Science | `science_explorer`: `matter`, `circuits` |
| Social Studies | `social_history_civics` | History & Civics | `castle_siege`: `history`, `civics` |
| Social Studies | `social_geography` | Geography & US States | `castle_siege`: `geo`, `us_states`: all modes incl. `recall` |

Public API on `window.ArcadeSkills`:
- `SKILLS` — frozen array of `{ id, label, subject, games: [], standards: [] }`
- `getSkill(id)` — returns entry or `null`
- `getSkillsBySubject(subject)` — returns filtered entries
- `getSkillForStandard(code)` — returns matching `skillId` (or `null` until `CURRIC-1` populates `standards`)

## Data & State Model (`shared/profile.js`)

```js
profile.settings = {
  // existing fields preserved...
  weaknessFocus: false, // opt-in, default false
  fastTrack: false      // opt-in, default false
};

profile.skillStats = {
  [skillId]: {
    correct: 0,           // lifetime correct
    total: 0,             // lifetime answered
    sessions: 0,          // lifetime credited sessions touching this skill
    lastPlayedAt: '',     // ISO-8601
    history: [            // FIFO capped at newest 20 snapshots (~17 KB max across 19 skills)
      { ts: '', gameId: '', grade: '3' | '4' | '5' | null, correct: 0, total: 0 }
    ]
  }
};
```

### Status & Trend Computation
- Filter `history` by `grade` (when non-null), take up to newest `10` snapshots.
- Weighted accuracy: `acc = sum(correct) / sum(total)`.
- **Skill Status:** `< 10` questions or `< 2` sessions -> `'unrated'`; `>= 0.85` -> `'strong'`; `>= 0.70` -> `'developing'`; else `'weak'`.
- **Performance Trend:** Requires `>= 4` sessions split `floor(n/2)` older vs. remainder newer, each half `>= 5` questions (else `null`). `delta = (recentAcc - priorAcc) * 100`: `>= +8` -> `'improving'`, `<= -8` -> `'declining'`, else `'steady'`.

### Weighting & Fast Track Helpers
- `getSkillWeights(skillIds)` — returns normalized weights map using `weak: 3`, `developing: 1.5`, `strong|unrated: 1`, capping combined `weak` share at `0.65` whenever both `weak` and non-weak skills are present. Uniform when `weaknessFocus` is `false` or all skills share the same status.
- `pickWeightedSkill(skillIds)` — samples one `skillId` using `getSkillWeights(skillIds)`.
- `isFastTrackActive(skillId, activeGrade)` — returns `false` if `!profile.settings.fastTrack` or `!['3','4','5'].includes(String(activeGrade))`. Uses `strong` (`>= 85%`) entry and `< 75%` step-down hysteresis against `profile.skillStats[skillId]` (filtered to `activeGrade`), persisting hysteresis flag cleanly in `profile.skillStats[skillId].fastTrackActiveByGrade` (or derived per-grade state) so reload never ping-pongs.

### `mergeProfiles(local, remote)`
- Dedupe `history` on key `${ts}|${gameId}|${grade}|${correct}|${total}`, sort ascending by `ts`, slice newest 20.
- Merge lifetime `correct`, `total`, `sessions` via `Math.max`.
- Merge `lastPlayedAt` via `maxIsoTimestamp`.
- Backward compatibility: `normalizeProfile()` defaults `skillStats: {}`, `weaknessFocus: false`, `fastTrack: false`.

## Per-Game Grade 5 Challenge-Tier Parameters (`FEN-76`)

| Game | Grade 5 Fast Track Parameters |
|------|-------------------------------|
| `astro_math` | `orderops` adds 3-step / nested expressions, operands `[2..12]`; +20% meteor speed, -15% spawn delay (applies to meteors & Calculator Mothership boss) |
| `fraction_dash` | `ORDER_TIME_MS`: `18000` -> `12000`; always `allowImproper` + `allowReduce`; bias denominators `[5, 6, 8, 10, 12]` |
| `life_math` | `time`: ±1–2 min distractors (vs ±5/10); `money`: enable `isChange` from `$5.00` (remove G5 `target < 95` guard); `area_build`/`perim_calc`: `w, h ∈ [3..6]` |
| `logic_patterns` | Bias 2-step `2x + b`, decimal/fraction conveyors, `ax + b` `find_rule`, 3×3 rotation/count matrices; timed mode `25s` -> `18s` |
| `star_market` | Bias `wp_g5_decimal_twostep` + `pv_g5_decimal_ops`; no 1-retry grace (first try counts); `TIMED_SECONDS`: `180` -> `120` |
| `word_quest` | Disable retry re-queue; disable 50/50 Relic hint; timed `120s` -> `90s` |
| `science_explorer` | Disable retry re-queue; timed `120s` -> `90s` |
| `castle_siege` | Disable retry re-queue; timed `120s` -> `90s`; `raiderInterval` `-1s` faster |
| `story_detective` | Bias longest G5 passages (`>= 160` words) + `inference`/`evidence` questions; `TIMED_LIMITS[5]`: `360s` -> `270s` |
| `us_states` | `strictSpelling: true` (no Levenshtein-1 grace); `hints: 0`; capital rate `75%` (`recallFocus: 'capital'`) |
| `plane` | Bias `elaWords.grade5` to `word.length >= 7`; +20% word speed, -15% spawn delay |
| `dino` | Bias `dinoSentences.grade5` to top 50% by length; timed `120s` -> `90s` |

## Cleanup & State Invariants

- Accumulate `skillBreakdown` in game run state; reset on run start, restart, and `returnToMenu()`.
- Do **not** emit `skillBreakdown` from uncredited **Practice Drills**.
- Incomplete credited runs (`completed: false`) still emit `skillBreakdown` for entries with `total > 0` before clearing state.
- On `togglePause()`, `returnToMenu()`, and game-over, preserve existing timer/`stopSpeech()` cleanup invariants.

## Future `FEN-48` (`CURRIC-2`) Compatibility Bridge (`FEN-77`)

- `profile.skillStats` remains keyed strictly by `skillId` (no `standard` field in v1).
- Future **Mastery Schedule** lives in a sibling key (e.g., `profile.mastery`), coupled read-only via `ArcadeProfile.getSkillPerformance(skillId, { grade })`.
- Two-stage selection: **Weakness Focus** selects `skillId` first -> **Mastery Schedule** selects due/overdue item within that skill. In **Smart Review**, explicit **Missed Items** and overdue items run first, then **Weakness Focus** fill.
- Future **Standards Mastery** expands per row inside the collapsible 19-skill table; **Skill Area** continues to drive the top Triage Board and **Fast Track**.

## Verification Plan

- Run `node scripts/check-all.js` (syntax checks, DB validation, parity checks, canonical `skillId` validation).
- Add focused Node unit checks (or inline test script in `scripts/` / scratch) verifying:
  - Status bands (`85%` / `70%` / `< 70%` / `unrated` floor)
  - Trend math (`±8` pp deadband, min 4 sessions / 5 questions per half)
  - `getSkillWeights()` 65% weak cap / 35% non-weak floor
  - `isFastTrackActive()` 85% entry and `< 75%` step-down hysteresis
  - `mergeProfiles()` dedupe & FIFO-20 idempotency
- Manual smoke check via Hub **Parent Report** modal (desktop + mobile viewport) and 1 representative run per game category (multi-skill, single-skill, typing, `Smart Review`, `Practice Drill`).

## Arcade Parity Checklist

- [x] Works via `file://` (no ES modules, no build step)
- [x] Strict grade isolation (`db/*.js` pools never leak; Fast Track cross-grade routing credits `activeGrade`)
- [x] Zero negative framing on non-qualifying Fast Track skills
- [x] `Practice Drill` remains uncredited with zero `skillBreakdown` emission
- [x] `Smart Review` prioritizes Missed Items ahead of Weakness Focus / Fast Track fill
- [x] `plane` `scifi` / `custom` sectors emit `grade: null` and stay excluded from Fast Track
- [x] Existing `shared/game-shell.js`, timer cleanup, and `stopSpeech()` invariants preserved
