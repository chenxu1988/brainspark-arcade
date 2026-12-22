# Design — Spark Dash (Sonic-Style Multi-Subject Speed Runner)

- **Spec:** `./requirements.md`
- **Status:** `Approved` *(Synthesized from locked Wayfinder `FEN-126` decisions `FEN-127`–`FEN-132`)*

## Architecture Overview

**Spark Dash** (`games/spark-dash/`) follows BrainSpark Arcade's zero-build, `file://`-safe vanilla HTML/CSS/JS architecture (`PLAT-1`–`PLAT-10`, `GLOSSARY.md`). Runtime code splits cleanly into three decoupled modules:

1. **`games/spark-dash/curriculum-adapter.js` (`window.SparkDashCurriculum`):** Pure, zero-DOM, Node-testable adapter over existing `window.ArcadeDB` Grade 3–5 banks (`MATH_TANKS_BANK`, `fractionBank`, `wordQuestBank`, `elaWords`, `scienceBank`, `historyBank`, `usStatesBank`) plus lightweight procedural arithmetic, readability filtering (`<= 28` char choices, `<= 140` char prompts), Mixed Track interleaving, and deterministic `missedLog` reconstruction.
2. **`games/spark-dash/engine.js` (`window.SparkDashEngine`):** Pure, zero-DOM, Node-testable simulation engine owning the lazily streamed **Parametric Segment Stream** (`flat`, `hill`, `loop`, `fork`, `detour`), fixed `1/60s` physics (`max dt = 0.05s`), arcade-forgiving slopes & Speed-Pad-guaranteed `0 → 2π` loops, Variant B tiered Fork traversal + `0.14s` **Homing Dash**, **Clankbot** spin-attack / Ring Scatter rules, Act 3 **Dr. Static** `3 HP` chase with seamless pursuit-fork splicing, and flat-track Fork-only **Practice Drill**.
3. **`games/spark-dash/game.js` (IIFE):** Canvas 2D renderer (`1280×600` logical viewport), 3-layer parallax + `Rich`/`Performance` **Graphics Mode** budgets via `ArcadeFX.onModeChange()`, `ArcadeShell.create()` lifecycle, HUD/Detour banner, **Voice Narration** with **Audio Ducking**, and `ArcadeProfile` / Star Shop integration.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `games/spark-dash/curriculum-adapter.js` | Create | Pure zero-DOM multi-subject Grade 3–5 prompt adapter, length filters, Mixed Track interleaving, and `missedLog` reconstruction |
| `games/spark-dash/engine.js` | Create | Pure zero-DOM Parametric Segment Stream, fixed `1/60s` physics, Fork tiers, **Homing Dash**, **Clankbots**, **Dr. Static** boss chase, and **Practice Drill** |
| `games/spark-dash/index.html` | Create | Dark-canvas arcade DOM, Start Menu (Grade, Zone/Track, Timed Dash vs. Relaxed toggle), HUD (`🏠 Hub`, `⏸️ Pause`, `🔊`, Auto-Read, Graphics Mode), Pause/End modals |
| `games/spark-dash/style.css` | Create | Responsive `1280×600` Canvas scaling (zero vertical scroll on `1366×768` Chromebooks), Fork/Detour banner styling, `shared/ui.css` parity |
| `games/spark-dash/game.js` | Create | IIFE renderer, 3-layer parallax, sprite animation, input bindings (`Space`/`WASD`/`Arrows`/`1–4`/`Enter`/`R`/click), `ArcadeShell` & `ArcadeFX` wiring |
| `assets/spark-dash/*.png` (11 files) | Create | Transparent RGBA cutouts (`128–384px`, `<= 120 KB`): 8 Bolt states, 2 **Clankbots**, 1 **Dr. Static** hover-pod |
| `assets/spark-dash/zone-*.jpg` (5 files) | Create | Compressed opaque `1280×720` **Zone** backdrops (`< 250 KB` each) for all 5 subjects/tracks |
| `assets/audio/bgm-spark-dash.mp3` | Create | Upbeat CC0 / CC BY 4.0 loop (`<= 350 KB`) for Acts 1–2 (Act 3 reuses `bgm-boss.mp3`) |
| `assets/audio/bgm-detective.mp3`, `assets/audio/bgm-us-states.mp3` | Delete | Remove byte-identical duplicates (`622.9 KB` freed) to stay within `PLAT-4` `<= 5 MB` cap |
| `games/story-detective/game.js`, `games/us-states/game.js`, `assets/audio/credits.json` | Modify | Repoint to `bgm-plane.mp3` / `bgm-fraction.mp3` and register `bgm-spark-dash.mp3` |
| `shared/audio.js` | Modify | Add 6 procedural Web Audio SFX (`spark_ring`, `spark_spring`, `spark_spin`, `spark_homing`, `spark_mach`, `spark_scatter`) |
| `shared/profile.js` | Modify | Register `spark_dash` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `DAILY_QUEST_POOLS`; add `spark_dash` badge (`⚡ Spark Sprinter`) & 2 Star Shop trails (`Electric Neon Trail` `6 ⭐`, `Hyper Starlight Aura` `18 ⭐`) |
| `shared/skills.js` | Modify | Register `spark_dash` in covered existing canonical **Skill Areas** (20 skills unchanged) |
| `index.html` | Modify | Split `card.dataset.subject` on `,` in `applyHubFilters()`; add flagship **Spark Dash** card first in `#games-grid` (`data-subject="ela,math,stem"`, `data-stage="speed"`) |
| `scripts/test-spark-dash.js` | Create | Dependency-free Node tests for `curriculum-adapter.js` (grade isolation, filters, Mixed Track, `missedLog`) and `engine.js` (physics, forks, Detour, Boss chase, Ring Scatter, Practice Drill) |
| `scripts/check-all.js` | Modify | Register `spark-dash` in parity/syntax/test verification if needed |

