# Design — Arcade Farm Livestock Care, Growth & Product Quality

- **Spec:** `./requirements.md`
- **Status:** `Done`
- **ADR:** `docs/adr/0014-arcade-farm-livestock-care-growth-and-quality.md`, `docs/adr/0016-open-floor-living-habitat-ranch-tools-and-unified-host.md`

## Architecture Overview

Extends the zero-build, IIFE-wrapped **Arcade Farm** (`games/arcade-farm/`, `db/farm-catalog.js`, `shared/profile.js`) with individual livestock records for `chicken`, `cow`, and `golden_duck` while leaving `bee` on its existing nectar-fed pen timer. All game logic remains deterministic and testable in `games/arcade-farm/logic.js`, persistence and migration live in `shared/profile.js`, and **Room View** rendering lives in `games/arcade-farm/views.js` + `games/arcade-farm/game.js` + `games/arcade-farm/style.css`.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/farm-catalog.js` | Modify | Add livestock care config (`growthDays`, `rawFeeds`, `milledFeed`, default names, bond deltas, quality multipliers), `hay` forage item (**Farm Shop** buyable), `wheat_straw` & `corn_stover` harvest byproducts, `6` quality item IDs (`egg_silver`, `egg_gold`, `milk_silver`, `milk_gold`, `golden_egg_silver`, `golden_egg_gold`), **Farm Almanac** wheat straw / corn stover science note, and `RANCH_SHIFT_COST` (`25`). |
| `shared/profile.js` | Modify | Add `animals[penId].list` (array of up to 3 compact animal records) and `farm.ranchShift = { date, hiredBy }` normalization in `createDefaultFarm()` / `normalizeFarm()`, adult migration for legacy `pen.count`, and safe `mergeProfiles()` handling within the `< 12 KB` payload cap. |
| `games/arcade-farm/logic.js` | Modify | Add `ensureLivestockDay()`, `renameAnimal()`, `feedAnimal()`, `waterAnimal()`, `petAnimal()`, `collectAnimal()`, `hireRanchLeoShift()`, crop harvest byproduct drop (`wheat` → `wheat_straw`, `corn` → `corn_stover`), quality-aware **Workshop** input auto-pick (`Normal` → `Silver` → `Gold`), and **Order Board** quality value bonus. Keep `bee` on existing pen methods. |
| `games/arcade-farm/views.js` | Modify | Render unlocked livestock pens as open-floor **Living Habitat** scenes (trapezoid floor/pond bounds, `Y`-depth scaling/sorting, floor egg drops for `ground_drop` species, free **`🪣 Milk Pail`** **Ranch Tool** dock pill for `tool` species, animal-anchored care popover with horizontal visual feed pills, explicit stage + `🌾`/`💧`/`💖` roster chips, header `ℹ️ Science Note` + `🔊`, and **Ranch Chore Shift** docked inside **Ranger Leo**'s **Room Host** card). Update **Farm Shop** to sell `hay`, **Storage Barn** to show quality badges, and **Almanac** for forage fact. |
| `games/arcade-farm/game.js` | Modify | Wire action handlers for `rename-animal`, `feed-animal`, `water-animal`, `pet-animal`, `collect-animal`, `hire-leo-shift`, FX heart/sparkle bursts, `Farm Audio` cues, and live status ticks. |
| `games/arcade-farm/style.css` | Modify | Style per-animal livestock cards, baby sprite scale (`transform: scale(0.72)` + soft pill), `0–5` heart bar, Silver/Gold quality tint badges in **Storage Barn** / cards, chore checkmarks, and **Ranger Leo** shift banner inside the `1280×720` **Room View**. |
| `scripts/test-farm.js` | Modify | Add unit tests covering legacy adult migration, baby-to-adult growth gating, daily care reset, zero decay, bond-to-quality mapping, byproducts, Workshop lowest-quality-first consumption, and **Ranger Leo** shift (+ **Ranch Bell** waiver). |

## Data & State Model

### Persistent state (`profile.farm` via `shared/profile.js`)

```js
// Livestock pens (chicken, cow, golden_duck):
animals[penId] = {
    unlocked: true,
    count: 1, // kept in sync with list.length for exterior badges & legacy readers
    list: [
        {
            id: 'a1',
            name: 'Clucky',
            stage: 'baby',        // 'baby' | 'adult'
            growthDays: 0,        // increments +1 on each local day fed while baby
            bond: 0,              // 0..100 (20 pts/heart; 40=Silver, 80=Gold)
            careDate: '2026-12-24',
            fedToday: false,
            wateredToday: false,
            pettedToday: false,
            startedAt: 0,
            readyAt: 0,
            durationMs: 0,
            fertilized: false,
            readyQuality: null    // null | 'normal' | 'silver' | 'gold'
        }
    ]
};

