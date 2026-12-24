# Platform Design — LAUSD Grade 3+ Educational Arcade

- **Requirements:** `./requirements.md`
- **Tasks:** `./tasks.md`
- **Status:** `Active`

## Repository Architecture

```text
index.html                              # Arcade Hub (filters, Star Shop, Profiles, Parent Report)
requirements.md / design.md / tasks.md  # Platform-level spec & backlog
shared/                                 # Shared vanilla runtime modules
  audio.js                              #   SoundManager, ChiptuneSequencer, speakText/stopSpeech
  fx.js                                 #   Visual Effects Layer (burst, floatText, flyToTarget, react, ambientLayer)
  profile.js                            #   ArcadeProfile storage facade (stars, badges, cosmetics, skillStats)
  skills.js                             #   Canonical 20 Skill Areas + FEN-48 standard bridge
  ui.css                                #   Shared HUD pills, modals, responsive tokens
db/                                     # Curriculum banks & farm catalog attached to window.ArcadeDB
assets/                                 # Optimized 2D sprites, farm pack (assets/farm/), & backgrounds
games/<slug>/                           # Self-contained game & sanctuary directories (incl. arcade-farm/)
  index.html                            #   Game DOM, HUD, modals
  style.css                             #   Game-specific styles
  game.js                               #   IIFE-wrapped game loop & input
specs/<feature-slug>/                   # Kiro-style 3-file specs for medium/large features
scripts/                                # Dependency-free Node verification scripts
  check-all.js                          #   Syntax + DB + parity + relative path checks
  validate-db.js                        #   Curriculum schema, grade isolation, and math checks
```

## Facade Boundaries (Future Cloud/Auth Readiness)

- **Storage (`shared/profile.js`):** Single facade over `localStorage` so future cloud sync / student login can swap storage adapters in one file. All per-player stats must live under the active profile (never global keys). `recordSession()` gates stars and mastery badges (`sharp_shooter`) on real attempts and completion status, and `missedLog` serves as a read/write contract so games and the Hub can drive spaced-repetition practice. Per `specs/student-performance/` (`PERF-1` / `FEN-70`), `profile.skillStats[skillId]` stores 20-snapshot FIFO **Skill Area** telemetry with `getSkillPerformance()`, `getSkillWeights()` (65% weak cap / 35% floor), and `isFastTrackActive()` (85%/75% hysteresis), while remaining decoupled from future sibling `profile.mastery` (`CURRIC-2` / `FEN-48`). Per `specs/arcade-farm/` (`FARM-1` / `FEN-87`), `profile.farm` (`schemaVersion: 1`, `< 12 KB` budget under the 256 KB D1 cap) stores **Arcade Farm** & **Farm Coins** state with hybrid `mergeProfiles()` (monotonic progression/unlocks + newer `farm.updatedAt` for currency/Barn/timers) and stays hidden from **Parent Report** & **Parent & Teacher Portal**.
- **Skills (`shared/skills.js` — `PERF-1` / `MATH-1`):** Static registry (`window.ArcadeSkills`) of 20 canonical **Skill Areas** (11 Math incl. `math_geometry`, 4 ELA, 3 Science, 2 Social Studies) with priority-ordered `games[]` and optional `standards: []` + `getSkillForStandard(code)` lookup seam for `CURRIC-1`/`CURRIC-2`. Games map answered questions to `skillId` at runtime; `shared/profile.js` stays standalone (canonical IDs checked in `scripts/check-all.js`).
- **Curriculum (`db/*.js` -> `window.ArcadeDB`):** Single content layer so future auth-gated API delivery can replace static script tags without rewriting game loops. Grade bands are designed to scale toward **Grades 1–12** without hardcoding 3–5 limits; **Grades 3–5** is the active core free tier and **Grades 6–8** is the next expansion band (seeded by the `PERF-2` entitlement-gated Grade 6+ pilot across 4 games). Grade 3/4/5 pools must remain distinct and sufficiently deep (or procedural) to prevent single-run and back-to-back repetition. Grade 3 depth shipped in `v1.2.0` (procedural `fraction-dash`, `science-bank.js` 150 G3, `history-bank.js` 120 G3, `word-quest-bank.js` 120 G3, `dino-sentences.js` 100 G3, `ela-words.js` 259/259 G3 definitions), enforced for uniqueness and valid 4-choice schemas by `scripts/validate-db.js`. Per [ADR 0002](./docs/adr/0002-oer-ingestion-and-standards-alignment.md) (`CURRIC-1` / `CURRIC-2`), external OER content enters via staged offline ingestion into static `db/*.js` (never live runtime APIs), tagged with `standard` (`db/standards-catalog.json`) and commercial-safe non-ShareAlike `source` (`db/sources.json`), scaled for 180-day longevity via parameterized Question Templates and a Leitner Mastery Schedule in `shared/profile.js`.
- **Lifecycle (`shared/game-shell.js` — `ARCH-2` / `ARCH-5`):** Shared state machine (`MENU | PLAYING | PAUSED | ENDED`), managed timer pool for new games, shared `#practice-missed-banner` helper (`ArcadeShell.renderPracticeBanner`), `modalMode: 'hidden' | 'active'`, and pause/exit/TTS cleanup. `ArcadeShell.create()` and IIFE encapsulation are adopted across all 16 live games and enforced by `scripts/check-all.js` (legacy games also retain their pause-resumable timer tracking alongside shell teardown).
- **Audio (`shared/audio.js` — ADR `0003` / `AUDIO-1`):** Hybrid `file://`-safe engine. **Background Music** plays loudness-normalized CC0/CC BY 4.0 `.mp3` loops (`assets/audio/`, ≤5 MB total) via `HTMLAudioElement` with smooth JS `volume` ramping for fade-in/out and **Audio Ducking** (falling back to `ChiptuneSequencer` on error). **Sound Effects** remain zero-latency procedural Web Audio with noise buffers, biquad filters, pitch variation, and shared stingers (`playVictory`, `playDefeat`, `playStreak`, `playBossAlert`); **Voice Narration** stays separate under `ARCH-6`.
- **Visual Effects (`shared/fx.js` — ADR `0007` / `FX-1`):** Zero-build **Visual Effects Layer** combining a single pointer-events-none overlay `<canvas>` (capped particle bursts, floating reward callouts, coin/star flights to HUD counters) with GPU-accelerated CSS reaction classes (`pop`, `shake`, `glow`, `wobble`, `squish`) and optional ambient motion. Reads `ArcadeProfile` **Graphics Mode** (`Rich` vs `Performance`, defaulting to OS `prefers-reduced-motion`) and hooks into `ArcadeShell` pause/restart/exit teardown (`FX-2` rolls out parity to the remaining 13 games).

