# Tasks — Arcade Farm Livestock Care, Growth & Product Quality

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

- [x] **Task 1:** Extend `db/farm-catalog.js` with livestock care config (`growthDays`, raw/milled feed lists, default names, bond deltas, quality multipliers), `hay` forage item, `wheat_straw` & `corn_stover` byproducts, `6` Silver/Gold product item definitions, `RANCH_SHIFT_COST`, and the **Farm Almanac** wheat straw / corn stover science fact (`REQ-2`, `REQ-4`, `REQ-5`, `REQ-6`).
- [x] **Task 2:** Update `shared/profile.js` (`createDefaultFarm()`, `normalizeFarm()`, `mergeProfiles()`) for per-animal `list` records, `farm.ranchShift`, and legacy `pen.count` → `adult` migration (`REQ-1`, `REQ-2`, `REQ-6`, `REQ-7`).
- [x] **Task 3:** Implement pure livestock rules in `games/arcade-farm/logic.js`: `ensureLivestockDay()`, `renameAnimal()`, `feedAnimal()`, `waterAnimal()`, `petAnimal()`, `collectAnimal()`, baby-to-adult promotion, `buyAnimal()` starting new livestock as `baby`, `harvestPlot()` byproducts (`wheat_straw`, `corn_stover`), quality-aware **Workshop** lowest-quality-first input consumption, **Order Board** quality payout bonus, and `hireRanchLeoShift()` with **Ranch Bell** fee waiver; keep **Bee Apiary** unchanged (`REQ-1`–`REQ-6`).
- [x] **Task 4:** Update `games/arcade-farm/views.js` and `games/arcade-farm/style.css` to render per-animal livestock cards (scaled baby sprite, rename pencil, growth pill, `0–5` heart bar, `Feed` / `Water` / `Pet` daily chips, Raw vs Milled feed selector, collect badge), **Ranger Leo** shift banner/button, `hay` in **Farm Shop**, and Silver/Gold tint badges in **Storage Barn** (`REQ-1`, `REQ-2`, `REQ-4`–`REQ-7`).
- [x] **Task 5:** Wire action handlers, heart/sparkle FX, audio cues, and rename modal/inline cleanup in `games/arcade-farm/game.js` (`REQ-1`, `REQ-3`, `REQ-6`, `REQ-7`).
- [x] **Task 6:** Expand `scripts/test-farm.js` to cover migration, growth gating, daily resets, zero decay, bond-to-quality mapping, harvest byproducts, Workshop lowest-quality-first consumption, **Ranger Leo** shift, and **Ranch Bell** waiver (`REQ-1`–`REQ-7`).
- [x] **Task 7:** Run `node scripts/test-farm.js` and `node scripts/check-all.js`, audit every `REQ-N` in `requirements.md`, mark spec `Status: Done`, log in `CHANGELOG.md`, and close `#29` on ship.
