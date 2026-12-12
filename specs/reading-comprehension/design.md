# Design — Story Detective (Reading Comprehension)

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

**Story Detective** is a zero-build, `file://`-safe vanilla HTML/CSS/JS game under `games/story-detective/` following `PLAT-1` through `PLAT-9`, `GLOSSARY.md`, and ADR `0004`. All reading content lives in a grade-isolated static **Curriculum Bank** (`db/reading-bank.js` -> `window.ArcadeDB.readingBank`). Gameplay runs inside an IIFE wired to `shared/game-shell.js` (`ArcadeShell.create`), `shared/audio.js` (`SoundManager`, `speakText`/`stopSpeech`, **Audio Ducking**), and `shared/profile.js` (`ArcadeProfile`).

Desktop and Chromebook viewports render a calm, always-visible side-by-side split-pane (`grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr)`), stacking vertically below `860px`. The left pane renders the current **Reading Passage** as individually addressable `.passage-sentence` spans with `Read Passage` and per-sentence **Voice Narration** controls. The right pane renders one active question at a time following the fixed 3-skill scaffold (Q1 Key Detail/Inference MCQ -> Q2 **Text Evidence** sentence pick -> Q3 Main Idea/Theme MCQ).

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/reading-bank.js` | Create | Grade-isolated **Curriculum Bank** (`window.ArcadeDB.readingBank`): 12 passages/grade (6 RL + 6 RI = 36 passages, 108 questions), sentence arrays, `evidenceSentences`, CA CCSS `standard`, and `source: "arcade-original"` |
| `games/story-detective/index.html` | Create | Split-pane DOM, HUD (`🏠 Hub`, `⏸️`, audio/voice toggles, score/case progress/timer), start/pause/end modals, `?grade` & genre pickers |
| `games/story-detective/style.css` | Create | Split-pane layout, cozy detective study theming, sentence hover/staged/proof/wrong highlight states, responsive mobile stack |
| `games/story-detective/game.js` | Create | IIFE-wrapped game loop via `ArcadeShell.create`, hybrid MCQ + Select-and-Confirm **Text Evidence** handler, feedback highlighting, **Smart Review** / **Practice Drill** queues, cleanup invariants |
| `assets/detective-bg.jpg` | Create | Compressed cozy detective study / corkboard desk background (< 400 KB) |
| `assets/detective-hero.png` | Create | Right-sized transparent Detective hero sprite (~256–384px, reused on Hub card) |
| `assets/detective-clue.png` | Create | Right-sized transparent magnifying glass / case-solved badge sprite |
| `assets/audio/bgm-detective.mp3` | Create | Loudness-normalized CC0/CC BY 4.0 calm mystery lo-fi **Background Music** loop |
| `assets/audio/credits.json` | Modify | Record license & attribution provenance for `bgm-detective.mp3` |
| `shared/audio.js` | Modify | Register `detective` track (`bgm-detective.mp3` + calm chiptune fallback) |
| `shared/profile.js` | Modify | Register `story_detective` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG` (`story_detective` badge), `DAILY_QUEST_POOLS[0]` (`ela_story_detective` + `ela_acc_85`), and Parent Report metadata |
| `index.html` | Modify | Add **Story Detective** ELA Hub card (`assets/detective-hero.png`), `?grade` deep-link, Smart Review button wiring, and Parent Report game label |
| `scripts/validate-db.js` | Modify | Validate `db/reading-bank.js` (grade isolation, 6 RL + 6 RI per grade, word-count ranges, unique prompts, 3-skill scaffold, `evidenceSentences` bounds, `standard`/`source`) |
| `scripts/test-reading.js` | Create | Unit/smoke tests for run queue construction, **Smart Review** 9-question padding, **Practice Drill** missed-only replay, and Select+Confirm **Text Evidence** grading |
| `scripts/check-all.js` | Modify | Run `scripts/test-reading.js` alongside existing suites (game directory parity checks auto-discover `games/story-detective/`) |

