# Requirements — Spark Dash (Sonic-Style Multi-Subject Speed Runner)

- **Slug:** `spark-dash`
- **Status:** `Done` *(Merged to `master` at `eea3d95`, verified via `FEN-188`)*
- **Tracking:** `TASKS.md` (`SPEED-1`) | Linear `FEN-126` *(Wayfinder Map)* / `FEN-142`

## Goal

Build **Spark Dash** (`games/spark-dash/`), an original IP-safe 2D side-scrolling Sonic-style full-platforming speed runner starring **Bolt the Cyber-Cheetah** vs. **Dr. Static** across 5 themed Grade 3–5 **Zones** (Math, ELA, Science, History, Mixed Track). Players run slopes, loops, springs, and spin-attack **Clankbots** between stacked answer forks using **Focus Cruise**-then-**Mach-Boost** pacing, strict `PLAT-2` grade isolation, and Chromebook 60fps `Rich`/`Performance` **Graphics Mode** budgets.

## Functional Requirements

- **REQ-1 (Full Sonic Platforming & Variant B Tiered Fork Zones — `PLAT-1`, `PLAT-5`, `PLAT-8`):**
  - Render a `1280×600` logical Canvas 2D viewport (CSS-scaled for Chromebook `1366×768` beneath the HUD with zero vertical scroll), reserving the top `96px` for the Fork Zone prompt banner (`<= 140` chars) and the remaining `504px` for `3` or `4` dynamically spaced one-way answer tiers (`~110px` spacing) with `[1]`–`[4]` badge pills, full-tier-band clickable hitboxes, and a vertical Decision Gate.
  - Between forks, support full Sonic-style platforming: jumping (`Space`/`W`/`↑`), spin-attacking **Clankbots** (*Rollerbot* ground patroller, *Buzzbot* hovering flyer), bouncing on Springs, riding rolling slopes (smooth `atan(dy/dx)` tilt, mild downhill speed boost, gentle uphill drag with zero backward stall), and clearing Speed-Pad-guaranteed `0 → 2π` parametric loop-de-loops.
  - Inside a Fork Zone, support manual jumping up one tier (`Space`/`W`/`↑`), one-way drop-through down one tier (`S`/`↓`), an optional ground-floor entry Launch Spring, and instant **Homing Dash** (`0.14s` eased arc snap) via `1–4` keys or clicking/tapping any answer tier band.
  - Reaching the Decision Gate auto-commits the player's current tier; pressing `Enter` triggers an optional early **Mach-Boost** lock-in.
  - Approaching a Fork Zone smoothly decelerates into **Focus Cruise** (fixed readable crawl speed across all Acts in Timed Dash; decelerating to a full hover before the gate in Relaxed mode). Committing the correct tier triggers a **Mach-Boost** speed burst, ring bonus, and seamless launch back into platforming.

