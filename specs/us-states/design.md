# Design — US 50 States & Capitals (Cross-Country Passport)

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

**US 50 States & Capitals (Cross-Country Passport)** is a zero-build, `file://`-safe vanilla HTML/CSS/JS game under `games/us-states/` conforming to `PLAT-1` through `PLAT-9`, `GLOSSARY.md`, and ADR `0003`. All 50 state records, canonical 5-region groupings, geographic neighbor lists, grade-isolated pools, CA HSS standard codes, and TTS phonetic overrides live in a single static **Curriculum Bank** (`db/us-states-bank.js` -> `window.ArcadeDB.usStatesBank`).

Gameplay runs inside an IIFE wired to `shared/game-shell.js` (`ArcadeShell.create`), `shared/audio.js` (`SoundManager`, `BgmPlayer`, `speakText`/`stopSpeech`, **Audio Ducking**), and `shared/profile.js` (`ArcadeProfile`). The playable UI implements **Variant B (Passport Split Desk + PiP Mini-Map)** locked in `FEN-57` (reference prototype preserved on branch `prototype/us-states-map` @ `4ccd00b`): a fixed left Passport desk (~330px) paired with a flexible right inline CC0 US SVG map (`viewBox="0 0 959 593"`), smooth two-step `viewBox` East Coast zoom (`676 34 282 558`), and a clickable bottom-left PiP Full-US mini-map.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/us-states-bank.js` | Create | Static **Curriculum Bank** (`window.ArcadeDB.usStatesBank`): 50 states, capitals, USPS postal codes, canonical 5 regions, real geographic neighbor arrays, Grade 3 (20 anchor) / Grade 4 (50 states + 15 capitals) / Grade 5 (50 states + 50 capitals) selectors, CA HSS standards, Public Domain provenance, and `ttsState`/`ttsCapital` phonetic overrides |
| `games/us-states/index.html` | Create | Variant B Passport Split Desk DOM, embedded stripped CC0 Wikimedia US SVG map (`DC` & `<title>` removed), inline SVG map pin, clickable PiP mini-map, canonical `shared/ui.css` HUD (`🏠 Hub`, `⏸️ Pause`, audio/voice toggles, score/progress/timer), start/passport/pause/checkpoint/end modals |
| `games/us-states/style.css` | Create | Warm parchment/ocean palette (`--ocean-top: #dceef8`, `--ocean-bot: #bddcf0`, `--parchment: #fdf8ee`, `--ink: #1b2434`, `--accent: #1d4ed8`, `--gold: #f59e0b`), 5-region tints, responsive Chromebook 2-column split + narrow stack, East Coast PiP frame, CSS Bronze/Silver/Gold stamp ring overlays, and letter-by-letter Recall diff styling |
| `games/us-states/game.js` | Create | IIFE-wrapped game engine via `ArcadeShell.create`, two-step smooth `requestAnimationFrame` `viewBox` East Coast zoom, Identify/Locate/Recall/Exam/Quick-Trip/Smart-Review/Practice-Drill run builders, Levenshtein + collision-guard + 3-step hint Recall evaluator, and teardown invariants |
| `assets/us-states-hero.png` | Create | 256×256 transparent Vintage Travel-Sticker Hub hero icon (US silhouette + compass rose + ribbon) |
| `assets/us-states-passport.png` | Create | 256×256 transparent navy/leather Cross-Country Passport book accent |
| `assets/us-states-mascot.png` | Create | 256×256 transparent **Ranger Bear** road-trip mascot holding mini compass |
| `assets/us-states-stamp-{west,southwest,midwest,southeast,northeast}.png` | Create | Five 192×192 transparent region stamp emblems matching the 5-region palette |
| `assets/us-states-seal-grand-tour.png` | Create | 256×256 transparent embossed gold 50-star Grand Tour Seal medallion |
| `assets/audio/bgm-us-states.mp3` | Create | Upbeat acoustic/folk-pop road-trip **Background Music** loop (105–120 BPM, 45–75s, 96 kbps, `-16 LUFS`, ≤450 KB, CC0 preferred) |
| `assets/audio/credits.json` | Modify | Record license & attribution provenance for `bgm-us-states.mp3` |
| `shared/audio.js` | Modify | Register `us_states` BGM track (`bgm-us-states.mp3` + warm major-key `ChiptuneSequencer` fallback) and procedural `playAction('pin')` / `playAction('stamp')` cues |
| `shared/profile.js` | Modify | Register `us_states` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG` (`us_navigator` — "Cross-Country Navigator"; update `all_rounder` desc to 12 games), `DAILY_QUEST_POOLS[2]` (`geo_us_states` in History/Geo/STEM slot), and Parent Report metadata |
| `index.html` | Modify | Add **US 50 States & Capitals** History/Geo Hub card (`assets/us-states-hero.png`), `?grade` deep-link, Smart Review button wiring, and Parent Report game label |
| `scripts/validate-db.js` | Modify | Validate `db/us-states-bank.js`: exact 50 states, unique 2-letter USPS IDs, canonical 5-region counts (`11/4/12/12/11`), valid neighbor references (≥3 distractors possible), exact Grade 3 (20 anchor, 4/region) and Grade 4 (15 capitals, 3/region) subsets, CA HSS standards, and Public Domain provenance |
| `scripts/test-us-states.js` | Create | Unit/smoke tests for grade isolation, neighbor distractor generation, Forgiving vs Strict Spelling + Levenshtein + collision guard + 3-step hints, Exam 35/40/45 star bands & Defeat guardrails, and `<stateId>:<skill>` Smart Review filtering/padding |
| `scripts/check-all.js` | Modify | Run `scripts/test-us-states.js` alongside existing suites (game directory parity checks auto-discover `games/us-states/`) |

## Data & State Model

### Curriculum Bank Schema (`db/us-states-bank.js`)

```js
window.ArcadeDB = window.ArcadeDB || {};
window.ArcadeDB.usStatesBank = {
  meta: {
    source: 'public-domain-us-federal',
    mapLicense: 'CC0-1.0',
    standards: { 3: 'HSS.3.1', 4: 'HSS.4.1', 5: 'HSS.5.9' }
  },
  regions: [
    { id: 'west',      name: 'West',      tint: '#bfe3d5', order: 1, stampSprite: '../../assets/us-states-stamp-west.png' },
    { id: 'southwest', name: 'Southwest', tint: '#f5cda7', order: 2, stampSprite: '../../assets/us-states-stamp-southwest.png' },
    { id: 'midwest',   name: 'Midwest',   tint: '#f6e6a8', order: 3, stampSprite: '../../assets/us-states-stamp-midwest.png' },
    { id: 'southeast', name: 'Southeast', tint: '#f7c5c8', order: 4, stampSprite: '../../assets/us-states-stamp-southeast.png' },
    { id: 'northeast', name: 'Northeast', tint: '#c8d7f7', order: 5, stampSprite: '../../assets/us-states-stamp-northeast.png' }
  ],
  eastCoastCluster: ['RI','DE','CT','NJ','MD','MA','VT','NH','ME','NY','PA','VA','NC','SC','GA','FL'],
  grade3Anchors: ['CA','WA','AK','HI','TX','AZ','NM','OK','IL','MI','OH','MN','FL','GA','VA','LA','NY','PA','MA','ME'],
  grade4Capitals: ['CA','WA','HI','TX','AZ','NM','IL','OH','MN','FL','GA','VA','NY','MA','PA'],
  states: [
    {
      id: 'CA',
      name: 'California',
      capital: 'Sacramento',
      region: 'west',
      neighbors: ['OR', 'NV', 'AZ'],
      ttsState: null,        // optional phonetic override for Web Speech API
      ttsCapital: null,      // e.g. 'Peer' for Pierre, 'BOY-zee' for Boise
      standard: { 3: 'HSS.3.1', 4: 'HSS.4.1', 5: 'HSS.5.9' },
      source: 'public-domain-us-federal'
    }
    // ... all 50 states
  ]
};
```

- **Region counts:** West 11 (`AK, CA, CO, HI, ID, MT, NV, OR, UT, WA, WY`), Southwest 4 (`AZ, NM, OK, TX`), Midwest 12 (`IA, IL, IN, KS, MI, MN, MO, ND, NE, OH, SD, WI`), Southeast 12 (`AL, AR, FL, GA, KY, LA, MS, NC, SC, TN, VA, WV`), Northeast 11 (`CT, DE, MA, MD, ME, NH, NJ, NY, PA, RI, VT`).
- **Phonetic override coverage:** Include tested `ttsState`/`ttsCapital` overrides for *Pierre*, *Helena*, *Des Moines*, *Montpelier*, *Boise*, *Juneau*, *Cheyenne*, *Baton Rouge*, *Raleigh*, *Santa Fe*, *Concord*, *Arkansas*, *Illinois*, *Nevada*, and *Oregon*.

### Persistent State (`shared/profile.js` / `ArcadeProfile`)

- **Game ID:** `'us_states'`.
- **Passport & Mastery Store (`ArcadeProfile.getGameData('us_states')` / `setGameData`):**
  ```js
  {
    3: {
      regions: { west: null, southwest: null, midwest: null, southeast: null, northeast: null }, // null | 'bronze' | 'silver' | 'gold'
      exams: {},
      masteredStates: {} // { CA: { identify: true, locate: true } }
    },
    4: {
      regions: { /* same */ },
      exams: { locate50: { bestScore: 0, tier: null, bestSeconds: null } },
      masteredStates: {}
    },
    5: {
      regions: { /* same */ },
      exams: {
        locate50: { bestScore: 0, tier: null, bestSeconds: null },
        recall50: { bestScore: 0, tier: null, bestSeconds: null }
      },
      masteredStates: {}
    }
  }
  ```
- **Session Recording:** `ArcadeProfile.recordSession('us_states', { score, accuracy, completed, attempts, grade, stars, missedItems, masteryThresholds: { bronze: 70, silver: 80, gold: 90 } })`.
  - Stamp tier upgrades monotonically (`bronze < silver < gold`) only when `completed === true` and `accuracy >= 70`.
  - Below 70% or Timed expiry passes `completed: false, stars: 0` (`PLAT-7`), skips stamp awards, plays `playDefeat()`, and still logs `missedItems`.
- **Missed Items (`profile.missedLog`):**
  - `key`: `"<stateId>:<skill>"` (e.g., `"SD:capital"`, `"RI:locate"`, `"CA:identify"`, `"TX:state"`).
  - `item`: Human-readable summary, e.g., `"South Dakota (SD) — Capital: Pierre"` or `"Rhode Island (RI) — Locate on Map"`.
  - `answer`: Exact target string (`"Pierre"`, `"Rhode Island"`, etc.).
  - `meta`: `{ stateId: 'SD', skill: 'capital', region: 'midwest', grade: 5 }`.
  - **Smart Review (`?practice=missed` or `?practice=1`):** Filters `ArcadeProfile.getMissedItems('us_states')` to entries valid for the active `grade` (e.g., ignores `:capital` in Grade 3, non-anchor states in Grade 3, non-G4 capitals in Grade 4), replays each in its exact `skill`, calls `ArcadeProfile.clearMissedItem('us_states', key)` on first-try correct, and pads to 10 items from the active grade pool if fewer than 10 are queued.

### Runtime State, Zoom & Recall Logic

- **Lifecycle:** Managed by `ArcadeShell.create({ gameId: 'us_states', modalMode: 'active', onPause, onResume, onReturnToMenu })` across `MENU | PLAYING | PAUSED | ENDED`.
- **Map View & East Coast Zoom:**
  - `FULL_VIEWBOX = { x: 0, y: 0, w: 959, h: 593 }`; `EAST_VIEWBOX = { x: 676, y: 34, w: 282, h: 558 }`.
  - `zoomState`: `'full' | 'east'`; `zoomRafId`: active `requestAnimationFrame` handle (260 ms ease-out cubic interpolation).
  - Clicking an `eastCoastCluster` state in `Locate` mode while `zoomState === 'full'` transitions `zoomState -> 'east'` without grading or resetting the prompt, plays `playAction('pin')`, and displays the PiP mini-map; the next click grades the clicked state.
  - Clicking the PiP mini-map, clicking the desk toggle button, or pressing `Z` toggles `zoomState` smoothly. `Esc` is handled exclusively by `ArcadeShell` for Pause/Resume.
- **Recall Evaluator (`evaluateRecall(input, target, allValidTargets, strictMode)`):**
  1. Normalize both strings: lowercase, collapse whitespace, strip periods/hyphens, normalize leading `st ` <-> `saint `.
  2. Exact normalized match -> `{ correct: true, exact: true }`.
  3. If `strictMode === true` -> `{ correct: false, diff }`.
  4. Collision guard: if normalized `input` exactly matches any *other* valid state name or capital in `allValidTargets` -> `{ correct: false, collision: true, diff }`.
  5. If `targetNorm.length >= 5` and `levenshtein(inputNorm, targetNorm) <= 1` -> `{ correct: true, exact: false, closeMatch: true }` (counts as correct, shows `"Close! Spelled: <target>"`, queues soft review, resets flawless-recall streak).
  6. Otherwise -> `{ correct: false, diff }` (character-aligned letter-by-letter diff).
- **Audio & Voice Narration:**
  - `Identify` and `Locate` auto-speak the prompt on question load via `speakText(buildSpokenPrompt(item))` (using `ttsState`/`ttsCapital` overrides and never raw postal codes) with automatic `BgmPlayer` **Audio Ducking**.
  - `Recall` and `Grand Tour Exam` stay silent on load; clicking `🔊 Hear` invokes `speakText()` on demand.
  - Earning a Region Stamp or Grand Tour Seal plays `playAction('stamp')`; pin drop / East Coast zoom plays `playAction('pin')`.
- **Cleanup Invariants:**
  - `onPause()`, `onReturnToMenu()`, `endRun()`, and `startRun()` call `shell.clearTimers()`, cancel `zoomRafId` (`cancelAnimationFrame`), call `window.ArcadeAudio.stopSpeech()`, reset `phase` / `hintLevel` / `stagedState`, and remove transient highlight/pin classes from SVG paths.

## Verification Plan

- **Static & parity checks:** `node scripts/check-all.js` (syntax checks, zero `localStorage` bypass, relative asset path checks, HUD/IIFE/`ArcadeShell` parity).
- **Curriculum validation:** `node scripts/validate-db.js` (50 states, canonical 5-region counts `11/4/12/12/11`, neighbor coverage, Grade 3/4/5 pool isolation, standards & Public Domain provenance).
- **Unit/logic tests:** `node scripts/test-us-states.js` (grade-tier filtering, neighbor distractors, Forgiving vs Strict Spelling + Levenshtein + collision guard + 3-step hints, Exam 35/40/45 star tiers & Defeat guardrails, `<stateId>:<skill>` Smart Review filtering/padding).
- **Manual browser smoke check via `file://`:** Verify Grade 3 / 4 / 5 isolation, `?grade=5` deep-link, Variant B Chromebook split + narrow stack, two-step East Coast zoom + PiP/`Z` return, `Esc` Pause/Resume + timer/`stopSpeech()` teardown, auto-TTS vs on-demand Recall/Exam TTS + **Audio Ducking**, Time's Up vs `<70%` Defeat vs Victory modals, Practice Drill, and Hub Smart Review round-trip.

