# Arcade Farm Living Habitat and Open-Choice Crop Feeding

We upgraded the **Chicken Coop**, **Cow Barn**, and **Golden Duck Pond** **Room Views** from static HTML cards to a **Living Habitat** where individual animals walk, run, and rest autonomously inside safe floor or pond bounds, using `6` single-frame transparent PNG sprites (`chick`, `hen`, `calf`, `cow`, `duckling`, `golden_duck`) animated via lightweight CSS/JS transforms rather than multi-frame sprite sheets. Roaming lives **Room View**-only for v1 while the exterior **Farm Yard** keeps its existing pen sprites. Tapping an animal (or its chip in a compact bottom roster strip) pauses it and opens an anchored care popover for `Pet`, `Feed`, `Water`, `Rename`, and `Collect`; petting an already-petted animal remains a free cosmetic heart burst with `+0` **Animal Bond**. Crop feeding opens to **any** harvested crop or forage item in the **Storage Barn** across three bond tiers: **Feed Mill** feed (`+8` bond, `-25%` timer), **Favorite Crop** (`+6` bond, happy hop), and any other crop (`+3` bond), with exotic crops (`golden_apple`, `rainbow_melon`, `starfruit`) sorted last and tagged `(Rare)` to prevent accidental feeding.

## Considered Options

- **Multi-frame sprite sheets per animal state**: Smoother drawn limbs, but multiplied asset generation cost and style-drift risk across `6` character variants (`walk`, `run`, `rest`).
- **Separate resting/sleeping PNG sprites (`12` total)**: Added bespoke sleeping poses, but doubled art overhead when a soft pose transform plus floating `zzz` achieves a cozy rest state cleanly.
- **Strict species feed whitelist**: Kept feeding realistic and narrow, but blocked kids from experimenting with other crops they grew in the **Farm Yard**.
- **Roaming animals on the exterior Farm Yard**: More visible at a glance, but crowded the fixed `1280×720` exterior layout and added animation cost outside the habitat view.

## Consequences

- Closes the dedicated baby-sprite art gap tracked in `#30` by shipping `chick`, `calf`, and `duckling` alongside `hen`, `cow`, and `golden_duck` sprites in `assets/farm/`.
- **Bee Apiary** stays unchanged on its existing nectar-fed hive cycle.
- All animations must pause while an animal's care popover is open, stop cleanly on `returnToYard()` / `returnToMenu()`, and respect `prefers-reduced-motion`.
- **Golden Duck Pond** uses soft water ripples instead of dust puffs during `run` bursts.