## Visual Asset & Media Standards (`PLAT-9`)

- **Foreground Sprites (`.png` with Alpha):**
  - Format: 32-bit RGBA `.png` with clean transparent background and tight crop (matching `assets/player-plane.png` and `assets/dino-rex.png`).
  - Resolution: Right-sized to ~128–384px on the longest edge (never blurry 128×128 JPEGs or oversized 1024×1024 files shrunk to 28–46px).
  - Styling: Render with `object-fit: contain` and optional subtle silhouette `filter: drop-shadow(...)`. Never wrap sprites in `border`, `border-radius`, or opaque box frames to hide square backgrounds.
- **Full-Bleed Backgrounds (`.jpg`):**
  - Format: Opaque scenes (~1280×720 or 1376×768) stored as compressed `.jpg` (target < 400 KB) rather than 1.5–2.2 MB `.png`.
- **Hub Layout & Card Previews (`index.html`, `shared/ui.css`):**
  - Hub sections (`.profile-bar`, `.badges-panel`, `.practice-banner`, `.hero-spotlight`, `#games-grid`, `.hub-footer`) align to a shared `--hub-max-width: 1160px` token. `#games-grid` uses fixed responsive column tracks (`3` desktop `> 960px`, `2` tablet `<= 960px`, `1` mobile `<= 620px`) so sparse filtered views keep consistent card proportions.
  - Every card in `#games-grid` displays a dedicated transparent `.png` hero/icon sprite so `.card-preview img` silhouette glow is uniform across all games (no rectangular background `.jpg` cards).
  - **Back-to-Hub Navigation Parity (`UI-1` / `PLAT-5`):** Every game uses shared `shared/ui.css` `.arcade-btn secondary` button styling with canonical labels (`🏠 Hub` in HUD, `🏠 Back to Arcade Hub` on start menus and end modals) instead of per-game `.arcade-link` text links or mixed `←` arrows.
- **Completed in `v1.1.0` (`T7.13`–`T7.15`, `T7.8`):** All 8 opaque `.jpg` sprites replaced with right-sized transparent `.png` cutouts (including regenerated `castle-knight.png`), artificial CSS/inline borders removed, dedicated Hub hero sprites (`pizza-hero.png`, `life-hero.png`) and goal/avatar sprites (`word-temple.png`, `science-lab.png`, `pizza-customer.png`, `dino-treat.png`) added, Star Shop cosmetics upgraded to silhouette glows + badge overlays, 8 oversized PNG backgrounds converted to `.jpg` (`13.7 MB -> 0.86 MB`), and unused `.ogg` audio (~5.9 MB) removed.
- **2026-12-23 Audit Notes (`tasks.md` `AUDIT-1`–`AUDIT-8`):** All 5 oversized `.jpg` backgrounds (`quest-bg.jpg`, `life-bg.jpg`, `pizza-bg.jpg`, `science-bg.jpg`, `astro-bg.jpg`) compressed under `< 400 KB` in `AUDIT-5`/`FEN-197` (`4,149 KB -> 958 KB`, q82, native `1376x768`); `index.html` inline JS (3,335 lines) is queued for extraction to `shared/hub.js` (`AUDIT-8`/`FEN-200`); `arcade-farm` feature scope is paused at 14,069 lines / 7.03 MB assets while core learning games catch up on `FX-2`, timers, `skillId` telemetry, and smoke tests.

## Planning & Verification Workflow

- **Small fixes & standalone `db/*.js` updates:** Tracked in `./tasks.md` / Linear; go straight to implementation.
- **New games, cross-game systems, refactors:** Planned with `.agents/skills/spec-driven/SKILL.md` under `specs/<feature-slug>/` (two-gate approval) and linked from `./tasks.md`.
- **CI & local verification:** Run `node scripts/check-all.js` (also enforced in `.github/workflows/ci.yml`).
