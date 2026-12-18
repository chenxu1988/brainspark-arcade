# Requirements — Student Performance Tracking, Parent Report & Adaptive Focus

- **Slug:** `student-performance`
- **Status:** `Approved` (all design decisions locked via Wayfinder `FEN-70` / `FEN-71`–`FEN-77`)
- **Tracking:** `TASKS.md` (`PERF-1`) / Linear (`FEN-70`, `FEN-78`)

## Goal

Give parents and teachers a 10-second view of each student's **Skill Area** strengths, weaknesses, and **Performance Trends** across all 12 Arcade games inside **Parent Report**, paired with opt-in, per-student **Weakness Focus** adaptive weighting and **Fast Track** acceleration (G3->G4 / G4->G5 cross-grade mix and Grade 5 in-grade challenge tier) stored cleanly in `shared/profile.js`.

## Functional Requirements

- **REQ-1 (Canonical Skill Area Taxonomy — `FEN-71`):**
  Define 19 canonical **Skill Areas** in `shared/skills.js` (`window.ArcadeSkills`): 10 Math (`math_add_sub`, `math_multiplication`, `math_division`, `math_order_of_ops`, `math_fractions`, `math_place_value`, `math_word_problems`, `math_time_money`, `math_area_perimeter`, `math_logic_patterns`), 4 ELA (`ela_reading`, `ela_vocabulary`, `ela_grammar`, `ela_typing_spelling`), 3 CA NGSS Science (`science_earth_space`, `science_life`, `science_physical`), and 2 Social Studies (`social_history_civics`, `social_geography`). Each entry includes `{ id, label, subject, games[] }` (priority order for Hub/Parent Report deep links) plus optional `standards: []` forward metadata and `getSkillForStandard(code)` lookup (`FEN-77`).
- **REQ-2 (Cross-Game Sharing & Typing Isolation — `FEN-71`):**
  Share `social_geography` across `castle_siege: geo` and all `us_states` modes (including `recall`). Share `ela_typing_spelling` across `plane` and `dino`, tracked strictly by accuracy (not WPM) and isolated from academic ELA skills (`ela_reading`, `ela_vocabulary`, `ela_grammar`). `us_states` `recall` spelling never feeds `ela_typing_spelling`.
- **REQ-3 (Session Telemetry Emission Contract — `FEN-71`, `FEN-72`):**
  All 12 games map answered questions at runtime to canonical `skillId` values and pass `skillBreakdown: { [skillId]: { correct, total } }` into `ArcadeProfile.recordSession()`. Record entries whenever `total > 0`, including incomplete/failed runs (`completed: false`). Uncredited **Practice Drills** must never emit `skillBreakdown`. Non-grade sectors (`plane` `scifi` and `custom`) emit `skillBreakdown` with `grade: null`.
- **REQ-4 (Profile Storage, Merging & Compatibility — `FEN-72`):**
  Store per-skill telemetry in `profile.skillStats[skillId]` with lifetime `{ correct, total, sessions, lastPlayedAt }` and a FIFO `history` capped at the newest 20 snapshots `{ ts, gameId, grade, correct, total }`. Sanitize `total > 0` and clamp `correct` to `[0, total]`. Accept any non-empty string `skillId` without coupling `shared/profile.js` to `window.ArcadeSkills` at runtime (canonical ID enforcement runs in `scripts/check-all.js`). `normalizeProfile()` defaults `skillStats: {}`. `mergeProfiles(local, remote)` dedupes snapshots by `(ts, gameId, grade, correct, total)`, sorts ascending by `ts`, trims to 20, merges lifetime counters with `Math.max`, and merges `lastPlayedAt` with `maxIsoTimestamp`.
- **REQ-5 (Skill Status & Performance Trend Math — `FEN-72`):**
  Expose `ArcadeProfile.getSkillPerformance(skillId, { grade = null } = {})` and `getAllSkillPerformance({ grade = null } = {})` over a rolling window of up to the newest 10 matching snapshots using question-weighted accuracy:
  - **Skill Status:** `strong` (`>= 85%`), `developing` (`70%–84%`), `weak` (`< 70%`), or `unrated` when below minimum floor (`>= 10` answered questions across `>= 2` sessions in the window).
  - **Performance Trend:** Requires `>= 4` sessions split into older/newer halves with `>= 5` answered questions in each half (else `null`). Using weighted `delta = recentAcc - priorAcc` in percentage points: `improving` (`>= +8` pp), `declining` (`<= -8` pp), `steady` (`-8 < delta < +8` pp).
- **REQ-6 (Weakness Focus Adaptive Weighting — `FEN-73`):**
  Opt-in `profile.settings.weaknessFocus` (default `false`, toggled in **Parent Report**, no PIN gate in v1). Evaluated across all grades (`grade: null`). Expose `ArcadeProfile.getSkillWeights(skillIds)` and `pickWeightedSkill(skillIds)`:
  - Weights: `weak` = `3`, `developing` = `1.5`, `strong` / `unrated` = `1`.
  - Burnout floor: when a game has both `weak` and non-weak skills, cap the combined `weak` share at `65%` (non-weak retains `>= 35%` floor, proportional within each group).
  - Uniform weights apply when `weaknessFocus` is `false` or all skills share the same status.
  - Multi-skill games (`astro_math`, `star_market`, `life_math`, `word_quest`, `science_explorer`, `castle_siege`) use weighted selection in `mixed` mode; explicit single-topic modes remain locked.
  - Single-skill games (`fraction_dash`, `logic_patterns`, `story_detective`, `plane`, `dino`, `us_states`) stay unchanged in-game; the Hub displays a gentle **"Focus Pick"** badge on games linked to `weak` **Skill Areas**.
