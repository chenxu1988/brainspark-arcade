# Tasks — Cross-Game Visual Effects Rollout (Waves 2 & 3)

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `In Review (automated checks passed; manual 4-point sign-off pending)`

## Implementation Checklist

### Phase 1 — Shared Foundations & Automated Parity Gate

- [x] **Task 1:** Update `shared/fx.js` to replace the single `paused` flag with `pausedByCaller` + `pausedByVisibility` so `visibilitychange` never unpauses a caller-paused session (`REQ-1`).
- [x] **Task 2:** Update `shared/game-shell.js` (`start()` calls `ArcadeFX.clear()` before `ArcadeFX.resume()`; `hubBtn` exit calls `ArcadeFX.clear()`) and expand `html[data-graphics="performance"]` in `shared/ui.css` to disable `.arcade-bob`, `.arcade-breathe`, `.arcade-patrol`, `.fx-shake`, `.fx-wobble`, and `#bgm-toggle.needs-unlock` (`REQ-1`).
- [x] **Task 3:** Extend `scripts/test-fx.js` with runtime tests (dual-flag `visibilitychange` + `ArcadeShell` FX lifecycle hooks) and 16-game static parity assertions backed by an explicit shrinking `FX_ROLLOUT_ALLOWLIST` containing the 13 pending rollout slugs, and verify `node scripts/check-all.js` passes (`REQ-7`).

### Phase 2 — Wave 2 Rollout (8 Quiz & Strategy Games)

- [x] **Task 4:** Integrate `shared/fx.js` into `games/word-quest/` and `games/star-market/` (HUD `#graphics-toggle` in `.hud-controls` / `.hud-right`, `'stars'` ambient on `#quest-stage` / `#game-root`, 4-moment archetype recipe, relic `🏺` / plank `star` & Step 1 `.bar-model` / shift `pop` cues), remove both from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-2`, `REQ-3`, `REQ-6`).
- [x] **Task 5:** Integrate `shared/fx.js` into `games/story-detective/` and `games/life-math/` (HUD `#graphics-toggle` in `.hud-controls`, no ambient, 4-moment archetype recipe, **Text Evidence** / Perfect 3/3 Case File & coin/grid `squish` / `#visual-workspace` cues), remove both from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-2`, `REQ-3`, `REQ-6`).
- [x] **Task 6:** Integrate `shared/fx.js` into `games/logic-patterns/` and `games/science-explorer/` (HUD `#graphics-toggle` in `.hud-right` / compact `.hud-controls`, `'stars'` ambient on `.factory-stage` / `#lab-stage`, 4-moment archetype recipe, station powered `⚡` & discovery `🔬` cues, `Performance` CSS disabling `popIn` on `.delta-arc` and `.hint-banner`), remove both from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-2`, `REQ-3`, `REQ-6`).
- [x] **Task 7:** Integrate `shared/fx.js` into `games/castle-siege/` and `games/us-states/` (HUD `#graphics-toggle` in `.hud-controls`, `'stars'` ambient on `.battlefield` only, 4-moment archetype recipe, wave clash `dust`/warm `sparkle`/`hud-bump` & state `📍` flight / 5-region `confetti`, `Performance` CSS for `castleShake`/`unitPop`/`.pin-pulse`, `us-states` `setZoomState()` instant snap + zoom rAF teardown), remove both from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-2`, `REQ-3`, `REQ-6`).

### Phase 3 — Wave 3 Rollout (5 Action Games)

- [x] **Task 8:** Integrate `shared/fx.js` into `games/plane-game/` (compact `#graphics-toggle` in `.hud-controls`, migrate `.particle` and `.floating-text` to `ArcadeFX` while keeping combat lasers/beams in DOM, wire word-kill/combo/shield/boss/breach cues, add `Performance` CSS disabling 15 decorative keyframes while preserving `bolt-travel`/`fade-out-beam`/`mega-beam-fire`), remove from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-4`, `REQ-5`, `REQ-6`).
- [x] **Task 9:** Integrate `shared/fx.js` into `games/dino-game/` (compact `#graphics-toggle` in `.sound-controls`, migrate `spawnConfetti`/`spawnDustPuff`/`showStreakToast` to `ArcadeFX`, wire throttled walk dust/streak/sentence/mash-lock cues, add `Performance` CSS disabling all 11 keyframes while preserving `#dino-sprite` `left` transition), remove from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-4`, `REQ-5`, `REQ-6`).
- [x] **Task 10:** Integrate `shared/fx.js` into `games/astro-math/` (compact `#graphics-toggle` in `.hud-controls`, `'stars'` ambient on `#game-area`, wire meteor/combo/wave/breach cues, preserve `fade-laser` and meteor descent in `Performance` mode), remove from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-4`, `REQ-5`, `REQ-6`).
- [x] **Task 11:** Integrate `shared/fx.js` into `games/fossil-miner/` (compact `#graphics-toggle` in `.hud-left` after `#voice-btn`, wire HUD milestone overlay FX for surfaced specimens, `>= 3` streaks, Gear Shop, and stage clear, cap `state.particles <= 48` with `0` in `Performance` and `state.floatingTexts <= 12`, suppress `state.shakeTimer` in `Performance`, clear FX pools on restart/menu), remove from `FX_ROLLOUT_ALLOWLIST`, and run `node scripts/check-all.js` (`REQ-4`, `REQ-5`, `REQ-6`).
- [x] **Task 12:** Integrate `shared/fx.js` into `games/math-tanks/` (compact `#graphics-toggle` in `.hud-controls`, wire HUD milestone overlay FX for **Armory Blast Door** correct/wrong, armory rewards, and wave/boss/victory `confetti`, cap `state.sparks <= 24`, clamp `boss_defeated` spark radius to `>= 0`, skip `tank_pop` in `Performance` mode, clear `state.sparks` on restart/menu), remove from `FX_ROLLOUT_ALLOWLIST` (now empty: `0` allowlisted games), and run `node scripts/check-all.js` (`REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`).

### Phase 4 — Release Gate & Manual Sign-Off

- [x] **Task 13:** Run full automated verification (`node scripts/check-all.js`) confirming `FX_ROLLOUT_ALLOWLIST.size === 0` across all 16 games and audit every `REQ-1` through `REQ-7` against the diff (`REQ-7`).
- [ ] **Task 14:** Complete the 4-point manual Chromebook 60fps & `prefers-reduced-motion` release gate (`REQ-7`):
  1. **Reduced-motion auto-default & override:** Fresh profile with DevTools `prefers-reduced-motion: reduce` boots Hub and games in `Performance` (`⚡`); clicking `#graphics-toggle` switches to `Rich` (`✨`) and persists across reloads and cross-game navigation.
  2. **HUD fit (`1024px` & `1366px`):** `#graphics-toggle` fits single-row without wrapping or clipping across all 16 games (including dense HUD bars on `science-explorer` and Wave 3 games).
  3. **Chromebook 60fps budget:** Peak bursts in `Rich` mode (Wave 3 action games + `castle-siege`) sustain `>= 55–60fps` with the overlay rAF stopping when idle; `Performance` mode disables decorative keyframes and particles while preserving combat telegraphs and gameplay-critical motion.
  4. **Teardown smoke test:** Pause -> tab-switch -> return keeps `ArcadeFX` paused; Restart, Return to Menu, and Hub exit clear active particles, floats, and flights cleanly with zero console errors.
