# Requirements — Cross-Game Visual Effects Rollout (Waves 2 & 3)

- **Slug:** `visual-fx-rollout`
- **Status:** `Approved`
- **Tracking:** `TASKS.md` (`FX-2`) / Linear (`FEN-135`, Wayfinder map `FEN-155`) / ADR `0007`

## Goal

Roll out the shared **Visual Effects Layer** (`shared/fx.js` + `shared/ui.css`) and **Graphics Mode** (`Rich` / `Performance`) parity across all 13 remaining games (Wave 2: 8 quiz and strategy games; Wave 3: 5 action games including `math-tanks`), achieving 100% parity across all 16 live games with Chromebook 60fps draw budgets, `prefers-reduced-motion` auto-defaulting, clean `PLAT-10` teardown, and an automated 16-game static parity gate.

## Functional Requirements

- **REQ-1 (Shared `ArcadeFX` Lifecycle & `Performance` Mode Rules):**
  - Replace the single `paused` flag in `shared/fx.js` with separate `pausedByCaller` and `pausedByVisibility` flags so returning to a visible browser tab never unpauses `ArcadeFX` while `ArcadeShell` remains `PAUSED`.
  - Update `shared/game-shell.js` so `start()` calls `ArcadeFX.clear()` before `ArcadeFX.resume()`, `hubBtn` exit calls `ArcadeFX.clear()` alongside timer and speech cleanup, `pause()` / `resume()` / `restart()` / `returnToMenu()` retain existing `ArcadeFX` hooks, and `end()` preserves active victory bursts. Keep direct `ArcadeFX.bindToggle()` calls per game (no new `ArcadeShell` wrapper).
  - Expand the `html[data-graphics="performance"]` block in `shared/ui.css` to disable shared decorative utility animations (`.arcade-bob`, `.arcade-breathe`, `.arcade-patrol`, `.fx-shake`, `.fx-wobble`, `#bgm-toggle.needs-unlock`) alongside `.fx-ambient-layer`, `.bg-cloud`, and `.bg-float`.
- **REQ-2 (Wave 2 Shared Archetype Recipe & 8 Signature Cues):**
  - Integrate `shared/fx.js` into all 8 Wave 2 quiz and strategy games (`word-quest`, `star-market`, `story-detective`, `life-math`, `logic-patterns`, `science-explorer`, `castle-siege`, `us-states`) using the 4-moment base recipe (correct answer: `pop` + `sparkle` burst + `+<pts>` float + `flyToTarget` `⭐` count `2`; streak milestone: `star` burst + `🔥 <N>x!` float; wrong answer: `shake` auto-skipped in `Performance` mode; end-of-run victory: `confetti` burst).
  - Implement each game's signature cue using only the 7 existing `shared/fx.js` burst presets (with `opts.colors` overrides where specified; zero new built-in burst presets):
    - `word-quest`: relic earned (`flyToTarget` `🏺` -> `#relic-val`) + plank advance `star` burst on `#explorer`.
    - `star-market`: Step 1 solved (`glow` + `sparkle` on `.bar-model`); shift segment lit (`pop`).
    - `story-detective`: **Text Evidence** proven (`glow` + `sparkle` on sentence); Perfect 3/3 Case File (`confetti` + `+50!` float at `#case-val`).
    - `life-math`: coin/grid builder interaction (`squish`); round solved (`sparkle` on `#visual-workspace`).
    - `logic-patterns`: station powered (`sparkle` cyan/gold + `glow` + `flyToTarget` `⚡` -> `#hud-score`).
    - `science-explorer`: discovery logged (`flyToTarget` `🔬` `#rover` -> `#disc-val` + cyan/green `star` burst on `#rover`).
    - `castle-siege`: wave clash (`dust` on `#clash-spark` + warm `sparkle` on damaged castle + `hud-bump` on HP bar).
    - `us-states`: state solved (`star` + `flyToTarget` `📍` `#map-pin` -> `#score-val`); 5-region checkpoint / Grand Tour seal (`confetti`).
  - Opt 5 dark atmospheric stages into `ArcadeFX.ambientLayer(..., 'stars')` (`word-quest` `#quest-stage`, `star-market` `#game-root`, `logic-patterns` `.factory-stage`, `science-explorer` `#lab-stage`, `castle-siege` `.battlefield`); keep `story-detective`, `us-states`, and `life-math` opted out.
- **REQ-3 (Wave 2 HUD Placement & `Performance` Mode Throttling):**
  - Add `<button id="graphics-toggle">` inside `.hud-controls` directly before `#hud-pause-btn` on `word-quest`, `story-detective`, `life-math`, `science-explorer` (`{ compact: true }`), `castle-siege`, and `us-states`, and inside `.hud-right` after `#sound-toggle` on `star-market` and `logic-patterns`.
  - Under `Performance` mode: `us-states` `setZoomState()` snaps immediately (`instant = true`) and disables `.pin-pulse`; `castle-siege` disables idle patrol/breathe, `castleShake`, and `unitPop`; `logic-patterns` disables `popIn` on `.delta-arc` and `.hint-banner`; `word-quest`, `life-math`, and `science-explorer` disable continuous idle bob/breathe while preserving brief click feedback.
