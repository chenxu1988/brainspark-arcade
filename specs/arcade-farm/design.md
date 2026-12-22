# Design — Arcade Farm Meta-Game & Cross-Game Economy

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

**Arcade Farm** (`games/arcade-farm/`) is a zero-build, `file://`-safe persistent reward sanctuary built with vanilla HTML/CSS/JS, `Daylight Theme` (`data-theme="daylight"`), `shared/ui.css`, `shared/profile.js`, `shared/audio.js`, and `shared/game-shell.js`.

Core domain rules live in a pure, zero-DOM module (`games/arcade-farm/logic.js`, exported as `window.FarmLogic`) paired with a static catalog (`db/farm-catalog.js`, exported as `window.ArcadeDB.FARM_CATALOG`). All persistent state lives in `profile.farm` (`schemaVersion: 1`) inside `shared/profile.js` (`arcadeProfiles`), ensuring zero extra `localStorage` keys, seamless JSON export/import, and hybrid cloud-sync merging under the `256 KB` Cloudflare D1 cap.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/farm-catalog.js` | Create | Static catalog (`window.ArcadeDB.FARM_CATALOG`): 15 crops, 4 Soil Tiers, 4 Animal Pens, 4 Workshops & 17 recipes, 18 plot expansion thresholds, 25 Farm Level XP/bonus table, 13 Decor items, 4 Backdrop Themes, 2 Neighbor Farms, and Farm Almanac science facts |
| `games/arcade-farm/logic.js` | Create | Pure zero-DOM farm engine (`window.FarmLogic`): timer advancement, offline FIFO workshop tray popping, `[0, durationMs]` backward-jump clamping, watering/Fertilizer/Star Instant-Finish math, Soil Tier instant on-harvest Coin bonus, Order Board generation/fulfillment/Daily Special, Neighbor Farm chores, and ready-badge counter |
| `games/arcade-farm/index.html` | Create | Variant B (`Split Ranch Workbench`) `1280×720` DOM: `shared/ui.css` top HUD (`🏠 Hub`, Farm Level bar, `⭐`, `🪙`, `#sound-toggle`, `#bgm-toggle`), left open Farm Yard (Quick-Plant/bulk bar + `3×6` Soil Grid + 4-pen Animal Pasture), right persistent workbench (`Orders`, `Craft`, `Barn` + `Almanac` tab), plus modals/drawers for Land/Soil Upgrades, Decor & Themes, and Neighbor Farms |
| `games/arcade-farm/style.css` | Create | `Daylight Theme` + QQ Farm wooden/parchment styling, responsive `1280×720` zero-scroll layout, lightweight CSS sway/pop/splash animations, `@media (prefers-reduced-motion: reduce)`, and clean `PLAT-9` sprite presentation |
| `games/arcade-farm/views.js` | Create | IIFE-wrapped pure DOM view renderers (`window.ArcadeFarmViews`) for HUD, Farm Yard (Soil Grid, Animal Pasture, Scenic Decor Layer, Quick-Plant bar), and Workbench tabs (`Orders`, `Craft`, `Barn`, `Almanac`) |
| `games/arcade-farm/modals.js` | Create | IIFE-wrapped modal/popover renderers (`window.ArcadeFarmModals`) for Seed Picker popover, Growing Plot/Animal action popover, Land/Soil/Exotic Upgrades modal, Neighbor Farms modal, Decor & Backdrop Themes drawer, and non-blocking Science Fact tooltip |
| `games/arcade-farm/game.js` | Create | IIFE-wrapped coordinator wired to `ArcadeShell.create({ gameId: 'arcade-farm', ... })`, state/commit helpers, 1s display ticker (cleaned on pause/exit), audio/BGM/TTS (`stopSpeech()`), floating feedback + water splash, event delegation, and Arrow/Tab/`Enter`/`Space`/`Esc` keyboard navigation |
| `assets/farm/*` | Create | 85 illustrated QQ Farm assets (`79` RGBA `.png` sprites `<= 150 KB` each + `6` compressed `.jpg` backdrops `<= 400 KB` each; `<= 3.8 MB` total) |
| `shared/profile.js` | Modify | Add `profile.farm` (`schemaVersion: 1`) initialization + Starter/Retroactive grants in `normalizeProfile()`, Coin awards & 8-run/day diminishing returns in `recordSession()` + Daily Quest/Chest claims, `getFarmReadySummary()`, `getFarmState()` / `saveFarmState()`, and hybrid `mergeProfiles()` |
| `shared/audio.js` | Modify | Add 7 procedural farm SFX (`farm_plant`, `farm_water`, `farm_harvest`, `farm_fertilize`, `farm_animal`, `farm_craft`, `farm_levelup`) in `BaseSoundManager.playAction()` |
| `shared/game-shell.js` | Modify | Add shared post-game `renderFarmRewardBar()` helper showing `🪙 +N Farm Coins` and `🌾 Visit Arcade Farm` CTA with ready badge |
| `index.html` | Modify | Add `🪙` Farm Coins pill in `.profile-bar`, always-visible Hub Farm Strip above Subject/Grade filters (`Date.now()` ready badge), and `Arcade Farm` launch link (excluded from `#games-grid` and Parent Report) |
| `games/*/game.js` & `index.html` | Modify | Wire shared `ArcadeShell` post-game Coin/Farm CTA on end screens across the 14 learning games |
| `scripts/test-farm.js` | Create | Dependency-free Node unit tests for `FarmLogic`, `profile.farm` normalization, retroactive bonus, 8-run cap, hybrid `mergeProfiles()`, clock-skew clamping, offline FIFO workshops, Order Board unlocked-only filtering, and Parent Report/CSV isolation |
| `scripts/validate-farm-assets.js` | Create | Static validator verifying all 85 `assets/farm/` files exist, `.png <= 150 KB`, `.jpg <= 400 KB`, and total bundle `<= 3.8 MB` |
| `scripts/check-all.js` | Modify | Add `SANCTUARY_GAMES = new Set(['arcade-farm'])` (exempting only `MAIN MENU` and `>= 2 Back to Arcade Hub` while keeping IIFE, `ArcadeShell.create()`, `stopSpeech()`, zero `localStorage`, and `<header> 🏠 Hub`), plus run `test-farm.js` and `validate-farm-assets.js` |

