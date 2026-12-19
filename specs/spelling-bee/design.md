# Design — Spelling Bee

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

**Spelling Bee** (`games/spelling-bee/`) is a zero-build, `file://`-safe vanilla HTML/CSS/JS game wrapped in an IIFE and orchestrated by `ArcadeShell.create()` (`shared/game-shell.js`). It consumes pre-generated `ARCH-6` neural voice clips (`window.ArcadeVoiceManifest` loaded via `<script src="../../assets/voice/manifest.js"></script>`, zero `fetch()`) and `db/ela-words.js` (`window.ArcadeDB.elaWords`) through `BaseSoundManager.speak()`, automatically falling back to `window.speechSynthesis` for definitions, custom words, or missing clips.

### Gameplay & Audio Flow
1. **Menu & Mode Selection:** Players choose Grade `3`, `4`, or `5` (respecting `?grade=3|4|5` deep-link), optional **Timed Mode** (`120s` standard / `90s` when `ArcadeShell.isSkillFastTracked('ela_typing_spelling', grade)` is active), **Smart Review** (`?practice=missed` via `ArcadeShell.renderPracticeBanner`), or **Custom List** (persisted per student via `ArcadeProfile`).
2. **Round Loop (Fixed 10 Words):** On each word, `sound.speak(word, false, { rate: 1.0 })` auto-pronounces the target. Players can trigger **Hear Word** (`rate: 1.0`), **Slow Replay** (`rate: 0.8`, within `ARCH-6`'s `[0.75, 1.25]` clamp), **Hear Definition** (penalty-free `sound.speak(def)` + optional caption), or **Reveal Letter** (fills one unrevealed slot, halves that word's bonus points, and marks `wordAssisted = true` so it does not count as unassisted toward `sharp_shooter`).
3. **Keyboard-First Input & Letter Diff:** Submitting via `Enter` or **Check** runs a character-level diff (Levenshtein/DP alignment) rendering color-coded `correct`, `wrong`, `missing`, and `extra` letter tiles alongside the target spelling. On miss, the student reviews the diff and advances via `Next` / `Enter`.
4. **End & Review:** Completing all 10 words triggers Victory (`playVictory`); Timed Mode expiry triggers a distinct Time's Up / Defeat state (`playDefeat`). Misspelled words are logged to `ArcadeProfile` `missedLog` with definitions and shown as review pills on the End Modal.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `games/spelling-bee/index.html` | Create | DOM, HUD (`🏠 Hub`, `⏸️ Pause`, audio/voice toggles, score/word/timer pills), letter slots, diff view, Custom List editor, Start/Pause/End modals (`🏠 Back to Arcade Hub`, `MAIN MENU`) |
| `games/spelling-bee/style.css` | Create | Game layout, letter-slot tiles, diff state tokens (`correct`/`wrong`/`missing`/`extra`), responsive Chromebook layout |
| `games/spelling-bee/game.js` | Create | IIFE game loop, `ArcadeShell.create()`, `ARCH-6` clip-first `BaseSoundManager`, DP letter diff, hint scoring, `ArcadeProfile` + `ela_typing_spelling` telemetry |
| `assets/spelling-bee-hero.png` | Create | Transparent `.png` Hub card sprite (`PLAT-9` parity, ~256–384px) |
| `index.html` | Modify | Register **Spelling Bee** Hub card under ELA filter using `assets/spelling-bee-hero.png` |
| `shared/profile.js` | Modify | Add `'spelling_bee'` to `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG`, and `DAILY_QUEST_POOLS` |
| `shared/skills.js` | Modify | Add `'spelling_bee'` to `ela_typing_spelling.games` |
| `scripts/test-spelling-bee.js` | Create | Node unit tests for letter diff alignment, hint scoring, grade isolation, and custom list sanitization |
| `scripts/check-all.js` | Modify | Register `scripts/test-spelling-bee.js` in the automated test suite |

## Data & State Model

- **Persistent state (`ArcadeProfile`):**
  - Custom spelling list stored per active profile via `ArcadeProfile.getGameData('spelling_bee')` / `ArcadeProfile.setGameData('spelling_bee', { customWords: string[] })` (sanitized lowercase alpha/hyphen words, capped to prevent bloat).
  - Session stats, Stars, `sharp_shooter` gating, `missedLog` (`{ prompt, answer, explanation }`), and `ela_typing_spelling` skill telemetry recorded via `ArcadeProfile.recordSession()`.
- **Runtime state:**
  - `shell`: `ArcadeShell.create(...)` managing `MENU | PLAYING | PAUSED | ENDED`, `?grade=3|4|5`, `Esc` pause/resume, and managed timers.
  - `runState`: `{ mode: 'grade'|'custom'|'practice', grade, timedMode, fastTrack, queue: Array<{ word, definition }>, index, score, correctCount, unassistedCorrect, missedItems, revealedIndices: Set<number>, wordAssisted: boolean, awaitingNext: boolean, timeLeft: number }`.
- **Cleanup invariants:**
  - `togglePause()`, `returnToMenu()`, and `endRun()` clear all managed intervals/timeouts (`shell.clearTimer` / `shell.clearAllTimers`), call `sound.stopSpeech()` (clearing `_pendingSpeakTimer`, stopping active `.mp3` / `speechSynthesis`, and restoring BGM ducking), and reset `awaitingNext` / input state with zero leaked listeners.

## Verification Plan

- Unit tests: `node scripts/test-spelling-bee.js` (diff alignment, hint scoring, grade isolation, custom list sanitization).
- Full repo verification: `node scripts/check-all.js` (syntax, DB validation, IIFE/`ArcadeShell`/`stopSpeech`/Hub-link parity, relative paths, and all unit harnesses).
- Manual `file://` smoke check: open `index.html` and `games/spelling-bee/index.html` via `file://` to verify neural `.mp3` playback, `rate: 0.8` slow replay, Web Speech definition/custom-word fallback, letter-by-letter diff, `missedLog` Smart Review, and pause/menu `stopSpeech()` teardown.

## Arcade Parity Checklist

- [ ] Works via `file://` (no ES module CORS issues, no `fetch()`, no build step)
- [ ] Strict grade isolation (`db/ela-words.js` Grade 3 / 4 / 5 pools never leak or fall back across grades)
- [ ] Shared HUD parity (`🏠 Hub`, `⏸️ Pause`, audio/voice toggles, `shared/ui.css`)
- [ ] `Esc` pauses/resumes safely (blocked on end/custom-list modals) and Pause/End modals include `MAIN MENU` + `🏠 Back to Arcade Hub`
- [ ] `togglePause()`, `returnToMenu()`, and game-over clear all managed `setTimeout`/`setInterval` handles and call `sound.stopSpeech()`
- [ ] Keyboard shortcuts (`Enter` submit/next, `Esc` pause/resume) work cleanly with no leaked event listeners
- [ ] Respects `?grade=3|4|5` and `?practice=missed` deep-links without overwriting later in-menu grade picks
- [ ] Integrates `shared/audio.js` (`ARCH-6` clip-first + BGM ducking) and `shared/profile.js` (`recordSession`, `getGameData`/`setGameData`, `missedLog`)
- [ ] Dedicated transparent `assets/spelling-bee-hero.png` Hub sprite (`PLAT-9`) and passes `node scripts/check-all.js`