## Curriculum Adapter & Normalized Prompt Schema

```js
// Normalized prompt contract emitted by games/spark-dash/curriculum-adapter.js
{
  id: 'sd_math_g4_012',
  key: 'math:fractionBank:g4:equiv:12', // deterministic missedLog reconstruction key
  subject: 'math',                      // 'math' | 'ela' | 'science' | 'history'
  grade: 4,                             // 3 | 4 | 5 (or 6 via Fast Track when entitled)
  skillId: 'math_fractions',            // canonical shared/skills.js ID
  standard: '4.NF.1',                   // CA CCSS / NGSS / HSS code
  prompt: 'Which fraction equals 2/4?', // <= 140 chars
  choices: ['1/2', '2/3', '3/4', '1/4'],// 3 or 4 items, each <= 28 chars
  answerIndex: 0,
  explain: '2/4 simplifies to 1/2 when divided by 2.',
  sourceBank: 'fractionBank',
  meta: { subject: 'math', bank: 'fractionBank', grade: 4, seed: 'equiv:12' }
}
```

| Zone | Track | Included Banks / Generators | Excluded Banks |
|------|-------|-----------------------------|----------------|
| **Emerald Circuit Zone** | Math | `MATH_TANKS_BANK` (`!t.glyph && correctCount === 1`), `fractionBank` (`equiv`/`compare`), procedural arithmetic (`add/sub/mul/div`, order of ops) | `starMarket`, `logic` |
| **Cloudspire Library Zone** | ELA | `wordQuestBank` + `expandWordQuestTemplates`, `elaWords` (definition-to-word) | `dinoSentences`, `reading-bank` |
| **Volt Canyon Zone** | Science | `scienceBank` + `expandScienceTemplates` | `FOSSIL_MINER_BANK` |
| **Sunstone Ruins Zone** | History | `historyBank` + `expandHistoryTemplates`, `usStatesBank` + `expandUsStatesTemplates` | — |
| **Starlight Speedway Zone** | Mixed | Weighted fork-by-fork interleaving across all 4 tracks via `ArcadeShell.buildPacedQueue()` (no back-to-back identical subjects unless overridden by Weakness Focus / Smart Review) | All above exclusions |