## Data & State Model

### Curriculum Bank Schema (`db/reading-bank.js`)

```js
window.ArcadeDB = window.ArcadeDB || {};
window.ArcadeDB.readingBank = {
  3: [ /* 12 passages: 6 genre: 'RL', 6 genre: 'RI' */ ],
  4: [ /* 12 passages: 6 genre: 'RL', 6 genre: 'RI' */ ],
  5: [ /* 12 passages: 6 genre: 'RL', 6 genre: 'RI' */ ]
};
```

Each **Reading Passage** entry:
```js
{
  id: 'g3_rl_01',
  grade: 3,
  genre: 'RL',            // 'RL' (Fiction) | 'RI' (Nonfiction)
  title: 'The Missing Compass',
  source: 'arcade-original',
  sentences: [            // Indexed array (used for rendering, TTS, and evidence indices)
    'Sentence 0...',
    'Sentence 1...'
  ],
  questions: [            // Fixed 3-item scaffold in order:
    {
      id: 'q1',
      skill: 'inference', // 'inference' (Q1) | 'evidence' (Q2) | 'main_idea' (Q3)
      type: 'mcq',        // 'mcq' | 'evidence'
      standard: 'RL.3.1',
      prompt: '...',
      choices: ['...', '...', '...', '...'], // 4 choices for 'mcq'; omitted for 'evidence'
      answerIndex: 1,     // 0..3 for 'mcq'; omitted for 'evidence'
      evidenceSentences: [2], // Required non-empty array of valid indices into passage.sentences
      explanation: 'One clear sentence explaining why.'
    },
    // q2: skill: 'evidence', type: 'evidence', standard: 'RL.3.1', evidenceSentences: [3], ...
    // q3: skill: 'main_idea', type: 'mcq', standard: 'RL.3.2', evidenceSentences: [0, 5], ...
  ]
}
```

### Persistent State (`shared/profile.js` / `ArcadeProfile`)

- **Game ID:** `'story_detective'`.
- **Session Recording:** `ArcadeProfile.recordSession('story_detective', { score, accuracy, completed, attempts, grade, stars, missedItems })`.
- **Missed Items (ADR `0001` & `0004`):** Question-level structured objects:
  - `key`: `"reading:" + passage.id + ":" + question.id` (e.g. `"reading:g4_ri_03:q2"`)
  - `item`: `"[Case: " + passage.title + "] " + question.prompt`
  - `answer`: Correct choice text (for `mcq`) or `passage.sentences[question.evidenceSentences[0]]` (for `evidence`)
  - `meta`: `{ passageId: passage.id, questionId: question.id, grade, genre: passage.genre, skill: question.skill }`
- Answering a previously missed question correctly calls `ArcadeProfile.clearMissedItem('story_detective', key)`.

### Runtime State & Queue Composition

- **Lifecycle:** Managed by `ArcadeShell.create({ gameId: 'story_detective', modalMode: 'active', ... })` across `MENU | PLAYING | PAUSED | ENDED`.
- **Queue (`runSteps`):** Ordered array of `{ passage, question, isMissedReview }` (target 9 steps in standard and **Smart Review** runs):
  - **Normal Run:** Pick 3 distinct passages matching `grade` and `genreFilter` (`mixed` selects at least 1 RL + 1 RI when available), emit Q1 -> Q2 -> Q3 for each (9 steps).
  - **Smart Review Run (`?practice=1`):** Group unresolved **Missed Items** for the active grade by `passageId`, enqueue each parent **Reading Passage** with *only* its missed child question(s) first (capped at 9), then pad remaining slots with fresh passages/questions (preserving passage Q1->Q2->Q3 order) up to 9 total.
  - **Practice Drill (post-run):** Enqueue *only* the current run's missed `{ passage, question }` pairs; completion renders Drill Complete summary without calling `recordSession()` (no duplicate stars/quests).
