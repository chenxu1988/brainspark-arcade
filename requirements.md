# Platform Requirements — LAUSD Grade 3+ Educational Arcade

- **Scope:** Platform / Hub (`index.html`, `shared/*`, `db/*`, `games/*`)
- **Status:** `Active`
- **Tracking:** `./tasks.md` / [Linear — LAUSD Grade 3+ Arcade](https://linear.app/fengyan-studio/project/lausd-grade-3-arcade-69c47bf92ea8) (`FEN-*`)

## Goal

Provide a zero-build, Chromebook-friendly educational arcade for LAUSD Grade 3–5 students covering ELA, Typing, Math, Science, and History/Geography/Civics, with unified progression, parent/teacher reporting, and clean architectural boundaries ready for future multi-student online hosting.

## Core Platform Requirements

- **PLAT-1 (Zero-Build Compatibility):** Every game and the Hub must run directly via `file://` and static HTTP hosting (GitHub Pages / Cloudflare Pages) with no bundler, server, or runtime npm dependencies.
- **PLAT-2 (Strict Grade Isolation, Standards Alignment, Provenance & Year-Long Depth):** Curriculum pools in `db/*.js` must isolate Grade 3, Grade 4, and Grade 5 content with zero cross-grade leakage, silent fallbacks, identical Grade 4/5 pools, or truncated alphabet lists. Items must align to California Grade 3–5 standards (CA CCSS, CA NGSS, CA HSS) using CAASPP/CAST-style wording, carry `standard` and commercial-safe `source` metadata (Public Domain, CC0, CC BY 4.0, MIT/BSD, Datamuse; excluding CC BY-NC and CC BY-SA), and be validated against `db/standards-catalog.json`, `db/sources.json`, and wording/distractor lint rules in `scripts/validate-db.js` (gradual backfill tracked by coverage report). To support a full 180-day school year per grade, Math must stay procedural across all G3–5 CA CCSS domains, ELA should scale to 500+ curated/template-generated items plus 40+ Public Domain/OER reading passages, and Science/History should scale to 300–400+ distinct items/templates per grade (~10–15 per standard).
- **PLAT-3 (Shared Progression, Mastery Scheduling & Reporting):** All games integrate with `shared/profile.js` (`ArcadeProfile`) for Stars, Badges, Daily Streak, Star Shop cosmetics, missed-item logs, spaced-repetition mastery scheduling (`Mastery Schedule`), **Arcade Farm** & **Farm Coins** (`profile.farm`, hidden from Parent Report/Portal), Parent Report Standards Mastery (hidden from kid gameplay HUD), multi-student profiles, and JSON export/import. No game may store per-player stats in un-scoped global `localStorage` keys.
- **PLAT-4 (Unified Audio & Accessibility):** All games use `shared/audio.js` for `file://`-safe **Background Music** (curated CC0/CC BY 4.0 `.mp3` loops ≤5 MB total via `HTMLAudioElement` + JS **Audio Ducking** and procedural `ChiptuneSequencer` fallback, per ADR `0003`), procedural Web Audio **Sound Effects** (filtered/layered SFX + distinct victory/defeat/streak/boss stingers), and **Voice Narration** (`speakText` / `stopSpeech`).
- **PLAT-5 (Game HUD, Input & Pause Parity):** All games provide a standardized `shared/ui.css` Hub return button (`🏠 Hub` in HUD and `🏠 Back to Arcade Hub` on start menus/end modals), `⏸️ Pause`, `Esc` pause/resume (guarded on end/choice screens), `MAIN MENU` exit, keyboard shortcuts (`1–4`, `Enter`), `?grade=3|4|5` deep-linking, and full timer/TTS teardown on pause, restart, or exit (no boss soft-locks or background timer leaks).
- **PLAT-6 (Scalable Game Layout):** Each game lives in `games/<slug>/{index.html,style.css,game.js}` and passes `node scripts/check-all.js` (syntax, DB validation, parity, and relative path checks).
- **PLAT-7 (Scoring, Mastery & End-Screen Integrity):** Zero-attempt runs and defeats must never award 3 stars or `sharp_shooter`. Timed Mode expiry must render a distinct Time's Up / Defeat state (never a Victory banner or fanfare), and Victory flows must never render Defeat banners.
- **PLAT-8 (Pedagogy & Review Loop):** Wrong-answer feedback must give kids enough time or a `Next` control to read conceptual explanations; Game Over missed-item pills must show answers or definitions; interactive diagrams/manipulatives must work without spoiling the answer; and `missedLog` should feed back into practice drills.
- **PLAT-9 (Visual Asset Quality, Transparency & Bundle Hygiene):**
  - All foreground character, unit, boss, and prop sprites must be crisp transparent `.png` cutouts (no opaque `.jpg` squares pasted over backgrounds and no blurry low-res thumbnails like 128×128 JPEG sprites).
  - Sprite rendering must not use artificial CSS or inline borders (`border: 2px solid ...`), circular/box crops, or rectangular neon drop-shadows to mask opaque edges.
  - Every Hub game card in `index.html` must display a dedicated transparent hero/icon sprite (not a recycled full-room background), and remaining in-game emoji placeholders (goals, customer avatars, Star Shop skins) should be replaced with matching illustrated sprites or overlays.
  - Asset bundle hygiene: opaque full-bleed backgrounds must use compressed `.jpg` (avoiding 1.5–2.2 MB opaque `.png` files), sprites should be right-sized (~128–384px) rather than unscaled 1024×1024 files, and unreferenced dead media (such as unused `.ogg` tracks) must be removed.
- **PLAT-10 (Visual Effects Layer & Graphics Mode — ADR `0007`):** Shared celebratory particles, floating reward callouts, HUD reward flights, element reactions, and ambient motion must run through a zero-build `file://`-safe **Visual Effects Layer** (`shared/fx.js` + `shared/ui.css`) governed by a 2-state **Graphics Mode** (`Rich` / `Performance`) in `profile.settings`. Until explicitly toggled by the player, **Graphics Mode** must auto-follow OS `prefers-reduced-motion`. All FX loops and active particles must cap draw counts for Chromebook 60fps and tear down cleanly on pause, restart, and `returnToMenu()`.

## Non-Goals (Current Phase)

- No tablet/touch on-screen keyboard overlay (desktop/Chromebook keyboard-first scope).
- No frontend framework or bundler migration (Vite/React/TypeScript).
- No live backend/payment server yet (prepared via Facade boundaries in `shared/profile.js` and `window.ArcadeDB`, tracked under `ARCH-4`).
