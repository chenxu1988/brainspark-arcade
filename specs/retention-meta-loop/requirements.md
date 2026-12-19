# Requirements — v2.0 Retention & Meta-Loop

- **Slug:** `retention-meta-loop`
- **Status:** `Approved`
- **Tracking:** `TASKS.md` (`RETENT-1`) / Linear (`FEN-48`)

## Goal

Evolve the v1 cross-game meta-loop (`specs/cross-game-meta-loop/`) into a year-long (180-day) retention system by adding a 1-click **Daily Mission** flow wrapping Daily Quests, an **Interactive Sticker Board / Trophy Room** on the Hub, and a **balanced 180-day Star Economy**—while preserving zero-build `file://` compatibility and per-profile isolation in `shared/profile.js`.

## Baseline: What v1 Already Shipped

The following foundations are already implemented in `shared/profile.js` and `index.html` (via `META-1` / `FEN-30` and `FEN-31`) and must be preserved:

- **Daily Quests & Hero Spotlight:** Deterministic 3-quest daily generation (`getDailyQuests()`), `recordSession()` evaluation on valid runs (`+2 ⭐` per quest, `+3 ⭐` Daily Chest, `daily_hero` badge), 1-day weekly streak grace (`graceWeek`), and Hub `#daily-quests-panel` Hero Spotlight with a 3-dot progress meter, "Up Next" link, "View All 3" drawer, and Smart Review (`?practice=missed`) routing.
- **Collectible Sticker Album & Star Shop:** 16 emoji stickers (`STICKER_CATALOG`, `3–5 ⭐` each) and 24 Star Shop items (`SHOP_ITEMS`: 18 game cosmetics across 8 games + 6 Hub avatars, `3–10 ⭐` each), persisted per profile in `profile.stickers`, `profile.unlocks`, and `profile.equipped`.
- **Explorer Rank & Badges:** 5-tier `EXPLORER_RANKS` (`0–700+ XP`) and 19 `BADGE_CATALOG` badges.

## Functional Requirements

### 1-Click Daily Mission (Wrapping Daily Quests)

- **REQ-1 (1-Click Mission Launch):** The Hub Hero Spotlight (`index.html`) must provide a primary **Daily Mission** CTA (`Start Daily Mission` when `0/3` done, `Continue Daily Mission (N/3)` when `1–2/3` done) that launches the next incomplete daily quest in 1 click, passing `?grade=<activeGrade>` (when a grade filter is active), `?practice=missed` (when the quest is a Smart Review quest), and `?mission=1`.
- **REQ-2 (Hub-Mediated 3-Stop Mission Flow):** When a run is launched with `?mission=1`, the game's end modal must label its Hub return CTA `"🏠 Back to Mission"` (returning to the Hub Hero Spotlight, which reflects updated `N/3` progress, Daily Chest `+3 ⭐` celebration when `3/3`, and the next mission stop CTA) without breaking standalone game launches or `file://` navigation.
- **REQ-3 (Optionality & Anti-Homework Guardrails):** Daily Missions must remain 100% optional (never lock games or gate grade filters). Low-accuracy or defeat runs must never subtract Stars, downgrade Mastery Medals, or penalize an active Daily Mission.

### Interactive Sticker Board & Trophy Room

- **REQ-4 (Interactive Sticker Board):** Upgrade the v1 static Sticker Album into an **Interactive Sticker Board** inside a dedicated **Trophy Room** modal on `index.html` (paired with a compact preview strip on the Hub fitting within a 1366×768 Chromebook viewport), allowing students to place, move/rearrange, and remove unlocked stickers across fixed scene slots on selectable themed boards (e.g., California Coast, Space Lab, Arcade Trophy Wall) using 100% keyboard-accessible click/slot controls and optional pointer drag-and-drop.
- **REQ-5 (Unified Trophy Room View):** Pair the Interactive Sticker Board inside the Trophy Room modal with a unified showcase of the student's Explorer Rank, earned Milestone Badges, and 36 Game-Grade Mastery Medals (`12 games × 3 grades`).
- **REQ-6 (Per-Profile Persistence & Sync Readiness):** Persist sticker board selections, active board theme, and placed sticker positions per profile inside `shared/profile.js` (never global `localStorage` keys). State must normalize cleanly in `normalizeProfile()`, round-trip through JSON export/import, and merge deterministically in `mergeProfiles()`.

### Balanced 180-Day Star Economy

- **REQ-7 (180-Day Progression, Sink Capacity & Rank Tiers):** Expand `SHOP_ITEMS`, `STICKER_CATALOG`, and Trophy Room board themes/frames (including cosmetics for the 4 newer games—`logic_patterns`, `star_market`, `story_detective`, `us_states`—and tiered sticker packs) with a tiered pricing curve (Starter `3–8 ⭐`, Mid-Tier `10–25 ⭐`, Prestige `30–75+ ⭐`); add one-time **Streak Milestone Bonuses** at `7 / 14 / 30 / 60 / 100 / 180` days; and extend `EXPLORER_RANKS` above `Arcade Legend` (`700 XP`) with year-long rank tiers calibrated for ~180 school days.
- **REQ-8 (Early-Game & Backward-Compatibility Fairness):** Preserve Day 1–3 onboarding generosity (existing `1–3 ⭐` per valid run and `+2/+3 ⭐` quest rewards remain intact, and existing v1 items retain affordable starter pricing). Existing student profiles must keep 100% of their previously earned Stars, stickers, unlocks, and equipped items.
- **REQ-9 (Verification & Zero-Build Compliance):** All changes must remain zero-build vanilla HTML/CSS/JS (`file://` safe), pass `node scripts/check-all.js`, and introduce zero un-scoped `localStorage` keys or backend dependencies.

## Non-Goals (Out of Scope)

- No backend server, cloud sync, or multi-student classroom leaderboards (`ARCH-4` / `PERF-2`).
- No randomized loot-box / gacha mechanics, daily login FOMO penalties, or real-money purchases.
- No changes to curriculum banks (`db/*.js`) or individual game core gameplay mechanics.
- No Star subtraction or negative-reward penalties on failed/low-accuracy runs.

## Open Questions

- None (all questions resolved for Gate 1 approval).
