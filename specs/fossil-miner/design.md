# Design — Fossil Miner (CA NGSS Science Excavation)

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

**Fossil Miner** is a zero-build, `file://`-safe vanilla HTML/CSS/JS game under `games/fossil-miner/` conforming to `PLAT-1` through `PLAT-9`, `GLOSSARY.md`, and ADR `0003`.

The game pairs a real-time 2D Canvas *Gold Miner* physics engine (oscillating winch/claw, item weight/speed reeling, TNT blast radii, patrolling Burrowing Moles, layered underground rock strata) with a hybrid CA NGSS learning loop:

1. **Field-as-Answer (`db/fossil-miner-bank.js`):** Each of the 5 Expedition stages loads a grade-isolated **Dig Mission** defining a science classification rule, **Target Specimens** (correct), and **Decoys** (wrong), each with short 1–3 word pill labels and conceptual explanations.
2. **Grab-then-Answer (`db/science-bank.js`):** Hooking and surfacing a **Mystery Bag** pauses the stage timer and presents a grade-filtered 4-choice question from `window.ArcadeDB.SCIENCE_BANK` for bonus cash or a free tool.

Runtime lifecycle is managed by `shared/game-shell.js` (`ArcadeShell.create`), persistence and Mastery/Skill Area telemetry by `shared/profile.js` (`ArcadeProfile`) + `shared/skills.js` (`ArcadeSkills`), and audio/TTS by `shared/audio.js` (`SoundManager`, `BgmPlayer`, `speakText`/`stopSpeech` with **Audio Ducking**).

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/fossil-miner-bank.js` | Create | Static **Curriculum Bank** (`window.ArcadeDB.FOSSIL_MINER_BANK`): Grade 3, 4, and 5 isolated **Dig Missions** across all 3 CA NGSS strands (`science_earth_space`, `science_life`, `science_physical`), each with `id`, `grade`, `standard`, `skillId`, `source`, `title`, `rule`, `targets[]`, and `decoys[]` (1–3 word labels, visual archetype, weight/value tier, actual category, and conceptual `explain`) |
| `games/fossil-miner/index.html` | Create | Game DOM: canonical `shared/ui.css` top HUD (`🏠 Hub`, `⏸️ Pause`, audio/voice toggles, Stage, Cash/Quota, Timer or Hooks, Streak, Dynamite count), Dig Mission banner with `🔊` replay, responsive 2D `<canvas>` pit, Aim-Line Magnifier bar, Start Menu (Grade 3/4/5, Expedition Timed vs Relaxed Dig Hook-Limited), between-stage **Gear Shop** modal, **Mystery Bag** quiz modal, **Lab Note** wrong-grab modal, Stage Clear interstitial, Pause modal, and Victory/Defeat End modal with **Missed Items** + **Practice Drill** |
| `games/fossil-miner/style.css` | Create | Earth-strata excavation theme, responsive Chromebook layout (no scrollbars at 1366×768), neutral high-contrast specimen pill styling (color never spoils right vs decoy), Gear Shop card grid with budgeting readout, Lab Note & Mystery Bag modals, and `prefers-reduced-motion` support |
| `games/fossil-miner/logic.js` | Create | Pure, zero-DOM game rules seam (`window.FossilMinerLogic`): cumulative quotas, Research Streak math, Gear Shop stock & purchase, mid-reel Dynamite abort, BFS chained TNT detonation, Bonus Vein anti-soft-lock, pit generator, and `PLAT-7` stage evaluation |
| `games/fossil-miner/game.js` | Create | IIFE-wrapped game loop via `ArcadeShell.create`: Canvas renderer (5 deepening strata backdrops, surface rig + swinging rope/claw, aim-line raycast magnifier, sprite entities, neutral pill labels, explosion/sparkle particles), weight/speed reel physics, TNT blast radius + Bonus Vein anti-soft-lock, Burrowing Mole patrol AI, cumulative-cash & 6-tool Gear Shop engine, Mystery Bag + Lab Note modal flows, Smart Review / Practice Drill builders, and complete `requestAnimationFrame`/timer/`stopSpeech()` teardown |
| `assets/fossil-miner-hero.png` | Create | 256×256 transparent Hub card hero sprite (mine cart / pickaxe + glowing amber fossil + winch hook) |
| `assets/fossil-miner-rig.png` | Create | 256×256 transparent surface excavator miner + winch rig sprite |
| `assets/fossil-miner-slab.png` | Create | 256×256 transparent large fossil rock slab sprite (heavy, high value) |
| `assets/fossil-miner-fossil.png` | Create | 192×192 transparent medium ammonite/trilobite fossil nugget sprite |
| `assets/fossil-miner-amber.png` | Create | 192×192 transparent small rare amber/crystal gem sprite (light, fast, high value) |
| `assets/fossil-miner-boulder.png` | Create | 192×192 transparent neutral heavy grey boulder sprite |
| `assets/fossil-miner-bag.png` | Create | 192×192 transparent stitched canvas Mystery Bag sprite with `?` tag |
| `assets/fossil-miner-tnt.png` | Create | 192×192 transparent red TNT barrel sprite |
| `assets/fossil-miner-mole.png` | Create | 192×192 transparent burrowing mole with mining helmet sprite |
| `shared/audio.js` | Modify | Add procedural `playAction('claw')`, `playAction('blast')`, `playAction('shop')`, `playAction('reel_light')`, `playAction('reel_heavy')`, and `playAction('mole_squeak')` cues (`games/fossil-miner/game.js` subclasses `BaseSoundManager` with `bgm-science.mp3` + chiptune fallback) |
| `shared/skills.js` | Modify | Add `'fossil_miner'` to `games[]` for `science_earth_space`, `science_life`, and `science_physical` |
| `shared/profile.js` | Modify | Register `fossil_miner` in `ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, `BADGE_CATALOG` (`fossil_miner` — "Master Excavator"; update `all_rounder` count to 14), Daily Quest Science/STEM pool, and Parent Report game metadata |
| `index.html` | Modify | Add **Fossil Miner** Science Hub card (`assets/fossil-miner-hero.png`), `?grade=3|4|5` deep-link, Smart Review wiring, and Parent Report game label |
| `scripts/validate-db.js` | Modify | Validate `db/fossil-miner-bank.js`: strict Grade 3/4/5 isolation, valid `standard` codes in `standards-catalog.json`, approved `source` in `sources.json`, minimum missions per grade covering all 3 science strands, ≥6 targets and ≥4 decoys per mission, short labels (≤4 words), non-empty conceptual `explain` strings |
| `scripts/test-fossil-miner.js` | Create | Dependency-free Node unit tests for cumulative-cash quotas, Gear Shop pricing/effects, mid-reel Dynamite abort, TNT radius + Bonus Vein anti-soft-lock, Research Streak math, grade isolation, and `PLAT-7` Victory/Defeat integrity |
| `scripts/check-all.js` | Modify | Execute `scripts/test-fossil-miner.js` alongside existing verification suites |

