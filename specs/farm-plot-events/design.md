# Design — Arcade Farm Plot Events & Active-Play Withering

- **Spec:** `./requirements.md`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FARM-11`) | ADR [0013](../../docs/adr/0013-arcade-farm-plot-events-and-active-play-withering.md)

## Architecture Overview

**Plot Events** extend the existing pure-logic/canvas split in **Arcade Farm** with zero build steps and full `file://` compatibility:

1. **Catalog (`db/farm-catalog.js`):** Add `PLOT_EVENT_CONFIG` (constants, 3 event definitions with sprite paths, labels, and target states) and update `ENERGY_CONFIG.COSTS.clearEvent = 1` plus `Friendly Scarecrow` tooltip copy.
2. **Pure Logic (`games/arcade-farm/logic.js`):** Add deterministic, clock-injected helpers (`hasScarecrowPlaced`, `rollPlotEvents`, `tickActivePlotEvents`, `clearPlotEvent`) and guard `harvestPlot()` / `harvestAllPlots()` against active **Plot Events**.
3. **Persistence (`shared/profile.js`):** Extend `normalizeFarm()` and `mergeFarmStates()` to preserve optional per-plot `plotEvent` (`{ type, remainingMs }`) and `farm.plotEvents.lastRollAt` cleanly for existing v2 saves without breaking schema compatibility.
4. **Canvas & Game Loop (`games/arcade-farm/iso-yard.js`, `games/arcade-farm/game.js`):** Render the hazard sprite + 3-minute countdown badge on affected plots, intercept plot clicks/keyboard activation to clear **Plot Events** before tool dispatch, and drive `tickActivePlotEvents(farm, deltaMs)` strictly on a visible, unpaused 1-second active-play interval.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/farm-catalog.js` | Modify | Add `PLOT_EVENT_CONFIG` (`UNLOCK_LV: 2`, `MAX_ACTIVE: 2`, `ROLL_COOLDOWN_MS: 900000`, `DURATION_MS: 180000`, `CLEAR_XP: 5`, `TYPES` for `bugs`/`weeds`/`crow`), add `ENERGY_CONFIG.COSTS.clearEvent: 1`, and add `desc` for `Friendly Scarecrow` crow-warding. |
| `games/arcade-farm/logic.js` | Modify | Add `plotEvent: null` in `createEmptyPlot()`, `plotEvents: { lastRollAt: 0 }` in `createInitialFarm()`, implement `hasScarecrowPlaced()`, `rollPlotEvents(farm, nowMs, rng, cat)`, `tickActivePlotEvents(farm, deltaMs, nowMs, cat)`, and `clearPlotEvent(farm, plotIdx, nowMs, cat)`. Block `harvestPlot()` when `plot.plotEvent` is active; skip affected plots in `harvestAllPlots()` and return `skippedEventsCount`. |
| `shared/profile.js` | Modify | Normalize per-plot `plotEvent` (validate `type` in `['bugs','weeds','crow']`, clamp `remainingMs` to `[0, 180000]`) and `farm.plotEvents.lastRollAt` in `normalizeFarm()`; merge cleanly in `mergeFarmStates()` (newer `updatedAt` wins, matching active plot timers). |
| `games/arcade-farm/iso-yard.js` | Modify | Preload `icon-garden-bug.png`, `icon-wild-weed.png`, and `icon-crow.png`; draw hazard badge + radial/bar countdown on plots with `plot.plotEvent` (pulse/flutter disabled when `Graphics Mode` is `Performance` or `prefers-reduced-motion`). |
| `games/arcade-farm/game.js` | Modify | Call `rollPlotEvents()` on farm entry and periodic active ticks; run active-play `1000ms` ticker only when `document.visibilityState === 'visible'`, not paused, and not in **Neighbor Farm** visit; intercept plot tap/Enter to call `clearPlotEvent()` before Hand Tool dispatch; show floating `+5 XP` / emergency clear toast and wither feedback; surface skipped-event notice on `Harvest All`; clean up timer on pause, `returnToMenu()`, and `beforeunload`. |
| `games/arcade-farm/modals.js` | Modify | Display `Friendly Scarecrow`'s crow-warding description in the Decor picker modal. |
| `assets/farm/icon-garden-bug.png` | Create | `128×128` RGBA PNG painterly caterpillar/garden bug sprite matching `icon-crow.png` style. |
| `assets/farm/icon-wild-weed.png` | Create | `128×128` RGBA PNG painterly wild weed tuft sprite matching `soil-*.png` style. |
| `scripts/validate-farm-assets.js` | Modify | Register `icon-garden-bug.png` and `icon-wild-weed.png` (`128×128`, `type: 'png'`, `category: 'ui'`). |
| `scripts/test-farm.js` | Modify | Add deterministic unit tests for Lv2 gate, max-2 cap, 15m cooldown, `Friendly Scarecrow` crow-warding, active-play countdown & wither rules (single-harvest -> `stubble`, multi-harvest -> `-1` harvest, Exotic -> immune), `1`-Energy `+5 XP` vs `0`-Energy `0 XP` clear, and `Harvest All` skip behavior. |

## State & Cleanup Invariants

- **Plot state shape:** `plot.plotEvent = null | { type: 'bugs' | 'weeds' | 'crow', remainingMs: number }`.
- **Active-play timer invariant:**
  - `tickActivePlotEvents(farm, deltaMs)` is called **only** while the player is actively viewing **Arcade Farm** (`!isPaused && !activeNeighbor && document.visibilityState === 'visible'`).
  - Clamp `deltaMs` per tick to `[0, 5000]` ms so tab-sleep wakeups or device suspend can never jump the 3-minute countdown forward.
  - On `visibilitychange` (hidden), pause, modal/room teardown, `returnToMenu()`, or `beforeunload`: persist current `remainingMs` via `ArcadeProfile.save()`, clear the interval handle, and call `stopSpeech()`.
- **Harvest & Wither invariants:**
  - Clearing a crop via `harvestPlot()` or `tillPlot()` always clears `plot.plotEvent = null`.
  - When `remainingMs` hits `0` on an Exotic crop, `remainingMs` clamps at `0` and `plot.plotEvent` remains active (blocking harvest until tapped) without modifying `cropId` or `harvestsLeft`.

## Verification Plan

- Run `node scripts/validate-farm-assets.js` to verify both new `128×128` RGBA PNGs and total asset budget.
- Run `node scripts/test-farm.js` to verify all pure **Plot Event** unit tests pass deterministically.
- Run `node scripts/check-all.js` to verify zero syntax, relative-path, or `localStorage` violations.
- Manual `file://` smoke check in `games/arcade-farm/index.html`: verify Lv1 immunity, Lv2+ spawn & 3-minute countdown pause on tab switch, 1-tap clear with `1` Energy (`+5 XP`) and `0` Energy (`0 XP`), single/multi/Exotic wither behavior, `Friendly Scarecrow` blocking crows, `Harvest All` skipping affected plots, and `Performance` **Graphics Mode** motion freeze.
