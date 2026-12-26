# Changelog

All notable releases and completed milestones for **LAUSD Grade 3+ Educational Arcade** are archived here. Active and upcoming work lives in [GitHub Issues](https://github.com/chenxu1988/brainspark-arcade/issues).

---

## Unreleased

- **`#47` — Arcade Farm Top HUD & Keeper Nia Chrome Polish:**
  - Removed the redundant `🌾 Farm Yard →` chip from **Keeper Nia**'s `needsSupply` dialogue in `games/arcade-farm/npc-ui.js` (keeping the permanent top-left `← Back to Farm Yard` button and Nia's `🛒 Farm Shop →` chip).
  - Hid `#npc-emote-badge` on resting `neutral` expressions so the emote badge only renders and pops on active expressions (`happy`, `excited`, `thinking`).
  - Extended `ArcadeFX.bindToggle` in `shared/fx.js` with optional `richLabel` / `perfLabel` labels and updated `#graphics-toggle` in Arcade Farm to display `✨ FX` (Rich) / `⚡ Low` (Performance).
  - Aligned `#hud-xp-label` cleanly inline with the XP bar track and adjacent `.farm-hud` pills in `games/arcade-farm/style.css`.
- **`#49` — Arcade Farm Order Board Visual & Legacy Polish Follow-ups:**
  - Deduplicated fallback neighbor assignment across the 4 order slots in `shared/profile.js` (`normalizeFarm` + `resolveOrderCustomerId`) so legacy saved orders without `customerId` never collide on the same neighbor (including against explicitly assigned slots).
  - Centered the Order Board wooden sign plaque header (`.room-view[data-room-archetype="orders"] .room-header`) on the top corkboard beam and widened/balanced `.room-orders-grid` (`min(100%, 900px)`) across the corkboard interior while keeping clear of **Keeper Nia**.
  - Aligned the Daily Special header pill in `games/arcade-farm/views.js` with on-board state so midnight rollovers with only regular orders pinned display `★ Daily Special: Next Order` instead of `★ Daily Special: Active`.
- **`#48` — Arcade Farm Order Board UI/UX Overhaul:**
  - Removed the opaque `.room-stage-orders` inner box so order cards pin directly onto the `room-order-board.jpg` corkboard in a balanced 2×2 grid shifted left of **Keeper Nia**, with subtle pinned `Unlocks Lv 4` and `Unlocks Lv 8` placeholder notes for locked slots.
  - Replaced the beam-clipping dark banner on the Order Board with a compact wooden sign plaque header (`← Back to Farm Yard` left, `★ Daily Special: Active` / `★ Daily Special: Done ✓` pill right).
  - Persisted `customerId` on orders in `shared/profile.js` (with deterministic fallback for legacy saved orders) and added 1-line neighbor flavor requests in `db/farm-npcs.js` for **Sunny Rosa**, **Ranger Leo**, **Miller Gus**, and **Chef Mei** (replacing `Order #1..#3` with mini portrait, name, and flavor).
  - Improved readiness clarity and WCAG contrast: muted gray `Need Items` vs high-contrast green `Deliver Order` (`#15803d`/`#166534`), amber/red short counts (`0/2`) vs green met pills with checkmark (`2/2 ✓`), tighter card spacing, and `Skip (15m)` discard labeling.
- **`#45` (`PLAT-9`) — Zero-Quota Emoji Sprite & Overlay Replacements:**
  - Replaced 22 emoji sprites/overlays across 7 games with reused transparent `.png` assets and crisp inline SVG/canvas vectors: **Fraction Pizza Dash** (6 transparent cameo customers + 2 SVG pizza toppings), **Dinosaur Typing Adventure** (L2–L4 Farm sprites + L5 SVG Golden Trophy), **Arcade Farm** (`fx-water-drop.png` watered plot cue + canvas vector hammer build cue), and Star Shop cosmetic crests in **Word Quest**, **Science Explorer**, **Castle Siege** (plus wired prestige `castle_sovereign` Sovereign Keep Banner), and **Life Math**.
  - Documented the explicit UI-chrome keep-as-emoji boundary (Category C) under `PLAT-9` in `requirements.md`.