## Data & State Model

### Curriculum Bank Schema (`db/fossil-miner-bank.js`)

```js
window.ArcadeDB = window.ArcadeDB || {};
window.ArcadeDB.FOSSIL_MINER_BANK = [
  {
    id: 'g4_renewable_energy',
    grade: 4,
    standard: '4-ESS3-1',
    skillId: 'science_earth_space',
    source: 'ca-ngss-framework',
    title: 'Clean Power Seam',
    rule: 'Mine all Renewable Energy Sources',
    targets: [
      { key: 'solar_panel', label: 'Solar Power', category: 'Renewable', explain: 'Sunlight naturally replenishes every day.' },
      { key: 'wind_turbine', label: 'Wind Energy', category: 'Renewable', explain: 'Moving air is a renewable natural resource.' }
      // >= 6 targets per mission
    ],
    decoys: [
      { key: 'coal', label: 'Coal', category: 'Nonrenewable', explain: 'Coal is a fossil fuel that takes millions of years to form.' },
      { key: 'natural_gas', label: 'Natural Gas', category: 'Nonrenewable', explain: 'Natural gas is a limited underground fossil fuel.' }
      // >= 4 decoys per mission
    ]
  }
];
```

- **Grade Coverage Target:** At least 5–6 distinct **Dig Missions** per grade (15–18 missions total, ~180–220 specimen entries) covering all 3 CA NGSS strands (`science_earth_space`, `science_life`, `science_physical`), ensuring a full 5-Stage Expedition never repeats a mission in a single run.
- **Archetype Randomization:** When spawning pit items, visual archetypes (`amber`, `fossil`, `slab`) are assigned independently of target vs decoy status, and pill labels use identical neutral high-contrast styling so appearance never spoils correctness.

### Economy, Quotas & Gear Shop Model