- **Active Question State:** `stepIndex`, `phase` (`'ANSWERING' | 'FEEDBACK'`), `stagedSentenceIndex` (`null` or `0..N-1` for **Text Evidence**), `score`, `streak`, `passageCorrectCount` (awards +50 bonus when all 3 questions on a fresh passage are answered correctly), `correctCount`, `attemptCount`, `timedMode`, `remainingSeconds` (G3: `300`, G4: `330`, G5: `360`).
- **Keyboard & Click Interaction (`REQ-4`, `REQ-5`):**
  - During `phase === 'ANSWERING'`:
    - `type === 'mcq'`: Keys `1–4` or clicking a choice button grades immediately; clicking any passage sentence reads that sentence aloud via `speakText()`.
    - `type === 'evidence'`: Clicking a passage sentence or pressing `ArrowUp`/`ArrowDown` updates `stagedSentenceIndex` (focusing/scrolling sentence into view and showing an inline `🔊` button on that sentence); pressing `Enter` or clicking **Submit Evidence** grades the staged sentence.
  - During `phase === 'FEEDBACK'`:
    - Proving `evidenceSentences` highlight green/gold in the passage (wrong picked sentence highlights coral/red); Timed Mode countdown pauses; pressing `Enter`, `Space`, or clicking **Next** advances to the next step (or ends the run).
- **Cleanup Invariants:**
  - `onPause()`, `onReturnToMenu()`, `endRun()`, and `startRun()` clear the 1-second timed-mode interval via `shell.clearTimers()`, call `window.ArcadeAudio.stopSpeech()`, reset `stagedSentenceIndex = null`, and remove transient sentence highlight classes.

## Verification Plan

- Syntax & safety checks: `node scripts/check-all.js` (covers `node --check`, localStorage/tracker guard, relative paths, HUD/IIFE/shell parity).
- Bank validation: `node scripts/validate-db.js` (verifies 12 passages/grade, 6 RL + 6 RI, word counts, unique prompts, 3-skill scaffold, `evidenceSentences` bounds, `standard`/`source`).
- Logic tests: `node scripts/test-reading.js` (verifies normal 3×3 queue, Smart Review missed-first 9-question padding, Practice Drill uncredited replay, Select+Confirm evidence grading, Timed Mode pause on feedback).
- Manual browser smoke check via `file://`: verify Grade 3/4/5 isolation, `?grade=4` deep-link, split-pane + mobile stack, `1–4` / `↑↓` + `Enter` / `Space` / `Esc`, on-demand TTS + **Audio Ducking**, Time's Up vs Victory end screens, and Hub Smart Review round-trip.

## Arcade Parity Checklist

- [ ] Works via `file://` (no ES module CORS issues, no build step)
- [ ] Strict grade isolation (Grade 3 / 4 / 5 pools never leak or fall back across grades)
- [ ] Shared HUD parity (`🏠 Hub`, `⏸️ Pause`, audio/TTS toggles, canonical `🏠 Back to Arcade Hub` on start/end modals)
- [ ] `Esc` pauses/resumes safely (blocked on non-gameplay end/choice screens) and Pause/End modals include `MAIN MENU`
- [ ] `togglePause()`, `returnToMenu()`, and game-over clear pending `setTimeout`/`setInterval` handles and call `stopSpeech()`
- [ ] Keyboard shortcuts (`1–4`, `↑/↓`, `Enter`, `Space`, `Esc`) work cleanly with no leaked event listeners
- [ ] Respects `?grade=3|4|5` deep-link on initial load without overwriting later in-menu grade picks
- [ ] Integrates `shared/audio.js` (BGM + **Audio Ducking** + SFX + on-demand **Voice Narration**) and `shared/profile.js` (stars, badges, Daily Quests, question-level **Missed Items**, **Smart Review**)
- [ ] Content bank validated in `scripts/validate-db.js` and passes `node scripts/check-all.js`
