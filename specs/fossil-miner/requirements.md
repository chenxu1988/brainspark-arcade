# Requirements — Fossil Miner (CA NGSS Science Excavation)

- **Slug:** `fossil-miner`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`SCI-1`)

## Goal

Deliver a zero-build, `file://`-safe LAUSD Grade 3–5 science arcade game (**Fossil Miner**) modeled on classic *Gold Miner* claw-timing, weight physics, cumulative-cash quotas, and a between-stage Gear Shop. Students dig through underground rock strata to collect science specimens matching each stage's CA NGSS classification rule (Field-as-Answer), trigger Grab-then-Answer bonus quizzes on Mystery Bags, and build mastery across Earth & Space, Life, and Physical Science.

## Functional Requirements

- **REQ-1 (Core Gold Miner Claw, Weight Physics & Hybrid Learning Loop — `PLAT-1`, `PLAT-8`):**
  - Implement a swinging grapple claw anchored to a surface rig at the top of a Canvas underground strata pit. Players launch the claw with `Space`, `Down`, or mouse click; the claw extends straight until it snags an item or reaches pit bounds, then reels back.
  - Apply item weight/value physics (`reelSpeed = baseSpeed / weight`): small rare gems/amber reel fast for high cash; medium fossils reel at moderate speed; large fossil slabs reel slowly for high cash; neutral Boulders reel very slowly for low cash.
  - Pair classic Gold Miner aiming with a **Hybrid** learning loop:
    - **Field-as-Answer (Main Pit):** Each stage displays a **Dig Mission** classification rule at the top (e.g., *"Mine all Renewable Energy Sources"*, *"Mine all Conductors of Electricity"*). Players aim for **Target Specimens** matching the rule while avoiding **Decoys**.
    - **Grab-then-Answer (Mystery Bags):** Reeling a **Mystery Bag** to the surface pauses the stage timer and presents a grade-matched multiple-choice quiz drawn from `db/science-bank.js` for bonus cash or a free shop tool.
  - Track a **Research Streak** (`1×` -> `1.25×` -> `1.5×` -> `2×`) across consecutive correct Target Specimens to multiply specimen cash value.

- **REQ-2 (Pit Composition, Stage Escalation & Anti-Soft-Lock Safeguards):**
  - Populate each stage pit with 10–14 non-overlapping buried items:
    - **5–6 Target Specimens** (varied sizes, weights, and cash values)
    - **3–4 Decoys** (plausible wrong-category items using identical neutral badge styling so color never spoils the answer)
    - **1–2 Neutral Boulders** (heavy, low-value obstacles)
    - **1–2 Mystery Bags**
  - Escalate difficulty across a **5-Stage Expedition** with deepening rock strata visuals (topsoil -> sandstone -> limestone -> basalt -> crystal cavern):
    - **Stages 1–2:** Stationary specimens, Boulders, and Mystery Bags.
    - **Stage 3+:** Introduce **TNT Barrels** (explode nearby objects in a radius when hit, allowing strategic boulder clearing or risking target destruction) and **Burrowing Moles** (patrol horizontally across strata, blocking shots or carrying tiny high-value gems).
    - **Stages 4–5:** Denser boulder shielding around deep rare specimens, faster moles, TNT chains, and higher quotas.
  - Enforce clean stage-clear and anti-soft-lock rules:
    - Collecting all Target Specimens while `cash >= quota` triggers early **Stage Clear** with a leftover time/hook cash bonus.
    - If TNT destroys targets such that remaining attainable pit cash cannot meet the stage quota, spawn a small **Bonus Vein** (2–3 extra Target Specimens) so the stage remains winnable.

