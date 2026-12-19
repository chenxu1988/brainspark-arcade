# Tasks — Spelling Bee

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1:** Create transparent Hub hero sprite `assets/spelling-bee-hero.png` (`PLAT-9` parity) and register `'spelling_bee'` in `shared/profile.js` (`ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG`, `DAILY_QUEST_POOLS`), `shared/skills.js` (`ela_typing_spelling`), and `index.html` Hub grid. (`REQ-1`, `REQ-6`, `REQ-7`)
- [ ] **Task 2:** Scaffold `games/spelling-bee/index.html` and `games/spelling-bee/style.css` with `shared/ui.css` HUD (`🏠 Hub`, `⏸️ Pause`, audio/voice toggles), Start/Pause/End modals (`🏠 Back to Arcade Hub`, `MAIN MENU`), `#practice-missed-banner`, Custom List panel, letter-slot display, and letter-by-letter diff styles. (`REQ-1`, `REQ-4`, `REQ-5`, `REQ-7`)
- [ ] **Task 3:** Implement `games/spelling-bee/game.js` (IIFE, `ArcadeShell.create()`, `db/ela-words.js` Grade 3–5 isolation, `ARCH-6` `window.ArcadeVoiceManifest` + `BaseSoundManager.speak()` normal/`rate: 0.8` slow replay + Web Speech definition/custom fallback, `ArcadeProfile` custom list persistence, fixed 10-word run + Timed Mode 120s/90s Fast Track, Reveal Letter hint scoring, and `stopSpeech()`/timer cleanup). (`REQ-2`, `REQ-3`, `REQ-4`, `REQ-6`, `REQ-7`)
- [ ] **Task 4:** Implement deterministic letter-by-letter diff alignment (`correct`, `wrong`, `missing`, `extra`) and `Next`/`Enter` review pacing in `games/spelling-bee/game.js`, plus `missedLog` End Modal pills and `?practice=missed` Smart Review queue. (`REQ-5`, `REQ-6`)
- [ ] **Task 5:** Add `scripts/test-spelling-bee.js`, register it in `scripts/check-all.js`, run `node scripts/check-all.js` and `file://` smoke checks, and audit every `REQ-1`–`REQ-8` item. (`REQ-8`)
