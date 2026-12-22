# Implementation Tasks — Arcade Farm Energy, Lunchbox & Fullness Limit

- **Slug:** `farm-energy`
- **Spec:** [requirements.md](./requirements.md) | [design.md](./design.md)
- **Tracking:** `TASKS.md` (`FARM-10`) / Linear (`FEN-152`)

## Checklist

- [x] **Task 1 (`REQ-1`, `REQ-3`, `REQ-4`): Catalog Constants, Edible Map & Cozy Hammock**
  - Add `ENERGY_CONFIG`, `EDIBLE_ITEMS` (14 existing raw + crafted items), and `cozyHammock` (`30 ⭐`, `+15` permanent max Energy) to `db/farm-catalog.js`.
- [x] **Task 2 (`REQ-1`, `REQ-2`, `REQ-6`): Profile Persistence, Learning Recharge & Cloud Merge**
  - Add `farm.energy` and `farm.tools.cozyHammock` defaults + legacy migration in `shared/profile.js`.
  - Restore `+15 ⚡` (capped at effective max, `0` for **Practice Drills**, no diminishing returns) inside `recordSession()` and return `farmEnergyRestored` + `farmEnergy`.
  - Update `mergeProfiles()` for monotonic `cozyHammock` and `updatedAt`-based `farm.energy` merging.
- [x] **Task 3 (`REQ-2`): Post-Game End-Screen Energy Callout**
  - Update `renderFarmRewardBar()` in `shared/game-shell.js` to display `· ⚡ +N Energy` (or `· ⚡ Energy Full`) alongside earned **Farm Coins**.
- [x] **Task 4 (`REQ-1`, `REQ-3`, `REQ-4`): Pure Energy & Lunchbox Logic in `games/arcade-farm/logic.js`**
  - Implement `getBaseMaxEnergy()`, `getMaxEnergy()`, `ensureEnergyDay()`, `eatBarnItem()`, and `getEdibleBarnItems()` and call `ensureEnergyDay()` in `tickFarm()`.
  - Enforce atomic Energy costs on `tillPlot` (`1`), `plantCrop` (`1`), `waterPlot` (`1`), `feedAnimalPen` (`2`, bypassed when `{ freeEnergy: true }`), and `queueCraft` (`2`), while keeping harvest/collect/orders/shop/neighbors/`Water All`/`Harvest All` at `0`.
  - Grant `+2` current Energy on Farm Level-up and `+15` on buying `cozyHammock` via `buyFarmTool()`.
- [x] **Task 5 (`REQ-4`, `REQ-5`): HUD Energy Pill, Lunchbox Popover & Cozy Hammock Upgrade UI**
  - Add `#btn-energy` pill and `#lunchbox-popover` markup to `games/arcade-farm/index.html` and styles (`.low-energy` amber state, fullness chips, edible rows) to `games/arcade-farm/style.css`.
  - Surface **Cozy Hammock** (`30 ⭐`) in the Upgrades modal (`games/arcade-farm/modals.js`).
  - Wire toggle, 1-click eat, float `+⚡` feedback, `Esc`/outside-click/`closeAllModals()`/`teardown()` cleanup, drag-sweep single-toast guard, and `Ranch Bell` free-energy feeding in `games/arcade-farm/game.js`.
- [x] **Task 6 (`REQ-1`–`REQ-6`): Unit Tests & Full Verification**
  - Add unit tests in `scripts/test-farm.js` covering energy cap progression, midnight reset, action costs, zero-cost actions, insufficient-energy rollback, daily Meal/Drink fullness limits, feast `tempCapBonus`, `recordSession()` recharge, and `mergeProfiles()`.
  - Run `node scripts/test-farm.js` and `node scripts/check-all.js` and confirm zero errors.
