# Requirements — US 50 States & Capitals (Cross-Country Passport)

- **Slug:** `us-states`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`GEO-1`) / Linear ([FEN-55](https://linear.app/fengyan-studio/issue/FEN-55/wayfinder-us-50-states-and-capitals-game-grades-3-5), `FEN-56`–`FEN-61`)

## Goal

Deliver a zero-build, `file://`-safe LAUSD Grade 3–5 US geography game (**Cross-Country Passport**) that teaches US regions, all 50 states, and all 50 capitals along a strict `CA HSS 3.1` / `4.1` / `5.9` progression using an interactive CC0 US SVG map with smooth East Coast zoom-in, an open-select Identify / Locate / Recall mastery ladder, a 5-region Passport Stamp loop, and a 50-State Grand Tour Exam simulation.

## Functional Requirements

- **REQ-1 (Offline CC0 US SVG Map & Zero-Spoiler Hygiene — `PLAT-1`, `PLAT-8`):**
  - Embed the CC0 1.0 Wikimedia Commons `Blank US Map (states only).svg` (Albers `viewBox="0 0 959 593"`, including Alaska and Hawaii insets, with 50 clean 2-letter USPS `<path id="XX">` elements) so the game runs 100% offline via `file://` and static HTTP with zero external network fetches.
  - Strip `DC` and all `<title>` elements from the SVG; during active questions, `aria-label` attributes must expose only region metadata and never reveal the state name prior to answer submission.
  - Render the active map pin as an inline SVG overlay so it stays lossless across both Full US and zoomed East Coast views.

- **REQ-2 (Passport Split Desk Layout, Two-Step East Coast Zoom & Full-Map Return — `PLAT-5`):**
  - Implement **Variant B (Passport Split Desk + PiP Mini-Map)**: a 2-column Chromebook split pairing a fixed left Cross-Country Passport desk (~330px) with a flexible right interactive US SVG map canvas, stacking vertically on narrow viewports.
  - Clicking any state in the 16-state East Coast cluster (`RI, DE, CT, NJ, MD, MA, VT, NH, ME, NY, PA, VA, NC, SC, GA, FL`) while on Full US must smoothly animate the SVG `viewBox` to the enlarged East Coast view (`676 34 282 558`) without resetting or losing active question state; the second click selects the target state.
  - Provide three always-available return/toggle controls for East Coast zoom: (1) clickable bottom-left Picture-in-Picture (PiP) Full-US mini-map showing the active East Coast viewport frame, (2) pinned Passport desk button (`🔍 Zoom East Coast (Z)` / `🗺️ Return to Full US Map (Z)`), and (3) keyboard shortcut `Z`.
  - Reserve `Esc` strictly for Pause/Resume during active gameplay (`PLAT-5` parity with `ArcadeShell`), never for zoom return.

- **REQ-3 (Strict Grade 3–5 Curriculum Isolation & Standards Alignment — `PLAT-2`):**
  - Organize all 50 states into the canonical 5-region split: **West** (11), **Southwest** (4), **Midwest** (12), **Southeast** (12), and **Northeast** (11, including `DE` and `MD` for elementary classroom alignment and East Coast zoom clarity).
  - Enforce strict grade isolation with zero cross-grade leakage:
    - **Grade 3 (`CA HSS 3.1`):** 5 US regions + 20 anchor states (4 per region: West `CA, WA, AK, HI`; Southwest `TX, AZ, NM, OK`; Midwest `IL, MI, OH, MN`; Southeast `FL, GA, VA, LA`; Northeast `NY, PA, MA, ME`). Allowed modes: **Identify** and **Locate** (state names and regions only; no capitals, no typing).
    - **Grade 4 (`CA HSS 4.1`):** All 50 states (locations & names) + 15 major regional capitals (3 per region: West `Sacramento, Olympia, Honolulu`; Southwest `Austin, Phoenix, Santa Fe`; Midwest `Springfield, Columbus, Saint Paul`; Southeast `Tallahassee, Atlanta, Richmond`; Northeast `Albany, Boston, Harrisburg`). Allowed modes: **Identify**, **Locate**, intro **Recall** (state names only), and **50 States Locate Exam**.
    - **Grade 5 (`CA HSS 5.9`):** All 50 states + all 50 capitals. Allowed modes: **Identify**, **Locate**, **Recall** (defaults to **Capitals** with a `Capitals | States` toggle), and both **Grand Tour Exams** (**50 States Locate Exam** and **50 Capitals Recall Exam**).
  - Display 2-letter USPS postal abbreviations strictly as passive reinforcement (on Passport stamps, post-answer feedback cards, and review pills); never grade abbreviations as a separate mode and never pass raw 2-letter codes to **Voice Narration**.
  - Record Public Domain federal provenance (`USPS Pub. 28 Appendix B`, `US Census ANSI/FIPS`, `USGS GNIS`) and CA HSS standard codes (`HSS.3.1`, `HSS.4.1`, `HSS.5.9`) in `db/us-states-bank.js`.

- **REQ-4 (Open-Select Mastery Ladder, Geographic Distractors & Recall Spelling Rules — `PLAT-8`):**
  - Allow immediate selection of all grade-allowed modes (`Identify`, `Locate`, `Recall`) from the Passport desk, showing 1-2-3 progression badges to guide beginners without hard-locking exam-prep jumps.
  - **Identify (Map -> MCQ, keys `1–4`):** Always draw the 3 wrong options from real geographic neighbors / same-region states (`AK`/`HI` pull from West; Grade 3 region-ID prompts pull from the other 4 regions).
  - **Locate (State/Capital -> Map Click, `Tab` + `Enter`/`Space`):** Highlight clicked state and show brief feedback with state name, capital (when grade-allowed), and postal code.
  - **Recall (Typed Spelling):**
    - **Forgiving Practice default:** Case-insensitive; collapses whitespace, periods, and hyphens (`St. Paul` = `Saint Paul`); accepts Levenshtein distance ≤ 1 for answers ≥ 5 characters with a gentle `"Close! Spelled: ..."` banner.
    - **Collision guard:** Never accept a typo if the typed string exactly matches a *different* valid US state or capital.
    - **3-step Letter-Slot Hint (Practice only; disabled in Exam):** Click 1 reveals blank letter slots (`_ _ _ _`), Click 2 reveals the first letter of each word, Click 3 reveals 1 additional letter.
    - **Practice credit rule:** Hinted or `"Close!"` answers count as correct to preserve momentum, display the exact spelling, queue a soft review item, and break the flawless-recall streak. Incorrect submissions display a letter-by-letter diff.
    - **Strict Spelling toggle:** Optional in Practice and forced **ON** in Exam (exact spelling required; case-insensitive and `St.`/`Saint` accepted).

- **REQ-5 (Cross-Country Passport Loop, Pacing & 50-State Grand Tour Exam — `PLAT-7`):**
  - Provide open selection of all 5 **Region Legs** (West, Southwest, Midwest, Southeast, Northeast), an **All-US Quick Trip** (10 mixed items from the active grade pool), and grade-allowed **Grand Tour Exams**, paired with a `0/5` Passport Stamp progress bar and a "Recommended Next" highlight (West through Northeast).
  - Each Region Leg quizzes every state in that region for the active grade once (Grade 3: 4 anchor states; Grades 4–5: 4–12 states).
  - Region Legs and Quick Trip default to **Chill** (untimed) with an optional **Timed** toggle (90s for Region Legs, 120s for Quick Trip). **Grand Tour Exams** are always untimed, recording elapsed time as a personal best only, and offer optional 5-region checkpoint pauses (no answer hints or retries).
  - Enforce unified passing and mastery tiers (`Bronze >= 70%`, `Silver >= 80%`, `Gold >= 90%`; Exam: `>= 35/50` = 1 Star Bronze, `>= 40/50` = 2 Stars Silver, `>= 45/50` = 3 Stars Gold).
  - Enforce `PLAT-7` end-screen integrity: Timed expiry renders a distinct Time's Up Defeat modal, and finishing any Region Leg, Quick Trip, or Exam below 70% (< 35/50) renders a "Keep Practicing" Defeat state (`completed: false`, 0 stars, `playDefeat()`, no Passport Stamp, no `sharp_shooter`, missed items still logged).
  - End screens list all **Missed Items** (state + capital when grade-allowed + postal code) and provide a 1-click **Practice Drill** replaying only the missed items (uncredited, no duplicate stars/quests).

- **REQ-6 (Per-Grade Persistence, Smart Review & Platform Registration — `PLAT-3`, `PLAT-8`):**
  - Store per-grade Passport Stamps (highest Bronze/Silver/Gold tier per region), Grand Tour Exam bests/tiers, and per-state mastered flags under `ArcadeProfile` (`profile.gameData.us_states[grade]`) so Grade 3 progress never auto-completes Grade 5. Keep the structure forward-compatible with the platform **Mastery Schedule** (`CURRIC-2`).
  - Pass `masteryThresholds: { bronze: 70, silver: 80, gold: 90 }` to `ArcadeProfile.recordSession('us_states', ...)` so Hub Grade Mastery medals align with Passport Stamp and Exam bands.
  - Key **Missed Items** by `<stateId>:<skill>` (e.g., `CA:identify`, `CA:locate`, `CA:state`, `CA:capital`) so **Smart Review** (`?practice=missed` / `?practice=1`) replays each item in its exact missed skill, strictly filters to the active `?grade=3|4|5`, clears entries via `ArcadeProfile.clearMissedItem()` on first-try correct, and pads to 10 items from the active grade pool when fewer than 10 are queued.
  - Register `gameId: 'us_states'` in `shared/profile.js` (`ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, Daily Quest Slot 2 History/Geo/STEM, `us_navigator` completion badge "Cross-Country Navigator", and updated `all_rounder` count of 12 games) and in `index.html` (History/Geo Hub card, `?grade` deep-link, Smart Review wiring, and Parent Report game label).

- **REQ-7 (Visual Sprites, Audio Assets & Voice Narration — `PLAT-4`, `PLAT-9`, ADR `0003`):**
  - Create 9 transparent `.png` foreground sprites in **Illustrated Vintage Travel-Sticker / National-Park Badge** style under `assets/` (192–256px, ≤750 KB total, bold `#1b2434` outlines + `#fdf8ee`/`#f59e0b` highlights, no CSS border/box masks, no `.jpg` stage background): `us-states-hero.png`, `us-states-passport.png`, `us-states-mascot.png` (Ranger Bear), 5 region stamps (`us-states-stamp-{west,southwest,midwest,southeast,northeast}.png`), and `us-states-seal-grand-tour.png`. Render Bronze/Silver/Gold tiers via CSS metallic ring/ribbon overlays and unearned stamps desaturated.
  - Add `assets/audio/bgm-us-states.mp3`: an upbeat acoustic/folk-pop or light indie road-trip loop (105–120 BPM, 45–75s seamless, 96 kbps, `-16 LUFS`, ≤450 KB, CC0 1.0 preferred or CC BY 4.0 logged in `assets/audio/credits.json`), paired with a warm major-key `ChiptuneSequencer` fallback in `shared/audio.js`.
  - Add procedural `playAction('pin')` and `playAction('stamp')` **Sound Effects** to `shared/audio.js` `BaseSoundManager`, and reuse `playGameStart('quest')` plus shared success/error/streak/victory/defeat cues.
  - Wire **Voice Narration** via `shared/audio.js` (`speakText`/`stopSpeech` with automatic **Audio Ducking**): auto-read prompts in **Identify** and **Locate** (with `🔊 Hear` replay), and keep **Recall** and **Exam** on-demand (`🔊 Hear` button only). Apply optional phonetic `ttsState` / `ttsCapital` overrides in `db/us-states-bank.js` for tricky names (e.g., *Pierre*, *Boise*, *Des Moines*, *Helena*, *Montpelier*, *Juneau*, *Cheyenne*, *Baton Rouge*, *Raleigh*, *Santa Fe*, *Concord*, *Arkansas*, *Illinois*, *Nevada*, *Oregon*).

- **REQ-8 (HUD, Input, Teardown & Verification Parity — `PLAT-5`, `PLAT-6`):**
  - Structure the game under `games/us-states/{index.html,style.css,game.js}` inside an IIFE wired to `ArcadeShell.create({ gameId: 'us_states', modalMode: 'active', ... })`.
  - Provide canonical `shared/ui.css` navigation (`🏠 Hub` in HUD, `🏠 Back to Arcade Hub` on start/end modals), `⏸️ Pause`, `MAIN MENU`, `?grade=3|4|5` initial deep-link, and complete timer + `stopSpeech()` teardown on pause, restart, game-over, and menu return.
  - Validate `db/us-states-bank.js` in `scripts/validate-db.js`, cover core logic in `scripts/test-us-states.js`, and pass `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- State trivia (flags, birds, flowers, nicknames, statehood dates) and US territories (deferred to a future v2 expansion).
- World geography, countries, or continents.
- Multiplayer, live leaderboards, or backend persistence.
- Tablet/touch on-screen keyboard overlays (desktop/Chromebook keyboard-first scope).

## Open Questions

- None. All curriculum, UX, visual, audio, and persistence decisions were locked via Wayfinder `FEN-56` through `FEN-60`.