## Data & State Model

### `profile.farm` Schema (`schemaVersion: 1`, `< 12 KB` budget)

```js
farm: {
  schemaVersion: 1,
  updatedAt: '2026-12-21T00:00:00.000Z',
  starterGranted: true,
  coins: 100,
  xp: 0,
  level: 1,
  fertilizer: 0, // optional free fertilizer inventory from Neighbor chores
  plots: [ /* length 18: { unlocked, soilTier: 0..3, cropId, startedAt, readyAt, durationMs, watered, fertilized, harvestsLeft } */ ],
  animals: {
    chicken:     { unlocked: false, count: 0, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0 },
    cow:         { unlocked: false, count: 0, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0 },
    bee:         { unlocked: false, count: 0, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0 },
    golden_duck: { unlocked: false, count: 0, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0 }
  },
  workshops: {
    feed_mill:   { unlocked: false, slots: 2, queue: [], readyTray: [], fertilized: false },
    dairy:       { unlocked: false, slots: 2, queue: [], readyTray: [], fertilized: false },
    bakery:      { unlocked: false, slots: 2, queue: [], readyTray: [], fertilized: false },
    juice_press: { unlocked: false, slots: 2, queue: [], readyTray: [], fertilized: false }
  },
  barn: { wheat: 3 }, // itemId -> qty (pruned when <= 0)
  orders: {
    slots: [ /* max 4: { id, isDailySpecial, items: [{ id, qty }], rewardCoins, rewardXp, refreshReadyAt } */ ],
    dailySpecialDate: 'YYYY-MM-DD',
    dailySpecialDone: false
  },
  unlocks: {
    crops: [],  // Star-unlocked Exotic crop IDs
    decor: []   // Owned decor IDs
  },
  decor: {
    theme: 'valley',
    unlockedThemes: ['valley'],
    slots: [null, null, null, null, null, null, null, null]
  },
  dailyCoinRuns: { date: 'YYYY-MM-DD', count: 0 },
  neighbors: {
    date: 'YYYY-MM-DD',
    done: { rosa: [false, false, false], leo: [false, false, false] }
  }
}
```

### Hybrid `mergeProfiles(local, remote)` Rules

- **Monotonic (never regresses):** `xp`, `level` (`Math.max`), `starterGranted` (`||`), per-plot `unlocked` (`||`) and `soilTier` (`Math.max`), per-pen `unlocked` (`||`) and `count` (`Math.max`), per-workshop `unlocked` (`||`) and `slots` (`Math.max`), `unlocks.crops` / `unlocks.decor` / `decor.unlockedThemes` (set union), and `dailyCoinRuns` / `neighbors` (same-date `Math.max` / `||`, or newer date wins).
- **Newer `farm.updatedAt` wins (fallback `profile.updatedAt`):** `coins`, `fertilizer`, `barn`, active plot/animal/workshop timers, `queue`, `readyTray`, `orders`, and equipped `decor.theme` / `decor.slots`.

### Clock-Skew & Timer Safety

- All active timers store `startedAt`, `readyAt`, and `durationMs` in UTC epoch ms (`Date.now()`).
- **Backward clock-jump clamp:** If `readyAt - now > durationMs`, rebase `startedAt = now`, `readyAt = now + durationMs`.
- **Forward clock-jump / offline:** `now >= readyAt` completes immediately with zero withering or anti-cheat penalties.
- **Offline FIFO workshops:** Pop completed front items into `readyTray` and chain `next.startedAt = prev.readyAt`, `next.readyAt = next.startedAt + next.durationMs`.

## Economy & Progression Tables (`FEN-99`)

### Crops (15 Total)

