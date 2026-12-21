# Design — Math Tanks (Battle City Math Pilot)

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

**Math Tanks** (`games/math-tanks/`) is a zero-build, `file://`-safe vanilla HTML/CSS/JS Canvas arcade game conforming to `PLAT-1`–`PLAT-9`, `GLOSSARY.md`, and ADR `0003`.

All pure arena simulation rules (grid collision, 14px auto-corner-snap, bullet/tile interactions, 4 handcrafted stage maps, power-up timers, wave state machine) live in a zero-DOM logic module (`games/math-tanks/logic.js`, exported as `window.MathTanksLogic`), paired with a seeded procedural **Curriculum Bank** (`db/math-tanks-bank.js`, exported as `window.ArcadeDB.MATH_TANKS_BANK`).

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `db/standards-catalog.json`, `db/standards-catalog.js` | Modify | Add `3.OA.4`, `3.OA.5`, `4.OA.4`, `4.MD.5`, `4.G.2`, `4.G.3`, `5.G.3`, `5.G.4` |
| `shared/skills.js`, `functions/api/_lib/analytics.js` | Modify | Add `math_geometry` as 20th canonical **Skill Area** (`3.G.1`, `4.G.1–3`, `4.MD.5`, `5.G.3–4`); add `'math_tanks'` to covered Math skills |
| `db/math-tanks-bank.js` | Create | Hybrid seeded procedural **Curriculum Bank** (`window.ArcadeDB.MATH_TANKS_BANK`): `generateWave(grade, topic, seed, opts)`, `reconstruct(meta)`, static Geometry glyph specs, strict Grade 3/4/5 isolation, 1–4 char label cap |
| `games/math-tanks/logic.js` | Create | Pure zero-DOM engine (`window.MathTanksLogic`): `15×11` stage maps, `14px` corner-snap physics, brick/steel/water/bush/base collision, Single-Target Hunt & Multi-Target Sweep rules, Power-Up timers, Commander Tank boss wave |
| `games/math-tanks/index.html` | Create | `1280×720` zero-scroll DOM: `shared/ui.css` HUD (`🏠 Hub`, `⏸️ Pause`, Hearts, Base Shields, Streak, `Auto-Read`, `#fast-track-hud-badge`), Mission Banner + `🔊`, `720×528` `<canvas>`, Coach Strip, Start Menu (Grade/Topic/Mode), Pause & Victory/Defeat End modals (`2× 🏠 Back to Arcade Hub`, `MAIN MENU`, **Practice Drill**) |
| `games/math-tanks/style.css` | Create | Responsive Chromebook layout (`<= 720px` height zero scroll), neutral high-contrast pill tokens, Coach Strip states, `prefers-reduced-motion` support |
| `games/math-tanks/game.js` | Create | IIFE-wrapped loop via `ArcadeShell.create({ gameId: 'math_tanks', ... })`, Canvas renderer (tiles, sprites, `28×28px` vector geometry glyphs, overhead badges, non-violent pop sparks), input (`WASD`/Arrows + `Space`), `bgm-castle.mp3`/`bgm-boss.mp3` + `ChiptuneSequencer`, `stopSpeech()`/`rAF`/timer teardown |
| `assets/math-tanks-*.png` | Create | 7 transparent RGBA `.png` sprites (`hero`, `player`, `enemy`, `boss`, `base`, `crate`, `tiles`), `<= 450 KB` total, `<= 120 KB` each |
| `shared/audio.js` | Modify | Add 6 procedural cues (`tank_fire`, `tank_brick`, `tank_steel`, `tank_ricochet`, `tank_pop`, `tank_powerup`) |
| `shared/profile.js` | Modify | Register `math_tanks` (`ALL_GAME_IDS`, `SMART_REVIEW_GAMES`, Daily Quest STEM/Math pool, `math_tanks` badge, `all_rounder` count `14 -> 15`, Parent Report label) |
| `index.html` | Modify | Add **Math Tanks** Math Hub card (`assets/math-tanks-hero.png`), `?grade=3|4|5`, Smart Review wiring |
| `scripts/validate-db.js` | Modify | Validate `MATH_TANKS_BANK` grade isolation, `standard`/`source`, label `<= 4` chars, zero duplicate choices, programmatic distractor unambiguity |
| `scripts/test-math-tanks.js` | Create | Node unit tests for `MathTanksLogic` & `MATH_TANKS_BANK` (corner-snap, brick/water/steel, wave sweep/hunt, 1st-wrong ricochet vs 2nd-wrong Heart, Boss wave, `PLAT-7` Victory/Defeat) |
| `scripts/check-all.js`, `scripts/test-{audio,perf2,profile,skills-profile,smart-review}.js` | Modify | Update `SKILLS` count assertion (`19 -> 20`), `15`-game parity checks, and run `scripts/test-math-tanks.js` |