- **`#4` (`AUDIT-4`) — Standards Catalog Expansion for G3–5 CA NGSS & G5 Fraction Comparison:**
  - Expanded `db/standards-catalog.json` (synced to `db/standards-catalog.js` and `shared/skills.js`) with missing CA NGSS codes (`3-PS2-4`, `4-PS3-1`, `4-PS3-3`, `4-PS4-3`, `4-ESS2-2`, `4-ESS3-2`, `5-PS1-3`, `5-ESS2-2`) and cross-grade `grades` bands on 3–5 anchor standards (`4.NF.2`, `4-PS3-2`, `4-PS3-4`, `5-PS1-1`, `5-PS1-2`, `5-ESS1-1`, `5-ESS1-2`, `5-ESS2-1`).
  - Re-tagged 122 affected items in `db/science-bank.js` (G3 `solar`/`matter`, G4 `solar`/`watercycle`/`matter`, G5 `circuits`, G5 `Freshwater`) and G5 improper fraction comparison (`5/4 > 7/6` -> `4.NF.2`) in `db/fraction-bank.js` to replace coarse fallback mappings.
- **`#3` (`AUDIT-10`) — Hub Badges Row Collapse & Static Placeholder Alignment:**
  - Collapsed the Hub badges panel (`#hub-badges-panel`) by default to earned badges (or a compact empty hint) with a `View all 23 ▾` / `Show less ▴` toggle so **Daily Quests** stays above the fold on desktop (`1460×900`) and mobile (`390px`) viewports.
  - Aligned static HTML placeholder counts in `index.html` with runtime catalogs (`0/23` badges, `0/36` stickers, `0/48` mastery medals, `20` skill areas).
- **`#34` — Arcade Farm Open-Floor Living Habitat, Ranch Tools & Unified Room Host UI/UX Overhaul (ADR `0016`):**
  - Replaced the framed `.room-stage-frame` workbench box on unlocked livestock **Animal Pen** **Room Views** (**Chicken Coop**, **Cow Barn**, **Golden Duck Pond**) with an unframed open-floor **Living Habitat** over lightened `.room-scrim` artwork, per-species perspective trapezoid roam bounds, `Y`-depth sprite scaling (`0.84x–1.08x`), `Y`-sorted `z-index`, right-edge **Room Host** clearance, and a translucent `0`-animal welcome prompt.
  - Split livestock collection declaratively via `collectMode`: birds (`ground_drop`) spawn collectible quality-tinted eggs on the painted floor/shore (`click` or `drag-sweep` pickup), while harvest-on-body mammals (`tool`: **Cow Barn**) dock a free in-room **`🪣 Milk Pail`** **Ranch Tool** toggle with cursor follower plus an accessible popover button, backed by an uncollected `readyQuality` overwrite guard in `feedAnimal()` and `hireRanchLeoShift()`.
  - Anchored `.habitat-popover` beside the selected animal with horizontal visual feed pills (`0`-stock filler crops hidden, `0`-stock Milled/Favorite feeds hinted, `2`-tap `(Rare)` exotic crop confirm), single non-punitive overhead cues (`🪣`, `🌾`, `zzz`), explicit stage + `🌾`/`💧`/`💖` roster pips, and restored header `ℹ️ Science Note` + `🔊` read-aloud trigger.
  - Unified **Room Host** UX: docked **Ranger Leo**'s **Ranch Chore Shift** trigger inside his **Room Host** card, scaled `.npc-host-col` responsively (`clamp(272px, 21vw, 350px)`), fixed `detectRoomState()` for `pen.list` ready products and open-choice **Storage Barn** feed with `1`-click `needsSupply` destination chips, added high-contrast `thinking` emote styling, and guarded `{player}` self-name address.
- **`#29` — Arcade Farm Daily Livestock Care, Growth Stages, Animal Bond & Product Quality (`specs/farm-livestock-care/`, ADR `0014`):**
  - Added individual named livestock records (max 3/pen) for **Chicken Coop**, **Cow Barn**, and **Golden Duck Pond** while keeping **Bee Apiary** on its slower nectar-fed hive cycle. Legacy saved animals migrate cleanly as adults with `0` Animal Bond.
  - Added baby-to-adult growth stages (Chick `2`, Calf `4`, Duckling `3` fed days) using scaled-down existing sprites in v1 (dedicated sprites tracked in `#30`), daily `Feed` (`1` Farm Energy), `Water` (`0`), and `Pet` (`0`) chores resetting at local midnight with zero decay/sickness.
  - Added raw forage (`hay` in **Farm Shop**) and crop harvest byproducts (**Wheat Straw** from Wheat, **Corn Stover** from Corn) with a **Farm Almanac** California dairy science fact, plus **Feed Mill** bonuses (`+8` bond, `-25%` timer).
  - Added `0–5` heart **Animal Bond** (`0–100` pts) mapping to split **Storage Barn** **Product Quality** items (`Normal`, `Silver +25%`, `Gold +50%`), **Workshop** lowest-quality-first auto-pick, **Order Board** tier value bonus, and hireable **Ranger Leo** daily **Ranch Chore Shift** (`25 🪙/day`, permanently waived by `80 ⭐` **Ranch Bell**).
