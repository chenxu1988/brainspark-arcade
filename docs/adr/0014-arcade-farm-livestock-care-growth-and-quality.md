# Arcade Farm Livestock Care, Growth Stages, and Split Product Quality

We replaced the flat pen-level livestock timer in **Chicken Coop**, **Cow Barn**, and **Golden Duck Pond** with individual named animal records that track daily `Feed`, `Water`, and `Pet` actions (resetting at local `YYYY-MM-DD`, zero decay or sickness on missed days), a baby-to-adult growth stage (Chick `2` fed days, Calf `4` fed days, Duckling `3` fed days) before production begins, and a `0–5` heart **Animal Bond** (`0–100` pts) that maps to three distinct **Product Quality** items (`Normal`, `Silver`, `Gold`) stored separately in the **Storage Barn**. **Bee Apiary** stays exempt from daily care, petting, and growth stages because hives produce on their slower nectar cycle rather than daily livestock chores. Players may feed raw crops/forage (including new **Wheat Straw** and **Corn Stover** crop harvest byproducts for cows alongside **Hay**) or **Feed Mill** feed (bonus **Animal Bond** and `-25%` cycle time), and may hire existing **Room Host** **Ranger Leo** for a daily **Ranch Chore Shift** (`25` **Farm Coins**/day, waived permanently by the `80 ⭐` **Ranch Bell**) to automate livestock care at `0` **Farm Energy**.

## Considered Options

- **Unified Storage Barn stack + instant Coin bonus (Soil Tier pattern)**: Avoided adding `6` Silver/Gold item IDs, but felt less tangible than holding and selling distinct `Silver` and `Gold` eggs and milk.
- **Doubling Workshop recipes for Silver/Gold outputs**: Deepened crafting chains, but doubled recipe and **Order Board** complexity; instead **Workshops** accept any quality and auto-consume lowest quality first.
- **New Ranch Hand NPC for automation**: Added a dedicated farmhand character, but duplicated **Ranger Leo**'s existing `Animal Caretaker` role and required new portrait art.
- **Friendship decay toward a Heart Floor**: Matched **Room Host** NPCs, but penalized kids who miss days due to school or weekends.

## Consequences

- Existing saved animals migrate as **adult** with default names and `0` **Animal Bond** so returning players keep producing immediately; newly purchased livestock start as **baby** (rendered with scaled-down existing animal sprites until dedicated baby art is added).
- **Storage Barn** adds `6` quality item IDs (`egg_silver`, `egg_gold`, `milk_silver`, `milk_gold`, `golden_egg_silver`, `golden_egg_gold`) plus forage items (`hay`, `wheat_straw`, `corn_stover`), requiring compact save serialization to stay well under the `12 KB` `profile.farm` payload budget.
- **Ranch Bell** (`80 ⭐`) pivots from a simple exterior button to permanently waiving **Ranger Leo**'s daily **Ranch Chore Shift** fee.
