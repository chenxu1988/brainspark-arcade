# Requirements — Math Tanks (Loop B: Pure Battle City Wave + Armory Blast Doors)

- **Slug:** `math-tanks`
- **Status:** `Approved` *(Loop B Redesign — v1 Pilot shipped under `FEN-113`)*
- **Tracking:** `TASKS.md` (`MATH-2`) | Linear `FEN-137` *(Wayfinder `FEN-121` / `FEN-133`)* | ADR `0010` (supersedes Field-as-Answer combat in ADR `0009`)

## Goal

Redesign **Math Tanks** (`games/math-tanks/`) around the playtest-validated **Loop B (Pure Battle City Wave + Armory Blast Doors)** loop so kids blast **100% of enemy tanks** freely during combat (zero text or Go/No-Go hesitation on enemies) and then drive through top-wall **Armory Blast Doors** (`0.25s` lock-in) to fortify the golden **Star Base** (`★`), claim a 1-wave Power-Up, and advance — preserving strict Grade 3–5 CA CCSS isolation (`db/math-tanks-bank.js`), `math_geometry`, and `file://` Chromebook ergonomics.

## Functional Requirements

- **REQ-1 (Pure Battle City Combat & Armory Blast Doors Loop — `PLAT-1`, `PLAT-8`):**
  - Maintain the top-down 4-way tank arena on a `15 × 11` grid (`48px` tiles, `720 × 528` logical canvas) defending the golden **Star Base** (`★`) at `(7, 10)` wrapped in a 5-tile U-shaped destructible brick fortress.
  - Run `4` stages × `2` waves = `8` waves (~2.5 min) across the 4 handcrafted symmetrical stages (*Brick Courtyard*, *Twin Canals*, *Steel Bastion*, *Star Fortress*).
  - **Combat Phase (100% shootable enemies, zero text on tanks):** Each wave spawns `4–6` hostile enemy tanks (`0.8s` twinkling spawn telegraph) escalating across 3 types (reusing tinted/scaled `assets/math-tanks-enemy.png`):
    - **Standard Tank:** 1-hit, baseline grade speed (Stages 1–4).
    - **Scout Tank:** Fast 1-hit interceptor (Stage 2+).
    - **Heavy Tank:** Slow 2-hit armored tank (Stage 3+).
  - **Armory Blast Doors Phase:** Destroying all combat tanks in a wave clears enemy pellets and opens `4` **Armory Blast Doors** along the top wall (`0.25s` drive-in lock-in so stray bullets can never trigger false misses), with uniform neutral high-contrast pills and `28×28px` procedural Canvas vector geometry glyphs:
    - **`hunt` waves (`targetsNeeded === 1`):** Driving into the single correct **Armory Blast Door** unlocks the Armory reward and advances the wave after `650ms`.
    - **`sweep` waves (`targetsNeeded === 2`):** HUD shows `Targets Left: 2/2`; the player must drive into **both** correct doors (1st correct door locks green `✓` and increments streak; 2nd unlocks the Armory reward and advances after `650ms`).
  - **Power-Up Economy:**
    - Completing a wave's **Armory Blast Door(s)** always upgrades the Star Base fortress to **Base Steel** for the next wave (and restores `+1 Base Shield` if `< 3`) plus equips a **1-wave Power-Up** from `Dual Shot` (2 parallel bullets), `Turbo Bolt` (faster shots + `0.12s` cooldown), `Star Shield` (`7s` invulnerability / `+1 Heart` if `< 3`), or wave-start `Freeze Clock` (`6s` freeze).
    - Keep collectible mid-wave **Power-Up Crates** (`assets/math-tanks-crate.png`, `10s` pickup window) spawning on an open lane every 3-answer streak during combat.

- **REQ-2 (Wrong-Door Pedagogy & Arena Hazards — `PLAT-7`, `PLAT-8`):**
  - **1st wrong Armory Blast Door in a wave:** Door shutters (`✗`), `0` Heart cost, streak resets to `0`, structured **Missed Item** is logged to `ArcadeProfile`, and a non-blocking inline **Coach Strip** appears beneath the Mission Banner for `2.4s` explaining why the choice is wrong.
  - **2nd+ wrong Armory Blast Door in the same wave:** Costs `-1 Player Heart` (`1.5s` invulnerability blink).
  - **Player & Base Health:** Player starts with `3` Hearts and Star Base starts with `3` Shields. In Stage 2+ of Arcade Mission, enemy tanks fire slow telegraphed pellets (`190 px/s`) cancellable by player bullets (`420 px/s`). Losing all `3` Player Hearts OR all `3` Base Shields ends the run in a distinct **Defeat** modal (`completed: false`, `0` Stars, `playDefeat()`, never `sharp_shooter`).

- **REQ-3 (Strict Grade 3–5 CA CCSS Isolation & Untouched Procedural Curriculum Bank — `PLAT-2`):**
  - Keep `db/math-tanks-bank.js` (`window.ArcadeDB.MATH_TANKS_BANK`), `db/standards-catalog.json`, `math_geometry` (20th canonical **Skill Area**), and selectable topic tracks (`Mixed (All)`, `Number & Factors`, `Geometry & Angles`) untouched per `FEN-125`.
  - Map `SHOOT:` → `ENTER:` and `Shoot all` → `Drive into all` in `games/math-tanks/game.js` at render and `speakText()` time so **Armory Blast Door** prompts never instruct players to shoot doors while keeping `db/math-tanks-bank.js` byte-for-byte unchanged.

