# Requirements — Arcade Farm Meta-Game & Cross-Game Economy

- **Slug:** `arcade-farm`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FARM-1`) / Linear (`FEN-87`)

## Goal

Deliver **Arcade Farm**, a persistent, 100% quiz-free QQ Farm / Happy Farm-inspired reward sanctuary (`games/arcade-farm/`) fueled by the 14+ learning games via a dual-currency economy (**Stars** as premium learning-only currency + **Farm Coins** as normal soft currency), featuring real-time growth timers (`Date.now()`), zero crop withering, 15 crops, 4 Soil Tiers, 4 Animal Pens, 4 Workshops, an unlocked-only Order Board, 25 Farm Levels, scenic decor/themes, and 2 friendly offline California NPC Neighbor Farms.

## Functional Requirements

- **REQ-1 (Dual-Currency Economy & Learning-to-Farm Bridge):**
  - Keep **Stars** (`⭐`) strictly learning-only (`+1–3 ⭐` per valid learning run, `+2 ⭐` per Daily Quest, `+3 ⭐` Daily Chest, and Streak Milestones at 7/14/30/60/100/180 days). Spend Stars in **Arcade Farm** only on permanent prestige unlocks (Soil Tiers, workshop queue slots 3–5, Plots 13–18, 3 Exotic crops, Golden Duck Pond, 3 Prestige Backdrop Themes, 5 Prestige Decor pieces — `1,659 ⭐` total) plus optional **Star Instant-Finish** (`1/2/3 ⭐`). Never gate core farm progression behind Stars.
  - Award **Farm Coins** (`🪙`) from valid learning runs via `ArcadeProfile.recordSession()` (`<80%` accuracy = `25 🪙`, `80–94%` = `40 🪙`, `95%+` = `60 🪙`), Daily Quest completion (`+30 🪙` each), and Daily Chest (`+60 🪙`). **Smart Review** runs earn full Farm Coins; **Practice Drills** earn `0 🪙`.
  - Apply soft daily diminishing returns after 8 valid runs/day (runs 1–8 earn 100% Farm Coins; run 9+ earn 50% Farm Coins, never `0`), keyed by local `YYYY-MM-DD`.
  - Grant every profile a one-time, idempotent **Starter Grant** (`100 🪙` + 3 Normal-soil plots + 3 starter Wheat in Barn) plus a one-time retroactive bonus for existing/imported pre-Farm profiles (`min(200, priorValidRuns * 10) 🪙`).
  - Grant zero direct learning Run Boost tokens; speedups are purchased inside **Arcade Farm** only.

- **REQ-2 (Plots, Land Expansion & Cumulative Soil Tiers):**
  - Start with 3 unlocked plots and expand up to 18 plots (`3×6` grid): Plots 4–12 unlock via **Farm Level** + **Farm Coins** (`7,450 🪙` total), and Plots 13–18 unlock via **Farm Level** + **Stars** (`140 ⭐` total).
  - Support 4 permanent per-plot **Soil Tiers** (`Normal`, `Red 8 ⭐`, `Black 15 ⭐`, `Gold 25 ⭐`; `864 ⭐` across all 18 plots) with cumulative bonuses: `Red` (`-15%` growth time, `+20%` harvest net profit), `Black` (`-30%` time, `+40%` profit), `Gold` (`-45%` time, `+60%` profit, plus unlocks planting Exotic crops).
  - Pay out the Soil Tier Coin bonus (`+20% / +40% / +60%` of base harvest net profit, minimum `+1 / +2 / +3 🪙` per harvest) immediately on harvest click with floating `+🪙` feedback so Barn stacks remain unified (`barn[cropId]`).

- **REQ-3 (Crops, Real-Time Timers, Watering & Speedups):**
  - Include 15 crops (12 core `5m–8h` crops + 3 Exotic Star-unlocked crops on Gold Soil).
  - Support 3-harvest regrow crops (Tomato, Strawberry, Blueberry, Golden Apple, Starfruit) where harvests 2 and 3 regrow at 50% of initial growth time and auto-clear after harvest 3.
  - Enforce zero crop withering and zero spoilage.
  - Allow 1 free **Water** action per active crop cycle (`-10%` remaining time + splash animation, stacking with Soil Tier), 1 **Fertilizer** per active cycle (`15 🪙` in Farm Shop, `-15m` on a plot, animal pen, or workshop), and **Star Instant-Finish** (`1 ⭐` for `<=30m`, `2 ⭐` for `31m–2h`, `3 ⭐` for `>2h` remaining).

- **REQ-4 (Zero-Punishment Animal Pens):**
  - Provide 4 **Animal Pens** (max 3 animals/pen; buying a pen bundles the 1st animal free; slots 2–3 cost Farm Coins): **Chicken Coop** (Lv2, `250 🪙`, 20m → Egg `7 🪙`), **Cow Pasture** (Lv5, `600 🪙`, 45m → Milk `12 🪙`), **Bee Apiary** (Lv9, `1,200 🪙`, 90m → Honey `14 🪙`), and **Golden Duck Pond** (Lv12, `50 ⭐`, 2h → Golden Egg `24 🪙`).
  - Require pen-specific **Animal Feed** crafted in the **Feed Mill** to start each production cycle; unfed animals nap happily with zero sickness, hunger penalties, or death.

- **REQ-5 (Non-Blocking FIFO Workshops & Crafting Chains):**
  - Provide 4 **Workshops** (**Feed Mill** Lv2 `150 🪙`, **Dairy** Lv4 `500 🪙`, **Bakery** Lv6 `1,000 🪙`, **Juice & Jam Press** Lv10 `2,000 🪙`) across 17 recipes (`+28–33%` value-add over raw inputs; Feed Mill yields 2 feed per craft).
  - Each Workshop starts with 2 serial FIFO queue slots (expandable to 5 via `5 / 10 / 15 ⭐` per station = `120 ⭐` total) and a non-blocking `readyTray` that pops completed items offline deterministically without blocking subsequent queued crafts.

- **REQ-6 (Unlimited Barn, Direct Sell, Order Board & 25 Farm Levels):**
  - Provide unlimited **Barn** storage in `v1` and 1-click **Direct Sell** at base sell value anytime.
  - Provide an **Order Board** (`2` slots at Lv1 → `3` at Lv4 → `4` at Lv8) that generates requests strictly from crops, animals, and workshops the player has already unlocked/built, allows free discard with a 15-minute refresh cooldown, pays `+30%` Coins + `~2×` base item XP, and offers 1 **Daily Special** order per local day paying `+50%` Coins + `~3×` XP.
  - Implement 25 **Farm Levels** (`0` → `82,000 XP`) awarding catalog unlocks and `50–300 🪙` level-up bonuses.

- **REQ-7 (Split Ranch Workbench UI, Chromebook Ergonomics & Decor):**
  - Render the **Variant B (`Split Ranch Workbench`)** layout (`FEN-92`) under `Daylight Theme` (`data-theme="daylight"`) in a zero-scroll `1280×720` Chromebook frame: left `~65%` open Farm Yard (Quick-Plant / `Harvest All` / `Water All` strip + `3×6` Soil Grid + 4-pen Animal Pasture row) and right `~35%` always-visible tabbed workbench (`Orders`, `Craft`, `Barn`).
  - Support smart 1-click harvest/collect, Quick-Plant + compact inline Seed Picker popover, growing-item popover (`Water -10%`, `Fertilizer -15m`, `Star Instant`), and full keyboard navigation (`Tab` / Arrow keys / `Enter` / `Space` / `Esc`).
  - Support 8 fixed scenic decor slots (`~15,000 🪙` Coin decor + `180 ⭐` Prestige decor) and 4 swappable **Farm Backdrop Themes** (Default California Valley + 3 Star Prestige themes `40/60/80 ⭐`).

- **REQ-8 (Offline Neighbor Farms & Optional Farm Almanac):**
  - Include 2 offline California NPC **Neighbor Farms**: **Sunny Rosa** (Lv1, SoCal Citrus & Flower Grove) and **Ranger Leo** (Lv4, Sierra Berry & Bee Meadow), each with 3 daily zero-stealing chores (`+10 🪙` + `+5 Farm XP` each; completing 3/3 grants 1 free **Fertilizer**; resets at local midnight `YYYY-MM-DD`).
  - Surface optional California plant/animal science facts strictly in non-blocking `(i)` tooltips and a **Farm Almanac** tab inside the Barn/Reference view (never modal gates or quizzes).

- **REQ-9 (Arcade Hub & Learning Game Bridge):**
  - Display a `🪙` **Farm Coins** pill in the Hub `.profile-bar` alongside `#hub-stars`.
  - Render an always-visible **Arcade Farm** spotlight strip above Subject/Grade filters (keeping **Arcade Farm** out of `#games-grid`) showing an on-demand `Date.now()` ready badge (`🌾 N ready!`, `👋 Neighbors`, or `🌱 Start Your Farm!`).
  - Update the shared `ArcadeShell` post-game end-screen helper across all learning games to display earned `🪙 +N Farm Coins` and a direct `🌾 Visit Arcade Farm` CTA (with ready badge when items wait).