- **`SPEED-1` (`FEN-167` / `FEN-171` / `FEN-188`) — Spark Dash Multi-Subject Speed Runner (`specs/spark-dash/`):**
  - Added `games/spark-dash/` (`curriculum-adapter.js`, `engine.js`, `game.js`, `index.html`, `style.css`), an IP-safe 2D side-scrolling Canvas speed runner (`1280×600`) starring Bolt vs. Dr. Static and Clankbots across 5 Zones (`math` Emerald Circuit, `ela` Cloudspire Library, `science` Volt Canyon, `history` Sunstone Ruins, `mixed` Starlight Speedway).
  - Implemented strict Grade 3–5 isolation, Variant B tiered Fork Zones with `1–4`/click Homing Dash, Focus Cruise-to-Mach-Boost pacing, slopes/springs/loops, 3-Act 10-fork sprints + 3-HP Boss Chase, Timed Dash (`150s` with Detour clock pause) vs. Relaxed mode, `PLAT-8` Detour banner, Smart Review (`?practice=missed`), Practice Drill, Weakness Focus, Fast Track, and live `Rich`/`Performance` Graphics Mode toggle.
  - Added `assets/spark-dash/` (11 transparent RGBA PNG sprites + 5 Zone JPG backdrops), deduplicated `assets/audio/bgm-detective.mp3` & `assets/audio/bgm-us-states.mp3`, added Spark Dash procedural SFX in `shared/audio.js`, registered `spark_dash` in `shared/profile.js` & `shared/skills.js` (with `Spark Sprinter` badge and 2 Star Shop trails), and added the flagship Hub card in `index.html`.
  - Added `scripts/test-spark-dash.js` (46 unit tests) and verified HTTP + `file://` browser smoke checks at `1280×720` and `1366×768`.
- **`CURRIC-1` (`FEN-48`) — Standards Alignment, Provenance & Offline OER Ingestion (`specs/standards-oer-ingestion/`):** Added `db/standards-catalog.json`, `db/sources.json`, Hub attribution modal, `scripts/validate-db.js` checks, offline ingestion scripts, and Parent Report Standards Mastery.
- **`CURRIC-2` (`FEN-48`) — Year-Long Practice Longevity (`specs/year-long-longevity/`):** Expanded template-driven generation into ELA, Science, and History, tagged procedural math generators with `standard` codes, and added Leitner-style `Mastery Schedule` in `shared/profile.js`.
- **`RETENT-1` (`FEN-48`) — v2.0 Retention & Meta-Loop (`specs/retention-meta-loop/`):** Added 1-click Daily Mission, Interactive Sticker Board / Trophy Room on Hub, and balanced 180-day Star Economy.
- **`ARCH-6` — Tier 2 Pre-Generated Neural Voice Clips (`specs/neural-voice-clips/`):** Generated offline Kokoro-82M voice clips (909 ELA words, 2.82 MB) with `shared/audio.js` clip-first -> Web Speech fallback.
- **`TRIAGE-13` — Spelling Bee (`specs/spelling-bee/`):** Audio-recall spelling game with neural clips + TTS fallback, hints, letter-by-letter diff feedback, and `missedLog` integration.
- **`ARCH-4` — Online Hosting & Paid Access (`specs/online-hosting-paid-access/`):** Static deploy, lightweight auth/cloud profile sync adapter (`shared/profile.js`), and optional auth-gated `ArcadeDB` content API.
- **`PERF-2` / `PERF-2B` / `PERF-2C` — Parent Portal Expansion & Refactors (`specs/parent-portal-expansion/`):** Parent PIN, Teacher multi-student dashboard, CSV/PDF export & weekly digest worker, Grade 6+ pilot loader in `shared/game-shell.js`, `shared/parent-portal.js` extraction, and shared analytics/CSV helpers.
- **`SCI-1` — Fossil Miner (`specs/fossil-miner/`):** Gold Miner-style CA NGSS Science game across Grades 3–5 with Field-as-Answer Dig Missions, Mystery Bag quizzes, 5-stage Expedition, Gear Shop, and Timed/Relaxed modes.
- **`FARM-1`..`FARM-11` (`FEN-87`, `FEN-134`, `FEN-120`, `FEN-143`, `FEN-152`) — Arcade Farm Suite (`specs/arcade-farm/`, `specs/farm-energy/`, `specs/farm-plot-events/`):** Persistent reward sanctuary with 2.5D Farm Yard, Room Views, Storage Barn, Order Board, Farm Shop, Hand Tools & soil lifecycle, painterly raised beds/landmarks/cursor, daily Farm Energy & Lunchbox fullness limit, and active-play Plot Events.
- **`MATH-1` / `MATH-2` (`FEN-93`, `FEN-113`, `FEN-121`, `FEN-137`) — Math Tanks & Loop B Redesign (`specs/math-tanks/`):** Battle City-inspired Grade 3–5 math tank arena with 4 stages × 2 waves, drive-through Armory Blast Doors, 2-phase Commander Tank boss, and Practice Drill.
- **`FX-1` — Visual Effects Layer, Graphics Mode & Pilots (`specs/visual-fx-polish/`):** Added `shared/fx.js`, `Rich` / `Performance` Graphics Mode toggle, `prefers-reduced-motion` guard, and pilots on Arcade Farm, Spelling Bee, and Fraction Dash.
- **`DIAG-1` — Diagnostic Log Pipeline & Bug Snapshot (`specs/diagnostic-logs/`):** Zero-PII `POST /api/diagnostics` Cloudflare Pages Function, D1 migration (`migrations/0003_diagnostics.sql`), `shared/diagnostics.js`, "Report Bug" snapshot, `scripts/fetch-logs.js`, and `privacy.html` update.
- **2026-12-23 Game Review Audit Fixes (`AUDIT-1` `FEN-193`, `AUDIT-2` `FEN-194`, `AUDIT-3` `FEN-195`, `AUDIT-5` `FEN-197`, `AUDIT-6` `FEN-198`, `AUDIT-8` `FEN-200`, `AUDIT-9` `FEN-202`):** Refactored `plane-game` timers/telemetry + added `scripts/test-plane-game.js`; added Leitner `scheduleUpdates` to 6 games; fixed 48 distractor length-skew lint warnings; compressed 5 oversized `.jpg` backgrounds (`~3.12 MiB` saved); migrated `dino-game`/`astro-math`/`star-market` timers to `ArcadeShell`; extracted `index.html` inline script into `shared/hub.js` and fixed malformed script tag regression (`58baa2d`).