## Prototype-Validated Feel Constants (`FEN-97` Variant B)

Archived on `prototype/fen-97-math-tanks` (`e53deda`):

```js
const ARENA_CONSTANTS = Object.freeze({
  cols: 15,
  rows: 11,
  tilePx: 48,            // 720 x 528 logical canvas
  tankHitboxPx: 38,
  cornerSnapPx: 14,
  playerSpeedPx: 170,
  enemySpeedByGrade: { 3: 56, 4: 66, 5: 76 },
  bulletSpeedPx: 420,
  fireCooldownSec: 0.22,
  enemyPelletSpeedPx: 190,
  spawnTelegraphSec: 0.8,
  waveAdvanceDelayMs: 650,
  coachStripMs: 2400
});
```

## Wave Schema (`db/math-tanks-bank.js`)

```js
{
  key: 'mt:4:factors:1042',
  grade: 4,
  topic: 'number',       // 'number' | 'geometry'
  standard: '4.OA.4',
  skillId: 'math_multiplication',
  source: 'arcade-original',
  waveType: 'sweep',     // 'hunt' (1 target) | 'sweep' (2 targets)
  prompt: 'SHOOT: FACTORS OF 24',
  speechText: 'Shoot all factors of 24.',
  targetsNeeded: 2,
  tanks: [
    { label: '6', glyph: null, correct: true, explain: '6 divides 24 evenly (6 x 4 = 24).' },
    { label: '8', glyph: null, correct: true, explain: '8 divides 24 evenly (8 x 3 = 24).' },
    { label: '5', glyph: null, correct: false, explain: '5 does not divide 24 evenly.' },
    { label: '9', glyph: null, correct: false, explain: '9 does not divide 24 evenly.' }
  ],
  reconstructMeta: { grade: 4, generator: 'factors', seed: 1042 }
}
```

## State Machine & Teardown Invariants

- Outer lifecycle via `ArcadeShell.create({ gameId: 'math_tanks', modalMode: 'hidden', ... })`: `MENU | PLAYING | PAUSED | ENDED`.
- `onPause`, `onRestart`, and `returnToMenu()` cancel active `requestAnimationFrame`, clear wave-advance / Coach Strip timers, stop BGM, and call `stopSpeech()`.
- `Esc` / `P` toggles pause only during active `PLAYING`/`PAUSED` states (guarded on `MENU` and `ENDED`).

## Arcade Parity Checklist

- [x] `PLAT-1` Zero-build `file://` & static HTTP safe
- [x] `PLAT-2` Strict Grade 3/4/5 isolation + `standard` & `source` tags
- [x] `PLAT-3` `ArcadeProfile` + `ArcadeSkills` integration (no raw `localStorage`)
- [x] `PLAT-4` `shared/audio.js` BGM reuse + 6 SFX + `speakText`/`stopSpeech`
- [x] `PLAT-5` `shared/ui.css` (`🏠 Hub`, `2× 🏠 Back to Arcade Hub`, `⏸️ Pause`, `MAIN MENU`, `?grade=3|4|5`)
- [x] `PLAT-6` `games/math-tanks/{index.html,style.css,game.js}` IIFE + `check-all.js`
- [x] `PLAT-7` `attempts >= 4` & `completed` Victory/Defeat integrity
- [x] `PLAT-8` Non-blocking Coach Strip + `missedLog` + Smart Review + Practice Drill
- [x] `PLAT-9` 7 transparent RGBA `.png` sprites (`<= 450 KB` total, zero emoji placeholders)

## Post-Review Decisions

1. **4-Column Top-Row Spawn (`SPAWN_COLS = [1, 5, 9, 13]`):** Accepted over 3 lanes so all 4 Answer Tanks appear simultaneously without spawn overlap during the `0.8s` twinkling telegraph; `REQ-1` reconciled.
2. **Repo-Wide Parity File Map Reconciliation:** Kept `db/standards-catalog.js`, `functions/api/_lib/analytics.js`, and existing test harness updates (`scripts/test-{audio,perf2,profile,skills-profile,smart-review}.js`) for 20-skill / 15-game parity and added them to the File Map.
3. **`drawGeometryGlyph` Switch in `games/math-tanks/game.js` (Accept As-Is):** Kept inline to preserve `PLAT-1` zero-build minimal `<script>` loading; defer extraction unless a second geometry game reuses the vector glyphs.
4. **ADR `0009` Recorded:** Added [ADR 0009](../../docs/adr/0009-math-tanks-field-as-answer-and-procedural-bank.md) (numbered `0009` to avoid colliding with `0007` and `0008` on `master`).
5. **Branch Integration Boundary:** Keep `feat/FEN-113-math-tanks` isolated from uncommitted `master` WIP (`assets/audio/bgm-farm.mp3`, `specs/visual-fx-polish/`); full `check-all.js` exit `0` completes once merged with `master`'s committed `bgm-farm.mp3`.