- **REQ-4 (Wave 3 DOM-FX Migration & 5 Action-Game Cues):**
  - Integrate `shared/fx.js` into all 5 Wave 3 action games (`plane-game`, `dino-game`, `astro-math`, `fossil-miner`, `math-tanks`) using the 7 existing burst presets and opting only `astro-math` (`#game-area`) into `ArcadeFX.ambientLayer(..., 'stars')`.
  - Migrate high-churn DOM particle/float loops to `ArcadeFX`: `plane-game` (`createExplosion()` `.particle` and `spawnFloatingText()` `.floating-text`, preserving DOM combat lasers/beams) and `dino-game` (`spawnConfetti()`, `spawnDustPuff()`, `showStreakToast()`).
  - Implement tailored action cues per game:
    - `plane-game`: word kill (`sparkle` + float), combo tiers `10/20/30/50` (`star` on `#combo-hud`), shield/EMP/heal (`glow` + `sparkle` on `#player-plane`), boss defeat (staggered `confetti` + `flyToTarget` `⭐` count `3` -> `#score`), breach/hit (`shake` on `#game-area`).
    - `dino-game`: typing walk (throttled `dust` count `4` in `Rich` mode only), streak `10/25/50+` (`🔥 <N>!` float + `star` on `#dino-sprite`), sentence complete (`confetti` + `flyToTarget` `⭐` count `2` -> `#score-val`), 3-miss mash lock (`shake` on `#sentence-display`).
    - `astro-math`: meteor hit (`sparkle` with skin colors + `+<pts>` float), combo tiers `4/8/15` (`star` on `#combo-display`), wave/boss clear (`confetti` + `flyToTarget` `⭐` count `3` -> `#score-display`), wrong answer/breach (`shake` on `#game-area`).
    - `fossil-miner`: overlay reserved for discrete HUD milestones — target specimen surfaced (`flyToTarget` `🦴` count `2` -> `#score-val` + `hud-bump`), streak `>= 3` (`🔥 <N>x!` float + `star` on `#streak-val`), Gear Shop purchase (`pop` + `sparkle`), stage clear/victory (`confetti`).
    - `math-tanks`: overlay reserved for discrete HUD milestones — **Armory Blast Door** correct (`star` burst + `flyToTarget` `🛡️` count `2` -> score HUD + streak float `>= 2`), **Armory Blast Door** wrong (`shake` on `#hud`), powerup/armory reward (float), wave clear/boss defeat/victory (`confetti`).
- **REQ-5 (Wave 3 Compact HUD, `Performance` Throttling & 60fps Draw Budgets):**
  - Bind `#graphics-toggle` with `{ compact: true }` (`✨`/`⚡`) on all 5 Wave 3 games: inside `.hud-controls` before `#hud-pause-btn` (`plane-game`, `astro-math`, `math-tanks`), inside `.sound-controls` before `#hud-pause-btn` (`dino-game`), and inside `.hud-left` after `#voice-btn` (`fossil-miner`).
  - Under `Performance` mode: disable decorative idle/shake keyframes and decorative canvas bursts (`plane-game` 15 decorative keyframes while keeping `bolt-travel`/`fade-out-beam`/`mega-beam-fire`; `dino-game` all 11 keyframes while keeping `#dino-sprite` `left` transition; `astro-math` bob/patrol/ambient while keeping `fade-laser` and meteor descent; `fossil-miner` `spawnBurst()` and `shakeTimer` while keeping claw/TNT/`floatingTexts`; `math-tanks` `tank_pop` rings while keeping minimal armor/ricochet/door feedback sparks).
  - Enforce Chromebook 60fps draw budgets: `ArcadeFX` overlay caps unchanged (`160` particles, `24` floats, `24` flights, DPR `<= 2`, idle rAF stops when empty; canvas games fire discrete milestones only with `<= 28` particles and `<= 3` flights); `fossil-miner` caps `state.particles <= 48` (FIFO; `0` in `Performance` mode) and `state.floatingTexts <= 12`; `math-tanks` caps `state.sparks <= 24` (FIFO) and clamps `boss_defeated` spark radius to `>= 0`; DOM-rAF games keep transient FX DOM nodes `<= 6` per frame.
- **REQ-6 (`PLAT-10` FX Teardown Contract):**
  - Every rollout game must clear its own FX/particle/spark pools and cancel FX-related `requestAnimationFrame` loops (`us-states` zoom rAF, `fossil-miner` particles/floats, `math-tanks` sparks, migrated `plane-game` and `dino-game` FX) on `onRestart` and `onReturnToMenu`, and pause/freeze them on `onPause`.
- **REQ-7 (16-Game Automated Static Parity Gate & Manual Sign-Off):**
  - Extend `scripts/test-fx.js` (run by `node scripts/check-all.js`) with runtime unit tests for `ArcadeFX` dual-flag `visibilitychange` pause/resume and `ArcadeShell` FX lifecycle hooks, plus 16-game static parity assertions across every directory in `games/` (`shared/fx.js` before `game.js`, `id="graphics-toggle"`, `bindToggle`, at least one FX trigger, and `data-graphics="performance"` CSS or `getMode()` JS check) backed by a shrinking rollout allowlist that reaches `0` at Wave 3 completion.
  - Complete the 4-point manual Chromebook 60fps and `prefers-reduced-motion` sign-off checklist before shipping `FX-2`.

## Non-Goals (Out of Scope)

- Rebuilding legacy DOM learning games into full HTML5 Canvas 2D/2.5D worlds (tracked separately under `FX-3` / `FEN-136`).
- Generating or adding new PNG/sprite art assets (`PLAT-9`).
- Adding new built-in burst presets to `shared/fx.js` or new ambient CSS presets to `shared/ui.css`.
- Migrating legacy dark-theme games to **Daylight Theme**.
- Refactoring unrelated legacy gameplay `setTimeout`/`setInterval` loops outside FX teardown scope.
- Changing game scoring rules, curriculum pools, or **Parent Report** / **Arcade Farm** isolation boundaries.

## Open Questions

- None (all design decisions resolved in Wayfinder `FEN-155` across `FEN-156`, `FEN-157`, and `FEN-158`).
