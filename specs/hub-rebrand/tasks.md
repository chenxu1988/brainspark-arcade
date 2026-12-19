# Tasks — BrainSpark Arcade Hub Rebrand & Daylight Theme

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

- [x] **Task 1:** Bundle 1 OFL-licensed rounded display font (`.woff2`) in `assets/fonts/` plus `assets/fonts/LICENSE.txt`, and wire `@font-face` + `--font-display` / `--font-body` in `shared/ui.css` with zero external CDN requests (`REQ-3`).
- [x] **Task 2:** Update `shared/ui.css` header comment to `BrainSpark Arcade` and add scoped `html[data-theme="daylight"]` tokens and overrides covering pills, badges, tabs, buttons, modals, Hero Spotlight / Daily Quests drawer, Explorer Rank pill, Sticker Album, Smart Review banner, adaptive card tags, and Parent Report triage board & table without modifying default dark `:root` tokens (`REQ-1`, `REQ-2`, `REQ-6`).
- [x] **Task 3:** Update `index.html`: add `data-theme="daylight"` on `<html>`, rebrand `<title>`, `<h1>`, and tagline to **BrainSpark Arcade**, add pure CSS/SVG `.daylight-backdrop` with `prefers-reduced-motion: reduce`, restyle Hub layout/cards/footer/inline modal inputs for Daylight contrast, and apply subject-tinted `data-stage` mini-stage frames to all 12 `.card-preview` boxes (`REQ-1`, `REQ-2`, `REQ-4`, `REQ-5`, `REQ-6`).
- [ ] **Task 4:** Update `privacy.html` (`data-theme="daylight"`, title/copy to **BrainSpark Arcade**, Daylight surface/border/text styling) and `README.md` (`BrainSpark Arcade` title and intro) (`REQ-1`, `REQ-2`).
- [x] **Task 5:** Run `node scripts/check-all.js`, inspect `index.html`, `privacy.html`, `games/logic-patterns/index.html`, and `games/star-market/index.html` for contrast/layout/backdrop regressions, audit `REQ-1`–`REQ-7`, and mark spec + `TASKS.md` (`UI-2`) updated (`REQ-7`).
