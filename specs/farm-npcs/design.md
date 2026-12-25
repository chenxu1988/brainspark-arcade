# Design — Arcade Farm Building NPCs

- **Spec:** `./requirements.md`
- **Status:** `Approved`
- **Tracking:** Linear ([FEN-144](https://linear.app/fengyan-studio/issue/FEN-144/arcade-farm-building-npcs), `FEN-145`–`FEN-151`, `FEN-153`)

## Architecture Overview

To keep **Arcade Farm** zero-build, `file://`-safe, and easy to test in Node without bloating `db/farm-catalog.js`, `games/arcade-farm/logic.js`, or `games/arcade-farm/views.js`, the NPC system is split into three dedicated IIFE modules:

1. **`db/farm-npcs.js` (`window.ArcadeDB.FARM_NPCS`):** Static, read-only catalog loaded only by `games/arcade-farm/index.html` and Node validators/tests (zero parse overhead for the Hub or learning games).
2. **`games/arcade-farm/npc-engine.js` (`window.ArcadeFarmNpcEngine`):** Pure, DOM-free IIFE engine with `{ now, rng }` dependency injection for deterministic testing of priority selection, anti-repetition, token interpolation, friendship math, absence drift, weekly cravings, and **Farm Mailbox** generation/claiming.
3. **`games/arcade-farm/npc-ui.js` (`window.ArcadeFarmNpcUI`):** Thin DOM/CSS/Audio presentation layer implementing Variant D (**Right JRPG Shopkeeper**) inside `.room-overlay`, Web Audio RPG blips, `🔊 Hear` **Voice Narration** with `stopSpeech()` teardown, inline gift picker, right-top exit farewell toast, and the unified 2-slot `📬` **Farm Mailbox** modal.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/farm-npcs.js` | Create | `window.ArcadeDB.FARM_NPCS`: `HOSTS` (5 hosts, canonical `rooms` + derived frozen `ROOM_TO_HOST`, expression asset paths, blip params, gift preferences, Heart 1–5 rewards), `HOLIDAYS` (6 offline holidays, 2026–2035 date table, windows, postcard templates), `DIALOGUE` (`~330–355` lines as `{ id, expr, text, minHeart? }`). |
| `games/arcade-farm/npc-engine.js` | Create | Pure IIFE (`window.ArcadeFarmNpcEngine`): 7-tier room-entry priority ladder, livestock- and open-choice-crop-aware `detectRoomState()`, time-of-day/holiday/absence resolution, 3-line no-repeat buffer, `1.5s` action throttle, 7-token safe interpolation (with host self-name guard), Fibonacci hearts + **Heart Floor** clamping + 3-day grace drift + repeat-gift fatigue + ISO-week **Weekly Craving**, and 2-slot **Farm Mailbox** logic. |
| `games/arcade-farm/npc-ui.js` | Create | Thin DOM/CSS presentation IIFE (`window.ArcadeFarmNpcUI`): Variant D responsive right column (`clamp(272px, 21vw, 350px)`), waist-up bust + expression swap + micro-gestures/high-contrast emote badge + `Gentle 3.6s` breathing, contextual host action chips (**Ranch Chore Shift** in livestock pens + `needsSupply` shortcuts), Web Audio blip + `🔊 Hear` TTS (`stopSpeech()`), inline gift picker, right-top exit farewell toast (`~2.4s`, `pointer-events: none`), and **Farm Mailbox** modal. |
| `games/arcade-farm/index.html` | Modify | Add `📬` **Farm Mailbox** HUD button + unread badge, **Farm Mailbox** modal markup, right-top exit farewell toast container, and `<script>` tags for `db/farm-npcs.js`, `npc-engine.js`, and `npc-ui.js` (loaded before `views.js`/`game.js`). |
| `games/arcade-farm/style.css` | Modify | Variant D two-column `.room-overlay` layout (`.room-stage-frame` left + `.npc-host-col` `~264px` right), bust `-18px` dialogue tuck, wood-and-parchment dialogue box, heart bar + gold ribbon/Best Friend Crest flair, inline gift picker, exit farewell toast, **Farm Mailbox** modal, and `animation: none` under `html[data-graphics="performance"]` and `@media (prefers-reduced-motion: reduce)`. |
| `games/arcade-farm/views.js` | Modify | Mount/update the Variant D **Room Host** panel on `renderRoom()` across all 11 **Room Views** (including locked rooms) and add the **Friends** section to the **Farm Almanac** modal. |
| `games/arcade-farm/room-router.js` | Modify | Track room entry timestamp & in-room action count to gate exit goodbyes (`>= 3s` or `>= 1` action, unlocked rooms only); call `ArcadeFarmNpcUI.onRoomExit()` and `stopSpeech()` on `closeRoom()`. |
| `games/arcade-farm/game.js` | Modify | Run session-entry absence capture + daily **Farm Mailbox** check on farm load, forward in-room actions (`buy`, `sell`, `craft`, `feed`, `collect`, `fulfill_order`, `unlock`, `fertilize`, `gift`, and failed/blocked hints) to `ArcadeFarmNpcEngine`/`ArcadeFarmNpcUI`, wire `📬` **Farm Mailbox** modal + `Esc`/teardown cleanup, and pass `Neighbor Farm` chore completion to Leo/Rosa daily domain-action friendship. |
| `shared/profile.js` | Modify | Bump `profile.farm.schemaVersion` `1 → 2`, add bounded `profile.farm.npcs` defaults & v1→v2 `baselineSeeded` migration in `normalizeFarm()`, stamp up to 3 prioritized `pendingHighlights` (48h TTL) inside `recordSession()` without depending on `db/farm-npcs.js`, extend `mergeFarmStates()` with monotonic/union NPC merges, and expose `unreadMailCount` (`0–2`) from `getFarmHudSummary()`. |
| `index.html` | Modify | Surface `unreadMailCount` alongside ready-harvest counts on the Hub **Arcade Farm** card badge (when `> 0`). |
| `assets/farm/npc-<hostId>-<expr>.png` | Create (20 files) | `320×384` RGBA PNG waist-up busts (`rosa`, `leo`, `gus`, `mei`, `nia` × `neutral`, `happy`, `excited`, `thinking`); keep legacy `npc-rosa.png` and `npc-leo.png` intact for **Neighbor Farms**. |
| `scripts/validate-farm-assets.js` | Modify | Register all 20 `npc-<hostId>-<expr>.png` busts (`320×384`, `type: 'png'`, `category: 'npc-bust'`) and raise `MAX_TOTAL_BYTES` from `4.8 MB` to `7.5 MB`. |
| `scripts/validate-farm-npcs.js` | Create | Validate 5-host ↔ 11-room 1:1 coverage against `FARM_CATALOG.ROOM_SCENES`, 20 PNGs on disk, unique line IDs, valid `expr` enum, hard char caps (`110`/`55`/`160`), zero emojis in spoken text, 7-token `{token}` whitelist, valid giftable item IDs (excluding **Seeds** and feed), and valid 2026–2035 holiday dates. |
| `scripts/test-farm-npcs.js` | Create | Deterministic Node unit tests (`{ now, rng }` injection) for priority ladder, no-repeat/throttle, token fallbacks, Fibonacci hearts + **Heart Floor** + 3-day grace drift + repeat fatigue + **Weekly Craving**, 2-slot **Farm Mailbox**, v1→v2 baseline migration, `getFarmHudSummary().unreadMailCount`, and `mergeFarmStates()`. |
| `scripts/check-all.js` | Modify | Wire `scripts/validate-farm-npcs.js` and `scripts/test-farm-npcs.js` into the standard verification suite. |

## Data & State Model

### Static Catalog (`db/farm-npcs.js`)

- `HOSTS`: Keyed by `rosa`, `leo`, `gus`, `mei`, `nia`. Each host defines:
  - `id`, `name`, `role`, `rooms: string[]` (canonical source of truth; frozen `ROOM_TO_HOST` auto-derived on load), `blip: { freq, wave, pitchJitter }`, `assets: { neutral, happy, excited, thinking }`.
  - `preferences`: `{ favorites: string[], notMyThing: string[] }` (validated against `FARM_CATALOG` giftable items; excludes **Seeds** and feed).
  - `milestones`: Heart 1–5 reward definitions (`coins`, `fertilizer`, `almanacFact`, `hintCount`, `flair`), strictly zero **Stars** and zero economy multipliers.
  - `letterGift`: `{ type: 'seeds' | 'fertilizer' | 'coins', amount }`.
- `HOLIDAYS`: 6 entries (`new_year`, `lunar_new_year`, `earth_day`, `halloween`, `thanksgiving`, `christmas`) with `datesByYear` (`2026`–`2035`), `windowDays` (`3` or `5`), `gift: { coins: 30, fertilizer: 1, bonusSeed?: 1 }`, and postcard template.
- `DIALOGUE`: Grouped by `hostId` and trigger category using compact `{ id, expr, text }` records (plus optional `minHeart` on Heart 1/3/5 additive chat lines).

### Persistent State (`profile.farm`, `schemaVersion: 2`)

Added inside `shared/profile.js` under `profile.farm.npcs`:

```js
npcs: {
  lastVisitAt: null,          // ISO timestamp of last Arcade Farm visit
  baselineSeeded: false,      // true after v1->v2 seeds existing badges/milestones into seenEvents
  metHosts: [],               // string[] (max 5 host IDs)
  seenEvents: [],             // string[] (max 30 celebrated cross-game milestone IDs)
  holidayClaimed: [],         // string[] ("<year>:<holidayId>", max 6, pruned to current year)
  holidayGreeted: {},         // { "<year>:<holidayId>": string[] } (pruned to current year)
  pendingHighlights: [],      // max 3: { id, type, label, gameId, createdAt } (48h TTL)
  friendship: {
    // keyed by rosa | leo | gus | mei | nia
    // {
    //   points: 0, floorHeart: 0,
    //   lastVisitDate: null, lastChatDate: null, lastActionDate: null,
    //   lastGiftDate: null, lastGiftItemId: null, giftRepeatStreak: 0,
    //   weeklyCravingWeek: null, weeklyCravingDone: false,
    //   claimedHearts: [], discoveredPrefs: []
    // }
  },
  mailbox: {
    friendLetter: null,       // null or { id, hostId, templateId, createdDate, gift }
    holidayCard: null,        // null or { year, holidayId, createdDate, gift }
    lastLetterCheckDate: null,
    daysSinceLetter: 0
  }
}
```

### Cloud-Sync Merge Rules (`mergeFarmStates`)

- **Set union:** `metHosts`, `seenEvents` (trimmed to newest 30), `holidayClaimed` (pruned to current year), `holidayGreeted` (pruned to current year), per-host `claimedHearts` and `discoveredPrefs`.
- **Logical OR / max:** `baselineSeeded` (`||`), `lastVisitAt` (max ISO timestamp), per-host `floorHeart` (max), and `points` (max, always clamped `>= HEART_THRESHOLDS[floorHeart]`).
- **Daily / weekly caps:** Take latest calendar date; on matching date/week, logical OR for `lastChatDate` / `lastActionDate` / `lastGiftDate` / `weeklyCravingDone` and max `giftRepeatStreak`.
- **`pendingHighlights`:** Merge by `id`, drop entries already in merged `seenEvents` or older than 48h, sort by priority (`daily_chest` > `streak_milestone` > `badge` > `mastery` / `fast_track` > `perfect_run`), cap at 3.
- **`mailbox`:** Drop `holidayCard` if `<year>:<holidayId>` is in merged `holidayClaimed`; otherwise keep the newer snapshot per slot (`friendLetter`, `holidayCard`).

### Runtime State & Cleanup Invariants

- **In-memory runtime state (`npc-engine.js` / `npc-ui.js`):**
  - `sessionAbsenceDays` (captured once when entering **Arcade Farm**, cleared after first unlocked room welcome-back).
  - `recentLinesByHost` (in-memory ring buffer of last 3 ambient/action line IDs per host).
  - `lastActionSpeechAt` (timestamp for `1.5s` action-reaction throttle).
  - `roomEnteredAt` and `roomActionCount` (reset on every room open/close).
  - Active `farewellTimerId` and `emoteTimerId` (`setTimeout` handles).
- **Cleanup invariants:**
  - `closeRoom()`, modal open/close, pause, `returnToMenu()`, and `beforeunload` MUST call `ArcadeAudio.stopSpeech()` (or `stopSpeech()`), clear `emoteTimerId`, and reset the inline gift picker state.
  - Opening any **Room View** or leaving **Arcade Farm** MUST immediately clear `farewellTimerId` and hide the exit farewell toast.
  - No direct `localStorage` calls outside `shared/profile.js`; all persistence flows through `ArcadeProfile.save()`.

## Art Pipeline & Asset Specification

- **Target files:** 20 files at `assets/farm/npc-<hostId>-<expr>.png` (`320×384` px, 8-bit RGBA `colorType: 6`, `<= 150 KB` hard cap, `<= 110 KB` target).
- **Stage 1 (5 `neutral` anchors):** Generate in warm sunlit California storybook gouache/cel-painted style matching `room-*.jpg` interiors, 3/4 front view facing slightly left toward room controls, top-left warm key light; preserve **Sunny Rosa** and **Ranger Leo** signature designs from `npc-rosa.png` / `npc-leo.png`.
- **Stage 2 (15 expression variants):** Image-referenced edits from each host's approved `neutral` anchor for `happy`, `excited`, and `thinking` — changing only facial expression and subtle hand/head posture (`<= 8px` head-center shift).
- **Safe zones:** Flush bottom torso crop (`y = 384`), `8–12%` top headroom, `10%` bottom overlap zone clear of faces/props, `8%` side margins, defringed `alpha === 0` edges.

## Verification Plan

- **Syntax & safety:** `node scripts/check-all.js` (includes `node --check` on all JS files, relative-path checks, zero-tracker/COPPA checks, and zero direct `localStorage` checks).
- **Asset validation:** `node scripts/validate-farm-assets.js` (20 new `320×384` RGBA PNGs + `7.5 MB` total budget) + 6-point visual QA gate on light (`room-farm-shop.jpg`) and dark (`room-pen-cow.jpg`) rooms.
- **NPC catalog lint:** `node scripts/validate-farm-npcs.js` (1:1 11-room coverage, 20 PNGs, char caps `110`/`55`/`160`, zero emojis, 7-token whitelist, valid giftable items, valid 2026–2035 holiday dates).
- **NPC unit tests:** `node scripts/test-farm-npcs.js` (all pure engine, friendship, holiday, mailbox, migration, HUD summary, and cloud-sync merge cases).
- **Manual smoke check (`file://`):** Open `games/arcade-farm/index.html`, inspect Variant D layout across unlocked + locked rooms, test `💬 Chat`, `🎁 Gift`, `🔊 Hear` + `stopSpeech()` on exit, exit farewell toast, `📬` **Farm Mailbox**, **Farm Almanac** Friends section, `Performance` **Graphics Mode**, and `prefers-reduced-motion`.