// Daily Ranger Leo shift:
ranchShift: {
    date: '2026-12-24', // local YYYY-MM-DD
    active: false
}
```

- **Bee Apiary (`bee`):** Unchanged `{ unlocked, count, startedAt, readyAt, durationMs, fertilized, readyCount }`.
- **Migration:** When `normalizeFarm()` loads a livestock pen with `count >= 1` and missing/empty `list`, generate `count` records with `stage: 'adult'`, `growthDays: spec.growthDays`, `bond: 0`, default names, and cleared daily flags.
- **Buying new livestock:** `buyAnimal()` appends a new record with `stage: 'baby'`, `growthDays: 0`, `bond: 0` (when `penId !== 'bee'`).
- **Payload budget:** Max `9` individual livestock records across the entire farm (~1.6 KB JSON max), safely under the `12 KB` `profile.farm` cap.
- **Cleanup invariants:** Rename modal/inline input and any transient popovers close cleanly on `returnToYard()`, `returnToMenu()`, and `Esc`; no new background intervals added (reuses existing `tickFarm()` loop and `stopSpeech()` teardown).

### Core Logic Rules (`games/arcade-farm/logic.js`)

- **Daily reset (`ensureLivestockDay`):** Whenever `animal.careDate !== today`, reset `fedToday`, `wateredToday`, `pettedToday` to `false` and set `careDate = today`. Do not touch `bond` or `growthDays`.
- **Bond & quality:**
  - `Pet`: `+4` bond (`0` **Farm Energy**).
  - `Water`: `+2` bond (`0` **Farm Energy**).
  - `Feed` (raw): `+4` bond (`1` **Farm Energy** unless **Ranch Chore Shift**).
  - `Feed` (milled): `+8` bond, `-25%` `durationMs` (`1` **Farm Energy** unless **Ranch Chore Shift**).
  - If `stage === 'baby'`, feeding increments `growthDays`; when `growthDays >= spec.growthDays`, promote to `stage: 'adult'` with celebration flag. Does not start a production timer on the baby's final growth day.
  - On adult `collectAnimal()`, determine `readyQuality` from `bond` (`>=80` → `gold`, `>=40` → `silver`, else `normal`) and add `productId` / `${productId}_silver` / `${productId}_gold` to `farm.barn`.
- **Harvest byproducts:** Inside `harvestPlot()`, harvesting `wheat` adds `+1 wheat_straw`, harvesting `corn` adds `+1 corn_stover` into `farm.barn` (non-blocking toast cue).
- **Workshop lowest-quality-first:** Helper `consumeRecipeInput(farm, inputId, qty, cat)` checks if `inputId` has quality variants (`[id, id+'_silver', id+'_gold']`) and deducts from lowest tier first.
- **Ranger Leo Ranch Chore Shift (`hireRanchLeoShift`):**
  - Cost `0 🪙` if `hasTool(farm, 'ranchBell')`, else `25 🪙`.
  - Sets `farm.ranchShift = { date: today, active: true }`.
  - Iterates unlocked livestock pens (`chicken`, `cow`, `golden_duck`): for each animal, auto-waters (`0` Energy), auto-pets (`0` Energy), and auto-feeds (`0` Energy, preferring milled feed then raw feed/forage in `farm.barn`). Returns `{ ok, fedCount, wateredCount, pettedCount, missingFeeds }`.

## Verification Plan

- Syntax checks: `node --check db/farm-catalog.js shared/profile.js games/arcade-farm/logic.js games/arcade-farm/views.js games/arcade-farm/game.js`
- Test & validation: `node scripts/test-farm.js` and `node scripts/check-all.js`
- Manual smoke check: verify `file://` safe rendering, **Chicken Coop** / **Cow Barn** / **Golden Duck Pond** Room Views at `1280×720`, baby → adult growth, `Silver` / `Gold` barn stacks, **Workshop** lowest-quality-first crafting, **Bee Apiary** unchanged, and **Ranger Leo** shift (+ **Ranch Bell** waiver).

## Arcade Parity Checklist

- [ ] Works via `file://` (no ES module CORS issues, no build step)
- [ ] Clean IIFE encapsulation in `games/arcade-farm/` and `db/farm-catalog.js`
- [ ] Persistent state exclusively via `shared/profile.js` (`< 12 KB` payload cap)
- [ ] Zero sickness, zero death, zero **Animal Bond** decay on missed days
- [ ] No **Arcade Farm** / livestock metrics leaked into Hub **Parent Report** or CSV export
- [ ] `Esc`, `returnToYard()`, and `returnToMenu()` close inline rename/popovers cleanly with zero leaked timers or listeners
- [ ] Passes `node scripts/test-farm.js` and `node scripts/check-all.js`
