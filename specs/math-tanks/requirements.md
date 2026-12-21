# Requirements — Math Tanks (Battle City Math Pilot)

- **Slug:** `math-tanks`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`MATH-1`) | Linear `FEN-93`

## Goal

Deliver a zero-build, `file://`-safe LAUSD Grade 3–5 Math arcade game (**Math Tanks**, *Battle City Math*) modeled on classic top-down 4-way tank combat defending a golden **Star Base** (`★`), using the **Field-as-Answer** interaction pattern to cover underserved CA CCSS Math standards (Factors/Multiples/Primes, Unknown Factors, Mental Volume, and Geometry/Angles/Lines/Symmetry) without modal multiple-choice interruptions.

## Functional Requirements

- **REQ-1 (Core Tank Combat & Field-as-Answer Loop — `PLAT-1`, `PLAT-8`):**
  - Implement a top-down 4-way tank arena on a `15 × 11` grid (`48px` tiles, `720 × 528` logical canvas) where the player defends a **Star Base** (`★`) at `(7, 10)` wrapped in a 5-tile U-shaped destructible brick fortress.
  - Support two **Field-as-Answer** wave types with **4 patrolling Answer Tanks** per wave (`0.8s` twinkling spawn telegraph at top-row spawn lanes before tanks become shootable):
    - **Single-Target Hunt:** `1` correct target + `3` plausible distractors (unknown factors, verbal expressions, mental volume). Hitting the correct tank pops it, dissolves remaining distractors, and advances the wave after `650ms`.
    - **Multi-Target Sweep:** `2` correct targets + `2` plausible distractors (factors, primes, polygons, angles, symmetry). HUD displays `Targets Left: 2/2`; clearing all correct targets dissolves remaining distractors and advances after `650ms`.
  - Keep Answer Tank badges visually uniform (neutral high-contrast pill styling) so color/shape never spoils correctness.
  - Spawn a collectible **Power-Up Crate** on an open lane every 3-answer streak (`10s` pickup window) from 4 classic power-ups:
    1. **Freeze Clock (`⏱️`):** Freezes all enemy tanks and pellets for `6s`.
    2. **Star Shield (`🛡️`):** `7s` player invulnerability (or `+1 Heart` if below 3).
    3. **Base Fortress (`🧱`):** Upgrades base bricks to temporary steel for `12s` and restores `+1 Base Shield` if damaged.
    4. **Turbo Bolt (`⚡`):** Faster shots + `2` simultaneous bullets in flight for `10s`.

- **REQ-2 (Wrong-Answer Pedagogy & Arena Hazards — `PLAT-7`, `PLAT-8`):**
  - **1st wrong shot in a wave:** Soft metallic ricochet (`tank_ricochet`), `0` Heart cost, streak resets to `0`, wrong tank receives a dimmed `✗` stamp, structured **Missed Item** is logged to `ArcadeProfile`, and a non-blocking inline **Coach Strip** appears beneath the Mission Banner for `2.4s` explaining why the choice is wrong.
  - **2nd+ wrong shot in the same wave:** Costs `-1 Player Heart` (`1.5s` invulnerability blink).
  - **Player & Base Health:** Player starts with `3` Hearts and Star Base starts with `3` Shields. Enemy tanks patrol and advance toward the Star Base; in Stage 2+ of Arcade Mission they fire slow telegraphed pellets (`190 px/s`) cancellable by player bullets (`420 px/s`). Losing all `3` Player Hearts OR all `3` Base Shields ends the run in a distinct **Defeat** modal (`completed: false`, `0` Stars, `playDefeat()`, never `sharp_shooter`).

- **REQ-3 (Strict Grade 3–5 CA CCSS Isolation & Procedural Curriculum Bank — `PLAT-2`):**
  - Provide selectable topic tracks on the start menu: `Mixed (All)` (default, alternating Number & Geometry waves), `Number & Factors`, and `Geometry & Angles`.
  - Enforce strict Grade 3, Grade 4, and Grade 5 isolation in `db/math-tanks-bank.js` (`window.ArcadeDB.MATH_TANKS_BANK`) using seeded `createRng(seed)` + `generateWave(grade, topic, seed, opts)` + `reconstruct(meta)` (`source: 'arcade-original'`) with zero duplication of `astro-math`, `fraction-dash`, `life-math`, `logic-patterns`, or `star-market`:
    - **Grade 3:** `3.OA.4` (unknown factor `? × 6 = 42`), `3.OA.5` (commutative/distributive properties), `3.OA.9` (even/odd, multiples of 2/5/10), `3.G.1` (quadrilaterals & polygon side classification).
    - **Grade 4:** `4.OA.4` (factors within 100, multiples, prime vs. composite), `4.OA.1` (multiplicative comparison), `4.MD.5` (acute/right/obtuse angles), `4.G.1` (lines/rays, `//` vs `⊥`), `4.G.2` (2D classification by angles/sides), `4.G.3` (line symmetry).
    - **Grade 5:** `5.OA.2` (verbal-to-numeric expressions), `5.NBT.2` (powers of 10), `5.MD.5` (mental `l × w × h` volume), `5.G.3` & `5.G.4` (2D figure hierarchy with tick-mark/right-angle glyphs).
  - Guarantee zero duplicate labels within a wave and programmatic `predicate(distractor) === false` unambiguity.
  - Extend `db/standards-catalog.json` (`3.OA.4`, `3.OA.5`, `4.OA.4`, `4.MD.5`, `4.G.2`, `4.G.3`, `5.G.3`, `5.G.4`) and `shared/skills.js` (add `math_geometry` as the 20th canonical **Skill Area** and register `math_tanks` across its covered Math skills).