| Crop | Lv | Growth | Harvests | Seed (`🪙`) | Base Sell (`🪙`) | Base XP | Star Unlock |
|---|---:|---|---:|---:|---:|---:|---|
| Wheat | 1 | 5m | 1 | 4 | 5 | 2 | — |
| Carrot | 1 | 10m | 1 | 5 | 6 | 3 | — |
| Lettuce | 2 | 15m | 1 | 8 | 10 | 4 | — |
| Corn | 3 | 30m | 1 | 10 | 12 | 5 | — |
| Potato | 5 | 45m | 1 | 12 | 15 | 7 | — |
| Tomato | 6 | 45m (22.5m regrow) | 3 | 16 | 7 | 5 | — |
| Strawberry | 8 | 60m (30m regrow) | 3 | 21 | 9 | 6 | — |
| Sugarcane | 10 | 90m | 1 | 15 | 18 | 9 | — |
| Pumpkin | 12 | 2h | 1 | 18 | 22 | 12 | — |
| Blueberry | 14 | 3h (1.5h regrow) | 3 | 28 | 12 | 10 | — |
| Sunflower | 16 | 4h | 1 | 20 | 24 | 15 | — |
| Watermelon | 19 | 8h | 1 | 25 | 30 | 20 | — |
| Golden Apple *(Gold Soil)* | 10 | 3h (1.5h regrow) | 3 | 30 | 13 | 12 | `25 ⭐` |
| Rainbow Melon *(Gold Soil)* | 15 | 6h | 1 | 30 | 36 | 20 | `40 ⭐` |
| Starfruit *(Gold Soil)* | 20 | 8h (4h regrow) | 3 | 42 | 18 | 18 | `60 ⭐` |

### Soil Tiers, Plots, Animals, Workshops & 25-Level Curve

- **Plots:** 1–3 free; Plots 4–12 Coins (`150, 250, 400, 550, 750, 950, 1200, 1450, 1750 🪙` at Lv `2,3,4,5,7,8,10,11,13`); Plots 13–18 Stars (`10, 15, 20, 25, 30, 40 ⭐` at Lv `14,16,18,20,22,24`).
- **Soil Tiers:** Red `8 ⭐` (`-15%` time, `+20%` net profit, min `+1 🪙`), Black `15 ⭐` (`-30%`, `+40%`, min `+2 🪙`), Gold `25 ⭐` (`-45%`, `+60%`, min `+3 🪙` + Exotic unlock).
- **Animal Pens:** Chicken Coop (Lv2 `250 🪙`, extra `120 🪙`, 20m, Egg `7 🪙`, `+5 XP`), Cow Pasture (Lv5 `600 🪙`, extra `300 🪙`, 45m, Milk `12 🪙`, `+8 XP`), Bee Apiary (Lv9 `1,200 🪙`, extra `600 🪙`, 90m, Honey `14 🪙`, `+12 XP`), Golden Duck Pond (Lv12 `50 ⭐`, extra `900 🪙`, 2h, Golden Egg `24 🪙`, `+16 XP`).
- **Workshops:** Feed Mill (Lv2 `150 🪙`), Dairy (Lv4 `500 🪙`), Bakery (Lv6 `1,000 🪙`), Juice & Jam Press (Lv10 `2,000 🪙`); queue slots 3–5 cost `5 / 10 / 15 ⭐` per station.
- **25 Farm Levels (`XP`):** `[0, 75, 180, 330, 540, 850, 1300, 1950, 2800, 3900, 5300, 7100, 9300, 12000, 15200, 19000, 23200, 28000, 33400, 39500, 46400, 54100, 62600, 71900, 82000]`. Level-up Coin bonuses: `50 🪙` (Lv2–5), `100 🪙` (Lv6–10), `150 🪙` (Lv11–15), `200 🪙` (Lv16–20), `300 🪙` (Lv21–25).

## Art (`assets/farm/`) & Audio (`shared/audio.js`)

- **85 Assets (`<= 3.8 MB` total):**
  - 4 Soil Tiles (`192×128` `.png`), 21 Crop Sprites (`crop-stage-seed.png`, `crop-stage-sprout.png`, 4 `crop-leafy-*.png`, 15 `crop-*.png`), 8 Animal Pen Sprites (`pen-{chicken,cow,bee,duck}-{idle,ready}.png`), 4 Workshop Sprites, 21 Product/Feed Icons (`128×128`), 13 Decor Props (`192×192`), 2 NPC Portraits + `farm-hero.png` (`256×256`), 5 UI/FX icons (`128×128`), plus 1 empty plot frame/badge sprite (`79` RGBA `.png` total), and 6 `.jpg` backdrops (`1280×720`).
- **Audio:** `../../assets/audio/bgm-fraction.mp3` + pastoral `ChiptuneSequencer` (`bpm: 108`, `drums: false`), 7 procedural Web Audio actions (`farm_plant`, `farm_water`, `farm_harvest`, `farm_fertilize`, `farm_animal`, `farm_craft`, `farm_levelup`), no auto-TTS, optional Almanac `🔊` with **Audio Ducking**.

## Cleanup Invariants