---

## v1.5.0 — New Games, Hybrid Audio, Daylight Hub & Student Performance

- **`PERF-3` — Fast Track Scoping & Helper Consolidation:**
  - Consolidated duplicated `isSkillFastTracked()` and `updateFastTrackHud()` helpers into `shared/game-shell.js` (`ArcadeShell`) across all 12 games and added unit coverage in `scripts/test-shell.js`.
  - Scoped Grade 5 `fastTrackG5Tier` per-skill in `games/star-market/game.js` and `games/life-math/game.js` so non-qualifying skills keep normal badges, timers, and retry rules.
- **`PERF-1` (`FEN-70`) — Student Performance Tracking, Parent Report & Adaptive Focus (`specs/student-performance/`):**
  - Tracked per-student **Skill Area** strengths, weaknesses, and **Performance Trends** (`improving` / `steady` / `declining`) in `shared/profile.js` across all 12 games.
  - Upgraded **Parent Report** with analytics plus per-student **Weakness Focus** and **Fast Track** toggles (cross-grade G3->G4 / G4->G5 routing and G5 in-grade challenge tier).
- **`UI-2` — BrainSpark Arcade Hub Rebrand & Daylight Theme (`specs/hub-rebrand/`):**
  - Replaced legacy "Neon Typing Arcade" title and copy in `index.html`, `README.md`, and `shared/ui.css`.
  - Added scoped `data-theme="daylight"` Bright Daylight Adventure styling in `shared/ui.css` (applied to `index.html` and `privacy.html` so dark-canvas games keep readable contrast), subject-tinted mini-stage card preview windows, pure CSS/SVG animated floating backdrop with `prefers-reduced-motion: reduce` fallback, and 1 bundled OFL local `.woff2` rounded display font in `assets/fonts/` (ADR `0005`).
- **`UI-1` — Unified Back-to-Hub Button Parity:**
  - Standardized all 9 games onto shared `shared/ui.css` `.arcade-btn secondary` button styling with canonical labels (`🏠 Hub` in HUD, `🏠 Back to Arcade Hub` on start menus and end modals, replacing `dino-game` inline `.hint` link and `logic-patterns` `←` arrow drift) and enforced parity in `scripts/check-all.js`.
