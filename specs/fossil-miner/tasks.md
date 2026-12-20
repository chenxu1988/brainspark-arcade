# Tasks — Fossil Miner (CA NGSS Science Excavation)

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

### 1. Curriculum Bank & Validation (`REQ-5`)
- [x] Create `db/fossil-miner-bank.js` (`window.ArcadeDB.FOSSIL_MINER_BANK`) with 15–18 grade-isolated CA NGSS **Dig Missions** (5–6 per grade for Grades 3, 4, and 5) covering `science_earth_space`, `science_life`, and `science_physical`, each with ≥6 targets, ≥4 decoys, 1–3 word labels, conceptual `explain` text, valid `standard` code, and approved `source`.
- [x] Update `scripts/validate-db.js` to load and validate `db/fossil-miner-bank.js` (strict grade isolation, standards catalog codes, approved sources, strand coverage, target/decoy minimums, label length, and explanation presence).

### 2. Visual Assets & Audio Cues (`REQ-7`, `REQ-8`)
- [x] Generate and right-size transparent `.png` foreground sprites under `assets/`: `fossil-miner-hero.png`, `fossil-miner-rig.png`, `fossil-miner-slab.png`, `fossil-miner-fossil.png`, `fossil-miner-amber.png`, `fossil-miner-boulder.png`, `fossil-miner-bag.png`, `fossil-miner-tnt.png`, and `fossil-miner-mole.png` (no opaque backgrounds or CSS mask borders).
- [x] Update `shared/audio.js` to register `fossil_miner` BGM mapping and procedural `playAction('claw')`, `playAction('blast')`, and `playAction('shop')` sound effects.

### 3. Platform & Hub Registration (`REQ-6`)
- [x] Update `shared/skills.js` to add `'fossil_miner'` to `science_earth_space`, `science_life`, and `science_physical`.
- [x] Update `shared/profile.js` to register `fossil_miner` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG` (`fossil_miner` badge + updated `all_rounder` count), Daily Quest Science/STEM pool, and Parent Report metadata.
- [x] Update `index.html` to add the **Fossil Miner** Science Hub card (`assets/fossil-miner-hero.png`), `?grade=3|4|5` deep-link, Smart Review wiring, and Parent Report game label.

### 4. Core Game Engine & UI (`REQ-1`, `REQ-2`, `REQ-3`, `REQ-4`, `REQ-6`, `REQ-7`, `REQ-8`)
- [x] Create `games/fossil-miner/index.html` with canonical `shared/ui.css` HUD, Dig Mission header + `🔊` Voice Narration replay, 2D `<canvas>` pit, Aim-Line Magnifier bar, Start Menu (Grade 3–5, Expedition Timed vs Relaxed Dig Hook-Limited), Gear Shop modal, Mystery Bag modal, Lab Note modal, Pause modal, and Victory/Defeat End modal.
- [x] Create `games/fossil-miner/style.css` for responsive Chromebook layout, neutral non-spoiling specimen badge styling, Gear Shop cards with budgeting readout, and modal polish.
- [x] Create `games/fossil-miner/game.js` (IIFE + `ArcadeShell.create`) implementing:
  - [x] Swinging claw physics, weight/speed reeling, aim-line raycast magnifier, neutral pill badges, and 5 deepening strata layers.
  - [x] Pit generator (10–14 non-overlapping items), Stage 3+ TNT Barrels & Burrowing Moles, early Stage Clear bonus, and Bonus Vein anti-soft-lock safeguard.
  - [x] Cumulative cash quotas, Research Streak (`1×`–`2×`), 6-tool Gear Shop (4 stocked/visit), and mid-reel Dynamite abort (`Up`/`D`).
  - [x] Pause-to-explain **Lab Note** on surfaced Decoys (`$0`, streak reset, `Missed Item`) and grade-filtered `db/science-bank.js` **Mystery Bag** quizzes (`1–4` keys).
  - [x] Timed Expedition + Hook-Limited Relaxed Dig modes, Hub `Smart Review` (`?practice=missed`), uncredited end-screen `Practice Drill`, `ArcadeProfile.recordSession`, and full `rAF`/timer/`stopSpeech()` teardown.

### 5. Automated Tests & Full Verification (`REQ-8`)
- [x] Create `scripts/test-fossil-miner.js` testing grade isolation, cumulative quotas & Gear Shop purchases, Research Streak math, mid-reel Dynamite abort, TNT explosion + Bonus Vein anti-soft-lock, and `PLAT-7` Victory/Defeat integrity.
- [x] Wire `scripts/test-fossil-miner.js` into `scripts/check-all.js` and run `node scripts/check-all.js` until all checks pass with zero errors.
- [x] Update spec headers (`Status: Done`) and `TASKS.md` status upon shipping.