- **REQ-2 (3-Act Zone Sprint, Dr. Static Boss Chase & Ring Economy — `PLAT-7`, `PLAT-8`):**
  - Structure each standard and **Smart Review** run as a 10-fork **3-Act Zone Sprint** (~2–2.5 min): **Act 1** (`3` forks, `1.0×` base cruise) -> **Act 2** (`4` forks, `1.15×` cruise, more slopes/loops & **Clankbots**) -> **Act 3 Boss Chase** (`3` forks, `1.30×` cruise). **Focus Cruise** speed remains constant regardless of Act.
  - In **Act 3 Boss Chase**, **Dr. Static** (`3 HP`) hovers ahead on the right edge and drops **Clankbots** between Boss Forks. Each correct **Mach-Boost** lands 1 spin-strike (recoil/hit-flash); `3` hits triggers defeat smoke & retreat (**Victory** + `boss_slayer`). A wrong Boss Fork enters Detour and splices an extra pursuit fork from the active Track's queue (recycling missed items if needed) until `3` hits land (Relaxed) or the Timed Dash clock expires (**Defeat**).
  - **Clankbot Collision & Ring Economy:** Airborne, spin-orb, **Mach-Boost**, or **Homing Dash** contact defeats **Clankbots** (`+100` score, bounce `vy = -340`, burst FX). Grounded non-spinning contact with `>= 1` ring loses `min(rings, 10)` as non-collectible visual Ring Scatter + `1.5s` invulnerability frames + brief speed dip; `0` rings causes a brief stumble only (never instant-death Game Over). Wrong fork tiers never scatter rings.
  - **Rings** increase **Score** (`+10` per earned ring, including both track pickups and **Mach-Boost** `+5` bursts), add an end-of-run **Ring Bonus** (`+20` per remaining ring on completed Zone runs and victories; `0` on Time's Up Defeat and Practice Drill), and activate a cosmetic **Golden Aura** at `25+` rings (canvas glow in `Rich` mode; crisp gold HUD pill border in both `Rich` and `Performance`); **Stars** and **Farm Coins** remain strictly accuracy-gated via `ArcadeProfile.recordSession()`.
  - **Wrong-Path Detour (`PLAT-8`):** Committing a wrong tier sends Bolt onto a slow-down Detour rail, resets Mach streak without scattering rings, and displays a readable explanation banner with the correct answer and conceptual explanation. In Timed Dash, the countdown clock pauses while the banner is shown (auto-resumes after `4.0s`, or immediately on `Space`/`Enter`/`Next`); in Relaxed mode, Detour slows to a gentle cruise/hover until dismissed.

- **REQ-3 (Timed Dash vs. Relaxed Mode & End-Screen Integrity — `PLAT-3`, `PLAT-7`, `PLAT-8`):**
  - Provide **Timed Dash** (`150s` / `2:30` default countdown, paused during `4.0s` Detour banners) and a start-screen toggle for **Relaxed (No Timer)**.
  - **Victory (both modes):** Defeating **Dr. Static** renders a Victory banner + fanfare and calls `ArcadeProfile.recordSession({ completed: true, bossDefeated: true, ... })`, awarding full **Stars** and **Farm Coins**.
  - **Time's Up / Defeat (Timed Dash clock hits `0:00`):** Renders a distinct `TIME'S UP — Dr. Static Escaped!` banner + defeat stinger, calls `ArcadeProfile.recordSession({ completed: false, bossDefeated: false, ... })` (`0` Stars, `0` Farm Coins, no `sharp_shooter`), preserves `missedItems` + `skillBreakdown`, and offers **Practice Drill** + **Retry**.
  - End screen displays accuracy, rings, max **Mach-Boost** streak, **Stars**/**Farm Coins**, missed-item pills with answers/explanations (`PLAT-8`), and an optional uncredited **Practice Drill** (`isPracticeDrill: true`, fast flat-track Fork-only sprint with no timer and no **Clankbots**) whenever `missedItems.length > 0`.

- **REQ-4 (Multi-Subject Curriculum Adapter & Strict Grade 3–5 Isolation — `PLAT-2`):**
  - Implement a pure, zero-DOM game-local adapter at `games/spark-dash/curriculum-adapter.js` normalizing prompts to `{ id, key, subject, grade, skillId, standard, prompt, choices, answerIndex, explain, sourceBank, meta }`.
  - Enforce strict Grade 3 / 4 / 5 isolation across all 5 **Zones**:
    - **Math (*Emerald Circuit Zone*):** `MATH_TANKS_BANK` (filtered strictly to `!t.glyph && correctCount === 1`) + `fractionBank` (`equiv` / `compare`) + lightweight procedural arithmetic (`add/sub/mul/div`, order of operations). Exclude `starMarket` and `logic`.
    - **ELA (*Cloudspire Library Zone*):** `wordQuestBank` + `expandWordQuestTemplates` + `elaWords` definition-to-word quiz. Exclude `dinoSentences` and `reading-bank`.
    - **Science (*Volt Canyon Zone*):** `scienceBank` + `expandScienceTemplates`. Exclude `FOSSIL_MINER_BANK`.
    - **History (*Sunstone Ruins Zone*):** `historyBank` + `expandHistoryTemplates` + `usStatesBank` / `expandUsStatesTemplates`.
    - **Mixed Track (*Starlight Speedway Zone*):** Fork-by-fork weighted interleaving across all 4 subjects via `ArcadeShell.buildPacedQueue()` avoiding back-to-back identical subjects unless **Weakness Focus** or **Smart Review** overrides, with a compact subject pill (`MATH` / `ELA` / `SCI` / `HIST`) on the Fork banner.
  - Apply strict readability filters: exclude items with any choice `> 28` chars (never truncate with `...`) or prompt `> 140` chars, and render `3` or `4` tiers dynamically to match each item's natural choices.

- **REQ-5 (Progression, Adaptive Review & Star Shop — `PLAT-3`):**
  - Reuse the 20 existing canonical **Skill Areas** in `shared/skills.js` (register `spark_dash` in covered skills; no 21st skill). Emit `skillBreakdown`, `standardBreakdown`, and `scheduleUpdates` (`Mastery Schedule`) on every answered fork.
  - Register `spark_dash` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, and `DAILY_QUEST_POOLS` in `shared/profile.js`.
  - Store runner-local **Missed Items** (`gameId: 'spark_dash'`) with `meta` (`subject`, `bank`, `grade`, `seed`/item key) so **Smart Review** (`?practice=missed`) and **Practice Drill** deterministically reconstruct exact prompts across any subject.
  - Support **Weakness Focus** via `ArcadeProfile.getSkillWeights()` (65% weak cap / 35% floor) and per-**Skill Area** **Fast Track** via `ArcadeShell.isSkillFastTracked(skillId, grade)` (plus Grade 6+ bank on Grade 5 when entitled via `ArcadeShell.shouldLoadGrade6Bank`).
  - Add completion badge `spark_dash` (`⚡ Spark Sprinter` — "Complete a Spark Dash Zone run"), reuse `boss_slayer` and `sharp_shooter`, and add 2 Star Shop cosmetics (`spark_dash` category): `Electric Neon Trail` (`6 ⭐`) and `Hyper Starlight Aura` (`18 ⭐`), honoring `Performance` **Graphics Mode**.

- **REQ-6 (`PLAT-9` Asset Manifest, 5 Zones & `Rich`/`Performance` Graphics Mode — `PLAT-9`, `PLAT-10`):**
  - Store all **Spark Dash** visual assets under `assets/spark-dash/`:
    - **11 transparent RGBA `.png` sprites** (`128–384px`, `<= 120 KB` each, no opaque fills or artificial borders): 8 **Bolt the Cyber-Cheetah** (`bolt-hero.png` `384×384`, `bolt-run-1.png` / `bolt-run-2.png` / `bolt-run-3.png` `256×256`, `bolt-spin-orb.png` `192×192`, `bolt-mach-boost.png` `256×256`, `bolt-hurt.png` `256×256`, `bolt-victory.png` `256×256`), 2 **Clankbots** (`clankbot-roller.png`, `clankbot-buzz.png` `192×192`), and **Dr. Static** (`dr-static-pod.png` `320×320`).
    - **5 compressed opaque `1280×720` `.jpg` Zone backdrops** (`< 250 KB` each, `< 1.25 MB` combined): `zone-emerald-circuit.jpg`, `zone-cloudspire-library.jpg`, `zone-volt-canyon.jpg`, `zone-sunstone-ruins.jpg`, `zone-starlight-speedway.jpg`.
    - Render rings, springs, speed pads, loop-de-loops, Detour rails, checkpoints, goal signpost, and Star Shop trails procedurally in Canvas 2D.
  - Listen live to `ArcadeFX.onModeChange()` without restarting the run:
    - **`Rich` Mode (DPR `<= 1.5`):** 3-layer parallax (mirrored `.jpg` backdrop at `0.15×`, procedural midground silhouettes at `0.45×`, foreground track at `1.0×`), **Mach-Boost** speed-lines, 4-ghost afterimage trail, Star Shop trail + 25-ring Golden Aura, and `<= 48` in-canvas world particles (HUD bursts/floats delegated to `shared/fx.js`).
    - **`Performance` Mode (DPR `1.0`, auto-default under `prefers-reduced-motion: reduce`):** skip `.jpg` backdrop draw call and render each Zone's flat sky gradient + 1 foreground ground layer (parallax disabled), no speed-lines/afterimages/ambient FX, and `<= 12` in-canvas particles (essential Ring Scatter & Clankbot pop only).

- **REQ-7 (Unified Audio, Deduplication & Voice Narration — `PLAT-4`):**
  - Deduplicate `assets/audio/` by removing byte-identical `bgm-detective.mp3` (repoint `games/story-detective/game.js` to `bgm-plane.mp3`) and `bgm-us-states.mp3` (repoint `games/us-states/game.js` to `bgm-fraction.mp3`), updating `assets/audio/credits.json` to free `622.9 KB`.
  - Add 1 new commercial-safe CC0 / CC BY 4.0 upbeat loop `assets/audio/bgm-spark-dash.mp3` (`<= 350 KB`, total audio `<= 5.0 MB`) for Acts 1–2 with procedural `ChiptuneSequencer` fallback; reuse `bgm-boss.mp3` for Act 3 Boss Chase.
  - Add bespoke zero-latency procedural Web Audio SFX in `shared/audio.js` (ring chime, spring boing, spin-rev, **Homing Dash** whoosh, **Mach-Boost** sonic boom, Ring Scatter jingle).
  - Provide on-demand `🔊` HUD button (and `R` key) for **Voice Narration** with **Audio Ducking** (BGM ducked to `25%`), plus an optional HUD **Auto-Read** toggle (default **OFF** for Math/Science/History/Mixed; auto-reads ELA vocabulary/audio prompts during **Focus Cruise** unless muted or toggled off). Call `stopSpeech()` immediately on tier commit, pause, restart, or exit.

- **REQ-8 (Hub Card Integration, `ArcadeShell` Parity & Verification — `PLAT-5`, `PLAT-6`):**
  - Register **Spark Dash** first in `#games-grid` (`index.html`) with `data-stage="speed"` emerald-cyan gradient preview, `assets/spark-dash/bolt-hero.png`, tags `Grade 3–5`, `All Subjects`, `Speed Runner`, stats pill `TOP SCORE: 0 PTS`, CTA `RUN ZONES →`, and `data-base-href="games/spark-dash/index.html"` (`?grade=3|4|5`).
  - Update `applyHubFilters()` in `index.html` to split `card.dataset.subject` on `,` (`subjects.includes(activeSubject)`) and set `data-subject="ela,math,stem"` so **Spark Dash** appears under All, ELA, Math, and Science & History tabs. Keep `games/spark-dash/index.html` on the dark-canvas arcade HUD (`shared/ui.css`, no `data-theme="daylight"`).
  - Own RAF, timers, `Esc` pause/resume, `1–4`/`Enter` shortcuts, `?grade=` sync, and teardown through a single `ArcadeShell.create({ gameId: 'spark_dash', ... })` instance.
  - Pass `node scripts/test-spark-dash.js`, `node scripts/validate-db.js`, and `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- Sega / Sonic trademarked characters, names, music, or assets (original IP-safe homage only).
- Student or teacher level/track editor (deferred past v1).
- Online multiplayer or live ghost-racing leaderboards (deferred past v1; offline-first `PLAT-1`).
- Authoring a brand-new 300+ item standalone curriculum bank from scratch (v1 adapts existing Grade 3–5 **Curriculum Banks**).

## Open Questions

- None (all 6 design decisions resolved and locked in Wayfinder `FEN-126`: `FEN-127`, `FEN-128`, `FEN-129`, `FEN-130`, `FEN-131`, `FEN-132`).
