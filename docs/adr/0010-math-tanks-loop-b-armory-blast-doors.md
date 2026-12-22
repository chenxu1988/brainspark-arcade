# Math Tanks Loop B: Pure Battle City Combat + Armory Blast Doors

Redesign **Math Tanks** (`games/math-tanks/`) from hostile-tank **Field-as-Answer** (ADR `0009`) to **Loop B (Pure Battle City Wave + Armory Blast Doors)** across `4` stages × `2` waves (`8` waves): players freely shoot every enemy tank (**Standard**, **Scout**, **Heavy**) without reading text during combat, then drive into top-wall **Armory Blast Doors** (`0.25s` lock-in) to fortify the Star Base to Steel, claim a 1-wave Power-Up, and advance. Keep `db/math-tanks-bank.js`, `math_geometry`, and `math_tanks` profile/badge identity unchanged, mapping `SHOOT:` → `ENTER:` and `Shoot all` → `Drive into all` at render and speech time.

## Considered Options

- **Hostile-tank Field-as-Answer (ADR `0009` v1 pilot — dropped):** Placing answer labels on patrolling enemy tanks created Go/No-Go Stroop interference and split-attention overload, forcing kids to dodge wrong-answer enemies instead of blasting all tanks, and caused stray-bullet false misses that polluted `missedLog`.
- **Loop A: Allied Charge Pads / Shield-Break (prototyped in `FEN-124` — dropped):** Playtesting (`prototype/fen-124-tank-loops`, commit `a0bdcac`) showed that pausing combat to charge pads mid-wave broke Battle City combat flow compared to Loop B's clean combat-then-armory rhythm.
- **Migrating `db/math-tanks-bank.js` to another subject or rewriting bank prompts (rejected):** Rewriting the existing validated Grade 3–5 Math bank added churn without improving combat feel; runtime prefix mapping in `games/math-tanks/game.js` keeps `db/math-tanks-bank.js` and `scripts/validate-db.js` untouched.

## Consequences

- Supersedes the **Field-as-Answer** hostile-tank combat loop in ADR `0009` while retaining ADR `0009`'s `math_geometry` 20th **Skill Area** and seeded procedural `MATH_TANKS_BANK` architecture.
- Stray bullets can never trigger wrong answers or pollute **Missed Items**; `sweep` waves require driving into both correct **Armory Blast Doors** (`Targets Left: 2/2`), preserving `1–2` curriculum decisions per wave.
- Uncredited end-screen **Practice Drill** bypasses combat and opens **Armory Blast Doors** directly for fast missed-item review, while **Smart Review** (`?practice=missed`) retains full 8-wave combat + doors.
