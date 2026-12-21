# Arcade Farm Profile Boundary, Shared Defaults, and Hybrid Sync

Store **Arcade Farm** state as a bounded `profile.farm` (`schemaVersion: 1`, `< 12 KB` budget under the `256 KB` Cloudflare D1 cap) inside `shared/profile.js` (`arcadeProfiles`) rather than a separate storage key or runtime import from `games/arcade-farm/`. Export frozen `FARM_DEFAULTS`, `createDefaultFarm()`, and `computeFarmReadySummary()` from `shared/profile.js` so `games/arcade-farm/logic.js` delegates to them (with a standalone catalog fallback for isolated unit tests) and `scripts/test-farm.js` asserts parity against `db/farm-catalog.js`. Merge cloud snapshots with a hybrid policy — monotonic progression/unlocks/capacities (`xp`, `level`, `soilTier`, `unlocks`, `slots`, `count`) combined with newer `farm.updatedAt` winning for consumable/active state (`coins`, `fertilizer`, `barn`, active timers/queues, `orders`, equipped `decor`) — while keeping **Arcade Farm** and **Farm Coins** 100% isolated from **Parent Report**, CSV exports, and **Parent & Teacher Portal**.

## Considered Options

- **Separate `shared/farm-defaults.js` script:** Rejected to avoid adding another `<script>` tag across `index.html`, `parent.html`, and 15+ games in a zero-build static architecture (`PLAT-1`).
- **Coupling `shared/profile.js` to `db/farm-catalog.js` or `games/arcade-farm/logic.js`:** Rejected so the Hub and all learning games can compute ready badges and **Farm Coins** payouts without loading **Arcade Farm** scripts.
- **Pure last-write-wins or pure additive merge for `profile.farm`:** Rejected because pure last-write-wins can regress permanent Star upgrades across devices, while pure additive merge can duplicate **Farm Coins** or Barn items.

## Consequences

Any future change to starter grants, plot/pen/workshop IDs, neighbor unlock levels, or daily Coin caps must keep `ArcadeProfile.FARM_DEFAULTS` and `ArcadeDB.FARM_CATALOG` aligned (enforced by `scripts/test-farm.js`).
