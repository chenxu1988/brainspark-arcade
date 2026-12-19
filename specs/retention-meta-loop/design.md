# Design — v2.0 Retention & Meta-Loop

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`RETENT-1` extends the existing v1 meta-loop (`shared/profile.js`, `shared/game-shell.js`, `shared/ui.css`, `index.html`) without introducing any build step, external dependencies, or un-scoped `localStorage` keys (`file://` safe):

1. **1-Click Daily Mission (`?mission=1`):** Hub `#daily-quests-panel` builds mission launch URLs with `?mission=1` (preserving `?grade=` and `?practice=missed`). In games, `ArcadeShell.create()` detects `?mission=1` via `ArcadeShell.isMissionMode()` and updates the end-modal Hub return link/button to `"🏠 Back to Mission"`, returning the student to `index.html` where `#daily-quests-panel` displays updated `N/3` progress, Daily Chest celebration, or the next stop CTA.
2. **Interactive Sticker Board & Trophy Room:** `index.html` adds a compact **Trophy Room Preview Strip** above the game grid (showing active board theme, placed sticker count, and a 1-click `🏆 Open Trophy Room` trigger) and upgrades `#sticker-modal` into a tabbed **Trophy Room Modal** (`Sticker Board`, `Sticker Shop`, `Medals & Badges`). Board state persists per profile in `shared/profile.js`.
3. **180-Day Star Economy:** `shared/profile.js` expands `SHOP_ITEMS`, `STICKER_CATALOG`, `BOARD_THEMES`, `EXPLORER_RANKS` (tiers 6–8 above `Arcade Legend`), and `STREAK_MILESTONES` (`7, 14, 30, 60, 100, 180` days) with one-time milestone Star bonuses.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `shared/profile.js` | Modify | Add `BOARD_THEMES`, expanded `SHOP_ITEMS` & `STICKER_CATALOG`, `EXPLORER_RANKS` tiers 6–8, `STREAK_MILESTONES` bonus logic in `updateStreak()`, `profile.stickerBoard` schema, `setStickerBoardTheme()`, `placeStickerOnBoard()`, `removeStickerFromBoard()`, `purchaseBoardTheme()`, and `normalizeProfile()` / `mergeProfiles()` support |
| `shared/game-shell.js` | Modify | Add `isMissionMode()` (`?mission=1`) and `applyMissionEndCta()` hook inside `ArcadeShell.create()` / `end()` to relabel the end-modal Hub link/button to `"🏠 Back to Mission"` |
| `shared/ui.css` | Modify | Add styles for Trophy Room preview strip, Trophy Room modal tabs, slot-based Interactive Sticker Board themes (`coast`, `space`, `trophy_wall`, etc.), keyboard-focusable slot states, and Daily Mission CTA styling |
| `index.html` | Modify | Update `#daily-quests-panel` CTA for 1-click Daily Mission (`?mission=1` + `Start Daily Mission` / `Continue Daily Mission (N/3)`), add compact Trophy Room preview strip, and upgrade `#sticker-modal` into the tabbed Trophy Room modal with slot-based click/keyboard + optional pointer drag-and-drop |

## Data & State Model

- **Persistent state (`shared/profile.js` -> `ArcadeProfile`):**
  - `profile.stickerBoard`: `{ theme: 'coast', unlockedThemes: ['coast'], slots: [null, null, null, null, null, null, null, null] }` (8 fixed slots per board; each slot holds `null` or a `stickerId` string from `profile.stickers`).
  - `profile.streak.milestonesClaimed`: `number[]` (e.g., `[7, 14]`) so each streak milestone (`7, 14, 30, 60, 100, 180`) awards its bonus Stars (`+5, +10, +15, +25, +40, +60 ⭐`) at most once per profile.
  - **Expanded Catalogs (`shared/profile.js`):**
    - `SHOP_ITEMS`: Add cosmetics for `logic_patterns`, `star_market`, `story_detective`, `us_states` plus Prestige tier items (`10–60 ⭐`).
    - `STICKER_CATALOG`: Expand from 16 to 36+ stickers across Starter (`3–5 ⭐`), Mid-Tier (`8–18 ⭐`), and Prestige (`25–50 ⭐`) tiers.
    - `BOARD_THEMES`: 5–6 themed Trophy Room backgrounds (`coast` free starter, `space` `15 ⭐`, `trophy_wall` `25 ⭐`, `redwood_camp` `40 ⭐`, `golden_observatory` `75 ⭐`).
    - `EXPLORER_RANKS`: Extend beyond tier 5 `Arcade Legend` (`700 XP`) with tier 6 `Cosmic Pioneer` (`1200 XP`), tier 7 `Grand Scholar` (`2000 XP`), and tier 8 `180-Day Luminary` (`3000 XP`).
  - **Migration & Merge (`normalizeProfile` / `mergeProfiles`):**
    - Existing v1 profiles without `stickerBoard` or `streak.milestonesClaimed` normalize cleanly to defaults with zero Star/item loss.
    - `mergeProfiles()` unions `unlockedThemes` and `milestonesClaimed`, and prefers the newer `updatedAt` snapshot's `stickerBoard.theme` and `stickerBoard.slots` (filtering any `stickerId` not in merged `stickers`).
- **Runtime state (`index.html` & `shared/game-shell.js`):**
  - `selectedStickerId` (in Trophy Room modal) for 100% keyboard-accessible 2-step placement (`Select sticker -> Activate slot`), plus HTML5 drag-and-drop `dragstart`/`dragover`/`drop` handlers on slots.
  - `ArcadeShell.create()` checks `URLSearchParams(search).get('mission') === '1'` once at initialization; no timers or intervals are added.
- **Cleanup invariants:**
  - Modal close (`Esc` or `Done` button) in `index.html` clears `selectedStickerId` transient selection state and updates `aria-hidden="true"`.
  - No new `setTimeout`/`setInterval` loops or global `localStorage` keys.

## Verification Plan

- Syntax checks: `node --check shared/profile.js`, `node --check shared/game-shell.js`
- Full repo check: `node scripts/check-all.js` (syntax, DB validation, parity, relative paths, zero-tracker/no-direct-`localStorage` check)
- Manual / headless smoke checks (`file://` safe):
  1. Launch a Daily Mission from `index.html` (`?mission=1`), complete a valid run, verify end modal shows `"🏠 Back to Mission"`, and verify returning to Hub increments `N/3` and awards `+3 ⭐` Daily Chest on `3/3`.
  2. Open Trophy Room modal via header button and Hub preview strip; test keyboard-only (`Tab` + `Enter`/`Space`) and click placement/removal of stickers in board slots, plus drag-and-drop; reload page and verify persistence.
  3. Verify existing v1 profile JSON import normalizes with zero data loss, and test Streak Milestone Bonus award at `7` days without double-awarding.
  4. Verify all `REQ-1` through `REQ-9` items in `requirements.md`.