- **`ARCH-5` — Legacy Game Cleanup & Smart Review Deduplication:**
  - Migrated remaining legacy games onto shipped `shared/game-shell.js`, IIFE-wrapped remaining legacy games (removing `legacyNonIifeAllowlist`), extracted shared `#practice-missed-banner` helper into `shared/game-shell.js`, and consolidated repeated `type` dispatch / legacy-key lookup in `fraction_dash` and `life_math`.
- **`AUDIO-1` — Hybrid Audio Upgrade (`specs/hybrid-audio-upgrade/`):**
  - Added 11 loudness-normalized CC0/CC BY 4.0 `.mp3` **Background Music** loops (Hub + 9 games + 1 shared Boss track, ≤5 MB in `assets/audio/`, provenance in `assets/audio/credits.json`) played via `file://`-safe `HTMLAudioElement` with `armAutoStart()`, JS **Audio Ducking**, and `ChiptuneSequencer` fallback.
  - Upgraded `shared/audio.js` procedural **Sound Effects** (noise buffers, filters, harmonic layers, pitch variation, `playVictory`/`playDefeat`/`playStreak`/`playBossAlert`) and migrated `plane-game` legacy oscillator SFX (ADR `0003`).
- **`MATH-1` — Star Market (`specs/star-market/`):**
  - Added `games/star-market/` and `db/star-market-bank.js`: Grade 3–5 procedural Place Value, Decimals, and Two-Step Word Problems with interactive place-value / bar-model visuals, hybrid `1–4` + numeric keypad input, Chill/Timed 10-order shifts, and **Smart Review** / **Practice Drill** integration.
- **`GEO-1` (`FEN-55`) — US 50 States & Capitals (Cross-Country Passport) (`specs/us-states/`):**
  - Added Grade 3–5 strict `CA HSS 3.1/4.1/5.9` progression, CC0 inline SVG US map with East Coast zoom-in + full-map return, AI-generated transparent Passport/stamp/mascot sprites, Identify -> Locate -> Typed Recall ladder, and 50-State Grand Tour exam.
- **`TRIAGE-11` (`FEN-17`) — Story Detective (Reading Comprehension) (`specs/reading-comprehension/`):**
  - Added 36 calibrated Grade 3–5 passages, 108 questions, hybrid MCQ + Select-and-Confirm **Text Evidence** highlighting, on-demand **Voice Narration**, and question-level **Missed Items** & **Smart Review** (ADR `0004`).

---

## v1.4.0 — Onboarding, Mastery Ranks & Gameplay Juice

- **`T7.7` (Onboarding Strips & Per-Grade Mastery Ranks — `specs/onboarding-mastery-juice/`):**
  - Added reusable `.onboarding-strip` and `<kbd class="key-badge">` tokens in `shared/ui.css` and a tailored 1-line Goal + key-controls strip to all 8 start screens (`plane-game`, `dino-game`, `astro-math`, `word-quest`, `fraction-dash`, `science-explorer`, `life-math`, `castle-siege`).
  - Extended `shared/profile.js` with per-grade Mastery Ranks (`Bronze` >= 70%, `Silver` >= 85%, `Gold` >= 95%, monotonic upgrade, gated on `completed && attempts > 0`), wired `grade` reporting from all 8 games, and rendered `G3 / G4 / G5` medal chips (`🥉`/`🥈`/`🥇`) on every Hub card and in the Parent/Teacher Report modal (`index.html`).
- **`T7.12` (Gameplay & Audio Polish — `specs/onboarding-mastery-juice/`):**
  - **Word Quest:** Made Relics spendable via **🔮 50/50 Hint (1 Relic)** and **🛡️ Bridge Shield (1 Relic)** with clean state reset on restart/exit.
  - **Science Explorer:** Added a persistent per-player **📘 Discovery Journal** modal (`ArcadeProfile.getGameData('science_explorer')`) and non-spoiling sub-concept focus pills on SVG diagrams.
  - **Dinosaur Adventure:** Added a live `🔥 Streak` counter with `10!`/`25!`/`50!` milestone toast juice + dino bounce, and enabled Shift/punctuation key hints across Grades 3–5.
  - **Shared Audio (`shared/audio.js`):** Routed `ChiptuneSequencer` through a master `GainNode` to duck BGM to 25% during Web Speech TTS (auto-restored on end/error/`stopSpeech()`) and persisted audio toggle preferences via `ArcadeProfile` across all 8 games.

---

## v1.3.0 — Grade 4–5 Depth & Pedagogy Review Loop

