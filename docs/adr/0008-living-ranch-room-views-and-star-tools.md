# Living Ranch Farm Yard, Illustrated Room Views, and Star-Unlocked Farm Tools

Replace **Arcade Farm**'s Split Ranch Workbench layout (bottom Animal Pasture card strip, duplicate top Scenic Decor DOM bar, and persistent right-hand Workbench sidebar) with a fixed single-screen 2.5D **Farm Yard** (`1280×610`) where all homestead landmarks—3×6 crop plots, 4 **Animal Pens**, 4 **Workshops**, **Storage Barn**, **Order Board**, and 8 **Scenic Decor** spots—are directly clickable in the world. Clicking any landmark opens a full-stage **Room View** with its own illustrated background (10 unique `.jpg` scenes across 4 room archetypes) while keeping the top HUD live, and bulk/quick convenience actions (`Water All` at `40 ⭐`, `Harvest All` at `60 ⭐`, and exterior 1-tap `Ranch Bell` collection at `80 ⭐`) move behind permanent **Stars**-unlocked **Farm Tools** so Lv 1 starts tactile and hands-on while giving **Stars** a strong multi-week learning-game sink.

## Considered Options

- **Keep Split Ranch Workbench and move only Animal Pens onto the canvas:** Rejected because leaving Workshops, Storage Barn, and Order Board in a persistent right-hand tab list preserves a form-like dashboard feel instead of a cohesive, real-life ranch.
- **Right slide-over drawer or centered modals for buildings:** Rejected in favor of full-stage **Room Views** with dedicated background art so stepping into the Chicken Coop, Bakery, or Storage Barn feels immersive and provides large, kid-friendly hit targets on `1280×720` Chromebooks.
- **Pannable/zoomable isometric map:** Rejected because trackpad panning on school Chromebooks lets younger students lose track of crops or ready badges offscreen; a fixed single-screen homestead vista keeps every zone visible at a glance.
- **Keep `Water All` and `Harvest All` free from Lv 1:** Rejected because free bulk buttons bypass the hands-on early-game ranch feel and miss a high-motivation **Stars** progression goal tied to learning games.

## Consequences

- Extends `profile.farm` in `shared/profile.js` with `tools: { sprinkler: false, harvester: false, ranchBell: false }` (merged monotonically across cloud snapshots alongside other permanent **Stars** unlocks per ADR `0006`, with parity asserted in `scripts/test-farm.js`).
- Adds 2 matching exterior transparent PNG sprites (**Storage Barn**, **Order Board**) and 10 compressed `.jpg` **Room View** backgrounds (~1 MB total, `file://`-safe) under `assets/farm/`.
- Preserves a slim top **Yard Toolbar** (`Quick-Plant`, plus locked/unlocked `Water All` and `Harvest All` buttons displaying Star prices before unlock), HUD buttons (`Upgrades`, `Neighbors`, `Decor`, `Almanac`), full keyboard/screen-reader parity for all **Farm Yard** landmarks, and the focused **Neighbor Farm** visit view.
