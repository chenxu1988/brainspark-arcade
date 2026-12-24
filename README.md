# ⚡ BrainSpark Arcade — LAUSD Grade 3–5 Educational Suite

**BrainSpark Arcade** is a zero-build educational game suite for LAUSD Grade 3–5 students covering ELA, Spelling, Vocabulary, Reading, Math, Science, History, Geography, Logic, and Typing — built with vanilla HTML/CSS/JS, hybrid Web Audio music & SFX, Web Speech read-aloud, and 2D game art.

---

## 🏠 Arcade Hub (`index.html`)

* **Daylight Adventure Hub** with **Grade** (`All`, `Grade 3`, `Grade 4`, `Grade 5`) and **Subject** filters.
* **Multi-Student Profiles**, **Stars**, **23 Unlockable Badges**, **Daily Streaks**, **Daily Quests**, **Per-Grade Mastery Medals** (`🥉`/`🥈`/`🥇`), **Star Shop** cosmetics, and **Sticker Book** (`shared/profile.js`).
* **Smart Review** (`?practice=missed`) priority queues for missed items across games.
* **Parent & Teacher Progress Report** with per-skill strengths, weaknesses, trend tracking, **Weakness Focus**, and **Fast Track** toggles.
* **Arcade Farm (`games/arcade-farm/index.html`)** — cozy companion reward space linked from the Hub spotlight strip.

---

## 🎮 The Games (16 Playable Games + Arcade Farm)

### ⚡ Multi-Subject
* **Spark Dash (`games/spark-dash/index.html`)** — Side-scrolling speed runner starring Bolt across 5 Grade 3–5 Zones, Focus Cruise Answer Forks, Mach-Boost streaks, slopes/springs/loops, 3-Act Boss Chases, Smart Review, and Graphics Mode toggle.

### 📖 ELA, Reading, Spelling & Typing
* **Neon Plane Typing (`games/plane-game/index.html`)** — 3 stages with unique Bosses, Quantum Cosmos & LAUSD Grade 3–5 ELA sectors, custom spelling lists, Shield/EMP Slow-Mo/Heart power-ups, and missed-word drills.
* **Dinosaur Adventure Typing (`games/dino-game/index.html`)** — 5 prehistoric biomes with Grade 3–5 progressive sentences, sentence read-aloud, streak milestones, confetti, and missed-word drills.
* **Word Quest (`games/word-quest/index.html`)** — Sky-bridge quest covering Context Clues, Synonyms & Antonyms, Parts of Speech, and Prefixes & Suffixes, with spendable Relics (50/50 Hint & Bridge Shield) and read-aloud.
* **Story Detective (`games/story-detective/index.html`)** — Fiction & Nonfiction case files with Inference, Main Idea, in-passage Text Evidence highlighting, and on-demand voice narration.
* **Spelling Bee (`games/spelling-bee/index.html`)** — Neural voice pronunciations, definition and letter-slot hints, Grade 3–5 or custom spelling lists, and instant letter-by-letter feedback.

### 🧮 Math & Logic
* **Astro Math Defense (`games/astro-math/index.html`)** — Falling math meteors for Multiplication, Division, Add/Sub, and Order of Operations, with on-screen numpad, visual grouping hints, and the Calculator Mothership Boss.
* **Math Tanks (`games/math-tanks/index.html`)** — Top-down tank combat defending the Star Base by blasting enemies with matching factors, multiples, unknown values, angles, and 2D geometry shapes.
* **Fraction Pizza Dash (`games/fraction-dash/index.html`)** — Interactive SVG pizza builder for Build, Equivalent, and Compare fractions (plus Grade 5 improper/mixed numbers) and optional 90s Kitchen Rush mode.
* **Time, Money & Area Dash (`games/life-math/index.html`)** — Interactive analog clock reading, coin/change builder, and `6×6` unit-square Area & Perimeter grid.
* **Pattern Factory (`games/logic-patterns/index.html`)** — 10 stations of Sequence Conveyors, Function Machines, and geometric Shape Matrices with step-delta hints.
* **Star Market (`games/star-market/index.html`)** — Place Value charts, Decimal grids, and Two-Step Cargo Orders with bar-model hints across 10 shift orders.

### 🔬 Science & Social Studies
* **Science Explorer (`games/science-explorer/index.html`)** — 10-stop Rover Expedition across Solar System, Food Chains, Water Cycle, States of Matter, and Simple Circuits, with live SVG hotspots and a Discovery Journal.
* **Fossil Miner (`games/fossil-miner/index.html`)** — Swinging grapple claw excavation across deep strata for CA NGSS specimens, Mystery Bag quizzes, and a Gear Shop.
* **Castle Siege (`games/castle-siege/index.html`)** — Timed waves of Geography, History, and Civics questions to summon Knights, clash with Raiders, and topple the Raider Keep.
* **US 50 States & Capitals (`games/us-states/index.html`)** — Inline SVG US map with East Coast zoom-in, Bronze/Silver/Gold Passport stamps across 5 regions, and the 50-State Grand Tour Exam.

### 🌾 Companion Space
* **Arcade Farm (`games/arcade-farm/index.html`)** — Cozy companion reward space reachable from the Hub spotlight strip.

---

## 🧱 Platform Architecture
* `index.html` — Daylight Arcade Hub linking into `games/<slug>/index.html`.
* `games/<slug>/` — Self-contained, IIFE-wrapped game folders (`index.html`, `style.css`, `game.js`).
* `shared/` — `audio.js` (hybrid MP3 BGM + procedural SFX + TTS ducking), `profile.js` (`ArcadeProfile` facade), `game-shell.js` (`ArcadeShell` lifecycle/timers/Fast Track), `skills.js`, `fx.js`, `parent-portal.js`, `cloud-adapter.js`, `diagnostics.js`, and `ui.css`.
* `db/` — Grade-isolated curriculum content banks (`window.ArcadeDB`), validated by `scripts/validate-db.js`.
* `assets/` — Compressed backgrounds, transparent PNG sprites, local fonts, and loudness-normalized CC0/CC BY 4.0 `.mp3` audio loops.
* `scripts/check-all.js` — Runs syntax, DB, parity, and relative path checks.
* `CHANGELOG.md` & `tasks.md` — Release history and active backlog (`specs/<feature>/` for major features).

---

## 🚀 How to Play
No installation or build tools required. Open **`index.html`** in Google Chrome to launch any game.
