# Math Tanks Field-as-Answer Architecture, Geometry Skill Area, and Procedural Bank

Implement **Math Tanks** (*Battle City Math*) as a self-contained game (`games/math-tanks/{logic,game}.js`) backed by a seeded procedural **Curriculum Bank** (`db/math-tanks-bank.js`, `window.ArcadeDB.MATH_TANKS_BANK`) exposing `generateWave(grade, topic, seed, opts)` and `reconstruct(meta)` for deterministic **Smart Review** and **Missed Item** replay, and add `math_geometry` as the 20th canonical **Skill Area** across `shared/skills.js` and `functions/api/_lib/analytics.js`.

## Considered Options

- **Static JSON question bank vs. seeded procedural `MATH_TANKS_BANK`:** Static tables cannot generate fresh factor/multiple/volume/expression permutations per run without bloating `db/`. Seeded PRNG (`createRng(seed)`) + `reconstruct(meta)` keeps waves deterministic for **Smart Review** and **Practice Drill** while enforcing `<= 4` char badge limits and programmatic `predicate(distractor) === false` unambiguity.
- **Mapping geometry waves onto existing Math skills vs. adding `math_geometry`:** Reusing `math_area_perimeter` would conflate `4.G.1–3`, `4.MD.5`, and `5.G.3–4` angle/line/symmetry/hierarchy mastery with area/perimeter. Adding `math_geometry` as the 20th canonical **Skill Area** keeps **Parent Report** and Cloudflare analytics aligned (`shared/skills.js` and `functions/api/_lib/analytics.js`).
- **Shared retro-arcade engine extraction vs. self-contained pilot:** Extracting a multi-game action framework upfront risks premature abstraction before **Field-as-Answer** ergonomics are validated in classroom play. Keeping `games/math-tanks/logic.js` zero-DOM and self-contained preserves `PLAT-1` simplicity.

## Consequences

Any future geometry or retro-arcade pilot can extract shared vector glyph or grid-physics helpers only when a second title reuses them, and any change to canonical **Skill Areas** must keep `shared/skills.js`, `functions/api/_lib/analytics.js`, and `scripts/check-all.js` synchronized at `20` skills.