## Engine Constants & Parametric Segment Stream (`games/spark-dash/engine.js`)

```js
const ENGINE_CONSTANTS = Object.freeze({
  canvasWidth: 1280,
  canvasHeight: 600,
  promptBandHeight: 96,         // top 96px reserved for Fork HUD banner
  tierSpacingPx: 110,           // 3-4 evenly spaced one-way tiers in remaining 504px
  fixedDt: 1 / 60,
  maxFrameDt: 0.05,
  homingDashSec: 0.14,          // eased arc snap onto target tier Y
  invulnSec: 1.5,               // post-Clankbot Ring Scatter i-frames
  maxRingScatter: 10,           // min(rings, 10) visual scatter
  goldenAuraRings: 25,
  clankbotBounceVy: -340,
  clankbotScore: 100,
  timedDashSec: 150,            // 2:30 default clock
  detourBannerSec: 4.0,         // Timed Dash auto-resume (clock paused during banner)
  actCruiseMultipliers: [1.0, 1.15, 1.30],
  actForkCounts: [3, 4, 3],     // 10 total forks (Act 1 / Act 2 / Act 3 Boss Chase)
  bossMaxHp: 3
});
```

- **Segment Schema:** Ordered, lazily streamed array of `{ type: 'flat' | 'hill' | 'loop' | 'fork' | 'detour', startX, length, ... }`. Continuous `groundY(x)` and `groundSlope(x)` evaluate flats/sinusoidal hills; loops use a pre-entry **Speed Pad** guaranteeing `loopMinSpeed` and traverse parametrically over `theta ∈ [0, 2π]` so players never stall or soft-lock. Rings, Springs, and **Clankbots** sit at segment-local `dx` offsets.
- **Boss Pursuit Splicing:** When an Act 3 Boss Fork is answered wrong, the engine appends a `detour` segment followed by a fresh Boss `fork` segment drawn from the remaining Track queue (recycling missed items if exhausted) until **Dr. Static** reaches `0 HP` or the Timed Dash clock hits `0:00`.
- **Practice Drill Stream:** Generates flat-only `fork` segments (zero **Clankbots**, zero timer) for `missedItems` from the run that just ended.

## Graphics Mode & Asset Budgets (`PLAT-9`, `PLAT-10`)

| Dimension | `Rich` Graphics Mode | `Performance` Graphics Mode |
|-----------|----------------------|-----------------------------|
| Canvas DPR | `<= 1.5` | `1.0` |
| Layer 0 (`0.15×` backdrop) | Horizontally tiled/mirrored `1280×720` `.jpg` | Skipped (flat Zone sky gradient) |
| Layer 1 (`0.45×` midground) | Procedural Zone silhouettes & landmarks | Disabled |
| Layer 2 (`1.0×` foreground) | Full track, slopes, loops, trim, answer tiers | Simplified foreground ground + full answer tiers |
| Motion & Trails | Speed-lines, 4-ghost afterimage, Star Shop trail, 25-ring Golden Aura | Disabled (no speed-lines/afterimages/ambient FX) |
| In-Canvas Particles | Capped at `48` | Capped at `12` (Ring Scatter & Clankbot pop only) |
| HUD FX (`shared/fx.js`) | Full bursts & floating callouts | Lightweight `Performance` degradation via `ArcadeFX` |

## Data, State Machine & Teardown Invariants

- **Persistent State (`ArcadeProfile` only — zero raw `localStorage`):**
  - Records runs via `ArcadeProfile.recordSession({ gameId: 'spark_dash', completed, bossDefeated, correct, attempts, score, skillBreakdown, standardBreakdown, scheduleUpdates, missedItems, isPracticeDrill })`.
  - Reads `profile.settings.graphicsMode` via `ArcadeFX` and equipped `spark_dash` Star Shop trail via `ArcadeProfile`.