- **REQ-10 (Profile Storage, Time-Safety, Cloud Sync & Academic Isolation):**
  - Store `profile.farm` (`schemaVersion: 1`, `< 12 KB` payload cap under the `256 KB` Cloudflare D1 limit) inside `arcadeProfiles` via `shared/profile.js`, preserving `v1` JSON export/import backward compatibility.
  - Implement hybrid `mergeProfiles()` (monotonic `xp`, `level`, `starterGranted`, unlocks, soil tiers, plot/pen/workshop capacities; newer `farm.updatedAt` wins for `coins`, `barn`, active timers/queues, `orders`, and equipped `decor`).
  - Use UTC epoch ms (`Date.now()`) for all timers with `[0, durationMs]` backward clock-jump clamping and zero forward-jump penalties; use `getLocalDateKey()` (`YYYY-MM-DD`) for daily resets.
  - Keep **Arcade Farm** and **Farm Coins** 100% hidden from the Hub **Parent Report** modal, `exportProfileCSV()`, and **Parent & Teacher Portal** (`parent.html`).

- **REQ-11 (QQ Farm Art Pack, Unified Audio & Verification Parity):**
  - Ship crisp illustrated 2D RGBA `.png` sprites and `.jpg` backdrops under `assets/farm/` (`<= 3.8 MB` total, `.png <= 150 KB`, `.jpg <= 400 KB`, zero emoji placeholders in production, zero CSS box borders masking sprites, `PLAT-9`).
  - Reuse `../../assets/audio/bgm-fraction.mp3` (with pastoral `ChiptuneSequencer` fallback) and add 7 procedural Web Audio farm SFX cues to `shared/audio.js` (`PLAT-4`, ADR `0003`); no auto-TTS during farm play, optional `🔊` Almanac read-aloud with **Audio Ducking** and `stopSpeech()` teardown.
  - Run `file://`-safe (`PLAT-1`), IIFE-wrapped, `ArcadeShell.create()`-managed, and pass `node scripts/check-all.js` (`PLAT-6`).

