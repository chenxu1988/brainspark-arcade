# Tasks — v2.0 Retention & Meta-Loop

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1 (180-Day Economy & Profile Schema):** Update `shared/profile.js` to add `BOARD_THEMES`, expand `SHOP_ITEMS` (including `logic_patterns`, `star_market`, `story_detective`, `us_states` cosmetics + prestige tiers) and `STICKER_CATALOG`, extend `EXPLORER_RANKS` (tiers 6–8), add `STREAK_MILESTONES` (`7/14/30/60/100/180`d) one-time bonuses in `updateStreak()`, and add `stickerBoard` state + `setStickerBoardTheme()`, `purchaseBoardTheme()`, `placeStickerOnBoard()`, `removeStickerFromBoard()`, `normalizeProfile()`, and `mergeProfiles()` support. (`REQ-6`, `REQ-7`, `REQ-8`)
- [ ] **Task 2 (Daily Mission End-Modal Hook):** Update `shared/game-shell.js` with `isMissionMode()` (`?mission=1`) and end-modal Hub CTA relabeling to `"🏠 Back to Mission"` when launched in mission mode, preserving standalone game behavior and `file://` compatibility. (`REQ-2`, `REQ-3`, `REQ-9`)
- [ ] **Task 3 (Hub Daily Mission CTA & Trophy Room UI):** Update `shared/ui.css` and `index.html` to wire 1-click Daily Mission launch (`?mission=1` + `Start Daily Mission` / `Continue Daily Mission (N/3)`), add the compact Trophy Room preview strip on the Hub (1366×768 Chromebook-friendly), and upgrade `#sticker-modal` into the tabbed Trophy Room modal (`Sticker Board`, `Sticker Shop`, `Medals & Badges`) with 100% keyboard-accessible slot placement + optional pointer drag-and-drop. (`REQ-1`, `REQ-3`, `REQ-4`, `REQ-5`)
- [ ] **Task 4 (Verification & Audit):** Run `node --check shared/profile.js`, `node --check shared/game-shell.js`, and `node scripts/check-all.js`; verify `file://` smoke flows (Daily Mission `1/3 -> 3/3`, Trophy Room keyboard/drag placement, v1 profile backward compatibility, streak milestone non-duplication); audit all `REQ-1`–`REQ-9` criteria and mark spec `Status: Done`. (`REQ-1`–`REQ-9`)
