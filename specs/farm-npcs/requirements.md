# Requirements — Arcade Farm Building NPCs

- **Slug:** `farm-npcs`
- **Status:** `Approved`
- **Tracking:** Linear ([FEN-144](https://linear.app/fengyan-studio/issue/FEN-144/arcade-farm-building-npcs), `FEN-145`–`FEN-151`, `FEN-153`)

## Goal

Bring all 11 **Room Views** in **Arcade Farm** to life with 5 memorable **Room Hosts** featuring painted half-body expression portraits, gentle CSS breathing motion, contextual dialogue reacting to time of day, absence, room actions, **Seasonal Holidays**, and cross-game learning milestones, plus a rewarding 0–5 heart friendship, gifting, and unified **Farm Mailbox** system—all zero-build, offline-first, `file://`-safe, and Grade 3–5 kid-safe.

## Functional Requirements

- **REQ-1 (Cast Roster & 11-Room Coverage — `FEN-145`):**
  - Staff all 11 **Room Views** in **Arcade Farm** with **5 Room Hosts**, reusing existing **Neighbor Farm** NPCs (**Sunny Rosa** and **Ranger Leo**) as dual-role hosts and introducing 3 new characters in the `Role/Trait + Name` pattern:
    1. **Sunny Rosa** (`rosa`, *Seed & Supply Keeper*): **Farm Shop** (`farm_shop`); keeps her **Neighbor Farm** (*SoCal Citrus & Flower Grove*) and emergency Wheat Seed gift role.
    2. **Ranger Leo** (`leo`, *Animal Caretaker*): all 4 **Animal Pens** — **Chicken Coop** (`pen_chicken`), **Cow Barn** (`pen_cow`), **Bee Apiary** (`pen_bee`), and **Golden Duck Pond** (`pen_golden_duck`); keeps his **Neighbor Farm** (*Sierra Berry & Bee Meadow*).
    3. **Miller Gus** (`gus`, *Mill & Creamery Tinkerer*): **Feed Mill** (`ws_feed_mill`) and **Dairy** (`ws_dairy`).
    4. **Chef Mei** (`mei`, *Bakery & Press Artisan*): **Bakery** (`ws_bakery`) and **Juice & Jam Press** (`ws_juice_press`).
    5. **Keeper Nia** (`nia`, *Barn & Delivery Chief*): **Storage Barn** (`storage_barn`) and **Order Board** (`order_board`).
  - Locked **Animal Pens** and **Workshops** must still display their assigned **Room Host** with a warm unlock-preview greeting so no **Room View** feels empty and players meet the full cast early.

- **REQ-2 (Contextual Dialogue Triggers, Priority Ladder & Student-Event Memory — `FEN-146`, `FEN-150`):**
  - Fire contextual **Room Host** dialogue across 5 trigger categories:
    1. **Room View entry** (always greets, including locked-room previews).
    2. **Time of day** using local device clock buckets: Morning (`05:00–11:59`), Afternoon (`12:00–16:59`), Evening (`17:00–20:59`), and Late/Night (`21:00–04:59`, cozy/sleepy kid-safe tone, never scolding).
    3. **Absence duration** via calendar-day diff against `lastVisitAt`: short welcome-back (`3–6` days) and big welcome-back (`7+` days), captured once on entering **Arcade Farm**, delivered on the first unlocked **Room View** entry, and updating `lastVisitAt` so it does not repeat across other rooms in the same session.
    4. **In-room actions:** immediate reaction for `buy`, `sell`, `craft`, `feed`, `collect`, `fulfill_order`, `unlock`, `fertilize`/`speedup`, and `gift`; failed/blocked actions (e.g., insufficient **Farm Coins**, missing feed or ingredients) show a gentle `thinking` hint line rather than silence.
    5. **Non-blocking exit goodbyes:** unlocked **Room Views** only, gated by `>= 3` seconds spent in the room or `>= 1` in-room action; renders as a silent visual right-top toast over the **Farm Yard** for `~2.4–2.5s` (`pointer-events: none`, zero navigation delay, no **Voice Narration**), immediately dismissed if another room opens or the player leaves **Arcade Farm**.
  - Resolve room-entry dialogue with a strict 7-tier priority ladder (one line per entry):
    1. **Locked-room unlock preview** (when the room is locked)
    2. **First-ever meeting** with this **Room Host** (one-time introduction)
    3. **Fresh learning celebration** (next uncelebrated cross-game highlight)
    4. **Absence welcome-back** (`3–6` days or `7+` days away)
    5. **Seasonal Holiday greeting** (once per host per active holiday window)
    6. **Room-state cue** (ready harvest/craft/orders or missing-supply hint)
    7. **Time-of-day / ambient greeting** (fallback, weighted with unlocked heart-tier chat lines)
  - Celebrate 5 cross-game learning milestones from `shared/profile.js` via whichever **Room Host** the player visits first (in that host's voice), marking each event seen globally once celebrated. Rank concurrent milestones in strict order: `daily_chest` > `streak_milestone` > `badge` > `mastery` / `fast_track` > `perfect_run`, capped at 3 queued highlights (lowest priority evicted on overflow) with a 48-hour TTL.
  - Enforce anti-repetition and pacing: per-host in-memory history of the last 3 ambient/action lines (never repeats back-to-back), `~1.5s` throttle on rapid repeated in-room action clicks (swapping the active bubble without stacking popups), and at most 1 learning celebration per room entry.
  - On first migration of an existing profile, seed `seenEvents` with already-earned badges and milestones (`baselineSeeded: true`) so hosts do not dump lifetime history on Day 1.

- **REQ-3 (Variant D Room View UI, Expressions, Breathing Motion & Audio — `FEN-147`):**
  - Implement **Variant D (Right JRPG Shopkeeper)** across all 11 **Room Views** inside the zero-scroll stage: workbench rooms keep controls on the left (`.room-stage-frame`) and open-floor **Living Habitat** pens keep trapezoid roam bounds clear of the right column, while the **Room Host** occupies a responsive right column (`clamp(272px, 21vw, 350px)`) with zero overlap.
  - Render each **Room Host** as a waist-up, transparent-background half-body bust standing slightly proud above (`margin-bottom: -18px`) a docked wood-and-parchment dialogue box containing a wooden nameplate pill, 5-heart row + mini progress bar, role subtitle, dialogue line, contextual action/destination chips (including **Ranger Leo**'s **Ranch Chore Shift** trigger in livestock pens and `needsSupply` destination shortcuts such as `Feed Mill` / `Farm Shop`), tap-to-chat (`💬 Chat` button and tapping the bust itself), `🎁 Gift` button (`Gifted ✓` once used that day), and `🔊 Hear` **Voice Narration** toggle.
  - Support 4 expressions per host (`neutral`, `happy`, `excited`, `thinking`), subtle CSS expression-swap micro-gestures, high-contrast floating emote badges (avoiding invisible white-on-cream `💭`), and `Gentle` CSS breathing (`3.6s ease-in-out infinite`, anchored at `transform-origin: bottom center`).
  - Guard `{player}` token interpolation when the active player shares a first name with the speaking **Room Host** so dialogue never reads like third-person self-talk, and make `detectRoomState` inspect individual `pen.livestock` ready items plus any valid barn crop/forage/milled feed before triggering `needsSupply`.
  - Freeze breathing motion and micro-gestures/emote float animations (`animation: none`) in `Performance` **Graphics Mode** (`html[data-graphics="performance"]`) and `@media (prefers-reduced-motion: reduce)`.
  - Play a subtle per-host Web Audio RPG **Sound Effect** blip on room entry and tap-to-chat (respecting `soundEnabled`), route `🔊 Hear` **Voice Narration** through `shared/audio.js`, and call `stopSpeech()` on room exit, pause, modal switch, or page teardown.

- **REQ-4 (Friendship Hearts, Heart Floors, Gifting & Friend Letters — `FEN-148`):**
  - Track `0–5` hearts per **Room Host** (`25` total hearts) on a Fibonacci curve (`40 / 60 / 100 / 160 / 260` = `620` cumulative pts; thresholds `0, 40, 100, 200, 360, 620`).
  - Enforce permanent **Heart Floors**: absence drift and mismatched gifts may reduce partial progress toward the next heart but can never drop a **Room Host** below their current earned full heart (Heart 5 remains maxed permanently). Friendship, gifting, and decay activate only once at least one **Room View** staffed by that host is unlocked.
  - Daily capped gains per **Room Host** per calendar day:
    - First unlocked **Room View** visit/chat: `+5` pts (`1x/day`)
    - First core domain action in their room(s) or **Neighbor Farm**: `+3` pts (`1x/day`)
    - Daily gift (`1x/day` per host from harvested crops, animal products, or crafted goods in the **Storage Barn**, excluding **Seeds** and animal feed): Favorite `+20`, Liked `+10`, playful Not My Thing `-5` (clamped at **Heart Floor**), or **Weekly Craving** `+30`.
  - Dynamic variety & absence rules:
    - Per-host absence drift: 3-day grace period, then `-4` pts/day starting Day 4 (silent, clamped at **Heart Floor**; idle **Animal Pens** remain strictly penalty-free).
    - Repeat-gift fatigue: gifting the exact same item to the same host on consecutive days halves points on Day 2 and grants `+0` pts on Day 3+ with a gentle variety nudge.
    - Deterministic **Weekly Craving** (`1x` per ISO week per host via `getISOWeekKey`): chosen from unlocked giftable items at the player's current **Farm Level** (excluding that host's Not My Thing items), uses that day's gift slot, and ignores repeat fatigue.
  - Award one-time Heart 1–5 milestone rewards per host (`270` **Farm Coins** + `8` **Fertilizer** total; strictly **zero Stars** and zero permanent shop/sell multipliers):
    - Heart 1 (`40`): Warm dialogue tier + `1` **Fertilizer** + 1 Favorite Hint revealed
    - Heart 2 (`100`): `+40` **Farm Coins** + bonus **Farm Almanac** California fact + unlocks **Friend Letters** from this host
    - Heart 3 (`200`): Close-friend dialogue tier + `2` **Fertilizer** + subtle gold nameplate ribbon flair
    - Heart 4 (`360`): `+80` **Farm Coins** + `2` **Fertilizer** + all Favorite Hints revealed
    - Heart 5 (`620`): Best-friend dialogue tier + Best Friend Crest + `+150` **Farm Coins** + `3` **Fertilizer**
  - Surface discovered Favorites (`❤️`), Not My Thing (`😅`), and active **Weekly Craving** (`✨`) in the inline Room View gift picker and in a new compact **Friends** section inside the **Farm Almanac**.
  - Deliver Heart 2+ **Friend Letters** once per calendar day check on farm entry (`~30%` daily chance, guaranteed by Day 4 if none arrived, max 1 unread letter buffered) via the unified `📬` **Farm Mailbox**, granting level-safe host-themed gifts (zero **Stars**): `2` unlocked **Seeds** (Rosa/Leo), `1` **Fertilizer** (Gus/Mei), or `15` **Farm Coins** (Nia).

- **REQ-5 (Script Catalog, Grade 3–5 Tone Guardrails & Seasonal Holidays — `FEN-150`):**
  - Ship a balanced catalog (`~66–71` lines/host, `~330–355` lines total) covering first meetings, locked-room previews, time-of-day greetings, absence welcome-backs, room-state cues, in-room actions + gentle error hints, 5 learning celebration types, exit goodbyes, gift reactions, Heart 1–5 celebrations, additive Heart 1/3/5 chat lines (weighted toward highest unlocked tier), 15 **Friend Letter** templates, 30 **Seasonal Holiday** greetings, and 6 **Seasonal Holiday** postcard templates.
  - Enforce hard character limits: **max 110 chars** for Room View bubbles, **max 55 chars** for exit farewell toasts, and **max 160 chars** for **Farm Mailbox** postcards.
  - Maintain Grade 3–4 core vocabulary, active voice, `~14` words max per sentence, encouraging kid-safe tone, and **zero emojis inside spoken dialogue strings** (so Web Speech API never reads emoji names aloud).
  - Support lightweight `{token}` interpolation restricted strictly to a 7-token whitelist with mandatory safe fallbacks: `{player}` (`"friend"`), `{item}` (`"that treat"`), `{room}` (`"this room"`), `{game}` (`"your game"`), `{badge}` (`"that badge"`), `{days}` (`"a few"`), and `{craving}` (`"something tasty"`).
  - Ship 6 offline **Seasonal Holidays** (static 2026–2035 date tables for movable dates): **New Year's Day** (Jan 1), **Lunar New Year** (Jan/Feb movable, 5-day window), **Earth Day** (Apr 22), **Halloween / Harvest** (Oct 31), **Thanksgiving** (4th Thu of Nov), and **Christmas / Winter Holidays** (Dec 25, 5-day window; others 3-day window).
  - Deliver holiday postcards in the unified 2-slot `📬` **Farm Mailbox** (`1` **Friend Letter** + `1` **Seasonal Holiday** card), claimable once per holiday per calendar year for `+30` **Farm Coins** + `1` **Fertilizer** (plus `1` unlocked **Seed** packet on Earth Day and Lunar New Year; strictly **zero Stars**), and surface `unreadMailCount` (`0–2`) via `ArcadeProfile.getFarmHudSummary()` for the Hub **Arcade Farm** card badge.

- **REQ-6 (20 Half-Body NPC Bust Assets & Visual QA Gate — `FEN-151`):**
  - Generate 20 waist-up transparent-background RGBA PNG busts (`320×384` px, `colorType: 6`, flat under `assets/farm/npc-<hostId>-<expr>.png`) using a two-stage workflow (Stage 1: 5 master `neutral` anchors in Arcade Farm's warm painted storybook style; Stage 2: 15 image-referenced expression edits locking identity, costume, framing, and lighting).
  - Enforce framing and alpha hygiene: flush bottom torso crop (`y = 384`), `8–12%` top headroom, `10%` bottom overlap zone free of faces/key props, `8%` side margins, clean `alpha === 0` edges with zero white fringe over light and dark room interiors.
  - Keep legacy `assets/farm/npc-rosa.png` and `assets/farm/npc-leo.png` untouched for **Neighbor Farms**.
  - Register all 20 busts in `scripts/validate-farm-assets.js` (`MAX_PNG_BYTES = 150 KB`, target `<= 110 KB` each) and raise `MAX_TOTAL_BYTES` from `4.8 MB` to `7.5 MB`.
  - Pass the 6-point visual style-consistency QA gate (5-host lineup cohesion, `<= 8px` per-host head-center alignment across expressions, alpha hygiene on light/dark rooms, clean dialogue-box tuck, warm Grade 3–5 tone, and passing `validate-farm-assets.js`).

- **REQ-7 (Persistence, Cloud Sync & Automated Verification — `FEN-149`):**
  - Bump `profile.farm.schemaVersion` from `1` to `2` with lazy v1→v2 upgrade in `normalizeFarm()` and monotonic/union cloud-sync merging in `mergeFarmStates()` (`shared/profile.js`).
  - Wire `scripts/validate-farm-npcs.js` and `scripts/test-farm-npcs.js` into `scripts/check-all.js` alongside `scripts/validate-farm-assets.js`, and verify zero syntax, lint, or unit-test failures.

## Non-Goals (Out of Scope)

- Multi-stage RPG story quests, cutscenes, or romance/marriage mechanics.
- Free-roaming NPC pathfinding in the **Farm Yard** exterior (NPCs appear inside **Room Views** plus non-blocking exit farewell toasts).
- Runtime AI/LLM-generated dialogue (all lines remain static, kid-safe, and offline-first in `db/farm-npcs.js`).
- Awarding **Stars** or permanent shop/sell economy multipliers from friendship hearts, **Friend Letters**, or **Seasonal Holiday** gifts.

## Open Questions

- None. All cast, trigger, UI/prototype, friendship, script/holiday, schema/engine, and art-pipeline decisions were resolved via Wayfinder `FEN-145` through `FEN-151`.