- **`T7.6b` (Science Explorer Grade 4–5 Expansion):** Expanded `db/science-bank.js` Grade 4 (100 items, 20/topic) and Grade 5 (100 items, 20/topic) pools with verified `interactive: true` SVG hotspots (350 total items across Grades 3–5).
- **`T7.9b` (ELA Grade 4–5 A–Z Completion & Definitions):** Completed `db/ela-words.js` Grade 4 (`282` words, full A–Z) and Grade 5 (`258` words, full A–Z) with zero cross-grade overlaps and 100% 1-line definitions across all 799 Grade 3–5 words.
- **`T7.10b` (Word Quest, Castle Siege & Dino Grade 4–5 Expansion):** Expanded `db/word-quest-bank.js` (280 total: 80 G4, 80 G5), `db/history-bank.js` (240 total: 60 G4, 60 G5), and `db/dino-sentences.js` (300 unique sentences: 100 G3, 100 G4, 100 G5).
- **`T7.11` (Pedagogy & Review Loop — `specs/pedagogy-review-loop/`):**
  - Added self-paced wrong-answer explanation hold (`Next → [Space]` button / `Space` / `Enter` + 5s pause-safe fallback) in `word-quest`, `science-explorer`, `life-math`, and `fraction-dash` (`shared/ui.css` `.next-explain-btn`).
  - Upgraded Game Over missed-item pills across all 8 games to display `term — answer/definition`.
  - Extended `shared/profile.js` with rich backward-compatible `missedLog` entries, `getMissedItems(gameId)`, `clearMissedItem(gameId, keyOrItem)`, and `getPracticeParam()`.
  - Wired `?practice=missed` priority queues and clear-on-mastery into `plane-game`, `word-quest`, `science-explorer`, and `castle-siege`, plus added a Hub **🎯 Practice Missed Items** launcher banner and Parent Report Practice buttons in `index.html`.

---

## v1.2.0 — Grade 3 Content Depth & Procedural Fractions

- **`T7.5` (Procedural Fraction Generator & Kitchen Rush):** Upgraded `games/fraction-dash/game.js`, `games/fraction-dash/index.html`, and `db/fraction-bank.js` to procedural fraction generation across Grades 3–5 with distinct Grade 3 (`2,3,4,6,8`), Grade 4 (`+ 5,10,12`), and Grade 5 (`+ improper/mixed numbers & simplification`) rules, multi-pizza SVG rendering for improper fractions, optional 90s Kitchen Rush endless mode, and `gradeConfig` validation in `scripts/validate-db.js`.
- **`T7.6a` (Science Explorer Grade 3 Expansion):** Expanded `db/science-bank.js` Grade 3 pool from 20 to **150** items (30 per topic across Solar System, Food Chains, Water Cycle, States of Matter, and Circuits; 186 total), including 27 `interactive: true` SVG hotspot questions.
- **`T7.10a` (Word Quest & Castle Siege Grade 3 Expansion):** Expanded `db/word-quest-bank.js` Grade 3 pool from 37 to **120** items (30 per mode across Context Clues, Synonyms/Antonyms, Parts of Speech, and Prefixes/Suffixes; 192 total) and `db/history-bank.js` Grade 3 pool from 25 to **120** items (40 per topic across Geography, Civics, and History; 170 total).
- **`T7.16` (Dino Grade 3 Sentences & ELA Definitions):** Expanded `db/dino-sentences.js` Grade 3 pool from 50 to **100** unique progressive sentences (20 per biome across all 5 biomes) and added 1-line kid-friendly definitions for all 259 Grade 3 words in `db/ela-words.js` (`T7.9a`). Added 4-unique-choices enforcement to `scripts/validate-db.js`.

---

## v1.1.0 — Visual & Asset Polish