- On `pause()`, `returnToMenu()`, or `onHubExit()` / `beforeunload`: clear the 1-second UI refresh interval, stop BGM, and call `stopSpeech()`.
- `scripts/check-all.js` enforces IIFE, `ArcadeShell.create()`, `stopSpeech()`, zero `localStorage`, and `<header> 🏠 Hub` on `arcade-farm`, while `SANCTUARY_GAMES = new Set(['arcade-farm'])` exempts only the learning-game `MAIN MENU` and `>= 2 Back to Arcade Hub` checks.

## Verification Plan

- `node scripts/test-farm.js` (pure logic, profile schema, 8-run cap, hybrid merge, clock-skew, FIFO queue, Parent Report isolation).
- `node scripts/validate-farm-assets.js` (85-file manifest, `.png <= 150 KB`, `.jpg <= 400 KB`, total `<= 3.8 MB`).
- `node scripts/check-all.js` (full repo syntax, DB, parity, and path checks).

## Arcade Parity Checklist

- [x] `file://` safe (`PLAT-1`, zero bundler/CORS dependencies)
- [x] Shared HUD parity (`🏠 Hub`, `#sound-toggle`, `#bgm-toggle`, `shared/ui.css`)
- [x] Clean timer/`stopSpeech()` teardown on exit and modal transitions
- [x] Full keyboard navigation (`Tab` / Arrows / `Enter` / `Space` / `Esc`)
- [x] Integrates `shared/audio.js` (`PLAT-4`) and `shared/profile.js` (`PLAT-3`)
- [x] `PLAT-9` transparent `.png` + `.jpg` hygiene enforced by validator

## Follow-Up Cleanup Decisions (`FARM-2` — Post-Review Grill-with-Doc)

Resolved using recommended options for remaining post-review cleanup and merge-gate decisions:

1. **Shared Farm Defaults & Ready Summary (`shared/profile.js` + `games/arcade-farm/logic.js` — `FARM-2`, ADR `0006`):** Define and export frozen `FARM_DEFAULTS`, `createDefaultFarm(now)`, and `computeFarmReadySummary(farm, nowMs, localDateKey)` in `shared/profile.js` (zero runtime dependency on `games/arcade-farm/` or `db/farm-catalog.js`, zero new `<script>` tags). Have `games/arcade-farm/logic.js` delegate `createInitialFarm()` and `getFarmReadySummary()` to `ArcadeProfile` when loaded (keeping a small catalog fallback only for standalone VM unit tests), and add a parity test in `scripts/test-farm.js` verifying `ArcadeProfile.FARM_DEFAULTS` matches `ArcadeDB.FARM_CATALOG`.
2. **Asset Manifest Count Reconciliation:** Updated `specs/arcade-farm/design.md` to match the shipped and validated **85-asset** manifest (`79` RGBA `.png <= 77.5 KB` + `6` `.jpg <= 192.3 KB`, `3.0 MB / 3.80 MB`).
3. **`games/arcade-farm/logic.js` Structure (Accept As-Is):** Keep `games/arcade-farm/logic.js` (`1,153` lines) as a single pure, zero-DOM simulation module (`window.FarmLogic`) rather than adding extra `<script>` tags to `games/arcade-farm/index.html` and test VM harnesses (`views.js` and `modals.js` already decomposed the UI layer in `8066280`).
4. **Live `1280×720` Chromebook Smoke Verification (Manual Pre-Merge Gate):** Keep `PLAT-1` zero-build discipline (no Playwright/Puppeteer npm dependencies). Gate the `feat/FEN-103-arcade-farm` → `master` merge on a short manual `1280×720` `file://` smoke check (Hub Coin pill + Farm Strip, zero scrollbars in Split Ranch Workbench, transparent sprites, 1-click plant/water/harvest, Neighbor chore, and clean `🏠 Hub` / `Esc` teardown).
5. **Glossary & ADR Coverage (`GLOSSARY.md`, ADR `0006`):** All 11 canonical **Arcade Farm** terms are already present in `GLOSSARY.md` (internal constant deduplication is an implementation detail and stays out of `GLOSSARY.md`); recorded [ADR 0006](../../docs/adr/0006-arcade-farm-profile-boundary-and-hybrid-sync.md) for the storage boundary and hybrid sync trade-off.
6. **Branch Integration Boundary:** Keep `FARM-2` scoped as a standalone `P2` cleanup commit on `feat/FEN-103-arcade-farm`, and merge `feat/FEN-103-arcade-farm` into `master` only after `FARM-2` (optional) and the manual `1280×720` smoke check, preserving uncommitted `MATH-1` spec files on `master`.

---

## Follow-Up Design — Hand Tools & Tactile Soil Lifecycle (`FARM-5`, ADR `0011`)