- **REQ-7 (Fast Track Acceleration & Grade Integrity — `FEN-74`):**
  Opt-in `profile.settings.fastTrack` (default `false`, toggled in **Parent Report**, no PIN gate in v1). Non-grade sectors (`grade: null`) are excluded.
  - **Entry & hysteresis:** Enter when `getSkillPerformance(skillId, { grade: activeGrade })` is `strong` (`>= 85%`, `>= 10` questions across `>= 2` sessions). Step down only when rolling accuracy in `activeGrade` drops below `75%` (10pp hysteresis).
  - **G3 / G4 cross-grade routing:** Serve a 50/50 mix of `grade + 1` and `activeGrade` questions for qualifying skills. Still credit `profile.mastery[gameId][activeGrade]` and tag `skillBreakdown` snapshots under `activeGrade` so higher-grade medals and `db/*.js` isolation remain intact.
  - **Composition:** When both **Weakness Focus** and **Fast Track** are ON in a multi-skill game, **Weakness Focus** picks `skillId` first and **Fast Track** upgrades that question if the selected `skillId` qualifies.
  - **Grade 5 challenge tier:** Apply in-grade challenge parameters using existing Grade 5 banks/generators (exact parameters per game in `design.md`).
  - **Positive framing only:** Hub displays **"Fast Track ⚡"** badge on cards with >=1 qualifying skill; games display subtle HUD badge on boosted questions/tiers. Never show negative labels on non-qualifying skills.
- **REQ-8 (Smart Review, Practice Drill & Rewards — `FEN-71`, `FEN-73`, `FEN-76`):**
  **Smart Review** (`?practice=missed`) serves queued **Missed Items** first across all 12 games; remaining fill slots use **Weakness Focus** (multi-skill) and **Fast Track** (if active and qualifying). Full normal star and grade-mastery rewards apply regardless of `weaknessFocus` / `fastTrack`. **Daily Quests** stay deterministic. **Practice Drills** remain uncredited exact-miss retries with no `skillBreakdown`.
- **REQ-9 (Per-Game Integration & `us_states` Fix — `FEN-76`):**
  Add `mixed` topic to `astro_math` `#topic-select` (default when launched from Hub with `weaknessFocus` ON) and include Calculator Mothership boss telemetry. In `star_market`, set `order.grade = grade + 1` on boosted orders to unlock the `.` decimal key while crediting `activeGrade`. In `fraction_dash`, unhide `[data-grade4plus="1"]` denominator buttons on G4 boosted orders. In `us_states`, fix `[3, 4, 5].includes(ArcadeProfile.getGradeParam(5))` string-vs-number bug and wire G3->G4 / G4->G5 Fast Track pools (`recall` remains G4+ only).
- **REQ-10 (Parent Report Variant A — Triage Action Board — `FEN-75`):**
  Upgrade the Hub **Parent Report** modal in `index.html` using Variant A:
  - Top 2-column split (1 column on mobile): **Needs a Boost** (`weak` skills with accuracy, session count, trend pill, 1-click **Practice** link) vs. **Thriving & Fast Track** (`strong` skills with accuracy, trend pill, `⚡` indicator).
  - Two side-by-side **Control Cards** below with accessible `role="switch"` toggles (`weaknessFocus`, `fastTrack`), plain-language copy, and live impact readout.
  - Early-profile state: warm **Building Your Learning Map (`X/2` sessions)** banner when 0 skills are rated.
  - Collapsible **Show Full Breakdown** table listing all 19 **Skill Areas** (Skill Area, Subject, Accuracy + question count, **Skill Status** badge, **Performance Trend** pill).
- **REQ-11 (`FEN-48` Mastery Schedule Compatibility Bridge — `FEN-77`):**
  Keep `profile.skillStats` decoupled from future `profile.mastery` (sibling profile key). Future `CURRIC-2` reads skill state strictly through `getSkillPerformance(skillId, { grade })`. When both systems are active, **Weakness Focus** selects `skillId` first and **Mastery Schedule** selects the due/overdue item within that skill (**Smart Review** puts Missed Items and overdue items first). Future **Standards Mastery** renders as row-level drill-down inside the collapsible 19-skill table, keeping **Skill Area** as the driver of the Triage Board and **Fast Track**.
- **REQ-12 (Verification & Zero-Build Parity):**
  All modules remain zero-build vanilla JS/HTML/CSS safe under `file://`. `scripts/check-all.js` validates that every `skillId` emitted across games exists in `shared/skills.js`.

## Non-Goals (Out of Scope)

- Parent PIN gate & Teacher multi-student classroom dashboard (tracked as `PERF-2`, ties to `ARCH-4`).
- Printable PDF/CSV exports & emailed weekly digests (`PERF-2`).
- Grade 6+ curriculum banks (`PERF-2`; Grade 5 **Fast Track** uses in-grade challenge parameters in v1).
- Live AI tutor / LLM-generated explanations (offline `file://` architecture).
- OER ingestion & 180-day **Mastery Schedule** Leitner engine (tracked in `FEN-48` / `CURRIC-1` / `CURRIC-2`).

## Open Questions

- None — all questions resolved in `FEN-71` through `FEN-77`.