- **REQ-4 (Chromebook Arena Feel & Badge Readability):**
  - Lock **Variant B (`Chromebook 15×11 Wide`)** layout and feel constants validated in `FEN-97`: `38×38px` tank hitbox, `14px` auto-corner-snap, `playerSpeed: 170 px/s`, `enemySpeed: 56/66/76 px/s` (G3/G4/G5), `bulletSpeed: 420 px/s` (`0.22s` cooldown), `enemyPelletSpeed: 190 px/s`.
  - Render overhead floating badges (`y - 26px`, clamped inside top edge): numeric/text badges hard-capped at `1–4` characters (`16px` bold tabular font in `48×24px` pill with `#0f172a` 2px stroke); Geometry badges rendered as crisp `28×28px` procedural Canvas vector glyphs inside a `40×40px` pill; HUD Mission Banner prompt `<= 44` chars.
  - Fit the full HUD, Mission Banner, `720×528` Canvas, and inline Coach Strip inside `1280×720` with zero page scrollbars.

- **REQ-5 (Game Modes, Boss Wave & Scoring Integrity — `PLAT-3`, `PLAT-7`):**
  - **Arcade Mission (Standard):** `4` stages × `3` waves = `12` waves (~2.5–3.5 min). Stage 4 ends with a 2-hit **Commander Tank** boss wave (prompt shifts between hit 1 & hit 2, triggers `playBossAlert()`, awards `boss_slayer`).
  - **Relaxed Patrol:** Same `4` stages / `12` waves, untimed, enemy tanks 25% slower with zero enemy fire, and wrong shots never cost Hearts; awards full **Stars** and **Farm Coins** on valid completion.
  - **Valid-Run Rules:** `attempts >= 4` and `completed === true` award 1–3 **Stars** (`<80%` = 1⭐, `80–94%` = 2⭐, `95%+` = 3⭐ + `sharp_shooter`), **Farm Coins** (`25/40/60 🪙` when `FARM-1` lands), Explorer Rank XP, and badge `math_tanks` (**Tank Commander**). Defeats still save partial `skillStats` & `missedLog`.

- **REQ-6 (Stage Maps, Tile Set & `PLAT-9` Sprites):**
  - Support 6 tile types (`EMPTY`, `BRICK` 2-hit destructible, `STEEL` indestructible, `WATER` blocks tanks / bullets fly over, `BUSH` tanks & bullets pass under / Answer Badges draw on top, `BASE`) across 4 handcrafted symmetrical stages (*Brick Courtyard*, *Twin Canals*, *Steel Bastion*, *Star Fortress*).
  - Ship 7 right-sized transparent RGBA `.png` sprites (`<= 450 KB` total, `<= 120 KB` each, zero emoji placeholders): `math-tanks-hero.png` (`256×256`), `math-tanks-player.png` (`128×128`), `math-tanks-enemy.png` (`128×128`), `math-tanks-boss.png` (`160×160`), `math-tanks-base.png` (`128×128`), `math-tanks-crate.png` (`128×128`), `math-tanks-tiles.png` (`256×64` 4-tile atlas).

- **REQ-7 (Unified Audio & Optional Voice Narration — `PLAT-4`):**
  - Reuse `assets/audio/bgm-castle.mp3` (Stages 1–3) and `assets/audio/bgm-boss.mp3` (Stage 4 Commander Tank) with `ChiptuneSequencer` fallback (`bpm: 136`, `drums: true`) — adding `0` bytes to `assets/audio/`.
  - Add 6 non-violent procedural Web Audio cues (`tank_fire`, `tank_brick`, `tank_steel`, `tank_ricochet`, `tank_pop`, `tank_powerup`) in `shared/audio.js`.
  - Provide an on-demand `🔊` read-aloud button on the Mission Banner and an opt-in HUD `Auto-Read` toggle (default **OFF** for high-QPM play) using `speakText()` with **Audio Ducking** and `stopSpeech()` teardown on wave clear, pause, restart, and exit.

- **REQ-8 (Adaptive Review, Hub Registration & `PLAT-5`/`PLAT-6` Parity):**
  - Support **Smart Review** (`?practice=missed` / `?practice=1` via `ArcadeShell.buildPacedQueue()`), **Weakness Focus** (`ArcadeProfile.getSkillWeights()`), **Fast Track** (`ArcadeProfile.isFastTrackActive()` + `#fast-track-hud-badge`), and uncredited end-screen **Practice Drill**.
  - Register `math_tanks` in `shared/profile.js` (`ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, Daily Quest Math/STEM pool, `BADGE_CATALOG`, `all_rounder` count `14 -> 15`), Hub card in `index.html` (`assets/math-tanks-hero.png`), `?grade=3|4|5` deep-link, and **Parent Report** label.
  - Wrap `games/math-tanks/game.js` in an IIFE wired to `ArcadeShell.create({ gameId: 'math_tanks', ... })` with `shared/ui.css` Hub buttons (`🏠 Hub`, 2× `🏠 Back to Arcade Hub`, `⏸️ Pause`, `MAIN MENU`, `Esc`/`P`), and clean `requestAnimationFrame`/timer/`stopSpeech()` teardown.

- **REQ-9 (Verification & Hygiene):**
  - Pass `node scripts/validate-db.js`, `node scripts/test-math-tanks.js`, and `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- Shared retro-arcade engine extraction across multiple classic games (deferred until this single pilot validates **Field-as-Answer** action ergonomics).
- Non-Math subjects (ELA, Science, History) inside **Math Tanks** v1.
- Real-time multiplayer co-op, custom map editor, or touch-only virtual D-pad overlays (Chromebook keyboard-first scope).
- Duplicating existing Math games (`astro-math`, `fraction-dash`, `life-math`, `logic-patterns`, `star-market`).