- **REQ-3 (Cumulative Cash Economy & Between-Stage Gear Shop):**
  - Use a single **Cumulative Cash (`$`)** currency that carries over across all 5 stages, with rising cumulative stage quotas (e.g., Stage 1 `$500` -> Stage 2 `$1,200` -> Stage 3 `$2,100` -> Stage 4 `$3,200` -> Stage 5 `$4,500`), and grant **1 starter Dynamite** at Stage 1 so students can practice mid-reel abort immediately.
  - Between cleared stages, open the **Gear Shop** offering 4 randomly stocked tools from a 6-tool pool (prices scale gently by stage), deducting purchases directly from cumulative cash and displaying a clear *"Need `$X` more next stage"* budgeting readout:
    1. **Dynamite** *(stacks across stages)*: Press `Up` or `D` mid-reel to blast a heavy Boulder or abort an accidentally hooked **Decoy** before it reaches the surface (saves time, avoids wrong-grab penalty, preserves Research Streak).
    2. **Turbo Winch** *(1 stage)*: Reels heavy slabs and boulders 2× faster.
    3. **Specimen Polish** *(1 stage)*: Rare gems and prized fossils pay +50% more cash.
    4. **Geologist's Handbook** *(1 stage)*: Neutral Boulders convert into sellable Geodes worth 5× more.
    5. **Lucky Clover** *(1 stage)*: Mystery Bag quizzes pay 2× cash plus a bonus free Dynamite on a correct answer.
    6. **Field Scanner** *(1 stage)*: Faintly pulses 2 matching Target Specimens at stage start.

- **REQ-4 (Wrong-Grab Pedagogy & Missed-Item Review Loop — `PLAT-8`):**
  - If a hooked **Decoy** reaches the surface (not aborted with Dynamite):
    - Pause the stage timer immediately.
    - Show a **Lab Note** modal explaining *why* the specimen does not match the Dig Mission rule and naming its actual category.
    - Log a structured **Missed Item** to `ArcadeProfile` (keyed by mission + specimen) for Hub **Smart Review** and post-run **Practice Drill**.
    - Award `$0` (never deduct negative cash) and reset **Research Streak** to `1×`.
    - Resume only when the student clicks `Next` or presses `Space`/`Enter`.
  - If a **Mystery Bag** quiz is answered incorrectly:
    - Display the correct answer and conceptual `explain` text from `db/science-bank.js`.
    - Log the **Missed Item** to `ArcadeProfile`, award `$0` bonus, and resume on `Next`/`Space`/`Enter`.

- **REQ-5 (Strict Grade 3–5 CA NGSS Isolation & Curriculum Bank Split — `PLAT-2`):**
  - Create a new grade-isolated **Curriculum Bank** (`db/fossil-miner-bank.js`, attached to `window.ArcadeDB.FOSSIL_MINER_BANK`) for Field-as-Answer **Dig Missions**, covering all 3 CA NGSS science strands (`science_earth_space`, `science_life`, `science_physical`) per grade with zero cross-grade leakage:
    - **Grade 3:** Fossils & past habitats (`3-LS4-1`), Magnetic vs Non-Magnetic (`3-PS2-3`), Inherited vs Learned traits (`3-LS3-1`), Weather & hazards (`3-ESS2-1`, `3-ESS3-1`), Balanced/unbalanced forces (`3-PS2-1`).
    - **Grade 4:** Rock layers & fossils (`4-ESS1-1`), Renewable vs Nonrenewable resources (`4-ESS3-1`), Weathering vs Erosion (`4-ESS2-1`), Conductors vs Insulators (`4-PS3-2`), Plant/Animal survival structures (`4-LS1-1`).
    - **Grade 5:** Earth's four spheres (`5-ESS2-1`), Physical vs Chemical changes & States of matter (`5-PS1-1`, `5-PS1-2`), Producers/Consumers/Decomposers (`5-LS2-1`), Protecting Earth's resources (`5-ESS3-1`).
  - Tag every Dig Mission with a valid `standard` code from `db/standards-catalog.json` and a commercial-safe `source` from `db/sources.json`, and validate schema/grade isolation/distractor hygiene in `scripts/validate-db.js`.
  - Reuse `window.ArcadeDB.SCIENCE_BANK` (`db/science-bank.js`), strictly filtered to the active grade, for all **Mystery Bag** quizzes.