- **5-Stage Cumulative Quotas:** `[500, 1200, 2100, 3200, 4500]` (tuned slightly gentler on Grade 3 if needed, or uniform across grades since cash values are uniform).
- **Item Base Values & Weights:**
  - `amber` (small rare gem): weight `1.0`, base value `$240` (fast reel)
  - `fossil` (medium specimen): weight `2.1`, base value `$180`
  - `slab` (large fossil slab): weight `3.6`, base value `$320` (slow reel)
  - `boulder` (neutral rock): weight `4.2`, base value `$25` (`$125` with **Geologist's Handbook**)
  - `bag` (Mystery Bag): weight `1.6`, quiz reward `$250` (or `$500` + 1 free Dynamite with **Lucky Clover**)
  - `mole` (Stage 3+ moving entity): weight `1.2`, `$300` if carrying a gem, `$20` if empty
- **Research Streak Multiplier:** Consecutive correct Target Specimens advance `streak` (`0 -> 1×`, `2 -> 1.25×`, `3 -> 1.5×`, `4+ -> 2×`). Surfacing a wrong Decoy resets `streak = 0`.
- **6-Tool Gear Shop Pool (4 randomly stocked between stages 1–4):**
  1. `dynamite` (*stacks*, `$120–$220`): Press `Up`/`D` while reeling to destroy hooked Boulder or abort hooked Decoy (zero penalty, streak kept).
  2. `turbo_winch` (*1 stage*, `$180–$300`): Multiplies reel speed by `2.0×`.
  3. `specimen_polish` (*1 stage*, `$160–$260`): Multiplies `amber` & `slab` target values by `1.5×`.
  4. `geologist_book` (*1 stage*, `$100–$180`): Turns Boulders into Geodes worth `5×` (`$125`).
  5. `lucky_clover` (*1 stage*, `$140–$220`): Doubles Mystery Bag cash and grants +1 Dynamite on correct quiz.
  6. `field_scanner` (*1 stage*, `$120–$200`): Pulses a subtle golden ring on 2 Target Specimens for 6s at stage start.

### Game State Machine & Teardown Invariants

Outer shell state via `ArcadeShell.create({ gameId: 'fossil_miner', modalMode: 'hidden', ... })`:
- `MENU` -> Start screen (Grade 3/4/5 selector, Expedition Timed vs Relaxed Dig Hook-Limited, Smart Review banner).
- `PLAYING` -> Active stage sub-states:
  - `DIGGING`: `requestAnimationFrame` loop active; claw `SWINGING | EXTENDING | REELING`; timer ticking (Timed mode) or hooks counted (Relaxed mode).
  - `MYSTERY_QUIZ`: `rAF` + timer paused; Mystery Bag modal visible (`1–4` keys active).
  - `LAB_NOTE`: `rAF` + timer paused; wrong-Decoy explanation modal visible (`Space`/`Enter`/`Next` resumes).
  - `STAGE_CLEAR` / `GEAR_SHOP`: `rAF` + timer paused; between-stage summary and 4-item Gear Shop.
- `PAUSED` -> `rAF` cancelled, stage timer frozen, `stopSpeech()` called, Pause modal shown.
- `ENDED` -> Victory (Stage 5 cleared with `cash >= quota`) or Defeat (Time's Up / Out of Hooks with `cash < quota`), `ArcadeProfile.recordSession('fossil_miner', ...)`, missed-item pills, and uncredited `Practice Drill`.

**Teardown Invariants:**
- Every transition into `PAUSED`, `ENDED`, or `MENU` (`returnToMenu()`) cancels `rafId`, clears all managed shell timers, calls `ArcadeAudio.stopSpeech()`, resets active key/claw states, and hides all sub-modals (`MYSTERY_QUIZ`, `LAB_NOTE`, `GEAR_SHOP`, `STAGE_CLEAR`).
- `Esc` is ignored while `MYSTERY_QUIZ`, `LAB_NOTE`, `GEAR_SHOP`, or `ENDED` is open, and toggles `PLAYING <-> PAUSED` during `DIGGING`.

## Arcade Parity Checklist

- [x] `PLAT-1`: Zero-build vanilla HTML/CSS/JS, `file://`-safe, no external scripts or network calls.
- [x] `PLAT-2`: Strict Grade 3/4/5 isolation in `db/fossil-miner-bank.js` + grade-filtered `db/science-bank.js`, tagged with `standard` and `source`, validated by `scripts/validate-db.js`.
- [x] `PLAT-3`: `ArcadeProfile.recordSession('fossil_miner', ...)` for Stars, Badges, Daily Quests, Skill Area telemetry (`science_earth_space`, `science_life`, `science_physical`), `missedLog`, and Hub `Smart Review`.
- [x] `PLAT-4`: `shared/audio.js` BGM, procedural SFX, and `speakText`/`stopSpeech` Voice Narration with Audio Ducking.
- [x] `PLAT-5`: Canonical `shared/ui.css` `🏠 Hub` / `🏠 Back to Arcade Hub`, `⏸️ Pause`, `Esc`, `MAIN MENU`, `?grade=3|4|5`, keyboard-first controls (`Space`/`Down`/`Up`/`D`/`1–4`/`Enter`).
- [x] `PLAT-6`: Self-contained `games/fossil-miner/{index.html,style.css,game.js}` inside IIFE + passes `node scripts/check-all.js`.
- [x] `PLAT-7`: Zero-attempt and quota-failure runs render distinct Defeat / Time's Up state (`completed: false`, 0 stars, `playDefeat()`, never `sharp_shooter`).
- [x] `PLAT-8`: Pause-to-explain Lab Note on wrong Decoys, Mystery Bag explanations, neutral non-spoiling specimen badges, missed-item review pills, and uncredited Practice Drill.
- [x] `PLAT-9`: Right-sized transparent `.png` foreground sprites + dedicated Hub hero `.png`, zero emoji placeholders, zero opaque box borders.