## Non-Goals (Out of Scope)

- No in-farm academic quizzes or modal trivia gates (**Arcade Farm** stays a 100% quiz-free reward sanctuary).
- No real-time multiplayer neighbor visiting, trading, or crop stealing in `v1`.
- No crop withering, spoilage, or animal sickness/death penalties.
- No **Arcade Farm** or **Farm Coins** metrics in Hub **Parent Report**, CSV exports, or **Parent & Teacher Portal**.
- No freeform pixel drag-and-drop decor editor (fixed 8 scenic slots + backdrop themes only).

## Open Questions

- None (all decisions locked across `FEN-88`–`FEN-92`, `FEN-99`–`FEN-101`).

---

## Follow-Up Requirements — Hand Tools & Tactile Soil Lifecycle (`FARM-5`, ADR `0011`)

- **REQ-12 (Four Free Manual Hand Tools & Tool Dock):**
  - Provide four free manual **Hand Tools** in a compact illustrated **Tool Dock** anchored next to the 3×6 crop field (DOM overlay with sprites, keyboard shortcuts `1–4`, touch/click support, and full keyboard/screen-reader parity): **Hoe**, **Seeds**, **Watering Can**, and **Sickle**.
  - Do not auto-select ("smart-select") a tool on load; start with no **Hand Tool** active (Inspect mode) so players explicitly choose a tool.
  - Support both single-click and **click-and-drag sweep** across multiple plots with the active **Hand Tool** (quietly skipping mismatched plots during a drag sweep without toast spam).
  - Unify active seed picking into the **Tool Dock**'s **Seeds** slot (click once to equip **Seeds**; click again or click its swap badge to open the Seed Picker modal) and remove the duplicate `Quick-Plant` button from the top toolbar.
  - Keep **Stars**-unlocked **Farm Tools** (`Water All` / `Irrigation Sprinkler` at `40 ⭐`, `Harvest All` / `Harvest Helper` at `60 ⭐`, and `Ranch Bell` at `80 ⭐`) in the top toolbar / yard as permanent automation upgrades.
