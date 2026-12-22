# Design — Math Tanks (Loop B: Pure Battle City Wave + Armory Blast Doors)

- **Spec:** `./requirements.md`
- **Status:** `Approved` *(Loop B Redesign — supersedes v1 Field-as-Answer combat per ADR `0010`)*

## Architecture Overview

**Math Tanks** (`games/math-tanks/`) retains its zero-build, `file://`-safe vanilla HTML/CSS/JS Canvas architecture (`PLAT-1`–`PLAT-9`, `GLOSSARY.md`, ADR `0003`, ADR `0010`).

`games/math-tanks/logic.js` (`window.MathTanksLogic`) owns all pure arena simulation rules: `15×11` stage maps, `14px` auto-corner-snap, 3-type shootable enemy waves (**Standard**, **Scout**, **Heavy**), the `combat` → `armory_doors` → `wave_transition` wave phase machine, `0.25s` **Armory Blast Door** drive-in lock-in, 2-phase Stage 4 **Commander Tank** boss with mid-boss Armory Gate, **Power-Up** timers, and direct door-only **Practice Drill** mode. `db/math-tanks-bank.js` (`window.ArcadeDB.MATH_TANKS_BANK`) stays untouched.

## File Map (Loop B Redesign Delta)

| File | Action | Purpose |
|------|--------|---------|
| `games/math-tanks/logic.js` | Modify | Refactor to 4×2 (`8`-wave) Loop B engine: `combat`/`armory_doors`/`wave_transition` phases, Standard/Scout/Heavy roster, `0.25s` Armory Blast Door lock-in (`hunt` 1-door / `sweep` 2-door), 2-phase Commander Tank + mid-boss Armory Gate (`Armor-Piercing Overcharge`), Armory Base Steel + 1-wave Power-Ups + 3-streak Crates, Relaxed Patrol, and direct door-only Practice Drill |
| `games/math-tanks/game.js` | Modify | Render text-free Standard/Scout/Heavy/Boss tanks, procedural top-wall **Armory Blast Doors** (neutral pills, `28×28px` vector geometry glyphs, `0.25s` lock-in ring, `✓`/`✗` states), HUD `COMBAT` / `ARMORY DOORS` phase swap, runtime `SHOOT:` → `ENTER:` / `Shoot all` → `Drive into all` prompt mapping, and `tank_door_open` SFX trigger |
| `games/math-tanks/index.html`, `games/math-tanks/style.css` | Modify | Update Start Menu subtitle/instructions for shoot-all combat + Armory Blast Doors, HUD combat/armory phase styling, and `1280×720` zero-scroll check |
| `shared/audio.js` | Modify | Add 1 procedural `tank_door_open` **Sound Effect** cue |
| `scripts/test-math-tanks.js`, `scripts/test-audio.js` | Modify | Update unit tests for Loop B 8-wave combat, Standard/Scout/Heavy HP, `hunt`/`sweep` Armory Blast Doors, 2-phase Commander Tank, door-only Practice Drill, `PLAT-7` Victory/Defeat, and `tank_door_open` SFX |
| `docs/adr/0010-math-tanks-loop-b-armory-blast-doors.md` | Create | Record Loop B architectural pivot superseding Field-as-Answer hostile-tank combat in ADR `0009` |

*(Unchanged from v1: `db/math-tanks-bank.js`, `db/standards-catalog.{json,js}`, `shared/skills.js`, `shared/profile.js`, `functions/api/_lib/analytics.js`, `assets/math-tanks-*.png`, `assets/audio/bgm-{castle,boss}.mp3`, `index.html` Hub card.)*

## Arena & Loop B Constants

