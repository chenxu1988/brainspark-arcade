# Design — Shared Visual Effects Layer, Graphics Mode & Pilot Polish

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

Introduce a zero-build, `file://`-safe **Visual Effects Layer** (`shared/fx.js` exposed as `window.ArcadeFX`) paired with GPU-accelerated CSS motion tokens in `shared/ui.css`. `ArcadeFX` lazily mounts a single fixed `pointer-events: none` overlay `<canvas>` for particle bursts, floating reward callouts, and Bezier reward flights to HUD counters, while delegating element micro-reactions (`pop`, `shake`, `glow`, `wobble`, `squish`) to CSS keyframes.

Effect intensity is governed globally by a 2-state **Graphics Mode** (`rich` | `performance`) stored in `profile.settings.graphicsMode` via `shared/profile.js` (`null` = auto-follow OS `prefers-reduced-motion: reduce` -> `'performance'`, else `'rich'`; explicit user toggle persists `'rich'` or `'performance'`). Syncing `document.documentElement.dataset.graphics = effectiveMode` lets CSS rules in `shared/ui.css` and `index.html` automatically suppress ambient loops in `Performance` mode alongside `ArcadeFX` JS checks.

For Pilot 1 (**Arcade Farm**), extract the yard renderer into a dedicated `games/arcade-farm/iso-yard.js` module rendering the `3×6` diamond Soil Tier grid, depth-sorted `assets/farm/` PNG crops/decor/pens/workshops, hover highlight, and Rich-mode ambient clouds/butterflies/chimney steam on an HTML5 `<canvas>` inside `.plots-stage` while keeping the Split Ranch Workbench right panel, toolbar, pasture cards/modals, keyboard accessibility fallback, and `games/arcade-farm/logic.js` intact.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `shared/fx.js` | Create | IIFE-wrapped `window.ArcadeFX`: overlay `<canvas>` manager (`burst`, `floatText`, `flyToTarget`), CSS `react`, `ambientLayer`, `getMode()`, `setMode()`, `bindToggle()`, `pause()`, `resume()`, `clear()`, and `visibilitychange` auto-pause. |
| `shared/ui.css` | Modify | Add `.fx-pop`, `.fx-shake`, `.fx-glow`, `.fx-wobble`, `.fx-squish`, `.fx-hud-bump` keyframes/classes, `.fx-toggle-btn` styling, `html[data-graphics="performance"]` motion suppression, and global `@media (prefers-reduced-motion: reduce)` guards. |
| `shared/profile.js` | Modify | Extend `DEFAULT_SETTINGS` with `graphicsMode: null`, validate/preserve `'rich' | 'performance' | null` in `normalizeSettings()`, and expose `getGraphicsMode()` / `setGraphicsMode(mode)` helpers. |
| `shared/game-shell.js` | Modify | Hook `ArcadeFX.pause()` / `ArcadeFX.resume()` / `ArcadeFX.clear()` into `togglePause()`, `returnToMenu()`, and `endRun()` when `window.ArcadeFX` is loaded; expose `bindGraphicsToggle(btnEl)` helper. |
| `index.html` | Modify | Include `shared/fx.js`, add compact `Graphics: Rich / Performance` toggle button in `.profile-bar`, and pause `.bg-cloud`/`.bg-float` when `data-graphics="performance"`. |
| `games/arcade-farm/iso-yard.js` | Create | Interactive 2.5D Isometric Canvas renderer (`window.ArcadeFarmIsoYard`) for the `3×6` Soil Tier grid, depth-sorted `assets/farm/` PNG sprites, hover/click diamond hit-testing, keyboard focus ring (`Arrow` keys + `Enter`/`Space`), and `Rich`-mode ambient clouds/butterflies/steam. |
| `games/arcade-farm/index.html` | Modify | Load `shared/fx.js` and `./iso-yard.js`, add Graphics Mode toggle button to `.farm-hud`, and mount `<canvas id="farm-iso-canvas">` inside `.plots-stage` with accessible fallback summary. |
| `games/arcade-farm/style.css` | Modify | Style `.iso-canvas-wrap` inside `.plots-stage` so the `1280×720` zero-scroll Split Ranch Workbench layout and scenic decor/pasture proportions stay crisp. |
| `games/arcade-farm/game.js` & `views.js` | Modify | Wire `ArcadeFarmIsoYard` plot click/hover callbacks to existing `logic.js` plant/water/harvest/fertilize actions; trigger `ArcadeFX.burst`, `floatText`, and `flyToTarget` (coins to `#hud-coins`); wire `ArcadeFX.bindToggle` and pause/blur cleanup. |
| `games/spelling-bee/index.html` & `game.js` | Modify | Load `shared/fx.js`, add `#graphics-toggle` in `#hud .hud-controls`, trigger `react` on letter slots & `.stage-mascot`, `burst` + `floatText` on word clear/streak, and `flyToTarget` to `#score-val`. |
| `games/fraction-dash/index.html` & `game.js` | Modify | Load `shared/fx.js`, add `#graphics-toggle` in `#hud .hud-controls`, trigger `react` on `#pizza-svg` slice snap & `#customer-avatar`, `burst` + `floatText` on serve, gentle `shake` on wrong order, and `flyToTarget` to `#score-val`. |
| `scripts/test-fx.js` | Create | Dependency-free Node unit test asserting `shared/profile.js` `graphicsMode` normalization/persistence/merge and `shared/fx.js` API contract & particle-cap invariants. |
| `scripts/check-all.js` | Modify | Run `scripts/test-fx.js` as part of standard repository verification. |
| `arcade-farm-iso-prototype.html` | Delete (on ship) | Remove throwaway prototype once `FX-1` is verified and shipped. |

