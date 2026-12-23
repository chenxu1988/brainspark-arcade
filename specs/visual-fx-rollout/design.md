# Design — Cross-Game Visual Effects Rollout (Waves 2 & 3)

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`FX-2` completes the rollout of the zero-build, `file://`-safe **Visual Effects Layer** (`shared/fx.js` + `shared/ui.css`) and **Graphics Mode** (`Rich` / `Performance`) across the 13 remaining games without adding new PNG assets, new burst presets, or DOM-to-Canvas world rebuilds (`FX-3`).

1. **Shared Foundations:** `shared/fx.js` splits its single `paused` boolean into `pausedByCaller` and `pausedByVisibility` so `visibilitychange` cannot override an active `ArcadeShell` pause. `shared/game-shell.js` clears stale end-screen FX on `start()` and `hubBtn` exit while keeping direct `ArcadeFX.bindToggle()` calls inside each game. `shared/ui.css` centralizes `Performance`-mode suppression for shared utility animations (`.arcade-bob`, `.arcade-breathe`, `.arcade-patrol`, `.fx-shake`, `.fx-wobble`, `#bgm-toggle.needs-unlock`).
2. **Wave 2 (8 Quiz & Strategy Games):** All 8 games load `shared/fx.js` before `game.js`, bind `#graphics-toggle`, implement the 4-moment shared archetype recipe plus 1 lightweight per-game signature cue using existing presets (`opts.colors` where needed), opt 5 dark atmospheric stages into `ArcadeFX.ambientLayer(..., 'stars')`, and disable decorative local keyframes (and `us-states` zoom rAF) under `Performance` mode.
3. **Wave 3 (5 Action Games):** `plane-game` and `dino-game` migrate high-churn DOM particle/float loops to `ArcadeFX` (keeping combat beams and core sprite movement in DOM). `fossil-miner` and `math-tanks` reserve the `ArcadeFX` overlay `<canvas>` for discrete HUD milestones and reward flights while capping and `getMode()`-gating their in-world `<canvas>` particle/spark pools. All 5 games bind compact `{ compact: true }` `#graphics-toggle` controls for 1024px–1366px Chromebook HUD fit.
4. **Release Gate:** `scripts/test-fx.js` (invoked by `node scripts/check-all.js`) enforces runtime lifecycle invariants and 16-game static parity across `games/*/` using an explicit shrinking allowlist that empties to `0` at Wave 3 completion.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `shared/fx.js` | Modify | Replace single `paused` flag with `pausedByCaller` + `pausedByVisibility` so `visibilitychange` never unpauses a caller-paused session. |
| `shared/game-shell.js` | Modify | Call `ArcadeFX.clear()` before `ArcadeFX.resume()` in `start()` and call `ArcadeFX.clear()` on `hubBtn` exit alongside timer/speech cleanup. |
| `shared/ui.css` | Modify | Expand `html[data-graphics="performance"]` to disable `.arcade-bob`, `.arcade-breathe`, `.arcade-patrol`, `.fx-shake`, `.fx-wobble`, and `#bgm-toggle.needs-unlock`. |
| `scripts/test-fx.js` | Modify | Add runtime tests for dual-flag `visibilitychange` + `ArcadeShell` FX lifecycle hooks and 16-game static parity assertions with a shrinking rollout allowlist. |
| `games/word-quest/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `#graphics-toggle`, `'stars'` ambient on `#quest-stage`, archetype recipe + relic `🏺` flight & `#explorer` plank `star` burst. |
| `games/star-market/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-right` `#graphics-toggle` after `#sound-toggle`, `'stars'` ambient on `#game-root`, archetype recipe + Step 1 `.bar-model` `glow`/`sparkle` & shift segment `pop`. |
| `games/story-detective/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `#graphics-toggle`, no ambient, archetype recipe + **Text Evidence** `glow`/`sparkle` & Perfect 3/3 Case File `confetti` + `+50!` float. |
| `games/life-math/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `#graphics-toggle`, no ambient, archetype recipe + coin/grid `squish` & `#visual-workspace` `sparkle`. |
| `games/logic-patterns/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-right` `#graphics-toggle`, `'stars'` ambient on `.factory-stage`, archetype recipe + station powered cyan/gold `sparkle`/`glow`/`⚡` flight, `Performance` rule disabling `popIn` on `.delta-arc` and `.hint-banner`. |
| `games/science-explorer/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `{ compact: true }` `#graphics-toggle`, `'stars'` ambient on `#lab-stage`, archetype recipe + discovery `🔬` flight & cyan/green `star` burst on `#rover`. |
| `games/castle-siege/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `#graphics-toggle`, `'stars'` ambient on `.battlefield`, archetype recipe + wave clash `dust`/warm `sparkle`/`hud-bump`, `Performance` rule disabling `castleShake` and `unitPop`. |
| `games/us-states/{index.html,style.css,game.js}` | Modify | Wave 2: load `shared/fx.js`, `.hud-controls` `#graphics-toggle`, no ambient, archetype recipe + state `📍` flight & 5-region/Grand Tour `confetti`, `Performance` snap (`instant = true`) in `setZoomState()` + `.pin-pulse` off + zoom rAF teardown. |
| `games/plane-game/{index.html,style.css,game.js}` | Modify | Wave 3: load `shared/fx.js`, compact `#graphics-toggle` in `.hud-controls`, migrate `.particle`/`.floating-text` to `ArcadeFX`, wire combat/combo/boss cues, `Performance` CSS disabling 15 decorative keyframes while preserving combat beam animations. |
| `games/dino-game/{index.html,style.css,game.js}` | Modify | Wave 3: load `shared/fx.js`, compact `#graphics-toggle` in `.sound-controls`, migrate `spawnConfetti`/`spawnDustPuff`/`showStreakToast` to `ArcadeFX`, wire walk/streak/sentence/mash-lock cues, `Performance` CSS disabling all 11 keyframes while keeping `#dino-sprite` `left` transition. |
| `games/astro-math/{index.html,style.css,game.js}` | Modify | Wave 3: load `shared/fx.js`, compact `#graphics-toggle` in `.hud-controls`, `'stars'` ambient on `#game-area`, wire meteor/combo/wave/breach cues, preserve `fade-laser` and rAF descent in `Performance` mode. |
| `games/fossil-miner/{index.html,style.css,game.js}` | Modify | Wave 3: load `shared/fx.js`, compact `#graphics-toggle` in `.hud-left` after `#voice-btn`, wire HUD milestone overlay FX (`🦴` flight, streak, Gear Shop, stage clear), cap `state.particles <= 48` (0 in `Performance`) & `state.floatingTexts <= 12`, suppress `shakeTimer` in `Performance`, clear FX pools on restart/menu. |
| `games/math-tanks/{index.html,style.css,game.js}` | Modify | Wave 3: load `shared/fx.js`, compact `#graphics-toggle` in `.hud-controls`, wire HUD milestone overlay FX (**Armory Blast Door** `🛡️` flight/shake, wave/boss `confetti`), cap `state.sparks <= 24`, clamp `boss_defeated` radius `>= 0`, skip `tank_pop` in `Performance`, clear sparks on restart/menu. |

