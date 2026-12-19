# Requirements — BrainSpark Arcade Hub Rebrand & Daylight Theme

- **Slug:** `hub-rebrand`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`UI-2`) / Linear (`—`)
- **Related ADR:** `docs/adr/0005-scoped-daylight-theme.md`

## Goal

Replace the legacy **Neon Typing Arcade** title and dark neon Hub styling with the **BrainSpark Arcade** brand and a bright, kid-friendly **Daylight Theme** on the Hub and Privacy pages while keeping all 12 existing dark-canvas games readable and `file://` safe.

## Functional Requirements

- **REQ-1 (Canonical Brand & Copy):** Replace all visible `Neon Typing Arcade` references in `index.html` (`<title>`, `<h1>`), `README.md`, and `shared/ui.css` header comments with **BrainSpark Arcade**, paired with the subtitle `LAUSD Grade 3–5 Educational Arcade — ELA, Math, Science & History`. Update `privacy.html` title and brand references to **BrainSpark Arcade** (keeping `LAUSD Grade 3–5` context in copy).
- **REQ-2 (Scoped Daylight Theme):** Add a `html[data-theme="daylight"]` override block in `shared/ui.css` defining the Bright Daylight Adventure palette (sky-and-cream backgrounds, high-contrast ink text, bold rounded card borders, playful primary/secondary button, pill, tab, and modal styles). Apply `data-theme="daylight"` to `index.html` and `privacy.html` only. Existing `:root` dark neon tokens remain unchanged so legacy dark-canvas games suffer zero contrast regressions.
- **REQ-3 (Typography & Offline Font Safety):** Bundle 1 OFL-licensed rounded display font (`.woff2` under `assets/fonts/`, loaded via `@font-face` in `shared/ui.css`) for headings and playful UI accents, with a clean rounded system-font fallback for body text. Zero external CDN font requests; 100% offline and `file://` safe. Include font license attribution in `assets/fonts/LICENSE.txt` (or equivalent).
- **REQ-4 (Animated Floating Backdrop):** Add a pure CSS/SVG animated floating backdrop layer on `index.html` (soft drifting clouds, subtle geometric sparkles/shapes, and light subject icons) with `pointer-events: none`, positioned strictly behind interactive content, zero JavaScript animation loops, and a `prefers-reduced-motion: reduce` rule that disables motion cleanly.
- **REQ-5 (Subject-Tinted Card Mini-Stage Previews):** Restyle `.card-preview` on all 12 Hub game cards as bold, rounded subject-tinted mini-stage windows: deep-sky gradients for space/sci-fi sprites (`plane`, `astro_math`, `science_explorer`, `star_market`, `logic_patterns`) and soft pastel sky/warm tints for adventure/earth sprites (`dino`, `word_quest`, `fraction_dash`, `life_math`, `castle_siege`, `story_detective`, `us_states`) so all existing transparent PNG sprites remain crisp without regenerating art.
- **REQ-6 (Hub Component Readability & Contrast Parity):** Ensure every Hub surface—header, profile bar, Explorer Rank pill, badges panel, Practice Missed banner, Daily Quests Hero Spotlight (and expanded drawer), subject/grade filter tabs, all 12 game cards (including mastery rows, adaptive tags, and hover states), footer, and all 5 modals (`report-modal`, `shop-modal`, `sticker-modal`, `player-modal`, `voice-modal`)—meets comfortable foreground/background contrast under `data-theme="daylight"` at both desktop and mobile widths (`<= 620px`, `<= 960px`).
- **REQ-7 (Verification & Regression Safety):** Verify `node scripts/check-all.js` passes cleanly and confirm zero dark-theme regressions on existing games (including `logic-patterns` and `star-market`, which read `--arcade-*` tokens directly).

## Non-Goals (Out of Scope)

- Restyling the internal canvases, HUDs, or menus of the 12 individual games under `games/*/`.
- Regenerating, recoloring, or replacing existing PNG sprites in `assets/`.
- Adding a user-facing light/dark theme switcher toggle.
- Introducing external CDN dependencies, build tools, or runtime JavaScript particle engines.

## Open Questions

- None (all design-tree decisions resolved during `/grill-with-docs`).
