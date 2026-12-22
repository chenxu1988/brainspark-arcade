# Design — Arcade Farm Energy, Lunchbox & Fullness Limit

- **Slug:** `farm-energy`
- **Status:** `Done`
- **Requirements:** [requirements.md](./requirements.md)
- **Tracking:** `TASKS.md` (`FARM-10`) / Linear (`FEN-152`)

## Architecture Overview

**Farm Energy** is modeled as a lightweight, `file://`-safe daily state block (`profile.farm.energy`) synchronized between `shared/profile.js` (learning-game recharge + cloud merge) and `games/arcade-farm/logic.js` (pure rule enforcement + daily rollover). All edible metadata lives in `db/farm-catalog.js` referencing existing `assets/farm/` sprites, requiring zero new PNGs and zero new yard buildings.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/farm-catalog.js` | Modify | Add `ENERGY_CONFIG`, `EDIBLE_ITEMS` (14 existing raw & crafted items), and `cozyHammock` (`30 ⭐`, `+15` max Energy) to `FARM_TOOLS`. |
| `shared/profile.js` | Modify | Add `farm.energy` & `farm.tools.cozyHammock` defaults/migration, restore `+15 ⚡` in `recordSession()` for valid runs (not Practice Drills, no diminishing returns), and merge `cozyHammock` monotonically + `farm.energy` by `updatedAt` in `mergeProfiles()`. |
| `shared/game-shell.js` | Modify | Surface `⚡ +15 Energy` (or `⚡ Energy Full`) in `renderFarmRewardBar()` beside earned **Farm Coins** on post-game end screens. |
| `games/arcade-farm/logic.js` | Modify | Add `getBaseMaxEnergy()`, `getMaxEnergy()`, `ensureEnergyDay()`, `eatBarnItem()`, `getEdibleBarnItems()`; enforce Energy costs in `tillPlot`, `plantCrop`, `waterPlot`, `feedAnimalPen`, `queueCraft`; keep harvest/collect/shop/orders/neighbors/`Water All`/`Ranch Bell` at `0` Energy; grant `+2` current Energy on level-up and `+15` on buying `cozyHammock`. |
| `games/arcade-farm/index.html` | Modify | Add compact `#btn-energy` HUD pill (`⚡ 30/30`) and `#lunchbox-popover` container (zero-scroll `1280×720` safe). |
| `games/arcade-farm/style.css` | Modify | Style `#btn-energy` (including `.low-energy` amber state at `< 20%`), `#lunchbox-popover`, fullness counter pills (`Meals X/3`, `Drinks Y/2`), and compact edible item rows. |
| `games/arcade-farm/modals.js` | Modify | Render **Cozy Hammock** (`30 ⭐`) in the Upgrades modal's Farm Tools section. |
| `games/arcade-farm/game.js` | Modify | Render `#btn-energy` + `#lunchbox-popover`, bind toggle/eat/outside-click/`Esc` handlers, guard drag-sweep against low-energy toast spam, and pass `{ freeEnergy: true }` for `Ranch Bell` bulk feeding. |
| `scripts/test-farm.js` | Modify | Add unit tests for energy caps, daily reset, action costs, zero-cost actions, fullness limits, `recordSession()` recharge, and `mergeProfiles()` sync. |

## Data Model & State Schema

### `db/farm-catalog.js`

```js
const ENERGY_CONFIG = Object.freeze({
    BASE_MAX: 30,
    PER_LEVEL_MAX: 2,
    HAMMOCK_BONUS: 15,
    LEARNING_RUN_RECHARGE: 15,
    DAILY_MEAL_LIMIT: 3,
    DAILY_DRINK_LIMIT: 2,
    COSTS: Object.freeze({
        till: 1,
        plant: 1,
        water: 1,
        feed: 2,
        craft: 2
    })
});
```

`EDIBLE_ITEMS` maps existing Barn item IDs to `{ id, category: 'meal' | 'drink', energyRestore, tempCapBonus }`:
- Raw: `carrot` (meal, +4), `tomato` (meal, +5), `strawberry` (meal, +6), `blueberry` (meal, +8), `milk` (drink, +8)
- Crafted Meals: `country_bread` (+15), `berry_yogurt` (+20), `honey_muffin` (+25), `strawberry_cake` (+32), `golden_custard_pie` (+40, `tempCapBonus: 15`)
- Crafted Drinks: `carrot_juice` (+15), `honey_lemonade` (+22), `blueberry_smoothie` (+30), `starfruit_elixir` (+35, `tempCapBonus: 15`)

### `profile.farm.energy` (`schemaVersion: 1`, `< 150 bytes`)