- **`T7.13` (Transparent Sprite Upgrade & Border Cleanup):** Replaced all 8 opaque `.jpg` sprites (`castle-knight` [regenerated crisp high-res], `castle-player`, `castle-enemy`, `castle-raider`, `astro-boss`, `astro-meteor`, `quest-explorer`, `science-rover`) with right-sized 32-bit transparent `.png` cutouts (`~256px`); removed artificial CSS/inline borders and circular/box frames in `games/castle-siege/style.css`, `games/astro-math/{index.html,game.js}`, `games/word-quest/game.js`, and `games/science-explorer/index.html`, and switched all Hub previews in `index.html` to transparent PNGs.
- **`T7.14` (Placeholder & Hub Icon Polish):** Generated dedicated transparent `.png` hero sprites for `fraction-dash` (`assets/pizza-hero.png`) and `life-math` (`assets/life-hero.png`) Hub cards (replacing recycled full-room backgrounds) and replaced remaining in-game emoji placeholders with transparent PNG sprites (`assets/word-temple.png` in `word-quest`, `assets/science-lab.png` in `science-explorer`, `assets/pizza-customer.png` + Arcade character rotation in `fraction-dash`, and `assets/dino-treat.png` in `dino-game`).
- **`T7.15` (Asset Compression & Dead-File Cleanup):** Converted 8 oversized opaque `.png` backgrounds (`dino-bg-1..5.png`, `space-nebula-bg.png`, `stage2-asteroid-bg.png`, `stage3-void-bg.png`) to compressed `.jpg` (`13.7 MB -> 0.86 MB`, 94% smaller) and updated `games/dino-game/style.css` and `games/plane-game/style.css`; deleted unreferenced audio files (`bgm.ogg` and `Chiptune interlude pack/*.ogg`, ~5.9 MB) and obsolete `.jpg` sprites.
- **`T7.8` (Star Shop Cosmetics & Explorer Badge):** Upgraded `word-quest` to keep the transparent Explorer sprite with floating `🧙`/`🛡️` cosmetic badges instead of replacing it with an emoji; upgraded `science-explorer`, `life-math`, and `castle-siege` cosmetics to use silhouette `drop-shadow` glows and visible cosmetic badge pills/crests instead of rectangular borders/box-shadows.

---

## v1.0.1 — Bug Fixes & Integrity

- **`BUG-1` (Pause, Boss & Timer Integrity):** Fixed boss pause soft-locks (`games/plane-game/game.js`, `games/astro-math/game.js`), prevented mid-boss wave meteor respawn (`games/astro-math/game.js`), paused/resumed transition timers cleanly on `togglePause()` (`games/fraction-dash/game.js`, `games/life-math/game.js`, `games/word-quest/game.js`, `games/science-explorer/game.js`), and routed `games/castle-siege/game.js` `setTimeout`s through a `runToken`-guarded step scheduler.
- **`BUG-2` (Typing & Victory Flow Fixes):** Guarded `games/dino-game/game.js` 420ms sentence-transition window against fast-typist crashes and routed `speakSentence()` through `BaseSoundManager.speak()` so start-roar SFX no longer overlaps initial TTS (`shared/audio.js`); fixed `games/plane-game/game.js` Stage 3 Victory modal rendering `🏆 MISSION ACCOMPLISHED!` instead of `MISSION FAILED` and reset `endlessAccepted` on Redeploy.
- **`BUG-3` (UI & Manipulative Fixes):** Removed Make Change answer spoiler, added 60 minute tick marks to the analog clock SVG, and fixed `Enter` key submission on `area_build` (`games/life-math/game.js`); guarded `CLEAR` and interactive controls when locked or paused (`games/life-math/game.js`, `games/fraction-dash/game.js`).
- **`BUG-4` (Scoring, Timed Mode & Report Integrity):** Gated `recordSession()` and `computeMasteryStars()` on `completed` and `attempts > 0` to block 0-attempt/defeat 3-star and `sharp_shooter` exploits (`shared/profile.js` + `astro-math`, `life-math`, `word-quest`, `science-explorer`, `castle-siege`, `dino-game`, `plane-game`, `fraction-dash`), updated Timed Mode expiry screens to render `⏱️ TIME'S UP!` (`dino-game`, `life-math`, `word-quest`, `science-explorer`), included `streak_3` in `newlyUnlocked`, and replaced `innerHTML` key interpolation in `renderReportModal()` with safe DOM text nodes (`index.html`).
- **`ARCH-3` (Per-Player Storage Isolation):** Added `gameData` (`getGameData`/`setGameData`) and one-time legacy global key migration (`neonPlaneTypingStats`, `neonPlaneCustomWords`, `dinoTypingStats`) into `Guest` in `shared/profile.js`, removed all direct `localStorage` calls from `index.html`, `games/plane-game/game.js`, and `games/dino-game/game.js`, and enforced zero direct `localStorage` usage in `scripts/check-all.js`.

---

## v1.0.0 — 8-Game Platform Foundation & Reorganization

**Milestone:** Zero-build LAUSD Grade 3–5 educational arcade with 8 playable games, shared audio/profile/UI architecture, Star Shop cosmetics, multi-student profiles, `games/<slug>/` folder layout, and automated verification (`scripts/check-all.js`).

