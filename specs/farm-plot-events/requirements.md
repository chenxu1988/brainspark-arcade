# Requirements — Arcade Farm Plot Events & Active-Play Withering

- **Slug:** `farm-plot-events`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FARM-11`) | ADR [0013](../../docs/adr/0013-arcade-farm-plot-events-and-active-play-withering.md)

## Goal

Add interactive, kid-safe **Plot Events** (**Garden Bugs**, **Curious Crows**, and **Wild Weeds**) to planted plots in the **Arcade Farm** **Farm Yard** so players tend live field hazards during active sessions for **Farm Level** XP, give the existing `Friendly Scarecrow` decor functional crow-warding utility, and introduce fair active-play-only withering without ever punishing Grade 3–5 students while they are offline at school or asleep.

## Functional Requirements

- **REQ-1 (Three Plot Event Types & Target States):**
  - Support three distinct **Plot Event** types on unlocked, planted **Farm Yard** plots:
    1. **Garden Bugs** (`bugs`): spawns on growing crops (`nowMs < plot.readyAt`).
    2. **Wild Weeds** (`weeds`): spawns on growing crops (`nowMs < plot.readyAt`).
    3. **Curious Crows** (`crow`): spawns on growing or ready crops (`plot.cropId != null`).
  - Never spawn **Plot Events** on empty (`untilled`, `tilled`, or `stubble`) or locked plots, and allow at most 1 active **Plot Event** per plot.

- **REQ-2 (Farm Level 2+ Gate, Spawn Cap & Cooldown):**
  - Gate **Plot Events** behind **Farm Level** 2 (`farm.level >= 2`) so Lv1 tutorial players learn the core **Hand Tools** loop without hazard interruption.
  - Roll **Plot Events** only when the player enters **Arcade Farm** or while actively playing in the **Farm Yard**, subject to:
    - A maximum of **2** active **Plot Events** across the entire **Farm Yard** at any time.
    - A **15-minute** (`900,000 ms`) roll cooldown between spawn checks (`farm.plotEvents.lastRollAt`).
  - Never spawn or advance **Plot Events** while the player is offline.

- **REQ-3 (Direct 1-Tap Clear, Farm Energy & XP Reward):**
  - Clearing a **Plot Event** is a direct 1-tap/click action on the affected plot regardless of the currently equipped **Hand Tool** (or Inspect mode) — do not add a 5th **Hand Tool**.
  - Normal clear spends `1` **Farm Energy** and awards `+5` **Farm Level** XP (`0` **Farm Coins**).
  - **Zero-Energy Safety:** If the player has `0` **Farm Energy**, still allow clearing the **Plot Event** immediately to save the crop, awarding `0` **Farm Level** XP (preventing soft-locks when the daily **Fullness Limit** is reached).

- **REQ-4 (3-Minute Active-Play Wither Countdown & Offline Pause):**
  - Each active **Plot Event** carries a `180,000 ms` (`3-minute`) active-play countdown (`remainingMs`) displayed visually on the plot as a pulsing hazard icon + countdown ring/bar.
  - Decrement `remainingMs` **only** while **Arcade Farm** is open and visible (`document.visibilityState === 'visible'` and not paused); freeze `remainingMs` immediately when switching tabs, pausing, opening **Neighbor Farms**, or leaving **Arcade Farm**.
  - When `remainingMs` reaches `0`:
    - **Exotic crops** (`crop.exotic === true`: `Golden Apple`, `Rainbow Melon`, `Starfruit`) are immune to withering; the **Plot Event** stays at `0` (nagging visually and blocking harvest) until cleared.
    - **Multi-harvest crops** with `harvestsLeft > 1` lose `1` harvest (`harvestsLeft -= 1`), reset their regrow cycle cleanly, and clear the **Plot Event**.
    - **Single-harvest crops** (and final harvests where `harvestsLeft <= 1`) wither into `stubble` (`cropId = null`, `soilState = 'stubble'`, seed lost; player clears `stubble` with the **Hoe**).

- **REQ-5 (Friendly Scarecrow Utility & `Harvest All` Interaction):**
  - When `Friendly Scarecrow` (`scarecrow`, `400` **Farm Coins**, Lv1) is placed in any of the 8 **Farm Yard** decor slots (`farm.decor.slots.includes('scarecrow')`), exclude **Curious Crows** from the spawn pool (**Garden Bugs** and **Wild Weeds** still spawn normally).
  - Update `Friendly Scarecrow` description/tooltip in Decor UI to clearly state its crow-warding benefit.
  - `Harvest All` (**Harvest Helper**, `60 ⭐`) must skip any ready plot with an active **Plot Event** (e.g., **Curious Crows**) and display a brief status notice prompting the player to clear the hazard first.

- **REQ-6 (Visuals, Audio, Accessibility & Persistence):**
  - Reuse `assets/farm/icon-crow.png` for **Curious Crows** and add matching painterly `128×128` RGBA PNG sprites for **Garden Bugs** (`icon-garden-bug.png`) and **Wild Weeds** (`icon-wild-weed.png`), registered in `scripts/validate-farm-assets.js`.
  - Respect `Graphics Mode` (`Performance`) and `@media (prefers-reduced-motion: reduce)` by disabling pulse/flutter animations while keeping the hazard icon and remaining countdown clearly readable.
  - Persist per-plot `plotEvent` (`null` or `{ type, remainingMs }`) and `farm.plotEvents.lastRollAt` through `shared/profile.js` with backward-compatible normalization and cloud-sync merge support; keep zero direct `localStorage` calls.
  - Support full keyboard/screen-reader parity (plot `aria-label` announces active **Plot Event** and remaining time; pressing `Enter`/`Space` clears it).

## Non-Goals (Out of Scope)

- Offline real-time crop withering or spoilage.
- Reworking single-crop plot yields into multi-unit stacks.
- Adding a 5th manual **Hand Tool** to the Tool Dock.
- Making other **Scenic Decor** items functional (only `Friendly Scarecrow` gains crow-warding).
- Adding pests or sickness to **Animal Pens** (animals remain 100% penalty-free).
