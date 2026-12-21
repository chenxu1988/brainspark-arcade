# Tasks — Shared Visual Effects Layer, Graphics Mode & Pilot Polish

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

- [x] **Task 1:** Extend `shared/profile.js` (`DEFAULT_SETTINGS.graphicsMode = null`, `normalizeSettings()`, `getGraphicsMode()`, `setGraphicsMode()`) and add `scripts/test-fx.js` covering normalization, OS reduced-motion fallback, and cloud merge parity (`REQ-2`, `REQ-8`).
- [x] **Task 2:** Build `shared/fx.js` (`window.ArcadeFX` with `burst`, `floatText`, `flyToTarget`, `react`, `ambientLayer`, `getMode`, `setMode`, `bindToggle`, `pause`, `resume`, `clear`, `visibilitychange` auto-pause, and capped pools) and add CSS motion classes + `prefers-reduced-motion` + `data-graphics="performance"` guards in `shared/ui.css` (`REQ-1`, `REQ-3`, `REQ-4`).
- [x] **Task 3:** Hook `ArcadeFX` teardown/pause into `shared/game-shell.js` and wire the **Graphics Mode** toggle into the Arcade Hub header (`index.html`), pausing Hub ambient clouds/floats in `Performance` mode (`REQ-3`, `REQ-4`).
- [x] **Task 4:** Build `games/arcade-farm/iso-yard.js` (2.5D Isometric Canvas `3×6` diamond Soil Tier grid, depth-sorted `assets/farm/` PNG sprites, hover/click diamond hit-testing, keyboard focus navigation, Rich-mode ambient clouds/butterflies/steam, Performance-mode on-demand rendering) and integrate it into `games/arcade-farm/{index.html,style.css,views.js,game.js}` with `ArcadeFX` harvest bursts, floating payouts, and coin flights to `#hud-coins` (`REQ-5`, `REQ-3`, `REQ-4`).
- [x] **Task 5:** Pilot `ArcadeFX` + `#graphics-toggle` in `games/spelling-bee/{index.html,game.js}` (letter-tile pop, bee cheer/wobble, word-clear bursts, streak callouts, HUD reward flights) (`REQ-6`, `REQ-3`, `REQ-4`).
- [x] **Task 6:** Pilot `ArcadeFX` + `#graphics-toggle` in `games/fraction-dash/{index.html,game.js}` (pizza-slice snap, serve sparkle bursts, wrong-order shake, floating score/streak callouts, HUD reward flights) (`REQ-7`, `REQ-3`, `REQ-4`).
- [x] **Task 7:** Wire `scripts/test-fx.js` into `scripts/check-all.js`, remove throwaway `arcade-farm-iso-prototype.html`, run `node scripts/check-all.js` + `node scripts/test-farm.js`, and audit all `REQ-1`–`REQ-8` items (`REQ-8`).
