# Arcade Farm Plot Events and Active-Play Withering

We introduced **Plot Events** (**Garden Bugs**, **Curious Crows**, and **Wild Weeds**) on planted **Farm Yard** plots starting at **Farm Level** 2, with a 3-minute active-play countdown that withers neglected crops into `stubble` (losing 1 harvest on multi-harvest crops, while keeping Star-unlocked Exotic crops immune to withering). Events only spawn during active farm visits (capped at 2 active plots, 15-minute roll cooldown) and their countdown pauses whenever the player leaves **Arcade Farm** or closes the tab, so Grade 3–5 students never return from school or sleep to a dead farm. Clearing an event is a direct 1-tap action costing `1` **Farm Energy** for `+5` **Farm Level** XP (with a `0`-Energy / `0`-XP emergency fallback to prevent soft-locks), `Harvest All` skips affected plots until cleared, and placing the existing `Friendly Scarecrow` decor wards off **Curious Crows** across the **Farm Yard**.

## Considered Options

- **Zero-penalty bonus only**: Preserved the original zero-withering invariant from `specs/arcade-farm/requirements.md`, but removed real stakes and made `Friendly Scarecrow` purely cosmetic.
- **Offline real-time withering**: Matched classic farm games, but would punish Grade 3–5 students for attending school or sleeping between sessions.
- **Multi-unit harvest yield rework (partial loss)**: Allowed pests to eat a fraction of a plot's yield, but required rebalancing the entire 1-unit-per-plot **Storage Barn**, **Order Board**, and **Workshop** economy.

## Consequences

- Relaxes the original zero-withering rule in `specs/arcade-farm/requirements.md` strictly for active-session **Plot Events** on non-Exotic crops; offline time and idle **Animal Pens** remain 100% penalty-free.
- Gives `Friendly Scarecrow` (`400` **Farm Coins**, Lv1) functional crow-warding utility while keeping all other decor cosmetic.
- Keeps the 1-crop-per-plot economy and 4-tool **Hand Tools** dock intact without adding a 5th manual tool.