- **State & Migration (`shared/profile.js`, `games/arcade-farm/logic.js`):**
  - Add `soilState: 'untilled' | 'tilled' | 'stubble'` to each plot in `profile.farm.plots`.
  - New/unlocked plots initialize `soilState: 'untilled'`. Normalization migrates legacy saved empty plots (`cropId === null` and missing `soilState`) to `'tilled'`, and active planted plots to `'tilled'`.
  - Add pure `tillPlot(farm, plotIdx, nowMs, catalog)` in `games/arcade-farm/logic.js` transitioning `untilled` or `stubble` → `tilled`.
  - Update `plantCrop()` to require `plot.soilState === 'tilled'`.
  - Update `harvestPlot()` to set `plot.soilState = 'stubble'` on final harvest (`nextHarvestsLeft === 0`), while `harvestAllPlots()` (`Harvest Helper`) sets `plot.soilState = 'tilled'`.
  - Hybrid `mergeProfiles()` preserves `soilState` under the newer `farm.updatedAt` plot state alongside active timers.
- **Tool Dock & Interaction (`games/arcade-farm/index.html`, `views.js`, `game.js`, `iso-yard.js`, `style.css`):**
  - Replace the top toolbar's `Quick-Plant` button with a compact illustrated **Tool Dock** anchored below/beside the 3×6 crop field containing 4 **Hand Tools**: `1` **Hoe** (`icon-hoe.png`), `2` **Seeds** (active crop sprite + swap badge), `3` **Watering Can** (`icon-water-can.png`), `4` **Sickle** (`icon-sickle.png`), plus click-again-to-deselect (Inspect mode, `Esc` also deselects).
  - Start with `ui.activeHandTool = null` (no smart-select on load).
  - Add pointer-down + pointer-move drag-sweep handling in `iso-yard.js` so holding mouse/touch over plots repeatedly invokes the active **Hand Tool** on valid plots once per plot per drag gesture, silently skipping mismatched plots.
  - On single-click mismatch, show a short toast/status hint and add a CSS pulse class to the needed **Hand Tool** button in the **Tool Dock**.
  - On clicking an already-watered growing plot (or any growing plot in Inspect mode), open `actionPopover` for **Fertilizer**, **Star Instant-Finish**, and the Science Note.
- **Canvas Soil & Stubble Visuals (`games/arcade-farm/iso-yard.js`):**
  - Extend `SOIL_STYLES` across all 4 **Soil Tiers** (`normal`, `red`, `black`, `gold`) with distinct dry (lighter) vs. wet (darker, richer) palettes when `plot.watered` is true.
  - Draw `untilled` plots as smooth packed/grass-flecked earth (no deep furrows), `tilled` plots with crisp plowed furrows, and `stubble` plots with procedural dried crop stems/roots matching the isometric diamond.
- **Assets & Verification (`assets/farm/`, `scripts/validate-farm-assets.js`, `scripts/test-farm.js`):**
  - Generate illustrated transparent PNG sprites `assets/farm/icon-hoe.png` and `assets/farm/icon-sickle.png` (`<= 150 KB` each) and register them in `scripts/validate-farm-assets.js`.
  - Add unit tests in `scripts/test-farm.js` covering `untilled` → `tillPlot` → `plantCrop` → `waterPlot` → `harvestPlot` (`stubble`) → `tillPlot`, multi-harvest regrow skipping `stubble`, `harvestAllPlots()` leaving `tilled`, and legacy save migration to `tilled`.

## Room View UI & Storage Barn UX Overhaul (`FARM-4` — Grill-with-Docs Decisions)

Agreed design for upgrading **Room Views** (`games/arcade-farm/views.js`, `games/arcade-farm/game.js`, `games/arcade-farm/style.css`) after reviewing the initial **Storage Barn** layout:

1. **Shared Room View Visual System:** Apply one cohesive warm wood-and-parchment ranch theme (parchment `#fff8e8` panels, wood-grain borders, recessed wooden header plaque, chunky Grade 3–5 hit targets) across all 4 **Room View** archetypes (**Storage Barn**, **Order Board**, **Animal Pens**, **Workshops**), while keeping the outer Hub HUD on **Daylight Theme**.
2. **Consistent 3-Part Room View Anatomy:**
   - **Header Plaque:** Compact wooden bar (`← Back to Farm Yard`, Room Title, summary stat, and category tabs where applicable).
   - **Centered Stage Frame:** Anchored wood-and-parchment board aligned to the room's focal wall so the illustrated room art breathes around the frame rather than clashing with floating top-left cards.
   - **Contextual Cross-Room Shortcut:** In **Storage Barn**, surface an `Order Ready → Visit Order Board` button whenever stored items can fulfill an active **Order Board** slot.
3. **Storage Barn Icon-First Master-Detail Layout (`1280×720`):**
   - **Left — Visual Crate Grid:** 4-column illustrated crate grid with a minimum of 12 slots (`4×3`, showing dimmed empty wooden slots with `"Harvest crops to fill!"` at low item counts and internal scrolling past 12 distinct items). Each filled tile displays a large item icon, chunky `×N` badge, and a `📋` pip when needed by an active **Order Board** slot.
   - **Right — Selected Item Sell & Info Ledger (`~360px`):** Always visible (auto-selecting the first item in the active filter, preserved across 1-second ticker refreshes with keyboard focus restoration). Shows large item art, unit sell value, active **Order Board** need status, inline **Farm Almanac** science fact with an optional `🔊` read-aloud button (using **Audio Ducking** and `stopSpeech()` teardown), and sell controls.
