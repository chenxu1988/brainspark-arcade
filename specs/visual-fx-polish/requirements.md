# Requirements — Shared Visual Effects Layer, Graphics Mode & Pilot Polish

- **Slug:** `visual-fx-polish`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`FX-1`) / Linear (`—`) / ADR `0007`

## Goal

Introduce a zero-build, `file://`-safe **Visual Effects Layer** (`shared/fx.js` + `shared/ui.css`) controlled by a profile-persisted **Graphics Mode** (`Rich` / `Performance`) toggle, and pilot it across **Arcade Farm** (upgraded to a 2.5D Isometric Canvas yard), **Spelling Bee**, and **Fraction Dash** so games feel responsive and alive while remaining smooth on low-end Chromebooks.

## Functional Requirements

- **REQ-1 (Shared Visual Effects Layer):** Create a zero-dependency, `file://`-safe `shared/fx.js` (`window.ArcadeFX`) paired with CSS motion classes in `shared/ui.css`, providing 5 core primitives:
  1. `burst(x, y, preset)` — pointer-events-none overlay `<canvas>` particle bursts (sparkles, confetti, stars, harvest leaves, water droplets, dust) with a capped particle pool for 60fps Chromebook performance.
  2. `floatText(x, y, text, opts)` — rising reward/feedback callouts (e.g., `+10`, `Combo x3!`, `+45 🪙`).
  3. `flyToTarget(fromEl, toEl, opts)` — coins/stars arcing along a smooth curve to a HUD counter pill with a counter bump on arrival.
  4. `react(el, type)` — GPU-accelerated CSS micro-reactions (`pop`, `shake`, `glow`, `wobble`, `squish`).
  5. `ambientLayer(container, preset)` — optional low-CPU ambient motion (drifting clouds/butterflies or twinkling stars), disabled in `Performance` mode.
- **REQ-2 (Profile-Persisted Graphics Mode):** Extend `shared/profile.js` (`DEFAULT_SETTINGS` and `normalizeSettings()`) with `graphicsMode` (`null` by default, meaning auto-follow OS `prefers-reduced-motion: reduce` -> `'performance'`, else `'rich'`; explicit user toggle persists `'rich'` or `'performance'`) and preserve it cleanly across profile save/load and cloud sync merges.
- **REQ-3 (Graphics Mode Toggle & Reduced-Motion Parity):** Surface a compact 2-state **Graphics Mode** toggle (`✨ Rich` / `⚡ Performance`) in the Arcade Hub header (`index.html`) and in the shared game HUD (`shared/game-shell.js` / pilot games). In `Performance` mode, disable ambient loops, particle bursts, reward flights, and screen shakes while keeping crisp scale/color feedback and lightweight floating text. Add global `@media (prefers-reduced-motion: reduce)` guards to `shared/ui.css`.
- **REQ-4 (Lifecycle & Teardown Integrity):** All `ArcadeFX` overlay loops, particle pools, flying icons, and ambient layers must auto-pause on game pause or `visibilitychange`, and tear down cleanly on restart and `returnToMenu()` with zero leaked `requestAnimationFrame` loops or orphan DOM elements.
- **REQ-5 (Pilot 1 — Arcade Farm 2.5D Isometric Canvas Yard):** Upgrade the **Arcade Farm** (`games/arcade-farm/`) plot yard to an interactive HTML5 Canvas 2.5D isometric view (`3×6` diamond Soil Tier grid with 3D bevels and back-to-front depth sorting, reusing existing `assets/farm/` PNG sprites for crops, decor, pens, and workshops, plus hover highlights, harvest bursts, coin fly-to-HUD, water/plant pops, and `Rich`-mode ambient clouds/butterflies/chimney steam). Preserve the DOM Split Ranch Workbench right panel, `1280×720` zero-scroll layout, keyboard navigation fallback, and all existing `games/arcade-farm/logic.js` rules and `scripts/test-farm.js` invariants.
- **REQ-6 (Pilot 2 — Spelling Bee FX):** Integrate `ArcadeFX` into `games/spelling-bee/` for letter-tile typing pop (`react`), bee hero cheer/wobble reactions, word-clear sparkle/confetti bursts, floating streak callouts, and star/coin flights to HUD, respecting **Graphics Mode**.
- **REQ-7 (Pilot 3 — Fraction Dash FX):** Integrate `ArcadeFX` into `games/fraction-dash/` for pizza-slice snap reactions, customer serve sparkle bursts, gentle wrong-order shake, floating score/streak callouts, and coin/star flights to HUD, respecting **Graphics Mode**.
- **REQ-8 (Verification & Asset Hygiene):** Pass `node scripts/check-all.js` and `node scripts/test-farm.js` with zero third-party runtime dependencies, zero new opaque/oversized assets (`PLAT-9`), and verified `file://` execution. Remove throwaway `arcade-farm-iso-prototype.html` upon shipping `FX-1`.

## Non-Goals (Out of Scope)

- Rolling out `shared/fx.js` to the remaining 12 games (tracked separately under `FX-2`, v2.3).
- Rebuilding legacy DOM learning games into full HTML5 Canvas 2D/2.5D worlds (tracked separately under `FX-3`, v3.0+).
- Migrating legacy dark-theme learning games to **Daylight Theme**.
- Changing game scoring rules, curriculum pools, or **Parent Report** / **Arcade Farm** isolation boundaries.

## Open Questions

- None (all design decisions settled during `/grill-with-docs` and recorded in ADR `0007`).