## Data & State Model

- **Persistent state (`shared/profile.js` -> `profile.settings`):**
  - `graphicsMode`: `null | 'rich' | 'performance'` (default `null`).
  - `normalizeSettings(raw)` coerces any value other than `'rich'` or `'performance'` to `null`.
  - Cloud sync (`mergeProfiles()`) preserves `settings` via existing `normalizeSettings()` merge without breaking older snapshots (which default to `null`).
  - Effective mode resolution: `settings.graphicsMode || (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'performance' : 'rich')`.
- **Runtime state (`shared/fx.js`):**
  - Single lazy overlay `<canvas id="arcade-fx-overlay">` (`position: fixed; inset: 0; pointer-events: none; z-index: 9000`), DPR clamped to `<= 2`.
  - Capped pools: `particles` (max `160`), `floatTexts` (max `24`), `flights` (max `24`).
  - `requestAnimationFrame` loop runs **only while active FX items exist** — stops automatically to 0% CPU when all pools drain.
  - `ambientLayer(container, preset)` tracks active ambient handles in a `Set` so `setMode('performance')`, `pause()`, and `clear()` stop all ambient loops cleanly.
- **Runtime state (`games/arcade-farm/iso-yard.js`):**
  - Stateless view projection over `profile.farm` snapshot passed from `game.js` (`render(farmState, viewModel)`).
  - Local visual-only state: `hoveredPlotIndex`, `focusedPlotIndex` (keyboard), per-plot `bounce` decay, sprite `Image` cache, and `Rich`-mode ambient clouds/butterflies/steam puffs.
  - When `graphicsMode === 'performance'`, `iso-yard.js` renders on-demand (on state/hover/resize change) instead of a continuous 60fps loop, saving Chromebook battery.
- **Cleanup invariants:**
  - `document.addEventListener('visibilitychange', ...)` pauses `ArcadeFX` and `ArcadeFarmIsoYard` when `document.hidden` is true.
  - `ArcadeShell` (`togglePause()`, `returnToMenu()`, `endRun()`) calls `ArcadeFX.pause()` / `ArcadeFX.clear()`.
  - `ArcadeFarm` cleans up timers, `stopSpeech()`, and `ArcadeFarmIsoYard.destroy()` on unload/exit.

## Verification Plan

- Syntax & parity checks: `node scripts/check-all.js` (includes `scripts/validate-db.js` and `scripts/test-fx.js`).
- Farm logic & asset checks: `node scripts/test-farm.js` and `node scripts/validate-farm-assets.js`.
- Browser smoke verification (`file://` / local HTTP):
  - Hub (`index.html`): toggle `Graphics: Rich` / `Performance`, reload, confirm persistence and cloud animation stop.
  - **Arcade Farm**: verify 2.5D isometric canvas renders all 18 plots + Soil Tiers + crops + decor + hover + keyboard focus + harvest burst + coin flight to `#hud-coins`, zero scroll at `1280×720`, and `Performance` mode switches to on-demand render.
  - **Spelling Bee** & **Fraction Dash**: verify typing/slice reactions, correct bursts, wrong shake, pause/restart/menu FX teardown, and `Performance` mode fallback.

## Arcade Parity Checklist

- [ ] Works via `file://` (no ES module CORS issues, no build step)
- [ ] Shared HUD parity (`🏠 Hub`, `⏸️ Pause`, audio/TTS toggles + new Graphics Mode toggle)
- [ ] `Esc` pauses/resumes safely and Pause/End modals clear/pause `ArcadeFX`
- [ ] `togglePause()`, `returnToMenu()`, and game-over clear pending `setTimeout`/`setInterval`/rAF handles and call `stopSpeech()`
- [ ] Keyboard shortcuts (`Arrow` keys + `Enter`/`Space` on isometric farm plots; existing shortcuts in Spelling Bee & Fraction Dash) work cleanly with no leaked listeners
- [ ] Zero new opaque or oversized assets (`PLAT-9`)
- [ ] `node scripts/check-all.js` and `node scripts/test-farm.js` pass
