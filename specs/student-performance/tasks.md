# Tasks — Student Performance Tracking, Parent Report & Adaptive Focus

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [x] **Task 1 (Core Taxonomy):** Create `shared/skills.js` (`window.ArcadeSkills`) with the 19 canonical **Skill Areas**, priority-ordered `games[]`, optional `standards: []`, and `getSkillForStandard(code)` lookup (`REQ-1`, `REQ-2`, `REQ-11`).
- [x] **Task 2 (Profile Engine):** Extend `shared/profile.js` with `profile.skillStats`, `profile.settings.{weaknessFocus, fastTrack}`, `recordSession()` `skillBreakdown` ingestion/sanitization, `getSkillPerformance()` / `getAllSkillPerformance()`, `getSkillWeights()` / `pickWeightedSkill()` (65% cap / 35% floor), `isFastTrackActive()` (85%/75% hysteresis), `normalizeProfile()` defaults, and idempotent `mergeProfiles()` (`REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`, `REQ-11`).
- [x] **Task 3 (Verification Guardrails):** Update `scripts/check-all.js` to syntax-check `shared/skills.js` and enforce that all emitted `skillId` literals match `shared/skills.js`. Verify profile math with focused unit tests (`REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`, `REQ-12`).
- [x] **Task 4 (Parent Report & Hub Badges):** Load `shared/skills.js` in `index.html`; add **Focus Pick** and **Fast Track ⚡** badges on Hub game cards; implement Variant A **Triage Action Board** (**Needs a Boost** vs. **Thriving & Fast Track**), `role="switch"` **Control Cards** with live impact readout, **Building Your Learning Map (`X/2` sessions)** early state, and collapsible 19-skill breakdown table (porting from prototype branch `prototype/fen-75-parent-report`) with responsive CSS in `shared/ui.css` (`REQ-6`, `REQ-7`, `REQ-10`).
- [x] **Task 5 (Multi-Skill Games — Math):** Wire `skillBreakdown`, `mixed` weighted selection, G3/G4 50/50 Fast Track, Grade 5 challenge tier, and **Smart Review** / **Practice Drill** guardrails for:
  - `games/astro-math/{index.html,game.js}` (add `mixed` topic + Calculator Mothership boss telemetry)
  - `games/star-market/game.js` (`order.grade = grade + 1` decimal unlock)
  - `games/life-math/game.js` (remove G5 `target < 95` `isChange` guard) (`REQ-3`, `REQ-6`, `REQ-7`, `REQ-8`, `REQ-9`).
- [x] **Task 6 (Multi-Skill Games — ELA / Science / Social):** Wire `skillBreakdown`, `mixed` weighted selection, G3/G4 50/50 Fast Track, Grade 5 challenge tier, and guardrails for `games/word-quest/game.js`, `games/science-explorer/game.js`, and `games/castle-siege/game.js` (`REQ-3`, `REQ-6`, `REQ-7`, `REQ-8`).
- [x] **Task 7 (Single-Skill Games):** Wire `skillBreakdown`, G3/G4 50/50 Fast Track, Grade 5 challenge tier, and guardrails for:
  - `games/fraction-dash/game.js` (unhide `[data-grade4plus="1"]` on G4 boosted orders)
  - `games/logic-patterns/game.js`
  - `games/story-detective/game.js` (1–2/3 `grade + 1` passages)
  - `games/us-states/game.js` (fix `getGradeParam(5)` string bug; `recall` stays G4+ only) (`REQ-2`, `REQ-3`, `REQ-7`, `REQ-8`, `REQ-9`).
- [x] **Task 8 (Typing Games):** Wire accuracy-based `ela_typing_spelling` emission (`grade: null` for `plane` `scifi`/`custom`), G3/G4 50/50 Fast Track, and Grade 5 challenge tier in `games/plane-game/game.js` and `games/dino-game/game.js` (`REQ-2`, `REQ-3`, `REQ-7`, `REQ-8`).
- [ ] **Task 9 (Full Verification & Audit):** Run `node scripts/check-all.js`, smoke-test Hub **Parent Report** (empty/rated/mobile) and representative runs across game categories, and audit every `REQ-1`–`REQ-12` against the diff (`REQ-12`).