```js
energy: {
    date: 'YYYY-MM-DD', // local date via getLocalDateKey()
    current: 30,        // integer [0, baseMax + tempCapBonus]
    tempCapBonus: 0,    // same-day bonus from top-tier feasts, resets to 0 on new local day
    mealsUsed: 0,       // integer [0, 3], resets on new local day
    drinksUsed: 0       // integer [0, 2], resets on new local day
}
```

And `profile.farm.tools.cozyHammock: false` (boolean, monotonic in `mergeProfiles()`).

### Cap & Rollover Formulas

- `baseMax = 30 + (Math.max(1, farm.level) - 1) * 2 + (farm.tools.cozyHammock ? 15 : 0)`
- `effectiveMax = baseMax + Math.max(0, farm.energy.tempCapBonus)`
- `ensureEnergyDay(farm, nowMs, catalog)`:
  - If `!farm.energy` (legacy save migration): initialize `{ date: today, current: baseMax, tempCapBonus: 0, mealsUsed: 0, drinksUsed: 0 }`.
  - If `farm.energy.date !== today`: reset `{ date: today, current: baseMax, tempCapBonus: 0, mealsUsed: 0, drinksUsed: 0 }`.
  - Always clamp `current` to `[0, effectiveMax]`.

## Key State Flows & Edge Cases

1. **Atomic Energy Spend (No Wasted Energy):**
   - In `tillPlot`, `plantCrop`, `waterPlot`, `feedAnimalPen`, and `queueCraft`, run all existing validity checks (plot unlocked, valid soil state, owned seed/feed/ingredients, queue space) **before** checking/spending Energy.
   - If `farm.energy.current < cost`, return `{ ok: false, code: 'LOW_ENERGY', needed: cost, current: farm.energy.current, reason: 'Out of energy! Eat a snack in your Lunchbox or play a learning game to recharge!' }`.
2. **Drag-Sweep Toast Guard:**
   - During a **Hand Tool** drag sweep in `games/arcade-farm/game.js`, track `dragLowEnergyNotified` per drag session so hitting `0` Energy fires at most one toast and stops further plot attempts cleanly.
3. **Eating & Fullness Rules (`eatBarnItem`):**
   - Reject if item is not in `EDIBLE_ITEMS` or `(farm.barn[itemId] || 0) < 1`.
   - Reject with `code: 'FULL_MEALS'` if `category === 'meal' && mealsUsed >= 3` (`"I'm full, I can't eat more today!"`).
   - Reject with `code: 'FULL_DRINKS'` if `category === 'drink' && drinksUsed >= 2` (`"Enough drinks for today — I'm all hydrated!"`).
   - Reject with `code: 'ENERGY_FULL'` if `current >= effectiveMax && !tempCapBonus` (`"Already full of energy!"`).
   - Otherwise: decrement `farm.barn[itemId]` by `1`, increment `mealsUsed` or `drinksUsed`, add `tempCapBonus` (if any) to `farm.energy.tempCapBonus`, and set `current = Math.min(newEffectiveMax, current + energyRestore)`.
4. **Learning-Game Recharge (`shared/profile.js` + `shared/game-shell.js`):**
   - Inside `recordSession()`, if `!isPractice` and `profile.farm` exists: normalize `profile.farm.energy` for `todayKey`, compute `before = current`, `after = Math.min(effectiveMax, before + 15)`, persist `after`, and attach `farmEnergyRestored: after - before` and `farmEnergy: { current: after, max: effectiveMax }` to the returned summary.
   - `ArcadeShell.renderFarmRewardBar()` appends `· ⚡ +${restored} Energy` when `restored > 0`, or `· ⚡ Energy Full` when `!isPractice && farmEnergy && farmEnergy.current >= farmEnergy.max`.
5. **Cleanup & Lifecycle Teardown:**
   - `closeAllModals()` and `teardown()` in `games/arcade-farm/game.js` close `#lunchbox-popover`, reset `aria-expanded="false"`, and remove any transient document outside-click listeners. `ArcadeAudio.stopSpeech()` teardown remains unchanged.

## Arcade Parity Checklist

- [x] **Zero-Build & `file://` Safe:** Pure ES6 IIFE modules; zero external requests or build tools.
- [x] **Zero New Art Assets:** Reuses existing `assets/farm/` crop and crafted product sprites.
- [x] **Zero-Scroll `1280×720` Chromebook Layout:** Single compact HUD pill + anchored popover; no new toolbar rows.
- [x] **Keyboard & A11y Parity:** `#btn-energy` focusable with `aria-expanded` / `aria-controls`; `Esc` and outside-click close `#lunchbox-popover`; live-region toast feedback.
- [x] **Academic Isolation:** `farm.energy` excluded from Hub **Parent Report**, `exportProfileCSV()`, and `parent.html`.
- [x] **Cloud Sync Safety:** `profile.farm` stays well under `12 KB`; `cozyHammock` merges monotonically; legacy saves migrate cleanly at full energy.