- **REQ-13 (Plot Soil Lifecycle, Stubble & Regrow Rules):**
  - Track per-plot `soilState` (`untilled`, `tilled`, `stubble`) in `profile.farm.plots`:
    - Brand-new and newly unlocked plots start `untilled` and require **Hoe** before planting.
    - Existing saved empty plots (`cropId: null` with no `soilState`) migrate as `tilled` so returning players are not blocked.
    - Manual **Sickle** harvest on a single-harvest crop or the final harvest of a multi-harvest crop (`harvestsLeft === 0`) leaves `stubble`; **Hoe** clears `stubble` and tills the plot into `tilled` in one step.
    - Multi-harvest crops (`harvestsLeft > 1`) regrow immediately with no `stubble` until their final harvest.
    - `Harvest All` (**Harvest Helper**, `60 ⭐`) leaves final-harvested plots cleanly `tilled`.
- **REQ-14 (Dry vs. Wet Soil Visuals, Wrong-Tool Guidance & Popover Access):**
  - Render unwatered plots in lighter dry-soil tones and watered plots in noticeably darker, richer wet-soil tones (keeping the subtle `💧` cue) across all four **Soil Tiers** (`Normal`, `Red`, `Black`, `Gold`).
  - Render `untilled` soil, fresh furrowed `tilled` soil, and dried `stubble` procedurally on the isometric canvas so every plot state is readable at a glance.
  - Clicking a plot with no tool or the wrong **Hand Tool** displays a short hint and pulses the matching **Hand Tool** in the **Tool Dock**.
  - Clicking an already-watered growing plot (or clicking any growing plot while no **Hand Tool** is active / in Inspect mode) opens the plot Action Popover for **Fertilizer**, **Star Instant-Finish**, and the Science Note.

---

## Follow-Up Requirements — Farm Shop, Pre-Bought Inventory & Enlarged Field (`FARM-6` / `FEN-143`, ADR `0012`)

- **REQ-15 (Farm Shop Landmark & Room View):**
  - Add **Farm Shop** as an 11th **Farm Yard** landmark placed in the open bottom-right perimeter gap (between **Golden Duck Pond** and **Juice & Jam Press**).
  - Clicking **Farm Shop** opens a full-stage illustrated **Room View** (`farm_shop`) matching the warm wood-and-parchment ranch anatomy with `Seeds` (`×1` and `×5` pack purchases) and `Animals` tabs plus a `← Back to Farm Yard` button.
  - Provide 1-click contextual jump links into **Farm Shop** from an empty **Hand Tools** Seed Picker (`Seeds` tab) and from an empty unlocked **Animal Pen** (`Animals` tab).
- **REQ-16 (Pre-Bought Seeds, Unified Storage Barn & Softlock Guard):**
  - Require players to purchase **Seeds** in **Farm Shop** before planting; `plantCrop()` consumes `1` owned seed from inventory instead of deducting **Farm Coins** on the fly.
  - Keep all farm inventory unified inside **Storage Barn** under category tabs (`All`, `Seeds`, `Crops`, `Animal Goods`, `Feed`, `Crafted`) with no separate backpack. Bought **Seeds** are plant-only (non-sellable in **Storage Barn**) so students cannot accidentally sell seeds at a loss.
  - Surface owned **Seeds** and live counts directly in the bottom **Hand Tools** `Seeds (2)` picker so planting stays 1-tap fast without opening **Storage Barn**.
  - Start new farms with `6` free Wheat **Seeds**. If a player ever reaches `0` owned seeds, `0` planted crops, `0` sellable goods, and fewer **Farm Coins** than the cheapest seed, display a free **Neighbor Seed Gift (`+3` Wheat Seeds)** claim button in **Farm Shop** alongside a reminder that learning games earn **Farm Coins**.
- **REQ-17 (Empty Animal Pens & Livestock Purchasing):**
  - Keep existing **Animal Pen** unlock costs; unlocking an **Animal Pen** constructs an empty habitat (`count: 0`) rather than bundling a free starter animal.
  - Players purchase their 1st and additional animals (up to pen max capacity) in the **Farm Shop** `Animals` tab; each animal species stays locked in **Farm Shop** until its matching **Animal Pen** is unlocked (no homeless livestock).
  - Preserve existing saved profiles that already have `count >= 1` animals in unlocked pens without removing their livestock.
