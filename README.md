# ⚡ BrainSpark Arcade — LAUSD Grade 3–5 Educational Suite

Welcome to **BrainSpark Arcade** — a zero-build educational game suite for LAUSD Grade 3–5 students covering ELA, Spelling, Vocabulary, Reading, Math, Science, History, and Typing, powered by vanilla HTML/CSS/JS, hybrid Web Audio music & SFX, Web Speech read-aloud, and 2D game art!

---

## 🎮 The Games

### 1. 🏠 Arcade Hub (`index.html`)
* Unified **Stars**, **8 Unlockable Badges**, and **Daily Streak** tracker (`shared/profile.js`).
* **Grade Filter** (`All`, `Grade 3`, `Grade 4`, `Grade 5`).
* **Parent & Teacher Progress Report** modal showing sessions played, best scores, and top missed words/items (with `Reset Progress`).

### 2. 🌌 Neon Plane Typing (`games/plane-game/index.html`)
* **3 Stages & Distinct Bosses**: *Neon Nebula* (Nebula Mothership), *Cyber Asteroid Belt* (Aegis Core), and *Dark Void* (Void Dreadnought).
* **Sectors**: Quantum Cosmos (Sci-Fi), LAUSD Grade 3 ELA, LAUSD Grade 4 ELA, LAUSD Grade 5 ELA, and **Custom Spelling List**.
* **Learning & Power-Ups**: Word pronunciation, 1-line definitions on missed-word pills, 1-click "Practice Missed Words" drill, Shield (`🛡️`), EMP Slow-Mo (`❄️`), and Heart (`❤️`).

### 3. 🦕 Dinosaur Adventure Typing (`games/dino-game/index.html`)
* **Grade 3–5 Themes**: Grade 3 Basics, Grade 4 Science & Nature, and Grade 5 History & Space.
* **5 Prehistoric Biomes**: Illustrated backgrounds, animated Rex sprite, sentence read-aloud, confetti, `ESC` Pause, and "Practice Missed Words" drill.

### 4. 🧮 Astro Math Defense (`games/astro-math/index.html`)
* **Grade 3–5 Topics**: Multiplication (`0–10`), Division Facts, Add & Subtract, and Grade 5 Order of Operations.
* **Gameplay**: Falling math meteors, keyboard + on-screen numpad, visual grouping hints on mistakes, and the **Calculator Mothership Boss**.

### 5. 📖 Word Quest (`games/word-quest/index.html`)
* **Grade 3–5 ELA Modes**: Context Clues, Synonyms & Antonyms, Parts of Speech, and Prefixes & Suffixes.
* **Gameplay**: 10-plank sky-bridge quest, spaced-repetition retry for missed questions, Web Speech read-aloud, and 3-streak Relic bonuses.

### 6. 🍕 Fraction Pizza Dash (`games/fraction-dash/index.html`)
* **Grade 3–5 Modes**: Build Fractions, Equivalent Fractions, and Compare Fractions (`<`, `=`, `>`).
* **Gameplay**: Interactive SVG pizza slice builder, 18s customer order timer, and streak bonuses.

### 7. 🔬 Science Explorer (`games/science-explorer/index.html`)
* **Grade 3–5 STEM**: Solar System, Food Chains, Water Cycle, States of Matter, and Simple Circuits.
* **Gameplay**: Live SVG STEM diagrams, 10-stop Rover Expedition, Web Speech read-aloud, and spaced-repetition retry.

### 8. ⏰ Time, Money & Area Dash (`games/life-math/index.html`)
* **Grade 3–5 Practical Math**: Analog clock reading, coin/change counting, and unit-square Area & Perimeter.
* **Gameplay**: Interactive SVG clock, clickable coin builder, and `6×6` unit-square grid.

### 9. 🏰 Castle Siege (`games/castle-siege/index.html`)
* **Grade 3–5 Social Studies**: Geography & Maps, California & U.S. History, and Civics & Government.
* **Gameplay**: 20-second timed waves to summon Knights, clash animation against incoming Raiders, `100 HP` castles, `1s` wrong-answer cooldown with fact explanations, and Web Speech read-aloud.

---

## 🧱 Platform Architecture
* `index.html` — Arcade Hub linking into `games/<slug>/index.html`.
* `games/<slug>/` — Self-contained game folders (`index.html`, `style.css`, `game.js`).
* `shared/` — `audio.js` (`BaseSoundManager`, `ChiptuneSequencer`, `speakText`/`stopSpeech`), `profile.js` (`ArcadeProfile` facade), and `ui.css`.
* `db/` — Curriculum content banks (`window.ArcadeDB`), validated by `scripts/validate-db.js`.
* `requirements.md` / `design.md` / `tasks.md` — Platform-level spec & backlog (`specs/<feature>/` for major features).
* `scripts/check-all.js` — Runs syntax, DB, parity, and relative path checks.

---

## 🚀 How to Play
No installation or build tools required! Open **`index.html`** in Google Chrome to launch any game.