- **State Machine:**
  - Outer lifecycle via `ArcadeShell.create({ gameId: 'spark_dash', modalMode: 'hidden', ... })`: `MENU | PLAYING | PAUSED | ENDED`.
  - Inner runner state: `platforming` -> `focus_cruise` -> `mach_boost` | `detour` -> `boss_chase` -> `victory` | `defeat` (or `practice_drill` flat-fork loop).
- **Cleanup Invariants:**
  - `onPause`: sets `lastFrameTime = null` (prevents resume delta spike), calls `ArcadeFX.pause()`, pauses BGM, and calls `ArcadeAudio.stopSpeech()`.
  - `onRestart` / `onReturnToMenu`: cancels RAF and pending timers via `shell.clearAllTimers()`, calls `ArcadeFX.clear()`, `ArcadeAudio.stopBGM()`, and `ArcadeAudio.stopSpeech()`, and resets `engine` state cleanly.
  - `Esc` pauses/resumes only during active `PLAYING`/`PAUSED` states (guarded on start/end modals).

## Verification Plan

- Unit & Engine Tests: `node scripts/test-spark-dash.js` (curriculum adapter grade isolation, `<= 28` / `<= 140` filters, Mixed Track interleaving, `missedLog` round-trip, engine fixed-timestep physics, loop traversal, **Homing Dash**, Detour clock pause, Act 3 Boss pursuit splicing, Ring Scatter, **Practice Drill**).
- Platform Checks: `node scripts/validate-db.js`, `node scripts/check-all.js`.
- Browser Smoke Check: verify `file://` and HTTP launch at `1280×720` and `1366×768` (zero scrollbars), both `Rich` and `Performance` **Graphics Mode** live toggle, Timed Dash Victory & Time's Up Defeat, Relaxed Mode, Smart Review, and Practice Drill.

## Arcade Parity Checklist

- [ ] `PLAT-1` Works via `file://` and static HTTP (zero build step, zero ES module CORS)
- [ ] `PLAT-2` Strict Grade 3 / 4 / 5 isolation across all 5 Zones + canonical `standard`/`source` propagation
- [ ] `PLAT-3` `ArcadeProfile` + `ArcadeSkills` integration (stars, Farm Coins, `spark_dash` badge, 2 Star Shop trails, Smart Review, Weakness Focus, Fast Track, Mastery Schedule)
- [ ] `PLAT-4` `assets/audio/` deduplicated (`<= 5 MB` cap), `bgm-spark-dash.mp3` + `bgm-boss.mp3` + `ChiptuneSequencer` fallback, 6 procedural SFX, **Voice Narration** + **Audio Ducking** + `stopSpeech()`
- [ ] `PLAT-5` `shared/ui.css` (`🏠 Hub`, `🏠 Back to Arcade Hub`, `⏸️ Pause`, `MAIN MENU`, `Esc` guarded, `1–4`/`Enter`/`R`, `?grade=3|4|5`)
- [ ] `PLAT-6` `games/spark-dash/{index.html,style.css,game.js}` IIFE + `node scripts/check-all.js`
- [ ] `PLAT-7` Distinct Victory vs. `TIME'S UP — Dr. Static Escaped!` Defeat states; accuracy-gated Stars/Farm Coins (rings = Score + aura only)
- [ ] `PLAT-8` Non-blocking Detour explanation banner (pauses Timed Dash clock), missed-item pills with answers/explanations, flat-track Fork-only **Practice Drill**
- [ ] `PLAT-9` 11 right-sized transparent `.png` sprites + 5 compressed `.jpg` Zone backdrops in `assets/spark-dash/` (zero opaque boxes/borders)
- [ ] `PLAT-10` Live `ArcadeFX.onModeChange()` `Rich` (`<= 48` particles, DPR `<= 1.5`) vs. `Performance` (`<= 12` particles, DPR `1.0`, `prefers-reduced-motion`) budgets