## Data & State Model

- **Persistent state (`shared/profile.js`):** Unchanged from `FX-1`. `profile.settings.graphicsMode` (`null | 'rich' | 'performance'`) remains the single persisted setting, auto-following `prefers-reduced-motion: reduce` when `null` and syncing `document.documentElement.dataset.graphics`.
- **Shared FX pause state (`shared/fx.js`):**
  - Replace `let paused = false` with `let pausedByCaller = false` and `let pausedByVisibility = false`, plus helper `function isPaused() { return pausedByCaller || pausedByVisibility; }`.
  - `pause()` sets `pausedByCaller = true`, cancels active `rafId`, and pauses ambient handles.
  - `resume()` sets `pausedByCaller = false` and resumes the rAF loop / ambient handles only when `!isPaused()`.
  - `visibilitychange` toggles `pausedByVisibility = Boolean(document.hidden)`; when returning to visible, it resumes only if `!pausedByCaller`.
- **Stage z-index & ambient layering (Wave 2 & `astro-math`):**
  - Every ambient opt-in container (`#quest-stage`, `#game-root`, `.factory-stage`, `#lab-stage`, `.battlefield`, `#game-area`) must have `position: relative` with foreground game content layered above `z-index: 0` so `.fx-ambient-layer` sits cleanly behind gameplay elements.
