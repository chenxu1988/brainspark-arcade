# Tasks — Arcade Farm Building NPCs

- **Slug:** `farm-npcs`
- **Spec:** [requirements.md](./requirements.md) | [design.md](./design.md)
- **Status:** `Implemented (18/20 unique busts generated; gus-thinking & mei-thinking cloned from neutral pending image-gen quota)`
- **Tracking:** Linear ([FEN-144](https://linear.app/fengyan-studio/issue/FEN-144/arcade-farm-building-npcs), `FEN-153`)

## Implementation Checklist

- [x] **Task 1 (`REQ-6`): Generate & QA 20 Half-Body NPC Bust PNGs**
  - Generate Stage 1 `neutral` master anchors for all 5 **Room Hosts** (`rosa`, `leo`, `gus`, `mei`, `nia`), then Stage 2 image-referenced `happy`, `excited`, and `thinking` variants (20 total).
  - Post-process to `320×384` px 8-bit RGBA PNG (`assets/farm/npc-<hostId>-<expr>.png`, flush bottom crop, defringed `alpha === 0`, target `<= 110 KB`, hard cap `150 KB`), keeping legacy `npc-rosa.png` and `npc-leo.png` untouched.
  - Register all 20 busts in `scripts/validate-farm-assets.js`, raise `MAX_TOTAL_BYTES` to `7.5 MB`, and pass the 6-point visual style-consistency QA gate + `node scripts/validate-farm-assets.js`.

- [x] **Task 2 (`REQ-1`, `REQ-4`, `REQ-5`): Author Static NPC Catalog (`db/farm-npcs.js`)**
  - Create zero-build IIFE `db/farm-npcs.js` exposing `window.ArcadeDB.FARM_NPCS` with `HOSTS` (5 hosts, canonical `rooms` + derived frozen `ROOM_TO_HOST`, expression paths, blip params, gift preferences, Heart 1–5 milestone rewards, letter gifts), `HOLIDAYS` (6 offline holidays with 2026–2035 date tables, 3/5-day windows, postcard templates), and `DIALOGUE` (`~330–355` Grade 3–4 kid-safe, zero-emoji lines within `110`/`55`/`160` char limits and 7-token whitelist).

- [x] **Task 3 (`REQ-7`, `REQ-2`, `REQ-5`): Profile Persistence (`schemaVersion: 2`), Learning Highlights & Cloud Sync (`shared/profile.js`)**
  - Bump `profile.farm.schemaVersion` `1 → 2` and add bounded `profile.farm.npcs` defaults + lazy v1→v2 `baselineSeeded` migration in `normalizeFarm()`.
  - Stamp prioritized `pendingHighlights` (max 3, 48h TTL: `daily_chest` > `streak_milestone` > `badge` > `mastery` / `fast_track` > `perfect_run`) inside `recordSession()` without depending on `db/farm-npcs.js`.
  - Extend `mergeFarmStates()` with monotonic/union merges for permanent NPC progress and latest-date/newer-timestamp rules for daily caps and 2-slot **Farm Mailbox**.
  - Expose `unreadMailCount` (`0–2`) from `ArcadeProfile.getFarmHudSummary()` and surface it on the Hub **Arcade Farm** card badge in `index.html`.

- [x] **Task 4 (`REQ-2`, `REQ-4`, `REQ-5`): Build Pure Dialogue & Friendship Engine (`games/arcade-farm/npc-engine.js`)**
  - Implement DOM-free IIFE `window.ArcadeFarmNpcEngine` with `{ now, rng }` injection:
    - 7-tier room-entry priority ladder (locked preview → first meeting → learning celebration → absence welcome-back → holiday greeting → room-state cue → time-of-day / weighted heart-tier chat).
    - 3-line per-host no-repeat buffer, `1.5s` action throttle, and 7-token safe fallback interpolation.
    - Fibonacci friendship curve (`40/60/100/160/260`), permanent **Heart Floors**, unlocked-room gate, daily caps (`+5` visit, `+3` domain action, `1` gift/day), 3-day grace absence drift (`-4/day` Day 4+), repeat-gift fatigue, ISO-week level-safe **Weekly Craving** (`+30`), and Heart 1–5 one-time rewards (zero **Stars**).
    - Unified 2-slot **Farm Mailbox** generation (Heart 2+ **Friend Letters** + 6 **Seasonal Holidays**) and claiming (`holidayClaimed` separate from `seenEvents`).

- [x] **Task 5 (`REQ-3`, `REQ-4`, `REQ-5`): Build Variant D UI, Audio, Gift Picker, Mailbox & Almanac Friends (`games/arcade-farm/`)**
  - Create `games/arcade-farm/npc-ui.js` (`window.ArcadeFarmNpcUI`) and add Variant D styles/markup in `games/arcade-farm/index.html` and `games/arcade-farm/style.css` (`.npc-host-col` `~264px`, `-18px` bust tuck, `Gentle 3.6s` breathing, micro-gestures/emote badges, `Performance`/`prefers-reduced-motion` freeze, Web Audio RPG blip, `🔊 Hear` TTS with `stopSpeech()` teardown, inline gift picker, right-top exit farewell toast, and `📬` **Farm Mailbox** modal).
  - Integrate into `games/arcade-farm/views.js` (all 11 **Room Views** including locked rooms + **Farm Almanac** Friends section), `games/arcade-farm/room-router.js` (exit goodbye gating + `stopSpeech()` teardown), and `games/arcade-farm/game.js` (session-entry absence capture, daily mailbox check, in-room & Neighbor Farm action hooks, modal/`Esc`/teardown cleanup).

- [x] **Task 6 (`REQ-7`): Automated Validators, Unit Tests & Final Verification**
  - Create `scripts/validate-farm-npcs.js` and `scripts/test-farm-npcs.js` and wire both into `scripts/check-all.js`.
  - Run `node scripts/validate-farm-assets.js`, `node scripts/validate-farm-npcs.js`, `node scripts/test-farm-npcs.js`, and `node scripts/check-all.js` with zero errors.
  - Perform manual `file://` smoke check across unlocked/locked rooms, gifting, mailbox, Almanac Friends, audio/TTS teardown, and `Performance` **Graphics Mode**, then audit all `REQ-1`–`REQ-7` criteria.
