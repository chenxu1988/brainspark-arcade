# Scoped Daylight Theme via `data-theme="daylight"`

We keep existing dark neon `:root` CSS tokens in `shared/ui.css` as the default and apply the **BrainSpark Arcade** Bright Daylight Adventure palette (`--arcade-bg`, surface, text, border, and button tokens) behind a scoped `html[data-theme="daylight"]` selector. The Arcade Hub (`index.html`) and `privacy.html` opt in immediately; existing games remain on their dark-canvas styling until migrated individually.

## Considered Options

- **Flip global `:root` tokens in `shared/ui.css` to light colors:** Rejected because `games/logic-patterns/style.css` and `games/star-market/style.css` consume `--arcade-*` tokens directly, and all 12 games reuse `.arcade-btn`, `.arcade-pill`, `.arcade-tab`, and `.arcade-modal` classes on dark game canvases. A global flip would break contrast and require a 12-game visual overhaul in one pass.
- **Duplicate a separate `shared/daylight.css` stylesheet:** Rejected because it forks shared layout rules for modals, pills, tabs, and buttons and increases drift between the Hub and games.
- **Scoped `html[data-theme="daylight"]` overrides in `shared/ui.css`:** Chosen because it upgrades the Hub and `privacy.html` cleanly with zero regressions inside existing dark-canvas games, preserves a single shared stylesheet, and gives future games a one-attribute opt-in path.

## Consequences

- `shared/ui.css` carries both the default dark tokens (for existing games) and `html[data-theme="daylight"]` overrides (for Hub and opted-in pages).
- New games or game refreshes can adopt the **Daylight Theme** incrementally by adding `data-theme="daylight"` to their `<html>` tag and checking sprite/canvas contrast.
- Hub game-card previews use subject-tinted mini-stage windows (deep-sky gradients for space/sci-fi sprites, soft pastel tints for adventure sprites) so existing transparent PNG sprites remain crisp without regenerating art assets.