- **REQ-4 (Chromebook Arena Feel, HUD Phase Swap & Badge Readability):**
  - Keep **Variant B (`Chromebook 15×11 Wide`)** feel constants (`38×38px` hitbox, `14px` auto-corner-snap, `playerSpeed: 170 px/s`, `enemySpeed: 56/66/76 px/s` G3/G4/G5, `bulletSpeed: 420 px/s`, `enemyPelletSpeed: 190 px/s`, `doorLockSec: 0.25`).
  - Swap the HUD Mission Banner cleanly between combat (`COMBAT: N TANKS LEFT`) and Armory phase (`ARMORY DOORS: <prompt>` + `Targets Left` on `sweep` waves).
  - Fit HUD, Mission Banner, `720×528` Canvas, and inline Coach Strip inside `1280×720` with zero page scrollbars.

- **REQ-5 (Game Modes, 2-Phase Commander Tank Boss Wave & Scoring Integrity — `PLAT-3`, `PLAT-7`):**
  - **Stage 4 Commander Tank Boss Wave (Wave 8 — 2-Phase Boss + Mid-Boss Armory Gate):**
    - **Phase 1:** Triggers `playBossAlert()` and `bgm-boss.mp3`; player destroys escorts (`2` Scouts) and cracks the **Commander Tank**'s 1st armor bar (`2` hits).
    - **Mid-Boss Armory Blast Doors:** Commander Tank retreats/pauses invulnerable with zero enemy fire while **Armory Blast Doors** open. Clearing the required door(s) grants **Armor-Piercing Overcharge** (`Dual Shot` + `Turbo Bolt` combined for Phase 2) plus **Base Steel** & `+1 Base Shield`.
    - **Phase 2:** Enraged **Commander Tank** (`2` hits) + `2` Standard escorts. Destroying the Commander Tank completes the run and awards `boss_slayer`.
  - **Relaxed Patrol:** Same `4` stages / `8` waves, untimed, enemy tanks 25% slower with zero enemy fire, and wrong **Armory Blast Doors** never cost Hearts; awards full **Stars** and **Farm Coins** on valid completion.
  - **Valid-Run Rules:** `attempts >= 4` and `completed === true` award 1–3 **Stars** (`<80%` = 1⭐, `80–94%` = 2⭐, `95%+` = 3⭐ + `sharp_shooter`), **Farm Coins**, Explorer Rank XP, and badge `math_tanks` (**Tank Commander**). Defeats still save partial `skillStats` & `missedLog`.

- **REQ-6 (Zero New Visual Assets & Procedural Armory Blast Doors — `PLAT-9`):**
  - Reuse all 7 existing `assets/math-tanks-*.png` sprites (`hero`, `player`, `enemy`, `boss`, `base`, `crate`, `tiles`) — adding `0` bytes of new `.png` assets.
  - Render **Armory Blast Doors** procedurally on Canvas (top-wall glowing bays, `0.25s` lock-in progress ring, green `✓` claimed state, shuttered `✗` state, neutral pills, `28×28px` vector geometry glyphs).

- **REQ-7 (Unified Audio & Optional Voice Narration — `PLAT-4`):**
  - Reuse `assets/audio/bgm-castle.mp3` (Stages 1–3) and `assets/audio/bgm-boss.mp3` (Stage 4 Commander Tank) with `ChiptuneSequencer` fallback (`0` bytes added to `assets/audio/`).
  - Keep the 6 existing procedural Web Audio cues (`tank_fire`, `tank_brick`, `tank_steel`, `tank_ricochet`, `tank_pop`, `tank_powerup`) and add 1 lightweight procedural `tank_door_open` **Sound Effect** in `shared/audio.js`.
  - Keep on-demand `🔊` read-aloud and opt-in HUD `Auto-Read` toggle (default **OFF**) using `speakText()` with **Audio Ducking** and `stopSpeech()` teardown on phase/wave clear, pause, restart, and exit.

- **REQ-8 (Adaptive Review, Direct Door-Only Practice Drill & `PLAT-5`/`PLAT-6` Parity):**
  - **Smart Review (`?practice=missed` / `?practice=1`):** Plays full 8-wave combat + **Armory Blast Doors** via `ArcadeShell.buildPacedQueue()` with normal progression.
  - **Weakness Focus & Fast Track:** Keep `ArcadeProfile.getSkillWeights()` and `ArcadeProfile.isFastTrackActive()` + `#fast-track-hud-badge`.
  - **Direct Door-Only Practice Drill:** End-screen uncredited **Practice Drill** skips combat and opens **Armory Blast Doors** directly for each missed wave from the run that just ended (~15s fast review).
  - Preserve `ArcadeShell.create({ gameId: 'math_tanks', ... })`, `shared/ui.css` Hub buttons, `Esc`/`P` pause, and clean `rAF`/timer/`stopSpeech()` teardown.

- **REQ-9 (Verification & Hygiene):**
  - Pass `node scripts/validate-db.js`, `node scripts/test-math-tanks.js`, and `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- **Loop A (Allied Charge Pads / Shield-Break)** or Loop A/B hybrid mechanics.
- Migrating `db/math-tanks-bank.js` to a different subject or altering `math_geometry` / `math_tanks` identity.
- Shared retro-arcade engine extraction across other BrainSpark Arcade games.
- Touch-only virtual D-pad overlays or real-time multiplayer co-op.