### Platform & Architecture (`ARCH-1`, `ARCH-5`, `Phase 1`)
- Built shared runtime foundation: `shared/audio.js` (`SoundManager`, `ChiptuneSequencer`, `speakText`/`stopSpeech`, procedural Action SFX), `shared/profile.js` (`ArcadeProfile`: stars, badges, streak, Star Shop, multi-student profiles, JSON Export/Import), and `shared/ui.css`.
- Built Arcade Hub (`index.html`) with Stars/Badges bar, Grade (`All`, `3`, `4`, `5`) and Subject (`ELA & Typing`, `Math`, `Science & History`) filters, `?grade=` deep-linking, Star Shop modal, and Parent/Teacher Progress Report modal.
- Extracted all curriculum banks into `db/*.js` (`window.ArcadeDB`, strict Grade 3–5 isolation) with `scripts/validate-db.js`.
- Reorganized all 8 games into `games/<slug>/{index.html,style.css,game.js}`, replaced `PLAN.md`/`TASKS.md` with root `requirements.md`/`design.md`/`tasks.md`, added `scripts/check-all.js` (syntax, DB, parity, and relative path checks) + CI wiring, and added `.agents/rules/architecture.md` and `.agents/skills/spec-driven/` (`specs/platform-reorg/`).

### Games Shipped (`Phases 2–5`)
- **Neon Plane Typing** (`games/plane-game/`): Migrated to shared audio/profile, Grade 5 ELA sector + 1-line definitions on missed words, 3-Stage Victory milestone + Endless mode, AI PNG sprites (`TRIAGE-1`).
- **Dinosaur Adventure Typing** (`games/dino-game/`): Migrated to shared audio/profile, Grade 3–5 themes, `Esc` Pause + `MAIN MENU`, missed-word retry, key-mashing shake, Shift/punctuation cues, expanded Grade 4/5 sentence pools.
- **Astro Math Defense** (`games/astro-math/`): Grade 3–5 math meteors, keyboard + numpad, `12×12` dot-array visual hints, shielded Calculator Mothership Boss, AI art upgrade (`TRIAGE-13`).
- **Word Quest** (`games/word-quest/`): Grade 3–5 ELA modes (Context Clues, Synonyms/Antonyms, Parts of Speech, Prefixes/Suffixes), 60+ question bank, sky-bridge quest loop, spaced-repetition retry, relics, AI art upgrade (`TRIAGE-14`).
- **Fraction Pizza Dash** (`games/fraction-dash/`): Interactive SVG pizza builder starting uncut (`1`), Build/Equivalent/Compare modes, side-by-side Equivalence Visualizer, Grade 3–5 scaling, AI art upgrade (`TRIAGE-15`).
- **Science Explorer** (`games/science-explorer/`): Grade 3–5 STEM missions (Solar System, Food Chains, Water Cycle, Matter, Circuits), interactive SVG diagrams, AI art upgrade (`TRIAGE-16`).
- **Time, Money & Area Dash** (`games/life-math/`): Interactive SVG analog clock, coin counter with single-coin undo, contiguous `area_build` & perimeter labels, Grade 3–5 scaling + TTS, AI art upgrade (`TRIAGE-17`).
- **Castle Siege** (`games/castle-siege/`): Grade 3–5 History, Geography & Civics (`db/history-bank.js`), 30s timed waves, clash animation, AI art upgrade (`TRIAGE-18`).

### Polish, Parity & Bugfixes (`Phase 6`, `T7.1`–`T7.4`, `TRIAGE-1`–`10`)
- Standardized `🏠 Hub`, `⏸️ Pause`, `Esc` pause, `MAIN MENU`, keyboard shortcuts (`1–4`, `Enter`), Web Speech TTS toggle, 3-Star mastery thresholds, optional Timed mode for Chill games, Star Shop cosmetics across all 8 games, procedural Action SFX, and `±8px` micro-patrol/idle animations (`T6.1`–`T6.14`).
- Fixed post-Phase-6 bugs (`ca7a511`): `castle-siege` fanfare timing / End modal `MAIN MENU` / wave-end guard (`T7.1`), `plane-game` duplicate laser & `Esc` guard + `astro-math` `?grade=`/boss cleanup (`T7.2`), Timed Mode 0-star mismatch & timer/grade cleanup (`T7.3`), `fraction-dash` uncut reset + `life-math` listener leak & `Enter` submit (`T7.4`).
- Dropped desktop-incompatible touch keyboard (`TRIAGE-3`, `TRIAGE-4` — `WONTFIX`).
