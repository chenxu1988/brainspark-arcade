# Arcade Farm Hand Tools, Tool Dock, and Tactile Soil Lifecycle

Introduce four free manual **Hand Tools** (**Hoe**, **Seeds**, **Watering Can**, and **Sickle**) displayed in a compact, illustrated **Tool Dock** anchored next to the 3×6 crop field in **Arcade Farm**, paired with an explicit plot `soilState` lifecycle (`untilled` → `tilled` → `growing` → `ready` → `stubble`) and darker wet-soil vs. lighter dry-soil rendering across all four **Soil Tiers**. Kids click a tool (or press keys `1–4`) and either click or click-and-drag across plots to clear stubble and till soil (**Hoe**), plant (**Seeds**), water (**Watering Can**), or harvest (**Sickle**), while keeping **Stars**-unlocked **Farm Tools** (`Irrigation Sprinkler` for `Water All`, `Harvest Helper` for `Harvest All`, and `Ranch Bell`) as permanent automation upgrades.

## Considered Options

- **1-tap direct water on unwatered growing plots (no tool bar):** Rejected because a hands-on tool loop (till → plant → water → harvest → clear stubble) makes the early ranch feel tactile and immediately shows kids where free watering lives alongside locked `Water All`.
- **5 separate Hand Tools (dedicated Shovel/Rake to clear stubble before Hoe):** Rejected because 5 manual steps across 18 plots (`90` clicks per cycle) creates repetitive tedium for Grade 3–5 students; combining stubble clearing and tilling into the **Hoe** preserves the full farm rhythm in 4 tools.
- **Auto-selecting the "smart" Hand Tool on load:** Rejected to keep tool state explicit and predictable—no tool is silently swapped behind the player's back, and clicking a plot with no tool or the wrong tool gently pulses the required tool in the **Tool Dock**.
- **Rendering the Tool Dock inside the `<canvas>`:** Rejected because the `1280×610` **Farm Yard** already packs 4 **Animal Pens**, 4 **Workshops**, **Storage Barn**, **Order Board**, and 8 decor slots; a DOM overlay **Tool Dock** hugging the field avoids landmark overlap and guarantees crisp sprites, tooltips, and full keyboard/screen-reader parity.

## Consequences

- Extends each plot object in `profile.farm.plots` (`shared/profile.js`) with `soilState: 'untilled' | 'tilled' | 'stubble'` (new/newly unlocked plots start `untilled`; existing saved empty plots without `soilState` migrate to `tilled` so returning saves are not blocked; multi-harvest regrow skips `stubble` until final harvest).
- `Harvest All` (**Harvest Helper**, `60 ⭐`) leaves final-harvested plots cleanly `tilled` rather than `stubble`, reinforcing its value as a permanent **Stars** automation upgrade.
- Unifies active seed selection into the **Tool Dock**'s **Seeds** slot and removes the duplicate `Quick-Plant` button from the top toolbar.
- Clicking an already-watered growing plot (or toggling **Inspect** / deselecting the active **Hand Tool**) opens the plot Action Popover for **Fertilizer**, **Star Instant-Finish**, and the **Farm Almanac** science note.
- Adds 2 illustrated PNG tool sprites (`icon-hoe.png`, `icon-sickle.png`) to `assets/farm/` (reusing `icon-water-can.png` and crop sprites for **Seeds**) and draws dry/wet soil shading and crop stubble procedurally on the isometric canvas.