4. **Order-Safe Sell Controls & Feedback:**
   - Provide a `- [ qty ] +` stepper paired with `Sell N (+X 🪙)` showing exact **Farm Coins** payout.
   - When an active **Order Board** slot needs `K` of the selected item and the player holds `qty > K`, offer a safe `Sell Spare (qty - K)` quick button; style `Sell All` as muted/amber with a `Needed for Order` warning instead of a bright green primary CTA.
   - Trigger instant non-blocking `+N 🪙` floating feedback and coin SFX on sell (no blocking confirmation modals).
5. **Filter Tabs with Live Counts & Progression Hints:** Display live item counts on **Storage Barn** category tabs (`All (N)`, `Seeds (N)`, `Crops (N)`, `Animals (N)`, `Crafted (N)`, `Feed (N)`), visually dim `0`-count tabs, and display a concise unlock hint when clicking an empty category (e.g., `"Unlock Chicken Coop at Farm Lv 2 to store animal goods"`).

---

## Follow-Up Design — Farm Shop, Pre-Bought Inventory & Enlarged Field (`FARM-6` / `FEN-143`, ADR `0012`)

- **Data Model & Migration (`shared/profile.js`, `db/farm-catalog.js`, `games/arcade-farm/logic.js`):**
  - Add `seeds: { wheat: 6 }` (map of `cropId -> qty`, pruned when `<= 0`) to `profile.farm` (or dedicated seed inventory normalized cleanly in `shared/profile.js` and exposed under the `Seeds` category in **Storage Barn**).
  - Starter grant initializes `seeds: { wheat: 6 }` for new farms; hybrid `mergeProfiles()` resolves `seeds` under the newer `farm.updatedAt` state alongside `coins` and `barn`.
  - Add pure `buySeeds(farm, cropId, qty, nowMs, catalog)`, `canClaimEmergencySeeds(farm, catalog)`, and `claimEmergencySeeds(farm, nowMs, catalog)` in `games/arcade-farm/logic.js`.
  - Update `plantCrop()` to consume `1` seed from `farm.seeds[cropId]` instead of deducting `crop.seedCost` on-the-fly; return `{ ok: false, needsShop: true, reason: 'Buy seeds in the Farm Shop first!' }` when out of stock.
  - Update `unlockAnimalPen()` to keep existing unlock costs and initialize `pen.count = 0` (empty pen); update `addAnimalToPen()` (or `buyAnimal()`) to allow purchasing animal #1 through `spec.maxCount` once `pen.unlocked === true`. Existing saved profiles with `pen.count >= 1` are preserved untouched during normalization.
- **Farm Shop Landmark & Room View (`db/farm-catalog.js`, `games/arcade-farm/room-router.js`, `views.js`, `modals.js`, `game.js`, `style.css`):**
  - Register `farm_shop` in `FARM_CATALOG.ROOM_SCENES` and add the 11th landmark (`id: 'farm_shop'`, `kind: 'shop'`, `targetId: 'farm_shop'`) in `room-router.js` positioned in the bottom-right perimeter gap (between **Golden Duck Pond** and **Juice & Jam Press**).
  - Render `farm_shop` **Room View** with warm wood-and-parchment framing, `Seeds` tab (`×1` and `×5` buy buttons, exotic Star unlock button where applicable, and conditional free **Neighbor Seed Gift** banner when softlocked), and `Animals` tab (showing species locked until matching **Animal Pen** is unlocked, plus current `count / maxCount`).
  - Add 1-click contextual jump buttons (`Go to Farm Shop`) in the Seed Picker when no owned seeds are available and inside an empty unlocked **Animal Pen** **Room View**.
- **Unified Storage Barn & Hand Tool Seed Picker (`games/arcade-farm/views.js`, `modals.js`):**
  - Add a `Seeds` category filter tab in **Storage Barn** (`All`, `Seeds`, `Crops`, `Animal Goods`, `Feed`, `Crafted`) displaying owned `farm.seeds` tiles with `×N` badges and a plant-only info ledger (no sell buttons on seeds; includes `Plant in Farm Yard` / `Buy More in Farm Shop` shortcuts).
  - Update the **Hand Tools** `Seeds (2)` dock label and Seed Picker modal to show owned seed quantities from `farm.seeds` and filter/highlight owned seeds first.
- **Enlarged Single-Screen Field Layout (`games/arcade-farm/iso-yard.js`, `room-router.js`, `style.css`):**
  - Adjust backdrop framing (`iso-yard.js` / `.ranch-backdrop`) so the hill horizon rises from `~43%` to `~28%` of stage height.
  - Tighten the 11 perimeter landmark footprints (`~10–15%` trimmer `nw`/`nh`) and hug the left, right, and bottom edges cleanly around the open central meadow.
  - Uncap `tileW` in `iso-yard.js` `computeLayout()` from `70–106px` to `~115–160px` (viewport-clamped so the 3×6 diamond never overlaps perimeter nameplates) and scale crop sprites proportionally so plant artwork stands out `~45–60%` larger.