- **REQ-6 (Game Modes, Scoring Integrity & Platform Registration — `PLAT-3`, `PLAT-7`):**
  - Provide two selectable play modes on the start menu:
    - **Expedition Mode (Timed):** 5 stages, 60s countdown per stage. Clearing Stage 5 triggers Victory (`completed: true`, 1–3 Stars based on accuracy); falling short of quota at 0s triggers a distinct Time's Up / Defeat modal (`completed: false`, 0 stars, `playDefeat()`, never Victory or `sharp_shooter`).
    - **Relaxed Dig Mode (Hook-Limited):** Untimed; fixed hook budget per stage (e.g., 12–14 casts) so slower readers can inspect labels without clock pressure. Failing quota when hooks run out renders Defeat.
  - Support Hub **Smart Review** (`?practice=missed` / `?practice=1`) prioritizing Dig Missions and Mystery Bags tied to the student's **Missed Items**, and offer an uncredited end-screen **Practice Drill** replaying run misses.
  - Register `gameId: 'fossil_miner'` in `shared/profile.js` (`ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, Daily Quest STEM/Science pool, completion badge, `all_rounder` count) and add the Science Hub card, `?grade=3|4|5` deep-link, Smart Review wiring, and Parent Report game label in `index.html`.

- **REQ-7 (Chromebook Readability, Controls & Unified Audio — `PLAT-4`, `PLAT-5`):**
  - Render short 1–3 word labels on crisp, neutral pill badges over/under each buried specimen so text is legible on Chromebook screens without spoiling right vs wrong items.
  - Provide an **Aim-Line Magnifier** that gently highlights the first item intersecting the claw's current aim vector and displays its label clearly (with zero correctness hint).
  - Support keyboard-first controls: `Space`/`Down`/Click to cast claw, `Up`/`D` for Dynamite mid-reel, `1–4` for Mystery Bag answers, `Esc`/`P` for Pause/Resume (guarded on modals/end screens).
  - Integrate `shared/audio.js` for **Background Music**, procedural **Sound Effects** (claw launch, heavy/light reel, gem chime, dynamite blast, TNT boom, mole squeak, shop purchase, victory/defeat stingers), and **Voice Narration** (`speakText`/`stopSpeech` with **Audio Ducking**) reading Dig Mission rules (with `🔊` replay), Mystery Bag prompts, and Lab Notes.

- **REQ-8 (Visual Asset Quality, Game Layout & Verification Parity — `PLAT-5`, `PLAT-6`, `PLAT-9`):**
  - Produce crisp, right-sized (128–384px) transparent `.png` foreground sprites for core entities (Miner/Winch Rig, Fossil Slab, Amber Gem, Mineral Crystal, Neutral Boulder, Mystery Bag, TNT Barrel, Burrowing Mole) plus a dedicated transparent Hub card hero sprite (`assets/fossil-miner-hero.png`), with zero emoji placeholders and zero opaque box borders.
  - Structure the game under `games/fossil-miner/{index.html,style.css,game.js}` inside an IIFE wired to `ArcadeShell.create({ gameId: 'fossil_miner', ... })`, using `shared/ui.css` Hub buttons (`🏠 Hub`, `🏠 Back to Arcade Hub`), full timer/`requestAnimationFrame`/`stopSpeech()` teardown on pause, restart, game-over, and `returnToMenu()`.
  - Pass `node scripts/check-all.js` and add unit tests covering economy, quota/Bonus Vein logic, grade isolation, and wrong-grab state transitions.

## Non-Goals (Out of Scope)

- Real-time multiplayer, online leaderboards, or cloud save beyond existing `shared/profile.js` facade.
- Endless infinite-stage mode beyond the 5-Stage Expedition (deferred to future expansion if requested).
- Tablet/touch on-screen virtual D-pad or keyboard overlays (desktop/Chromebook keyboard + mouse click scope).
- Real-world paleontology photo galleries or external image/API fetches (must remain 100% offline `file://`-safe).

## Open Questions

- None. All subject, gameplay, economy, pedagogy, mode, readability, and visual decisions were settled in the design interview.