## Arcade Parity Checklist

- [x] Works via `file://` (no ES module CORS issues, no build step, zero external network fetches)
- [x] Strict grade isolation (Grade 3 / 4 / 5 pools and Smart Review never leak across grades)
- [x] Shared HUD parity (`🏠 Hub`, `⏸️ Pause`, audio/TTS toggles, canonical `🏠 Back to Arcade Hub` on start/end modals)
- [x] `Esc` pauses/resumes safely (blocked on non-gameplay end/choice screens; zoom return uses `Z`/PiP/desk button) and Pause/End modals include `MAIN MENU`
- [x] `togglePause()`, `returnToMenu()`, and game-over clear pending `setTimeout`/`setInterval`/`requestAnimationFrame` handles and call `stopSpeech()`
- [x] Keyboard shortcuts (`1–4`, `Tab`+`Enter`/`Space`, `Z`, `Esc`) work cleanly with no leaked event listeners
- [x] Respects `?grade=3|4|5` deep-link on initial load without overwriting later in-menu grade picks
- [x] Integrates `shared/audio.js` (road-trip BGM + **Audio Ducking** + `pin`/`stamp` SFX + Voice Narration) and `shared/profile.js` (stars, `us_navigator` badge, Daily Quests, per-grade Passport stamps, `<stateId>:<skill>` **Missed Items**, **Smart Review**)
- [x] Transparent `.png` sprites (`PLAT-9`, ≤750 KB total) and `.mp3` BGM (`PLAT-4`, ≤450 KB) meet format and size budgets
- [x] Content bank validated in `scripts/validate-db.js` and passes `node scripts/check-all.js`