- **Assets & Verification (`assets/farm/`, `scripts/validate-farm-assets.js`, `scripts/test-farm.js`):**
  - Add illustrated **Farm Shop** exterior sprite (`assets/farm/building-farm-shop.png`, `<= 150 KB`) and interior **Room View** backdrop (`assets/farm/room-farm-shop.jpg`, `<= 400 KB`), registered in `scripts/validate-farm-assets.js`.
  - Add unit tests in `scripts/test-farm.js` covering `buySeeds`, `plantCrop` seed consumption & out-of-stock rejection, softlock emergency gift, empty `unlockAnimalPen` + `buyAnimal` gating, legacy save preservation, and 11-landmark `computeYardLayout` / `hitTestYard` parity.

---

## Follow-Up Design — Painterly Field & Plot Visual Overhaul (`FARM-7` — Grill-with-Docs Decisions)

Agreed visual redesign for the 3×6 isometric crop field (`games/arcade-farm/iso-yard.js`, `assets/farm/`, `scripts/validate-farm-assets.js`) so plots match the painterly **Farm Yard** backdrop and illustrated buildings instead of rendering as flat Canvas polygons:

- **Painterly Raised-Bed Plot Sprites (`games/arcade-farm/iso-yard.js`):**
  - Replace flat procedural Canvas polygons and tall extruded block sides in `drawIsoTile()` with the existing illustrated isometric wooden raised-bed sprites (`assets/farm/soil-normal.png`, `soil-red.png`, `soil-black.png`, `soil-gold.png`) for all unlocked tilled plots.
  - Remove `drawMeadowBase()` (the translucent green diamond overlay) so raised wooden beds sit directly on the illustrated meadow grass.
  - Leave a ~5% breathing gap inside each grid cell and render a soft ground contact shadow under each wooden bed so adjacent plank frames read cleanly without visual crowding.
- **Secondary Soil States (`assets/farm/`, `games/arcade-farm/iso-yard.js`):**
  - **Untilled (`soil-untilled.png`):** Add a matching painterly wooden raised-bed sprite filled with flat packed earth, small pebbles, and grass tufts (no plowed furrows). Apply a subtle tier tint/sparkle if a player upgrades a plot's **Soil Tier** before tilling.
  - **Stubble (`soil-stubble.png`):** Add a matching painterly transparent golden-hay harvest stubble overlay drawn on top of the plot's **Soil Tier** sprite (`soil-*.png`).
  - **Watered:** Render a Canvas damp-darken multiply glaze and subtle moisture sheen over the active **Soil Tier** sprite when `plot.watered` is true.
- **Locked Plot Meadow Integration (`games/arcade-farm/iso-yard.js`):**
  - Replace the 15 solid green locked bricks and OS `🔒` emojis with natural meadow grass footprints marked by subtle wooden corner stakes and a faint dashed perimeter.
  - For locked plots unlockable at the player's current **Farm Level**, display a small, warm wooden unlock sign (with coin/star cost on hover); keep higher-level locked plots quiet until hovered (showing the `Lv X` requirement tooltip).
- **Warm Accessible Focus & Hover Highlight (`games/arcade-farm/iso-yard.js`):**
  - Replace the electric-blue `#0284c7` keyboard focus border with a warm sunlit gold-and-cream highlight paired with a dark-brown outer contrast ring so keyboard focus stays accessible while fitting the pastoral palette.
- **Neighbor Farm Parity & Verification (`games/arcade-farm/iso-yard.js`, `scripts/validate-farm-assets.js`):**
  - Share the exact same sprite-based raised-bed renderer (without `drawMeadowBase()`) for **Neighbor Farm** visits (Sunny Rosa & Ranger Leo).
  - Register `soil-untilled.png` and `soil-stubble.png` (`<= 150 KB` each) in `scripts/validate-farm-assets.js` and preserve `Rich` / `Performance` **Graphics Mode** parity.

---

## Follow-Up Design — Grounded Landmarks, Center Barn & Floating Sky HUD (`FARM-8` — Grill-with-Docs Decisions)

Agreed visual and layout polish for the **Farm Yard** (`games/arcade-farm/room-router.js`, `iso-yard.js`, `index.html`, `style.css`, `game.js`) so buildings sit naturally in the meadow, the `California Valley` barn acts as the real **Storage Barn**, and top-right tool tips never clip:

- **Grounded Landmark Framing & 2.5D Depth Scaling (`games/arcade-farm/room-router.js`, `iso-yard.js`):**
  - Shift upper-row landmarks (`Order Board`, `Feed Mill`, `Dairy`) downward below the painted horizon/fence seam (`ny ~0.37–0.40`) and stagger the right-side **Workshops** column (`Feed Mill`, `Dairy`, `Bakery`, `Juice & Jam Press`) and freed left-side column cleanly down the meadow.
  - Update `drawBuildingLandmark()` in `iso-yard.js` to draw a soft dirt/grass footprint pad and a darker elliptical contact shadow centered directly under the sprite base (`y + h * 0.79` instead of `0.73` at `0.15` alpha).
  - Apply subtle vertical depth scaling (`~0.88×` in upper meadow to `~1.04×` in foreground) based on normalized `ny` so distant landmarks feel naturally receded.
- **Unified Construction Lots (`games/arcade-farm/iso-yard.js`):**
  - Route locked **Workshops** through `drawConstructionLot()` (or a shared timber/stone foundation lot variant) with a grounded pad, subtle building preview, `🔨` badge, and locked nameplate, removing the floating `0.56`-alpha + `🔒` treatment.
- **Theme-Aware Storage Barn (`games/arcade-farm/room-router.js`, `iso-yard.js`):**
  - Pass the active backdrop theme id (`valley` / `coast` / `sierra` / `starlight`) into `computeYardLayout()`.
  - For `valley`, map the `storage_barn` landmark rect to the painted center-right red barn using aspect-safe `background-size: cover` + `scale(1.22)` (`transform-origin: center bottom`) projection math, rendering only its hover highlight and nameplate (no duplicate `building-storage-barn.png` sprite).
  - For `coast`, `sierra`, and `starlight`, place `storage_barn` in the grounded top-left meadow spot and render `building-storage-barn.png` with its ground pad and shadow.
- **Floating Sky Overlay HUD (`games/arcade-farm/index.html`, `style.css`, `game.js`):**
  - Remove the full-width `.yard-toolbar` bar container from normal flow and overlay `Water All` / `Harvest All` pills at top-left and `#yard-status-chip` at top-right directly over the `.yard-canvas-wrap` sky.
  - Raise `#yard-status-chip` `max-width` from `230px` to `min(560px, 55vw)` so full **Hand Tools** and action tips read cleanly without ellipsis.
  - Float `#neighbor-visit-bar` in the same top overlay zone during **Neighbor Farm** visits (hiding the sky pills while active) so the canvas height never shifts.
- **Uncluttered Meadow Decor & Locked Plots (`games/arcade-farm/iso-yard.js`):**
  - Suppress idle empty `Scenic Decor` `+` circles; draw a grounded pad + `+` indicator only when the pointer hovers near an empty slot (preserving click-to-open `Decor` modal for that slot and keeping all placed decor sprites visible).
  - In `drawLockedMeadowPlot()`, render future level-locked plots (`farmLevel < plotSpec.unlockLv`) with faint corner stakes only; show the dashed perimeter and wooden sign only when `farmLevel >= plotSpec.unlockLv` or on pointer/keyboard hover/focus.

---

## Follow-Up Design — Active Hand Tool Cursor (`FARM-9` — Grill-with-Docs Decisions)

Lightweight DOM cursor overlay inside `.yard-canvas-wrap` (`games/arcade-farm/index.html`, `style.css`, `iso-yard.js`, `game.js`) so students can immediately see which **Hand Tool** is active without generating 18 new `32×32` PNG cursor files or triggering Canvas redraws in `Performance` mode:

- **DOM Overlay (`games/arcade-farm/index.html`, `style.css`):**
  - Add `<div id="hand-tool-cursor" class="hand-tool-cursor hidden" aria-hidden="true">` inside `.yard-canvas-wrap` containing `<img id="hand-tool-cursor-img">` (`40×40`) and `<span id="hand-tool-cursor-badge" class="hand-tool-cursor-badge hidden">`.
  - Position via `transform: translate3d(x, y, 0)` (`pointer-events: none; z-index: 9;`), with per-tool working-tip offsets (`data-tool="hoe" | "seeds" | "water" | "sickle"`).
  - Add `@keyframes tool-cursor-swing` (`.is-swinging`) guarded by `@media (prefers-reduced-motion: reduce)` and `ArcadeFX.getMode() !== 'performance'`.
- **Context-Aware Cursor Tracking (`games/arcade-farm/iso-yard.js`, `game.js`):**
  - Extend `isoYard.setActiveTool(toolId, meta)` (where `meta` carries `{ sprite, badgeText, isEmpty }` for `Seeds`) and add `onCursorSwing` / `onRightClickUnequip` callbacks (or handle cursor element directly inside `iso-yard.js` via `opts.cursorEl`).
  - On `pointermove` over the canvas: ignore `pointerType === 'touch'`; when `activeTool && !visitState && !lmHit`, set `canvas.style.cursor = 'none'` and reveal/move `#hand-tool-cursor`; when hovering a landmark (`lmHit`) or leaving the canvas, hide `#hand-tool-cursor` and restore `canvas.style.cursor = lmHit ? 'pointer' : 'default'`.
  - On `contextmenu` on canvas while `activeTool` is set, call `e.preventDefault()` and invoke `onUnequipTool()` so right-click cleanly returns to Inspect mode.
