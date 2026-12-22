# Arcade Farm Shop, Pre-Bought Inventory, and Enlarged Single-Screen Field

We added an 11th **Farm Yard** landmark—**Farm Shop** (opening a full-stage **Room View**)—where players buy **Seeds** (in packs) and livestock before planting or raising them, with all bought **Seeds** stored under a non-sellable `Seeds` category in **Storage Barn** and surfaced directly on the bottom **Hand Tools** dock. Unlocking an **Animal Pen** now builds an empty habitat at its existing unlock cost so players separately buy their first and extra animals in **Farm Shop** (existing saves with animals remain intact), backed by starter Wheat **Seeds** and an emergency free Neighbor Seed Gift if a student ever hits a zero-seed, zero-coin softlock. To showcase plant artwork without adding camera controls, we enlarge the central 3×6 crop field on the fixed single-screen **Farm Yard** by raising the backdrop horizon (~43% to ~28%), tightening perimeter landmark footprints, and uncapping plot tile scaling.

## Considered Options

- **Instant pay-on-plant and bundled starter animals (prior behavior)**: Lower friction, but removed budgeting, pre-purchase planning, and the distinction between constructing an **Animal Pen** and buying livestock.
- **HUD Shop modal + separate Backpack**: Avoided adding an 11th **Farm Yard** landmark, but broke the tactile **Room View** pattern for buildings and split inventory across two places.
- **Pan-and-zoom scrollable farm world**: Allowed an arbitrarily large crop field, but introduced camera-control friction for Grade 3–5 students and broke the fixed single-screen **Farm Yard** invariant.

## Consequences

- **Storage Barn** becomes the single inventory home across categories (`Seeds`, `Crops`, `Animal Goods`, `Feed`, `Crafted`), while the **Hand Tools** `Seeds (2)` picker filters to owned **Seeds** and links straight to **Farm Shop** when empty.
- Animals in **Farm Shop** stay locked until their matching **Animal Pen** is unlocked, preventing homeless livestock purchases.
- **Farm Shop** sits in the open bottom-right perimeter gap (between **Golden Duck Pond** and **Juice & Jam Press**) so all 11 landmarks ring the enlarged central field cleanly.