- **Wave 3 Chromebook 60fps draw budgets:**
  - `ArcadeFX` overlay `<canvas>`: `LIMITS = { particles: 160, floats: 24, flights: 24 }`, DPR `<= 2`, rAF stops when all pools drain. Canvas games trigger discrete milestones only (`<= 28` particles, `<= 3` flights per event), never per-frame or per-bullet.
  - `fossil-miner`: FIFO cap `state.particles <= 48` (`0` in `Performance` mode), `state.floatingTexts <= 12`, `state.shakeTimer = 0` in `Performance` mode.
  - `math-tanks`: FIFO cap `state.sparks <= 24`, clamp `boss_defeated` ring radius with `Math.max(0, ...)`, skip `tank_pop` when `ArcadeFX.getMode() === 'performance'`.
  - `plane-game`, `dino-game`, `astro-math`: transient FX DOM nodes `<= 6` per frame (combat beams/lasers only).
- **Cleanup invariants (`PLAT-10`):**
  - `ArcadeShell`: `start()` -> `ArcadeFX.clear()` then `ArcadeFX.resume()`; `pause()` -> `ArcadeFX.pause()`; `resume()` -> `ArcadeFX.resume()`; `restart()` -> `ArcadeFX.clear()` then `ArcadeFX.resume()`; `returnToMenu()` -> `ArcadeFX.clear()`; `hubBtn` exit -> `ArcadeFX.clear()`; `end()` -> preserve active bursts.
  - Per-game `onPause` / `onRestart` / `onReturnToMenu`: cancel `us-states` zoom rAF, clear `fossil-miner` `state.particles` and `state.floatingTexts`, clear `math-tanks` `state.sparks`, and ensure migrated `plane-game`/`dino-game` FX do not leave orphan DOM nodes.

## Verification Plan

- Automated verification: `node scripts/check-all.js` (runs syntax checks, `scripts/validate-db.js`, and extended `scripts/test-fx.js`).
- Static parity assertions in `scripts/test-fx.js` iterate over all 16 subdirectories of `games/`:
  1. `index.html` loads `shared/fx.js` before `game.js` and contains `id="graphics-toggle"`.
  2. `game.js` binds `#graphics-toggle` (`/\b(?:ArcadeFX|FX)\.bindToggle\s*\(/`) and invokes at least one FX trigger (`burst`, `burstAtElement`, `floatText`, `floatAtElement`, `flyToTarget`, `react`, or `ambientLayer`).
  3. Either `style.css` defines a `data-graphics="performance"` rule or `game.js` calls `getMode()`.
  4. During Wave 2 and Wave 3 implementation, remaining unmigrated slugs live in an explicit `FX_ROLLOUT_ALLOWLIST` set in `scripts/test-fx.js` that shrinks after each batch and empties to `0` at Wave 3 completion.
- Manual Chromebook 60fps & `prefers-reduced-motion` release gate (4-point checklist in `tasks.md`).

## Arcade Parity Checklist

- [ ] Works via `file://` (zero build step, zero ES module CORS issues, IIFE-wrapped game modules)
- [ ] Zero new PNG/sprite assets (`PLAT-9`) and zero new built-in burst/ambient presets
- [ ] All 16 games expose `#graphics-toggle` fitting single-row at `1024px` and `1366px`
- [ ] `prefers-reduced-motion: reduce` auto-defaults to `Performance` (`⚡`), and explicit toggle persists across reloads and cross-game navigation
- [ ] Pause -> tab-switch -> return keeps `ArcadeFX` paused; Restart, Return to Menu, and Hub exit clear active FX pools and game-local FX rAFs cleanly (`PLAT-10`)
- [ ] Wave 3 action games and `castle-siege` sustain `>= 55–60fps` in `Rich` mode with idle overlay rAF stopping at 0% CPU
- [ ] `node scripts/check-all.js` passes with `FX_ROLLOUT_ALLOWLIST.size === 0`
