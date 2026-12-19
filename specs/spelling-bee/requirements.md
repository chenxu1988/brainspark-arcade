# Requirements — Spelling Bee

- **Slug:** `spelling-bee`
- **Status:** `Approved`
- **Tracking:** `TASKS.md (TRIAGE-13) / Linear (—)`

## Goal

Deliver **Spelling Bee**, a zero-build, Chromebook-friendly audio-recall spelling game under `games/spelling-bee/` that pairs `ARCH-6` pre-generated neural voice clips (`window.ArcadeVoiceManifest` + `shared/audio.js` Web Speech fallback) with `db/ela-words.js` Grade 3–5 word banks, letter-slot hints, letter-by-letter diff feedback, and `ArcadeProfile` Smart Review.

## Functional Requirements

- **REQ-1 (Game Module & Zero-Build Parity):** Create `games/spelling-bee/{index.html,style.css,game.js}` wrapped in an IIFE, linked from the Hub (`index.html`), and 100% compatible with `file://` and static HTTP hosting with zero build steps or runtime dependencies.
- **REQ-2 (Audio-Recall Playback & `ARCH-6` Contract):** Pronounce each target word automatically on round start and on demand via **Hear Word** (plus **Slow Replay** at `rate: 0.8`, within `ARCH-6`'s `[0.75, 1.25]` `playbackRate` clamp). Load `../../assets/voice/manifest.js` (`window.ArcadeVoiceManifest`) via `<script>` (no `fetch()`) and route all speech through `BaseSoundManager.speak()` so `shared/audio.js` plays neural `.mp3` clips first and falls back automatically to `window.speechSynthesis` when a clip is absent or fails.
- **REQ-3 (Grade-Isolated Word Banks & Custom Lists):** Pull Grade 3, 4, and 5 words from `window.ArcadeDB.elaWords` (`grade3`, `grade4`, `grade5`) with strict grade isolation (`?grade=3|4|5` deep-linking, zero cross-grade leakage). Also support an optional **Custom List** mode where a student/parent pastes or types custom spelling words (relying on `shared/audio.js` Web Speech fallback per `ARCH-6`).
- **REQ-4 (Definitions & Letter-Slot Hints):** Provide a **Hear Definition** control that speaks `ArcadeDB.elaWords.definitions[word]` via `BaseSoundManager.speak()` (with optional on-screen definition display) and **Letter-Slot Hints** rendering blank slots for the target word's length plus a **Reveal Letter** hint action.
- **REQ-5 (Keyboard-First Input & Letter-by-Letter Diff Feedback):** Support desktop/Chromebook keyboard-first input (`Enter` to submit) and display immediate letter-by-letter diff feedback after each attempt—highlighting matching, wrong/misplaced, missing, and extra letters against the target word—with a `Next` control (or paced transition) so students can review corrections before advancing.
- **REQ-6 (Smart Review & `missedLog` Integration):** Record misspelled words (word + definition) in `ArcadeProfile` `missedLog`, render missed-item review pills on the End Modal, and support **Smart Review** (`?practice=missed` + `ArcadeShell.renderPracticeBanner`) to drill previously missed words.
- **REQ-7 (Arcade Shell, Progression & Audio Lifecycle Parity):** Integrate `ArcadeShell.create()` (`MENU | PLAYING | PAUSED | ENDED`), `shared/ui.css` canonical Hub/Pause controls (`🏠 Hub`, `🏠 Back to Arcade Hub`, `⏸️ Pause`, `Esc` pause/resume), `ArcadeProfile.recordSession()` (Stars, `sharp_shooter` gating on real attempts and victory, `ela_typing_spelling` skill telemetry), and `BaseSoundManager` SFX/BGM ducking with full timer and `stopSpeech()` teardown on pause, restart, game over, and `returnToMenu()`.
- **REQ-8 (Verification):** Pass `node scripts/check-all.js` (syntax, DB validation, parity, and relative path checks) and `file://` smoke testing without console errors or `fetch()` CORS failures.

## Non-Goals (Out of Scope)

- Touch/on-screen virtual QWERTY keyboard overlay (desktop/Chromebook keyboard-first scope per `PLAT-1` / `requirements.md`).
- Pre-generating neural `.mp3` clips for definitions or user-typed custom lists (these use `shared/audio.js` Web Speech fallback per `ARCH-6` Non-Goals).
- Modifying `db/ela-words.js` word pools or `shared/audio.js` playback contracts beyond consuming `ARCH-6`.
- Live backend storage or teacher-assigned cloud spelling lists (tracked under `ARCH-4`).

## Open Questions

- None (resolved for Gate 1 approval: (1) fixed 10-word run with Victory on completion + optional Timed Mode toggle at 120s standard / 90s G5 Fast Track; (2) **Hear Definition** is penalty-free, while **Reveal Letter** halves word bonus points and marks the word assisted for `sharp_shooter` without blocking completion; (3) Custom List persisted per student via `ArcadeProfile.getGameData('spelling_bee')` / `setGameData('spelling_bee', ...)`; (4) include transparent `assets/spelling-bee-hero.png` Hub sprite per `PLAT-9`).
