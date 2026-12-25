# Requirements — Arcade Farm Livestock Care, Growth & Product Quality

- **Slug:** `farm-livestock-care`
- **Status:** `Done`
- **Tracking:** GitHub Issue (`#29`), ADR `0014` (`docs/adr/0014-arcade-farm-livestock-care-growth-and-quality.md`), ADR `0016` (`docs/adr/0016-open-floor-living-habitat-ranch-tools-and-unified-host.md`)

## Goal

Add cozy, kid-safe daily livestock care to **Arcade Farm** (**Chicken Coop**, **Cow Barn**, and **Golden Duck Pond**) with individual named animals, baby-to-adult growth stages, daily `Feed` / `Water` / `Pet` actions, raw forage plus crop byproducts, **Animal Bond** (`0–5` hearts) driving **Product Quality** (`Normal`, `Silver`, `Gold`), and a hireable **Ranger Leo** **Ranch Chore Shift**.

## Functional Requirements

- **REQ-1 (Individual Livestock Records & Migration):**
  - Replace the flat pen-level timer in livestock **Animal Pens** (`chicken`, `cow`, `golden_duck`, max `3` animals per pen) with individual animal records storing `id`, `name`, `stage` (`baby` | `adult`), `growthDays`, `bond` (`0–100`), daily flags (`careDate`, `fedToday`, `wateredToday`, `pettedToday`), and per-animal production state (`startedAt`, `readyAt`, `durationMs`, `readyQuality`).
  - Support optional player renaming of each animal inside its **Animal Pen** **Room View**.
  - Migrate existing saved animals (`pen.count >= 1`) as `stage: 'adult'` with cozy default names, `bond: 0`, and cleared daily care flags so returning players do not lose existing production.
  - Keep **Bee Apiary** (`bee`) exempt from individual records, daily care, petting, and growth stages; hives continue on their slower nectar-fed timer without requiring daily attention.

- **REQ-2 (Baby-to-Adult Growth Stages):**
  - Newly purchased livestock from **Farm Shop** start with `stage: 'baby'` and `growthDays: 0`, and cannot start daily production until reaching `stage: 'adult'`.
  - Advance `growthDays` by `+1` on each local day (`YYYY-MM-DD`) the baby is fed:
    - **Chick → Hen** (`chicken`): `2` fed days.
    - **Calf → Dairy Cow** (`cow`): `4` fed days.
    - **Duckling → Golden Duck** (`golden_duck`): `3` fed days.
  - Missing a day pauses growth with zero sickness, death, or progress reset.
  - Players may `Water` and `Pet` babies daily to build **Animal Bond** before maturity.
  - Render baby animals using scaled-down existing species sprites in v1 (dedicated baby sprites tracked in `#30`).

- **REQ-3 (Daily Care Rhythm & Zero-Punishment Reset):**
  - Reset daily care flags (`fedToday`, `wateredToday`, `pettedToday`) at local midnight (`YYYY-MM-DD`).
  - Allow each animal to be **Fed**, **Watered**, and **Petted** once per local day:
    - **Feed:** `1` **Farm Energy** per animal (waived during **Ranch Chore Shift**).
    - **Water:** `0` **Farm Energy**.
    - **Pet:** `0` **Farm Energy**.
  - For adult animals, feeding requires any previous ready product (`readyQuality`) to be collected first (preventing silent overwrite), starts that day's single production cycle (`20m` Hen, `45m` Dairy Cow, `2h` Golden Duck; `-25%` when using **Feed Mill** feed), and produces `1` item per cycle once the timer completes.
  - Missing a day leaves animals napping happily with zero **Animal Bond** decay, zero sickness, and zero death.

- **REQ-4 (Open-Choice Crop Feeding, Milled Feed & Crop Harvest Byproducts — ADR `0016`):**
  - Allow **Feed Mill** feed, species **Favorite Crops**/forage, and any other harvested crop or forage item in **Storage Barn** across 3 bond tiers:
    - **Milled Feed** (`chicken_feed`, `cow_feed`, `duck_feed`): `+8` **Animal Bond** and `-25%` production cycle duration.
    - **Favorite Crops / Forage**: `+6` **Animal Bond** + happy hop reaction (`wheat`/`corn`/`strawberry` for Chicken; `hay`/`wheat_straw`/`corn_stover`/`carrot`/`lettuce` for Cow; `corn`/`lettuce`/`blueberry`/`pumpkin` for Golden Duck).
    - **Other Barn Crops / Forage**: `+3` **Animal Bond** (exotic crops tagged `(Rare)` and protected by `2`-tap confirmation).
  - Harvesting **Wheat** awards `+1 wheat_straw` and harvesting **Corn** awards `+1 corn_stover` in **Storage Barn**; **Farm Shop** sells `hay`.
  - Add a non-blocking **Farm Almanac** California dairy science fact explaining **wheat straw** and **corn stover** roughage.

