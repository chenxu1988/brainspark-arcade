# Tasks — Arcade Farm Plot Events & Active-Play Withering

- **Slug:** `farm-plot-events`
- **Spec:** [requirements.md](./requirements.md) | [design.md](./design.md)
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FARM-11`) | ADR [0013](../../docs/adr/0013-arcade-farm-plot-events-and-active-play-withering.md)

## Implementation Checklist

- [x] **Task 1 (`REQ-6`): Generate & Register Plot Event Sprites (`assets/farm/`, `scripts/validate-farm-assets.js`)**
  - Generate painterly `128×128` RGBA PNG sprites for `assets/farm/icon-garden-bug.png` and `assets/farm/icon-wild-weed.png` matching existing `icon-crow.png` style (transparent background, clean alpha edges).
  - Register both sprites in `scripts/validate-farm-assets.js` and verify `node scripts/validate-farm-assets.js` passes.

- [x] **Task 2 (`REQ-1`, `REQ-2`, `REQ-5`): Add Plot Event Catalog Config (`db/farm-catalog.js`)**
  - Add `PLOT_EVENT_CONFIG` (`UNLOCK_LV: 2`, `MAX_ACTIVE: 2`, `ROLL_COOLDOWN_MS: 900000`, `DURATION_MS: 180000`, `CLEAR_XP: 5`, and `TYPES` metadata for `bugs`, `weeds`, and `crow`).
  - Add `ENERGY_CONFIG.COSTS.clearEvent: 1` and add `Friendly Scarecrow` crow-warding description copy.

- [x] **Task 3 (`REQ-1`–`REQ-5`): Implement Pure Plot Event Engine (`games/arcade-farm/logic.js`)**
  - Add `plotEvent: null` to `createEmptyPlot()` and `plotEvents: { lastRollAt: 0 }` to `createInitialFarm()`.
  - Implement `hasScarecrowPlaced()`, `rollPlotEvents()` (Lv2+ gate, max 2 active, 15m cooldown, planted-only targeting, scarecrow crow block), `tickActivePlotEvents()` (active-play `deltaMs` clamped `[0, 5000]`, single-harvest -> `stubble`, multi-harvest -> `-1` harvest, Exotic -> immune), and `clearPlotEvent()` (`1` Energy -> `+5` XP, `0` Energy -> `0` XP fallback).
  - Guard `harvestPlot()` against active `plotEvent` and update `harvestAllPlots()` to skip plots with active `plotEvent` and report `skippedEventsCount`.

- [x] **Task 4 (`REQ-6`): Profile Normalization & Cloud-Sync Persistence (`shared/profile.js`)**
  - Normalize `plot.plotEvent` and `farm.plotEvents.lastRollAt` safely in `normalizeFarm()` for existing v2 saves.
  - Preserve `plot.plotEvent` and `farm.plotEvents` cleanly in `mergeFarmStates()` without regressing monotonic farm fields.

- [x] **Task 5 (`REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`): Canvas Rendering, Active-Play Ticker & UI Hooks (`games/arcade-farm/`)**
  - Preload and render **Garden Bugs**, **Wild Weeds**, and **Curious Crows** with a visible 3-minute countdown badge in `games/arcade-farm/iso-yard.js` (respecting `Performance` **Graphics Mode** and `prefers-reduced-motion`).
  - Wire farm-entry roll, visible-only active-play `1s` ticker (pausing on tab hide, pause, Neighbor Farm visit, and teardown), direct 1-tap/keyboard clear before Hand Tool dispatch, floating XP/wither feedback, and `Harvest All` skipped-event notice in `games/arcade-farm/game.js`.
  - Surface `Friendly Scarecrow`'s crow-warding note in `games/arcade-farm/modals.js`.

- [x] **Task 6 (`REQ-1`–`REQ-6`): Automated Unit Tests & Full Verification (`scripts/test-farm.js`, `scripts/check-all.js`)**
  - Add deterministic unit tests for all **Plot Event** rules in `scripts/test-farm.js`.
  - Run `node scripts/validate-farm-assets.js`, `node scripts/test-farm.js`, and `node scripts/check-all.js` with zero errors, then perform manual `file://` smoke testing.