```js
const ARENA_CONSTANTS = Object.freeze({
  cols: 15,
  rows: 11,
  tilePx: 48,            // 720 x 528 logical canvas
  tankHitboxPx: 38,
  cornerSnapPx: 14,
  playerSpeedPx: 170,
  enemySpeedByGrade: { 3: 56, 4: 66, 5: 76 },
  scoutSpeedMultiplier: 1.35,
  heavySpeedMultiplier: 0.78,
  bulletSpeedPx: 420,
  fireCooldownSec: 0.22,
  turboCooldownSec: 0.12,
  enemyPelletSpeedPx: 190,
  spawnTelegraphSec: 0.8,
  doorLockSec: 0.25,
  waveAdvanceDelayMs: 650,
  coachStripMs: 2400,
  totalStages: 4,
  wavesPerStage: 2,
  totalWaves: 8
});
```

## Wave Roster & Stage 4 Boss Progression

| Stage | Map | Wave | Enemy Roster | Boss / Gate |
|-------|-----|------|--------------|-------------|
| 1 | *Brick Courtyard* | W1 | `4` Standard | Armory Blast Doors |
| 1 | *Brick Courtyard* | W2 | `5` Standard | Armory Blast Doors |
| 2 | *Twin Canals* | W3 | `3` Standard + `2` Scout | Armory Blast Doors |
| 2 | *Twin Canals* | W4 | `3` Standard + `2` Scout | Armory Blast Doors |
| 3 | *Steel Bastion* | W5 | `3` Standard + `1` Scout + `1` Heavy | Armory Blast Doors |
| 3 | *Steel Bastion* | W6 | `3` Standard + `1` Scout + `2` Heavy | Armory Blast Doors |
| 4 | *Star Fortress* | W7 | `2` Standard + `2` Scout + `2` Heavy | Armory Blast Doors |
| 4 | *Star Fortress* | W8 | **Phase 1:** Commander Tank (2 HP) + `2` Scout → **Mid-Boss Armory Doors** (**Armor-Piercing Overcharge** + Base Steel) → **Phase 2:** Enraged Commander Tank (2 HP) + `2` Standard | Victory (`boss_slayer`) |

## State Machine & Teardown Invariants

- Outer lifecycle via `ArcadeShell.create({ gameId: 'math_tanks', modalMode: 'hidden', ... })`: `MENU | PLAYING | PAUSED | ENDED`.
- Inner wave phase machine: `combat` → `armory_doors` → `wave_transition` (Wave 8: `boss_phase_1` → `armory_doors` → `boss_phase_2` → `victory`; **Practice Drill**: `armory_doors` directly).
- `onPause`, `onRestart`, and `returnToMenu()` cancel active `requestAnimationFrame`, clear wave-advance / Coach Strip timers, stop BGM, and call `stopSpeech()`.
- `Esc` / `P` toggles pause only during active `PLAYING`/`PAUSED` states.

## Arcade Parity Checklist

- [x] `PLAT-1` Zero-build `file://` & static HTTP safe
- [x] `PLAT-2` Strict Grade 3/4/5 isolation + `standard` & `source` tags (`db/math-tanks-bank.js` untouched)
- [x] `PLAT-3` `ArcadeProfile` + `ArcadeSkills` integration (no raw `localStorage`)
- [x] `PLAT-4` `shared/audio.js` BGM reuse + 7 procedural tank SFX (`+tank_door_open`) + `speakText`/`stopSpeech`
- [x] `PLAT-5` `shared/ui.css` (`🏠 Hub`, `2× 🏠 Back to Arcade Hub`, `⏸️ Pause`, `MAIN MENU`, `?grade=3|4|5`)
- [x] `PLAT-6` `games/math-tanks/{index.html,style.css,game.js}` IIFE + `check-all.js`
- [x] `PLAT-7` `attempts >= 4` & `completed` Victory/Defeat integrity
- [x] `PLAT-8` Non-blocking Coach Strip + `missedLog` + Smart Review + direct door-only Practice Drill
- [x] `PLAT-9` Reuse 7 transparent RGBA `.png` sprites (`0` new PNG assets) + procedural Canvas Armory Blast Doors
