# Tasks — Math Tanks (Loop B Redesign)

- **Spec:** `./requirements.md` | `./design.md` | ADR `0010`
- **Tracking:** `TASKS.md` (`MATH-2`) | Linear `FEN-137`
- **Status:** `Approved`

## Loop B Implementation Checklist (`FEN-137`)

- [ ] **Task 1 — Loop B Pure Combat Engine, Enemy Roster, Armory Blast Doors & 2-Phase Boss:** Refactor zero-DOM `games/math-tanks/logic.js` to `4` stages × `2` waves (`8` waves), Standard/Scout/Heavy enemies, `combat` → `armory_doors` (`0.25s` lock-in, `hunt` 1-door / `sweep` 2-door) → `wave_transition`, Stage 4 2-phase Commander Tank + mid-boss Armory Gate (**Armor-Piercing Overcharge**), Armory Base Steel + 1-wave Power-Ups + 3-streak Crates, Relaxed Patrol, and updated `scripts/test-math-tanks.js`. (`REQ-1`, `REQ-2`, `REQ-5`, `REQ-9`)
- [ ] **Task 2 — Procedural Armory Blast Doors Renderer, HUD Phase Swap, Prompt Mapping & `tank_door_open` SFX:** Update `games/math-tanks/{index.html,style.css,game.js}` for text-free enemy tanks, procedural top-wall Armory Blast Doors (`28×28px` vector geometry glyphs, `0.25s` lock-in ring, `✓`/`✗`), `COMBAT` / `ARMORY DOORS` Mission Banner swap, runtime `SHOOT:` → `ENTER:` / `Shoot all` → `Drive into all` mapping, and add `tank_door_open` SFX to `shared/audio.js` + `scripts/test-audio.js`. (`REQ-3`, `REQ-4`, `REQ-6`, `REQ-7`)
- [ ] **Task 3 — Smart Review, Relaxed Patrol & Direct Door-Only Practice Drill Wiring:** Wire full 8-wave **Smart Review** (`ArcadeShell.buildPacedQueue()`), **Weakness Focus**, **Fast Track**, and direct door-only end-screen **Practice Drill** (skip combat) with clean `rAF`/timer/`stopSpeech()` teardown. (`REQ-5`, `REQ-8`)
- [ ] **Task 4 — End-to-End Chromebook (`1280×720`) Verification, `file://` Smoke Audit & Spec Sign-Off:** Run `node scripts/test-math-tanks.js`, `node scripts/validate-db.js`, and `node scripts/check-all.js`; verify `file://` and HTTP smoke flows at `1280×720`; mark spec headers `Done` and update `TASKS.md`. (`REQ-1`–`REQ-9`)

---

## Completed History — v1 Pilot (`FEN-113`, Shipped)

- [x] Standards catalog (`3.OA.4`, `3.OA.5`, `4.OA.4`, `4.MD.5`, `4.G.2–3`, `5.G.3–4`), `math_geometry` 20th Skill Area, and `db/math-tanks-bank.js` (`FEN-114`)
- [x] 7 transparent RGBA `.png` sprites (`assets/math-tanks-*.png`, `FEN-115`)
- [x] Initial v1 Field-as-Answer engine, renderer, Hub registration, and verification (`FEN-116`–`FEN-119`)