- **REQ-18 (Enlarged Fixed Single-Screen Main Field):**
  - Keep the **Farm Yard** fixed and single-screen (`1280×720` zero-scroll, no pan/zoom camera) with all 11 perimeter landmarks visible.
  - Reclaim vertical and horizontal meadow space by raising the backdrop hill horizon (`~43%` → `~28%`), tightening outer landmark footprints (`~10–15%` trimmer), and uncapping isometric plot `tileW` (`~115–160px`, responsive to viewport) so plots and illustrated plant sprites scale `~45–60%` larger.

---

## Follow-Up Requirements — Grounded Landmarks, Center Barn & Floating Sky HUD (`FARM-8`)

- **REQ-19 (Grounded Farm Yard Landmarks & Unified Locked Lots):**
  - Position all **Farm Yard** landmarks below the backdrop horizon and fence line so no building straddles distant hills or appears to float.
  - Anchor contact shadows directly beneath each building's sprite base alongside subtle dirt/grass footprint pads and gentle 2.5D depth scaling from upper meadow (`~0.88×`) to lower foreground (`~1.04×`).
  - Render locked **Workshops** with the same grounded construction-lot visual language as locked **Animal Pens** (foundation pad, muted preview, `🔨` badge, and nameplate) rather than floating semi-transparent sprites with OS `🔒` emojis.
- **REQ-20 (Theme-Aware Storage Barn Placement):**
  - On the default `California Valley` (`valley`) backdrop, bind the clickable **Storage Barn** hotspot, hover highlight, and nameplate directly to the painted center-right red barn (using aspect-safe `cover` alignment) and remove the duplicate left-edge red barn sprite.
  - On `Pacific Coast Ranch` (`coast`), `Sierra Pine Meadow` (`sierra`), and `Starlight Harvest` (`starlight`) — which lack a matching center barn — render the illustrated `building-storage-barn.png` sprite with a grounded footprint pad in the freed top-left meadow spot.
- **REQ-21 (Floating Sky Pills & Unclipped Status Tips):**
  - Remove the full-width `.yard-toolbar` bar to reclaim vertical stage height for the **Farm Yard** canvas.
  - Float `Water All` / `Harvest All` (**Farm Tools**) pills in the top-left sky and the `#yard-status-chip` tip pill in the top-right sky with ample width (`max-width: min(560px, 55vw)`) so active tool tips are never prematurely truncated.
  - Float `#neighbor-visit-bar` in the same top sky overlay slot during **Neighbor Farm** visits so toggling visit mode causes zero vertical layout shift.
- **REQ-22 (Quiet Empty Decor Slots & Subtle Future Locked Plots):**
  - Hide empty **Scenic Decor** `+` circles during normal play so the meadow remains uncluttered; reveal a slot's grounded pad and `+` cue on pointer hover (clicking opens the `Decor` modal targeted to that slot), while keeping placed decor visible and keeping the HUD `Decor` modal functional for all 8 slots.
  - Keep future level-locked crop plots (`level < unlockLv`) visually quiet (faint corner stakes only), reserving full dashed borders and wooden unlock signs for plots currently buyable or hovered.

---

## Follow-Up Requirements — Active Hand Tool Cursor (`FARM-9`)

- **REQ-23 (Illustrated Active Hand Tool Cursor):**
  - When a **Hand Tool** (`Hoe`, `Seeds`, `Watering Can`, or `Sickle`) is equipped and a mouse/pen pointer moves over **Farm Yard** plots or meadow, hide the OS cursor (`cursor: none`) and display a `~40×40` tip-anchored illustrated tool sprite (`#hand-tool-cursor`) with zero new PNG assets (`file://`-safe) and suppressed on touch input.
  - When `Seeds (2)` is equipped, display the currently selected crop's sprite alongside a live `×N` owned-count badge (styled amber `×0` when out of stock).
- **REQ-24 (Smart Context Switching, Action Swing & Right-Click Unequip):**
  - Automatically hide `#hand-tool-cursor` and restore normal `pointer` whenever hovering clickable buildings/landmarks, HUD/dock controls, open modals, or during **Neighbor Farm** visits.
  - Trigger a brief swing/tilt animation on `#hand-tool-cursor` when clicking or dragging across a plot (skipped in `Performance` **Graphics Mode** and `prefers-reduced-motion`).
  - Right-clicking (`contextmenu`) on the **Farm Yard** canvas unequips the active **Hand Tool** (alongside `Esc` and clicking the active dock button).
