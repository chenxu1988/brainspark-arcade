# Shared Visual Effects Layer and Profile-Persisted Graphics Mode

Build a zero-build, `file://`-safe **Visual Effects Layer** (`shared/fx.js` paired with CSS motion presets in `shared/ui.css`) using a lightweight fixed overlay `<canvas>` for particle bursts and reward flights combined with GPU-accelerated CSS class reactions and optional ambient motion. Control effect intensity through a 2-state **Graphics Mode** (`rich` or `performance`) stored in `profile.settings.graphicsMode` via `shared/profile.js`: until the player explicitly toggles it in the Hub header or game top bar, it auto-follows `window.matchMedia('(prefers-reduced-motion: reduce)')` (`reduce` -> `performance`, otherwise `rich`). All loops and active particles must pause and tear down cleanly on pause, restart, and `returnToMenu()`.

## Considered Options

- **Third-party animation/rendering library (PixiJS, GSAP, canvas-confetti):** Rejected to preserve zero-build `file://` compatibility (`PLAT-1`), zero runtime bundle bloat, and deterministic pause/teardown control across all games.
- **Per-game custom CSS/canvas effects:** Rejected because 10 of 15 games currently have 0–2 custom keyframes and no reduced-motion guard; duplicating particle pools and reward flights across 15 games creates drift and accessibility gaps.
- **OS-only `prefers-reduced-motion` without an in-app toggle:** Rejected because school Chromebooks often run without reduced-motion enabled even when low-end hardware benefits from a lightweight `Performance` mode, and some users want to override OS defaults.

## Consequences

- `shared/profile.js` extends `DEFAULT_SETTINGS` with `graphicsMode: null` (`null` = auto-follow OS `prefers-reduced-motion`; `'rich'` or `'performance'` = explicit user override) and merges it via `normalizeSettings()`.
- Pilot rollout (`FX-1`) targets **Arcade Farm**, **Spelling Bee**, and **Fraction Dash** before Wave 2/3 rollout (`FX-2`) across the remaining 12 games.
- Any **Arcade Farm** renderer decision (DOM Split Ranch Workbench polish vs HTML5 Canvas isometric yard) is intentionally deferred until after evaluating a throwaway isometric prototype.
