# Design — BrainSpark Arcade Hub Rebrand & Daylight Theme

- **Spec:** `./requirements.md`
- **Status:** `Done`
- **Related ADR:** `docs/adr/0005-scoped-daylight-theme.md`

## Architecture Overview

Zero-build vanilla HTML/CSS/JS upgrade scoped behind `html[data-theme="daylight"]` in `shared/ui.css`. Existing `:root` dark neon tokens stay intact so all 12 games under `games/*/` keep full contrast and zero layout changes. The Hub (`index.html`) and `privacy.html` opt in via `<html lang="en" data-theme="daylight">`.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `assets/fonts/fredoka-latin.woff2` *(or `nunito-latin.woff2`)* | Create | Single OFL-licensed rounded display font (~40–70 KB) loaded via `@font-face` for headings and playful UI accents; 100% offline/`file://` safe |
| `assets/fonts/LICENSE.txt` | Create | SIL Open Font License (OFL) notice for the bundled `.woff2` font |
| `shared/ui.css` | Modify | Update line-1 comment to `BrainSpark Arcade`; add `@font-face` rule; add scoped `html[data-theme="daylight"]` tokens and component overrides (pills, badges, tabs, buttons, modals, Hero Spotlight / Daily Quests drawer, Explorer Rank pill, Sticker Album, Smart Review banner, Adaptive Hub tags, Parent Report triage board & table) |
| `index.html` | Modify | Add `data-theme="daylight"` on `<html>`; update `<title>`, `<h1>`, and tagline to **BrainSpark Arcade**; add pure CSS/SVG `.daylight-backdrop` floating layer (with `prefers-reduced-motion: reduce`); restyle Hub layout, cards, footer, and inline modal form fields for Daylight contrast; assign `data-stage` tint classes to all 12 `.card-preview` mini-stage windows |
| `privacy.html` | Modify | Add `data-theme="daylight"` on `<html>`; update `<title>` and copy to **BrainSpark Arcade**; align container, pills, headings, and borders to Daylight tokens |
| `README.md` | Modify | Replace legacy `Neon Typing Arcade` title and intro copy with **BrainSpark Arcade** |

## Daylight Palette Tokens (`html[data-theme="daylight"]`)

- **Background:** Sky-to-cream vertical gradient (`#cfefff` -> `#eef8ff` -> `#fff9ec`)
- **Card / Surface:** Warm cream-white `#ffffff` / `#fffdf7`, bold rounded border (`2.5–3px solid #1e3a5f` or sky-tinted accent) and crisp toybox drop shadow (`0 6px 0 rgba(30, 58, 95, 0.12)`)
- **Primary Ink / Text:** `#18304d` (high contrast `> 10:1` on white/cream)
- **Muted Text:** `#4a6482` (readable `> 5.5:1` on white/cream)
- **Primary Accent (Sky Blue):** `#0284c7` (hover `#0369a1`)
- **Secondary Accent (Coral / Pink):** `#e11d62` (hover `#be123c`)
- **Reward Accent (Sunny Gold):** `#f59e0b` / `#b45309` text on `#fef3c7` surface
- **Nature Accent (Dino Green):** `#16a34a` / `#15803d` text on `#dcfce7` surface
- **Typography:** `--font-display: 'Fredoka', 'Nunito', 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif;` (headings, title, CTAs, pills); `--font-body: 'Segoe UI', 'Nunito', system-ui, -apple-system, sans-serif;` (readable prose and report tables)

## Card Mini-Stage Window Mapping (`.card-preview`)

Each `.card-preview` gets a bold rounded frame (`border: 2.5px solid rgba(24, 48, 77, 0.14); border-radius: 14px;`) and a subject-tinted backdrop so existing transparent PNG sprites pop with zero art regeneration:

- **Deep-Sky Space Stage** (`data-stage="space"` — `#0f1f46` to `#203d78` gradient, subtle stars): `plane`, `astro_math`, `science_explorer`, `star_market`, `logic_patterns`
- **Meadow / Prehistoric Stage** (`data-stage="meadow"` — `#d8f5d2` to `#8ce0a3` gradient): `dino`
- **Sky-Bridge / Adventure Stage** (`data-stage="sky"` — `#bae6fd` to `#e0f2fe` gradient): `word_quest`, `us_states`, `castle_siege`
- **Warm Kitchen / Studio Stage** (`data-stage="warm"` — `#fef3c7` to `#fde68a` gradient): `fraction_dash`, `life_math`, `story_detective`

## Animated Floating Backdrop (`.daylight-backdrop`)

- Fixed full-viewport wrapper (`position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;`) while page sections sit at `position: relative; z-index: 1`.
- Pure CSS `@keyframes` drifting SVG clouds (3–4 soft white clouds, slow horizontal drift 45–90s) + gentle floating pastel shapes/subject icons (6–8 small low-opacity inline SVG/symbol glyphs: star, pencil, compass, flask, spark, book) bobbing vertically on staggered 8–16s cycles.
- Zero JS animation loops, zero heavy CSS `filter: blur(...)` layers (Chromebook-friendly).
- `@media (prefers-reduced-motion: reduce)` stops all animations and keeps elements softly static.

## Data & State Model

- **Persistent state (`localStorage` / `ArcadeProfile`):** Unchanged. Zero new keys, migrations, or profile schema changes.
- **Runtime state:** Unchanged. Zero new JS timers, intervals, or event listeners.
- **Cleanup invariants:** Not applicable (CSS/HTML-only Hub presentation update; existing `stopSpeech()`, audio, and modal handlers untouched).

## Verification Plan

- Run `node scripts/check-all.js` (syntax, DB validation, parity, relative path checks).
- Manual browser smoke check on `file://` origin:
  - `index.html`: verify title/H1 (`BrainSpark Arcade`), Daylight contrast across all Hub sections, floating backdrop animation (and static under reduced motion), all 12 sprite mini-stages, hover states, and all 5 modals (`report-modal`, `shop-modal`, `sticker-modal`, `player-modal`, `voice-modal`).
  - `privacy.html`: verify Daylight styling and **BrainSpark Arcade** copy.
  - Responsive check at `<= 960px` and `<= 620px` (2-col and 1-col grid, no horizontal overflow from backdrop or header).
  - Dark-game regression check: open `games/logic-patterns/index.html` and `games/star-market/index.html` (direct `--arcade-*` consumers) to confirm unchanged dark neon readability.
- Audit every `REQ-1` through `REQ-7` against the final diff.