- **REQ-5 (Animal Bond & Split Product Quality):**
  - Track **Animal Bond** on a `0–100` scale (`20` pts per heart, `0–5` hearts) with zero decay:
    - Daily **Pet:** `+4` pts.
    - Daily **Water:** `+2` pts.
    - Daily **Raw Feed:** `+4` pts (`+10/day` total).
    - Daily **Milled Feed:** `+8` pts (`+14/day` total).
  - Map **Animal Bond** to **Product Quality** on collect:
    - `0–1` hearts (`0–39` pts): **Normal** (`egg`, `milk`, `golden_egg`) — `1×` sell value.
    - `2–3` hearts (`40–79` pts): **Silver** (`egg_silver`, `milk_silver`, `golden_egg_silver`) — `+25%` sell value (rounded up).
    - `4–5` hearts (`80–100` pts): **Gold** (`egg_gold`, `milk_gold`, `golden_egg_gold`) — `+50%` sell value (rounded up).
  - Store `Silver` and `Gold` products as distinct items in **Storage Barn** (using existing sprite with quality tint/badge in v1; dedicated sprites tracked in `#31`).
  - **Workshops** accept any quality of an input product and automatically consume lowest quality first (`Normal` → `Silver` → `Gold`) so players do not accidentally spend higher-value goods on basic crafts.
  - **Order Board** direct value credits higher sell value when fulfilling with higher-quality goods.

- **REQ-6 (Ranger Leo Ranch Chore Shift & Ranch Bell Synergy):**
  - Add a **Hire Ranger Leo** button for a daily **Ranch Chore Shift** (`25` **Farm Coins**/day, keyed by local `YYYY-MM-DD`).
  - When active for today, **Ranger Leo** automatically feeds (milled feed preferred, then raw feed/forage from **Storage Barn**), waters, and pets all unlocked livestock animals at `0` **Farm Energy**.
  - If **Storage Barn** lacks feed for an animal, Leo still waters and pets that animal and shows a friendly notice listing the missing feed.
  - Owning the permanent **Ranch Bell** (`80 ⭐`) **Farm Tool** waives **Ranger Leo**'s `25` **Farm Coins**/day fee permanently.

- **REQ-7 (Open-Floor Living Habitat, Ranch Tools & Anchored Care UI — ADR `0016`):**
  - Render unlocked livestock **Animal Pen** **Room Views** (`chicken`, `cow`, `golden_duck`) as an unframed open-floor **Living Habitat** directly over the illustrated floor/pond (no opaque `.room-stage-frame` box), with per-scene perspective trapezoid roam bounds, `Y`-depth sprite scaling (`0.84x–1.08x`), `Y`-sorted `z-index`, right-edge clearance for **Ranger Leo**'s **Room Host** column, and a compact translucent welcome prompt when `0` animals are owned.
  - Split tactile product collection by `collectMode`: birds (`ground_drop`: `chicken`, `golden_duck`) spawn collectible eggs directly on the floor/shore (`click` or `drag-sweep` pickup), while mammals (`tool`: `cow`) provide a free in-room **`🪣 Milk Pail`** **Ranch Tool** on the bottom dock (cursor follower + accessible popover button).
  - Display at most one calm, non-punitive overhead status cue on roaming animals (`★`/`🪣` ready, `🌾` hungry when idle & unfed, `zzz` resting), explicit stage label + `🌾`/`💧`/`💖` completion pips on bottom roster chips, a header `ℹ️ Science Note` + `🔊` read-aloud button, and an animal-anchored care popover with horizontal visual feed pills (`Milled`, `Favorite`, owned crops, `2`-tap `(Rare)` confirm).
  - Dock **Ranger Leo**'s **Ranch Chore Shift** trigger inside his **Room Host** card rather than a detached center-stage banner (shift contract mechanics tracked separately).
  - Keep `profile.farm` compact and well under the `12 KB` cloud sync cap, with `mergeProfiles()` preserving per-animal records safely.

## Non-Goals (Out of Scope)

- Dedicated illustrated baby animal sprites (`Chick`, `Calf`, `Duckling`) — tracked in `#30`.
- Dedicated `Silver` / `Gold` product artwork or Silver/Gold crafted **Workshop** outputs — tracked in `#31`.
- Changes to **Bee Apiary** (`bee`) production cadence, petting, or growth stages.
- Any animal sickness, death, or **Animal Bond** decay penalties.
- Any in-farm quizzes or academic metrics inside **Parent Report** / **Parent & Teacher Portal**.

## Open Questions

- None (all decisions resolved via `/grill-with-docs` and recorded in ADR `0014`).
