# Requirements — Story Detective (Reading Comprehension)

- **Slug:** `reading-comprehension`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`TRIAGE-11`) / Linear (`FEN-17`, settled via `FEN-42`, `FEN-43`, `FEN-44`, `FEN-45`, `FEN-47`)

## Goal

Add **Story Detective**, a Grade 3–5 reading comprehension game where students read short, grade-isolated literary and informational **Reading Passages** and solve 3-question Case Files using multiple-choice comprehension and direct in-passage **Text Evidence** highlighting.

## Functional Requirements

- **REQ-1 (Game Identity, Split-Pane Layout & Genre Filter):** Deliver **Story Detective** under `games/story-detective/{index.html,style.css,game.js}` with a start-menu grade picker (`Grade 3`, `Grade 4`, `Grade 5` + `?grade=3|4|5` deep-linking), genre filter (`Mixed Case Files`, `Fiction (RL)`, `Nonfiction (RI)`), and Timed Mode toggle. Desktop/Chromebook gameplay renders an always-visible side-by-side split-pane (scrollable **Reading Passage** on left, 1 active question on right; stacked vertically on narrow screens) with no forced read-lockout timer.
- **REQ-2 (Strict Grade Isolation & v1 Curriculum Bank):** Store all passages in `db/reading-bank.js` (`window.ArcadeDB.readingBank`) with strict Grade 3, 4, and 5 isolation (`PLAT-2`). v1 ships 12 original calibrated passages per grade (6 Fiction/RL + 6 Nonfiction/RI = 36 passages, 108 questions total) calibrated to `FEN-42` benchmarks: Grade 3 (520–720L, 70–110 words, explicit detail + single main idea/moral), Grade 4 (700–880L, 100–150 words, +inference/theme/summary), and Grade 5 (800–980L, 130–180 words, +exact quotes/2+ main ideas). Every item carries CA CCSS `standard` (`RL/RI.3–5.*`) and `source: "arcade-original"` metadata.
- **REQ-3 (Run Structure & Fixed Pedagogical Scaffold):** A standard run comprises 3 **Reading Passages** × 3 questions = 9 questions total, with no lives/hearts and single-attempt accuracy (`FEN-47`). Each passage follows a fixed 3-skill scaffold: **Q1 Key Detail / Inference** (4-choice MCQ), **Q2 Text Evidence** (direct in-passage sentence selection), and **Q3 Main Idea / Theme** (4-choice MCQ).
- **REQ-4 (Hybrid Text-Evidence Mechanic & Keyboard Parity):** MCQ questions accept clicks or keys `1–4`. On **Text Evidence** questions, players use **Select + Confirm**: clicking a sentence (or navigating with `↑/↓`) stages that sentence and reveals an inline `🔊` listen icon, and pressing `Enter` or clicking **Submit Evidence** locks the answer (ADR `0004`). Players always select 1 sentence in the UI, while the schema accepts an `evidenceSentences` array of valid sentence indices.
- **REQ-5 (Evidence Highlighting & Calm Feedback Pacing):** Every question (MCQ and **Text Evidence**) stores `evidenceSentences` so right and wrong feedback always highlight the proving sentence(s) inside the **Reading Passage** (plus coral/red highlight on an incorrect sentence pick) alongside a concise conceptual explanation (`PLAT-8`). Timed Mode pauses during feedback, and gameplay advances only when the player clicks **Next** or presses `Enter`/`Space`.
- **REQ-6 (On-Demand Voice Narration & Hybrid Audio):** Integrate `shared/audio.js` (`PLAT-4`, ADR `0003`) with a calm mystery lo-fi **Background Music** loop (`assets/audio/bgm-detective.mp3`, provenance in `assets/audio/credits.json`, `ChiptuneSequencer` fallback), procedural **Sound Effects** (victory/defeat/streak stingers), and on-demand **Voice Narration** with **Audio Ducking**. Never auto-read full passages on load; provide explicit `Read Passage`, `Read Question`, and per-sentence read-aloud controls (click sentence on MCQ; inline `🔊` on staged sentence in **Text Evidence**).
- **REQ-7 (Scoring, Timed Mode & End-Screen Integrity):** Untimed Mode is the default; Timed Mode uses grade-scaled timers (G3: 5:00, G4: 5:30, G5: 6:00, paused during explanations and pause screen). Scoring awards 100 pts per correct answer + streak bonus + 50 pt perfect-passage bonus. Platform mastery thresholds apply (70%/85%/95% for 1–3 stars; `sharp_shooter` gated on completed runs). Zero-attempt runs and Timed Mode expiry render distinct Time's Up / Defeat states with no Victory banner, fanfare, or unearned stars (`PLAT-7`).
- **REQ-8 (Question-Level Missed Items, Smart Review & Practice Drill):** Log **Missed Items** at the individual question level via `ArcadeProfile.recordSession()` using ADR `0001` structured `{ item, key, answer, meta }` entries referencing parent `passageId` and `questionId` (ADR `0004`). Hub-launched **Smart Review** replays missed questions first (each shown with its parent **Reading Passage**) and pads remaining slots with fresh passages/questions to 9 total. Post-run **Practice Drill** replays only that run's missed questions uncredited (`PLAT-3`, `PLAT-8`).
- **REQ-9 (Arcade Shell, Pause & Hub Parity):** Wrap game logic in an IIFE using `shared/game-shell.js` (`MENU | PLAYING | PAUSED | ENDED`), `shared/ui.css` canonical Hub buttons (`🏠 Hub` in HUD, `🏠 Back to Arcade Hub` on start/end modals), `⏸️ Pause`, `Esc` pause/resume (guarded on modals), and complete timer/`stopSpeech()` teardown on pause, restart, or exit (`PLAT-5`). Register **Story Detective** on the Arcade Hub (`index.html`), Daily Quests, badges, and Parent Report.
- **REQ-10 (Visual Asset & Bundle Hygiene):** Ship a compressed cozy detective study background (`assets/detective-bg.jpg`, < 400 KB) and right-sized transparent `.png` sprites (`assets/detective-hero.png` reused for the Hub card, `assets/detective-clue.png`) with no opaque borders or box masks (`PLAT-9`).
- **REQ-11 (Automated Verification & DB Validation):** Extend `scripts/validate-db.js` and `scripts/check-all.js` to validate `db/reading-bank.js` (strict grade isolation, 50/50 RL/RI split, word-count ranges, unique prompts, valid `evidenceSentences` bounds, 3-skill scaffold, `standard`/`source` metadata) and pass `node scripts/check-all.js` cleanly (`PLAT-1`, `PLAT-6`).

## Non-Goals (Out of Scope)

- Free-text or open-ended written student responses (keep deterministic grading for zero-build static `db/*.js`).
- AI/LLM grading, live external reading APIs, or backend services (`PLAT-1`).
- Custom teacher-uploaded passages (all v1 passages ship in static `db/reading-bank.js`).
- Public Domain / OER ingestion scaling to 40+ passages/grade (deferred to `CURRIC-1`).
- Standalone vocabulary/grammar drills (already covered by `word-quest`).

## Open Questions

- None (all upstream decisions settled in `FEN-42`, `FEN-43`, `FEN-44`, `FEN-45`, `FEN-47`, `GLOSSARY.md`, and ADR `0004`).
