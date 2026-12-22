# Requirements — Arcade Farm Energy, Lunchbox & Fullness Limit

- **Slug:** `farm-energy`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FARM-10`) / Linear (`FEN-152`)

## Goal

Add a kid-friendly **Farm Energy** and **Fullness Limit** pacing system to **Arcade Farm** so students take natural breaks from nonstop farming, feel rewarded for returning to learning games to recharge, and gain a meaningful functional sink for **Bakery**, **Dairy**, and **Juice & Jam Press** crafted goods — without introducing wait-wall punishment, caffeine themes, or new PNG art assets.

## Functional Requirements

- **REQ-1 (Farm Energy Pool & Permanent Cap Progression):**
  - Track `energy` (`current`, `date`, `tempCapBonus`, `mealsUsed`, `drinksUsed`) inside `profile.farm` (resetting daily fields on local `YYYY-MM-DD` via `getLocalDateKey()`).
  - Compute base max **Farm Energy** from **Farm Level**: `30` at Lv1, increasing by `+2` per **Farm Level** (`30 + (level - 1) * 2`, reaching `78` at Lv25).
  - Support a permanent **Stars** prestige upgrade (**Cozy Hammock**, `30 ⭐`, stored monotonically in `profile.farm.tools` or `profile.farm.unlocks`) that adds `+15` permanent max **Farm Energy** (up to `93` base max at Lv25).
  - Support a same-day temporary cap bonus (`tempCapBonus`, reset at local midnight) granted by top-tier crafted feasts (**Golden Custard Pie** and **Starfruit Elixir**, `+15` max **Farm Energy** for the current local day).
  - Migrate existing saved `profile.farm` records gracefully at full **Farm Energy** (`current = maxEnergy`, `mealsUsed = 0`, `drinksUsed = 0`) for the current local day.

- **REQ-2 (Daily Reset & Learning-Game Recharge Bridge):**
  - Reset **Farm Energy** to full base max (`current = baseMaxEnergy`, `tempCapBonus = 0`) and reset the **Fullness Limit** (`mealsUsed = 0`, `drinksUsed = 0`) once per local calendar day (`YYYY-MM-DD`), with zero backward-clock penalties.
  - Restore `+15` **Farm Energy** (clamped to current effective max **Farm Energy**) whenever `ArcadeProfile.recordSession()` credits a valid learning game run (including **Smart Review**).
  - Award `0` **Farm Energy** for **Practice Drills** (matching `REQ-1` Farm Coin isolation).
  - Apply **no** daily diminishing returns to **Farm Energy** recharges after 8 runs so extra study sessions always feel rewarding.
  - Surface `+15 ⚡ Energy` alongside earned **Farm Coins** on the shared `ArcadeShell` post-game end screen when the player's farm is initialized and not already at full energy (or subtly indicate full energy).

- **REQ-3 (Action Costs & Zero-Punishment Free Boundary):**
  - Deduct **Farm Energy** only on active manual labor actions:
    - **Hoe** (till / clear stubble): `1` Energy
    - **Seeds** (plant crop): `1` Energy
    - **Watering Can** (manual water): `1` Energy
    - **Feed Animal** (start pen cycle): `2` Energy
    - **Start Craft** (queue workshop recipe): `2` Energy
  - Keep reward-claiming and social/shop actions strictly **free (`0` Energy)** so players are never softlocked or blocked from claiming earned goods:
    - **Sickle** / **Harvest** crops, collecting **Animal Pen** goods, collecting **Workshop** `readyTray` items
    - **Order Board** deliveries/discards, **Farm Shop** purchases, **Storage Barn** sales, **Decor** placement, and **Neighbor Farm** chores
    - **Fertilizer** and **Star Instant-Finish** speedups
  - Grant `0` Energy cost to Stars-unlocked **Farm Tools** (`Water All` / **Irrigation Sprinkler** at `40 ⭐`, `Harvest All` / **Harvest Helper** at `60 ⭐`, and `Ranch Bell` at `80 ⭐`) as a permanent prestige synergy.
  - When a player attempts a paid action with insufficient **Farm Energy**, abort cleanly without mutating plot/pen/workshop state and display a friendly non-blocking toast (`"Out of energy! Eat a snack in your Lunchbox or play a learning game to recharge!"`). During a **Hand Tool** drag-sweep, stop quietly after one toast (no toast spam).

- **REQ-4 (Edible Catalog & Daily Fullness Limit):**
  - Reuse existing **Storage Barn** items with zero new PNG sprites required for `v1`, tagged in `db/farm-catalog.js` with `{ category: 'meal' | 'drink', energyRestore, tempCapBonus? }`:
    - **Early-Game Raw Snacks (Lv1–5 access):**
      - `carrot` (`meal`, `+4 ⚡`), `tomato` (`meal`, `+5 ⚡`), `strawberry` (`meal`, `+6 ⚡`), `blueberry` (`meal`, `+8 ⚡`), `milk` (`drink`, `+8 ⚡`)
    - **Crafted Meals (Dairy & Bakery):**
      - `country_bread` (`meal`, `+15 ⚡`), `berry_yogurt` (`meal`, `+20 ⚡`), `honey_muffin` (`meal`, `+25 ⚡`), `strawberry_cake` (`meal`, `+32 ⚡`), `golden_custard_pie` (`meal`, `+40 ⚡`, `+15` max Energy today)
    - **Crafted Drinks (Juice & Jam Press):**
      - `carrot_juice` (`drink`, `+15 ⚡`), `honey_lemonade` (`drink`, `+22 ⚡`), `blueberry_smoothie` (`drink`, `+30 ⚡`), `starfruit_elixir` (`drink`, `+35 ⚡`, `+15` max Energy today)
  - Enforce a per-local-day **Fullness Limit** of **`3` Meals** and **`2` Drinks** (`YYYY-MM-DD`).
  - Eating an item consumes `1` unit from `farm.barn`, increments `mealsUsed` or `drinksUsed`, adds `tempCapBonus` first if present, and restores `energyRestore` clamped to the new effective max **Farm Energy**.
  - Attempting to eat when the matching daily cap is reached (`mealsUsed >= 3` or `drinksUsed >= 2`) must not consume the item and must show a playful, Grade 3–5-appropriate speech toast (`"I'm full, I can't eat more today!"` / `"Enough drinks for today — I'm all hydrated!"`).
  - Prevent wasteful eating when **Farm Energy** is already at effective max (unless the item also grants a `tempCapBonus` not yet applied or user explicitly still gains cap) with a gentle toast (`"Already full of energy!"`).

- **REQ-5 (HUD Energy Pill, Lunchbox Popover & Storage Barn Integration):**
  - Add a compact `⚡ current/max` **Farm Energy** pill in the **Arcade Farm** top HUD bar (amber highlight when `< 20%` remaining) while preserving the zero-scroll `1280×720` **Farm Yard** layout.
  - Clicking the **Farm Energy** pill toggles a lightweight **Lunchbox** popover showing:
    - Current **Farm Energy** bar and daily **Fullness Limit** badges (`Meals X/3`, `Drinks Y/2`).
    - All currently owned edible items from **Storage Barn** with their existing sprites, owned `×N` count, `+⚡` restore value (and `+15 Max Today` badge on top-tier feasts), and 1-click **Eat / Drink** action.
    - Empty-state guidance when the player owns no edible items (linking to **Farm Yard** / **Workshops** / learning games).
  - Support full keyboard navigation (`Tab`, `Enter`/`Space`, `Esc` to close) and clean teardown on pause, restart, and `returnToMenu()`.

- **REQ-6 (Profile Persistence, Cloud Sync & Academic Isolation):**
  - Keep `profile.farm` well under the `12 KB` budget and preserve `v1` JSON export/import backward compatibility.
  - Update `mergeProfiles()` in `shared/profile.js` so `Cozy Hammock` unlock merges monotonically (`||`) while `farm.energy` follows newer `farm.updatedAt` (with local-day normalization on load).
  - Keep **Farm Energy** and **Lunchbox** metrics 100% hidden from Hub **Parent Report**, `exportProfileCSV()`, and **Parent & Teacher Portal** (`parent.html`).

## Non-Goals (Out of Scope)

- No caffeine, coffee, or energy-drink items or themes (Grade 3–5 school-friendly nutrition framing only).
- No slow real-time passive Energy regen timer (recharge comes from local midnight reset, learning game runs, and **Lunchbox** snacks).
- No new 5th **Kitchen / Café** building on the fixed 11-landmark **Farm Yard** in `v1`.
- No new PNG sprite assets required for `v1` (reuses existing `assets/farm/` crop and crafted product sprites).
- No modal quiz gates or negative health/sickness penalties.

## Open Questions

- None (all design decisions locked in Wayfinder Rounds 1–3).
