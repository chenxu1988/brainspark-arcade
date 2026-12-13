# CA Grade 3–5 Standards Gap & LAUSD GATE Depth Matrix

- **Ticket:** [FEN-63](https://linear.app/fengyan-studio/issue/FEN-63/research-ca-grade-3-5-standards-gap-and-lausd-gate-depth-matrix) (parent map: [FEN-62](https://linear.app/fengyan-studio/issue/FEN-62/wayfinder-pedagogical-audit-game-design-polish-and-giftedgate))
- **Scope:** All 12 shipped games in `games/` and 10 curriculum banks in `db/` audited against primary-source California Grade 3–5 standards, LAUSD GATE Depth & Complexity, Webb's DOK, and Grade 6+ vertical stretch standards.
- **Platform Constraint (`PLAT-1`):** All recommended DOK 3–4 upgrades must remain 100% deterministic, zero-build, and offline auto-gradable (`file://` and static HTTP safe; no live LLM grading).

---

## 1. Primary-Source Frameworks Cited

1. **CA CCSS for Mathematics (Grades 3–6):** California Department of Education (CDE), *California Common Core State Standards: Mathematics* (`cde.ca.gov/be/st/ss/`). Domains: `OA`, `NBT`, `NF`, `MD`, `G` (Grades 3–5); `RP`, `NS`, `EE`, `G`, `SP` (Grade 6).
2. **CA CCSS for ELA/Literacy (Grades 3–6):** CDE, *California Common Core State Standards: English Language Arts & Literacy in History/Social Studies, Science, and Technical Subjects* (`cde.ca.gov/be/st/ss/documents/elahandbook.pdf`). Strands: `RL`, `RI`, `RF`, `W`, `SL`, `L`.
3. **CA NGSS (Grades 3–5 & Middle School):** CDE, *Next Generation Science Standards for California Public Schools, K–12* (`cde.ca.gov/pd/ca/sc/ngssstandards.asp`) & NextGenScience (`nextgenscience.org`). Three-dimensional Performance Expectations (SEPs + DCIs + CCCs), assessed cumulatively on Grade 5 CAST.
4. **CA History–Social Science (Grades 3–6):** CDE, *History–Social Science Content Standards for California Public Schools* (`cde.ca.gov/be/st/ss/`). Grade 3 (*Continuity and Change*, `3.1–3.5`), Grade 4 (*California: A Changing State*, `4.1–4.5`), Grade 5 (*U.S. History & Geography: Making a New Nation*, `5.1–5.9`), Grade 6 (*Ancient Civilizations*, `6.1–6.7`).
5. **LAUSD GATE Depth & Complexity Framework:** Dr. Sandra Kaplan (USC Rossier / LAUSD GATE) — **8 Depth Icons** (*Language of the Discipline, Details, Patterns, Rules, Trends, Unanswered Questions, Ethics, Big Idea*), **3 Complexity Icons** (*Over Time, Multiple Perspectives, Across Disciplines*), and **5 Content Imperatives** by Kaplan & Bette Gould (*Origin, Parallel, Motive, Paradox, Contribution*).
6. **Webb's Depth of Knowledge (DOK) & Cognitive Rigor Matrix:** Dr. Norman Webb (Wisconsin Center for Education Research, 1997) Levels 1–4 (*1: Recall/Reproduction, 2: Skills/Concepts, 3: Strategic Thinking/Reasoning, 4: Extended Thinking*) paired with Dr. Karin Hess's *Cognitive Rigor Matrix* (CRM) cross-walking Revised Bloom's Taxonomy with Webb's DOK.

---

## 2. Shipped Baseline Audit (All 12 Games)

| Game (`games/<slug>`) | Data Bank (`db/*.js`) | Current CA Standards Touched | Current Mechanics | Current DOK Ceiling |
| :--- | :--- | :--- | :--- | :--- |
| `astro-math` | Procedural (`game.js`) | `3.OA.7`, `3.NBT.2` (2-digit only), `5.OA.1` (basic 3-term PEMDAS) | Timed meteor typing (`+`, `-`, `×`, `÷`, simple parentheses) | **DOK 1** (fluency recall) |
| `fraction-dash` | `db/fraction-bank.js` (46 items: 16 build, 19 equiv, 11 compare) | `3.NF.1–3`, `4.NF.1–2` (partial `5.NF` via improper/reduce flags) | Visual bar build, equivalence match, `< / = / >` compare | **DOK 1–2** (representation & comparison) |
| `life-math` | Procedural (`game.js`) | `3.MD.1` (clock read only), `3.MD.5–8` (grid area & rectangle perimeter), `2.MD.8` / `4.MD.2` (coins & change from `$1`) | Analog clock MCQ, coin clicker, 6×6 area tile builder, perimeter MCQ | **DOK 1–2** (routine procedure) |
| `star-market` | `db/star-market-bank.js` (12 procedural templates across G3–5) | `3.NBT.1–2`, `3.OA.8`, `4.NBT.2`, `4.NF.6–7`, `4.OA.3`, `5.NBT.1–4,7` | Place-value charts, rounding, decimal compare/ops, 2-step word problems | **DOK 2** (routine 2-step application) |
| `logic-patterns` | `db/logic-patterns-bank.js` (24 templates across G3–5) | `3.OA.9`, `4.OA.5`, `5.OA.3` (number sequences, function tables, visual grids) | Sequence next-term, input/output `predict_out` & `find_rule`, 2×2/3×3 visual matrices | **DOK 2** (pattern induction; single-rule) |
| `science-explorer` | `db/science-bank.js` (350 items; 61 interactive; 5 topics × G3–5) | Partial `4-PS3` (circuits), `5-PS1` (matter), `5-LS2` (food chains), `5-ESS1` (solar), `5-ESS2` (water cycle) | 4-choice MCQ + 61 interactive diagram clicks (same 5 topics repeated G3–5) | **DOK 1–2** (fact recall + label ID) |
| `word-quest` | `db/word-quest-bank.js` (280 items; 4 modes × G3–5) | `L.3–5.1a` (parts of speech ID), `L.3–5.4a–b` (context clues, affixes), `L.3–5.5c` (synonyms/antonyms) | 4-choice MCQ across 4 modes | **DOK 1–2** (word-level recognition) |
| `plane-game` | `db/ela-words.js` (922 words: scifi + G3/G4/G5 + definitions) | `RF.3–5.3–4`, `L.3–5.2e–g` (word recognition, spelling, typing) | Arcade word-typing shooter with boss phases | **DOK 1** (orthographic recall & speed) |
| `dino-game` | `db/dino-sentences.js` (5 levels × G3–5) | `W.3–5.6` (keyboarding fluency), `RF.3–5.4` (sentence fluency) | Copy-typing graded sentences | **DOK 1** (motor/fluency reproduction) |
| `story-detective` | `db/reading-bank.js` (36 passages: 6 RL + 6 RI per grade) | `RL/RI.3–5.1` (inference & text evidence), `RL/RI.3–5.2` (main idea/theme) | Single-passage read + 3 fixed question types (`inference`, `evidence`, `main_idea`) | **DOK 2** (single-text comprehension) |
| `castle-siege` | `db/history-bank.js` (240 items: `geo`, `history`, `civics` × G3–5) | Partial `HSS-3.1, 3.4`, `4.1, 4.3–4.4`, `5.5–5.7, 5.9` | 4-choice trivia MCQ during wave defense | **DOK 1** (isolated fact recall) |
| `us-states` | `db/us-states-bank.js` (50 states, 5 regions, G3/4/5 tiers) | `HSS-5.9` (50 states & capitals), partial `HSS-3.1/4.1` (regional geography) | Interactive SVG map identify, locate, and typed recall | **DOK 1** (spatial/name recall) |

**Key Structural Finding:** Across all 12 shipped games, **zero games currently reach Webb's DOK 3 or DOK 4**, and **no game uses LAUSD GATE Depth & Complexity framing**. Furthermore, Science (`science-explorer`) repeats the same 5 topics across Grades 3–5 rather than tracking CA NGSS grade-band progressions.

---

## 3. Part 1 — Missing Core CA Grade 3–5 Standards (By Subject)

### 3.1 Mathematics (CA CCSSM Grades 3–5)

| Missing Standard(s) | Grade(s) | Core Skill / Concept | CAASPP Weight & Gap Severity | Delivery Path |
| :--- | :---: | :--- | :--- | :--- |
| **`3.G.1–2`, `4.G.1–3`, `5.G.1–4`** | 3–5 | **Geometry & Coordinate Plane:** Quadrilateral attributes (`3.G.1`), parallel/perpendicular lines & line symmetry (`4.G.1, 4.G.3`), Quadrant I coordinate graphing (`5.G.1–2`), 2D shape hierarchy (`5.G.3–4`). | **Critical** — Zero geometry standards exist in any shipped game. | **New Game** (Geometry / Coordinate / Volume Lab) |
| **`4.MD.5–7` & `5.MD.3–5`** | 4–5 | **Angles & Volume:** Measuring/sketching angles with a protractor and additive angle problems (`4.MD.5–7`); unit-cube packing, $V = l \times w \times h$, and composite rectangular prism volume (`5.MD.3–5`). | **Critical** — Major Grade 4–5 CAASPP cluster; completely absent. | **New Game** (paired with Geometry/Coordinate) or `life-math` expansion |
| **`4.NF.3–4` & `5.NF.1–7`** | 4–5 | **Fraction Operations:** Add/subtract like (`4.NF.3`) and unlike (`5.NF.1–2`) denominators; multiply fraction × whole (`4.NF.4`) and fraction × fraction (`5.NF.4`); divide unit fractions & whole numbers (`5.NF.7`). | **Critical** — `fraction-dash` stops at build/equiv/compare; no fraction arithmetic. | **Extend `fraction-dash`** (add Operations mode) |
| **`3.MD.3–4`, `4.MD.4`, `5.MD.2`** | 3–5 | **Data & Line Plots:** Reading/building scaled bar & picture graphs (`3.MD.3`) and fractional line plots (`3.MD.4`, `4.MD.4`, `5.MD.2`) to solve multi-step data questions. | **High** — Key CAASPP & cross-disciplinary science skill; absent. | **Extend `star-market` or `life-math`** (or shared Data/Graph module) |
| **`3.MD.1` (elapsed), `3.MD.2`, `4.MD.1–2`, `5.MD.1`** | 3–5 | **Measurement & Conversions:** Elapsed time intervals (`3.MD.1`), liquid volume & mass (`3.MD.2`), customary/metric unit conversions (`4.MD.1`, `5.MD.1`). | **High** — `life-math` only reads static clock faces; no elapsed time or unit conversion. | **Extend `life-math`** |
| **`4.OA.4`, `4.NBT.5–6`, `5.NBT.5–6`** | 4–5 | **Factors/Multiples & Multi-Digit ×/÷:** Prime/composite, factor pairs, multiples (`4.OA.4`); multi-digit multiplication & division with remainders (`4.NBT.5–6`, `5.NBT.5–6`). | **Medium-High** — `astro-math` stops at 0–10 facts; `star-market` focuses on decimals/place value. | **Extend `astro-math` & `star-market`** |

### 3.2 English Language Arts (CA CCSS ELA Grades 3–5)

| Missing Standard(s) | Grade(s) | Core Skill / Concept | CAASPP Weight & Gap Severity | Delivery Path |
| :--- | :---: | :--- | :--- | :--- |
| **`L.3–5.1–2`** (beyond POS ID) | 3–5 | **Grammar, Usage & Mechanics Editing:** Subject-verb & pronoun-antecedent agreement (`L.3.1f`), progressive & perfect verb tenses (`L.4.1b`, `L.5.1b`), comma rules, dialogue quotation marks (`L.3.2c`, `L.4.2b`, `L.5.2a–c`), fragment/run-on repair (`L.4.1f`). | **Critical** — `word-quest` only tags parts of speech; zero editing/conventions practice. | **New Game** (Grammar & Editing Studio) or major `word-quest` mode |
| **`RL/RI.3–5.5–9`** | 3–5 | **Text Structure, Point of View & Multi-Text Integration:** Text structures (chronology, cause/effect, compare/contrast, problem/solution `RI.4.5, 5.5`), narrator/author POV (`RL/RI.4.6, 5.6`), integrating/comparing two texts on the same topic (`RL/RI.4.9, 5.9`). | **Critical** — `story-detective` only tests `inference`, `evidence`, `main_idea` on single passages. | **Extend `story-detective`** (add Structure, POV, & Paired-Text modes) |
| **`L.3–5.5a–b`** | 3–5 | **Figurative Language & Nuance:** Similes, metaphors (`L.4.5a`, `L.5.5a`), idioms, adages, proverbs (`L.4.5b`, `L.5.5b`), literal vs. nonliteral meaning (`L.3.5a`). | **High** — `word-quest` only covers synonyms/antonyms (`L.5c`). | **Extend `word-quest`** |
| **`W.3–5.1–2, 5`** (structured) | 3–5 | **Structured Argument & Revision:** Selecting strongest supporting reasons/evidence for a claim, ordering paragraphs/transitions, revising weak sentences (`W.3–5.1b, 2c, 5`). | **Medium-High** — Deterministically testable via sentence-ordering & evidence-ranking mechanics (no LLM needed). | **Pair with Grammar & Editing Studio** or `story-detective` |
| **`SL.3–5.2–3`** | 3–5 | **Listening Comprehension & Claim Evaluation:** Summarizing spoken audio passages and identifying which reasons/evidence support a speaker's claim. | **Medium** — Uniquely suited to existing `shared/audio.js` TTS narration. | **Extend `story-detective`** (Audio-First Listen Mode) |

### 3.3 Science (CA NGSS Grades 3–5)

`science-explorer` currently repeats 5 topics (`solar`, `foodchain`, `watercycle`, `matter`, `circuits`) across Grades 3, 4, and 5, leaving over **60% of CA NGSS Grade 3–5 Performance Expectations uncovered** (critical for the Grade 5 CAST exam):

| Missing CA NGSS PE Cluster | Grade(s) | Core Disciplinary Idea & Practice | CAST Severity | Delivery Path |
| :--- | :---: | :--- | :--- | :--- |
| **`3-5-ETS1-1..3`** | 3–5 | **Engineering Design:** Defining criteria/constraints, comparing multiple prototype solutions, planning fair tests with controlled variables & failure-point analysis. | **Critical** — Core 3D NGSS/CAST pillar; 0% coverage. | **New Game / Lab** (Science CER & Engineering Lab) or `science-explorer` redesign |
| **`3-PS2-1..4`** | 3 | **Forces, Motion & Magnetism:** Balanced/unbalanced forces, motion patterns, electric & magnetic interactions. | **High** — Absent. | **Extend `science-explorer`** (re-align G3 topics) |
| **`3-LS1..4`** | 3 | **Life Cycles, Traits, Fossils & Adaptations:** Inheritance & environmental variation (`3-LS3`), fossil evidence of past environments (`3-LS4-1`), natural selection/adaptations (`3-LS4-2..4`). | **High** — Absent (only food chains exist). | **Extend `science-explorer`** |
| **`3-ESS2..3`** | 3 | **Weather Data, Climate Zones & Hazards:** Graphical seasonal weather data (`3-ESS2-1`), regional climates (`3-ESS2-2`), weather-hazard design solutions (`3-ESS3-1`). | **High** — Absent. | **Extend `science-explorer`** |
| **`4-PS4-1..3` & `4-LS1-1..2`** | 4 | **Waves, Light & Information Processing:** Wave amplitude/wavelength (`4-PS4-1`), light reflection (`4-PS4-2`), Morse/binary pattern transfer (`4-PS4-3`), internal/external structures & sensory-to-brain pathways (`4-LS1`). | **High** — Absent (only circuits from `4-PS3` exist). | **Extend `science-explorer`** |
| **`4-ESS1..3`** | 4 | **Earth's Changing Surface & Resources:** Rock strata/fossil dating (`4-ESS1-1`), weathering/erosion (`4-ESS2-1`), plate/earthquake maps (`4-ESS2-2`), renewable vs. nonrenewable energy & hazard mitigation (`4-ESS3-1..2`). | **High** — Absent (one G4 reading passage mentions earthquakes, zero science items). | **Extend `science-explorer`** |
| **`5-PS1-2,4`, `5-LS1-1`, `5-ESS2-1`, `5-ESS3-1`** | 5 | **Conservation of Matter, Plant Growth & Earth Spheres:** Conservation of weight in mixing/heating (`5-PS1-2`), chemical change indicators (`5-PS1-4`), plants gaining matter from air & water (`5-LS1-1`), geosphere/biosphere/hydrosphere/atmosphere interactions (`5-ESS2-1`), protecting Earth's resources (`5-ESS3-1`). | **High** — Partial coverage in `matter`/`watercycle` lacks conservation & sphere-interaction systems thinking. | **Upgrade `science-explorer`** + CER Lab |

### 3.4 History–Social Science (CA HSS Grades 3–5)

`castle-siege` (`historyBank`, 240 flat MCQs) and `us-states` (`HSS-5.9`) leave major California-specific and U.S. historical inquiry standards shallow or missing:

| Missing CA HSS Standard(s) | Grade(s) | Core Content & Historical Thinking Skill | Gap Severity | Delivery Path |
| :--- | :---: | :--- | :--- | :--- |
| **`HSS-3.2, 3.3, 3.5`** | 3 | **Local CA Indigenous Nations, Community Continuity & Basic Economics:** Tongva/Chumash/local tribes (`3.2`), how local communities change over time (`3.3`), producers/consumers, scarcity, opportunity cost (`3.5`). | **High** — `G3:history` is mostly generic trivia; economics (`3.5`) is absent. | **Extend `castle-siege`** (`historyBank` G3) + `star-market` cross-link |
| **`HSS-4.1.1–2, 4.2, 4.5`** | 4 | **CA Latitude/Longitude Grid, Missions/Rancho Era & Modern CA Economy:** Coordinate grid (`4.1.1–2`), Spanish missions & Mexican rancho period including Indigenous perspectives (`4.2`), CA agricultural/water/tech economy (`4.5`). | **High** — `G4` bank has only 60 items total; no coordinate-grid or multi-perspective mission/rancho tasks. | **Extend `castle-siege`** + map coordinate mode |
| **`HSS-5.1–5.4, 5.7–5.8`** | 5 | **Pre-Columbian Nations, Exploration, Colonial Institutions, Constitutional Compromises & Westward Expansion:** Regional Native adaptations (`5.1`), European colonial systems & slavery (`5.4`), Articles of Confederation weaknesses & 1787 compromises (`5.7`), Manifest Destiny/Mexican-American War/immigration (`5.8`). | **High** — `G5` bank has only 60 items total; misses institutional comparison & primary-source analysis. | **Extend `castle-siege`** + Primary-Source Inquiry mode |

---

## 4. Part 2 — DOK 1–2 Ceiling Audit & Horizontal DOK 3–4 Enrichment (LAUSD GATE Depth & Complexity)

Raising rigor for gifted/GATE learners is **not** simply making numbers larger or timers faster (which stays DOK 1). Per Webb (1997), Hess's Cognitive Rigor Matrix, and Sandra Kaplan's LAUSD GATE framework, horizontal DOK 3–4 depth requires **multi-constraint reasoning, justification with evidence, error critique, cross-source synthesis, and transfer across lenses** — all achievable with deterministic, offline-gradable mechanics:

| Game / Subject | Current Ceiling | High-Leverage Horizontal DOK 3–4 Mechanic (Offline Deterministic) | LAUSD GATE Icons & Content Imperatives |
| :--- | :---: | :--- | :--- |
| **`life-math`** (Area/Perim/Time/Money) | DOK 1–2 | **Multi-Constraint Design & Optimization:** "Build a rectangle on the grid with **Area = 24** AND **Perimeter = 22**" (only 4×6 works, not 3×8 or 2×12). Elapsed-time schedule puzzle ("Fit 3 errands with fixed durations before 4:15 PM"). Minimum-coin change constraint. | **Rules** + **Patterns** + **Paradox** (same area, different perimeter!) |
| **`fraction-dash`** (Fractions) | DOK 1–2 | **Target-Sum / Open-Middle Constraint Puzzles:** Place 4 given digit tiles into $\frac{\square}{\square} + \frac{\square}{\square}$ to get as close to $1$ as possible without going over; or **Error Critique** ("Bot-7 says $\frac{1}{3} + \frac{1}{4} = \frac{2}{7}$. Click the flawed step and pick the counterexample model"). | **Rules** + **Unanswered Questions** + **Paradox** |
| **`star-market`** (Place Value/Decimals/Word Problems) | DOK 2 | **Information-Sufficiency & Multi-Constraint Budgeting:** Give a trader's budget + 4 item constraints + 1 **distractor/extraneous fact** (or flag "What missing piece of information is needed to solve this?"). Multi-step comparison of two bulk deals. | **Details** + **Unanswered Questions** + **Ethics** (fair pricing/trade-offs) |
| **`logic-patterns`** (Algebraic/Visual Patterns) | DOK 2 | **Un-Spoiled Dual-Attribute Matrices & Rule Synthesis:** 3×3 Raven-style matrices where **two independent rules** (e.g., shape rotation + count/color progression) operate across rows and columns simultaneously without rule hints; **Counterexample Hunter** ("Which input/output pair breaks the rule?"). | **Patterns** + **Rules** + **Big Idea** |
| **`astro-math`** (Arithmetic/PEMDAS) | DOK 1 | **Target-Number Expression Builder (24-Game / Parentheses Placement):** Given `2, 3, 5, 6` and target `25`, place parentheses/operators to hit the target; compare how moving parentheses changes magnitude. | **Rules** + **Patterns** + **Origin** (why order of operations exists) |
| **`story-detective`** (Reading RL/RI) | DOK 2 | **Paired-Text Corroboration & Claim-Evidence Matching:** Present two short accounts (e.g., two witnesses or two scientific viewpoints); ask students to (1) highlight the exact sentence in Text B that **contradicts or extends** Text A, and (2) identify the author's **POV/Motive** (`RL/RI.5.6, 5.9`). | **Multiple Perspectives** + **Motive** + **Big Idea** + **Unanswered Questions** |
| **`word-quest`** (Vocab/Grammar) | DOK 1–2 | **Morphological Synthesis & Nuance Ranking:** Combine a given prefix + Greek/Latin root + suffix to construct a word matching a domain definition; rank 4 near-synonyms on a **connotation intensity cline** (e.g., *frugal → thrifty → stingy → miserly*). | **Language of the Discipline** + **Origin** (etymology) + **Details** |
| **`science-explorer`** (or Science CER Lab) | DOK 1–2 | **Deterministic CER (Claim–Evidence–Reasoning) & Fair-Test Designer:** Present a mini data table/graph or ecosystem food web; student selects (1) **Claim**, (2) **Data Evidence** from the table, and (3) **Scientific Principle (Reasoning)**. For `3-5-ETS1-3`: pick which variable to hold constant to make an experiment a fair test; predict **trophic cascades** when one organism is removed. | **Trends** + **Details** + **Across Disciplines** + **Contribution** |
| **`castle-siege`** (History/Civics) | DOK 1 | **Primary-Source Inquiry & Cause-Effect Chains:** Show a 2–3 sentence historical primary-source excerpt (e.g., Stamp Act protest, Gold Rush letter, Constitutional Convention debate); student identifies (1) **Perspective/Motive**, (2) **Cause→Effect** ordering of 3 historical events, and (3) **Ethical Dilemma / Trade-off** of the decision. | **Multiple Perspectives** + **Over Time** + **Ethics** + **Motive** + **Origin** |
| **`us-states`** (U.S. Geography) | DOK 1 | **Spatial-Geographic Deduction:** "Mystery State" 3-clue deduction using physical/human geography (*Borders the Mississippi River + Humid subtropical climate + Major Gulf port*) rather than name recall; trace trade/migration routes across regions. | **Patterns** + **Across Disciplines** (geo + economics/history) + **Trends** |

**Top 4 Highest-Leverage DOK 3–4 Investments (ranked by pedagogical impact per engineering cost):**
1. **Science CER & Fair-Test Variable Control** (closes the biggest CAST + NGSS 3D gap simultaneously).
2. **Reading Paired-Text Comparison + Exact-Sentence Evidence Highlighting** in `story-detective` (unlocks `RL/RI.5.6, 5.9` and GATE *Multiple Perspectives*/*Motive*).
3. **Math Multi-Constraint Design & Error Critique** in `life-math` and `fraction-dash` (turns existing visual manipulatives into DOK 3 puzzles with minimal UI rewrite).
4. **Un-Spoiled Dual-Attribute Matrices** in `logic-patterns` + **Primary-Source Cause/Perspective Cards** in `castle-siege`.

---

## 5. Part 3 — High-Value Grade 6+ Vertical Stretch Standards

For highly-gifted LAUSD GATE learners who master Grade 5 content early, an opt-in **"Stretch / Grade 6+"** tier (strictly isolated from Grade 3–5 pools per `PLAT-2`) naturally extends the existing 12 games without inventing unrelated apps:

| Subject | Grade 6+ Standard Code | Concept / Skill | Natural Host Game | GATE Lens |
| :--- | :--- | :--- | :--- | :--- |
| **Math** | **`6.RP.A.1–3`** | Ratios, unit rates, equivalent ratio tables, and percent-of-a-quantity (e.g., "25% off" or "3 crystals for `$1.20` — best unit price"). | `star-market` | **Patterns** + **Rules** |
| **Math** | **`6.NS.A.1`** | Dividing fractions by fractions ($\frac{3}{4} \div \frac{1}{8}$) using visual bar models. | `fraction-dash` | **Rules** + **Paradox** (dividing makes a larger quotient!) |
| **Math** | **`6.NS.C.5–8`** | Positive/negative integers, absolute value, and **4-quadrant coordinate plane** graphing & distance. | `astro-math` (integers) & new **Geometry/Coord Game** | **Patterns** + **Across Disciplines** (elevation/temperature) |
| **Math** | **`6.EE.A.1–2, B.7, C.9`** | Whole-number exponents, evaluating algebraic expressions, solving one-step equations ($x + p = q$, $px = q$), dependent/independent variable tables. | `astro-math` & `logic-patterns` | **Language of the Discipline** + **Rules** |
| **Math** | **`6.G.A.1–2, 4`** | Area of triangles & composite polygons by decomposition; volume with fractional edges; 3D nets & surface area. | `life-math` or new **Geometry/Volume Game** | **Big Idea** + **Details** |
| **Math** | **`6.SP.A.1–3, B.4–5`** | Statistical questions, mean/median/range/IQR, interpreting dot plots & histograms. | `star-market` / Data module | **Trends** + **Unanswered Questions** |
| **ELA** | **`RL/RI.6.6` & `RI.6.8`** | Explaining how an author develops narrator POV (`RL.6.6`); tracing and evaluating arguments to distinguish **supported claims vs. unsupported claims** (`RI.6.8`). | `story-detective` | **Multiple Perspectives** + **Motive** + **Ethics** |
| **ELA** | **`L.6.4b, 5b–c`** | Advanced Greek/Latin roots, word analogies (`L.6.5b`), connotation vs. denotation (`L.6.5c`). | `word-quest` | **Origin** + **Language of the Discipline** |
| **Science** | **`MS-PS1-2, 5`**, **`MS-LS2-1..4`**, **`MS-ESS1-1..3`** | Chemical reaction evidence & mass conservation; ecosystem resource limits & trophic cascades; Earth-Sun-Moon eclipses/seasons & solar-system scale. | `science-explorer` / CER Lab | **Trends** + **Over Time** + **Across Disciplines** |
| **History** | **`HSS-6.1–6.2, 6.4, 6.7`** | River-valley geography & agricultural surplus (`6.1–6.2`); **Athenian democracy & Roman Republic checks and balances** (`6.4, 6.7`) directly compared to the U.S. Constitution (`HSS-5.7`). | `castle-siege` | **Parallel** + **Origin** + **Over Time** |

---

## 6. Strategic Handoff Notes for FEN-62 Planning

1. **Where Existing Games Can Absorb Gaps:**
   - `fraction-dash` → add Fraction Operations (`4.NF.3–4`, `5.NF.1–7`) + Open-Middle/Error-Critique DOK 3 puzzles.
   - `life-math` → add Elapsed Time (`3.MD.1`), Measurement Conversions (`4.MD.1`, `5.MD.1`), and Multi-Constraint Area/Perimeter DOK 3 puzzles.
   - `story-detective` → add Text Structure (`RI.4–5.5`), POV (`RL/RI.4–5.6`), Paired-Text Corroboration (`RL/RI.5.9`), and Audio-First Listening (`SL.3–5.2–3`).
   - `word-quest` → add Figurative Language (`L.3–5.5a–b`) and Connotation Clines / Root Synthesis.
   - `logic-patterns` → add Un-Spoiled Dual-Attribute Matrices (`DOK 3`) and `6.EE` equation-rule stretch.
   - `castle-siege` & `us-states` → backfill CA-specific `HSS-3.2/3.5, 4.1–4.5, 5.1–5.8` and add Primary-Source Inquiry + Spatial Deduction modes.
2. **Where Targeted New Games Earn Their Keep (Cannot Fit Existing Loops Cleanly):**
   - **Geometry, Angles, Volume & Coordinate Plane Lab** (`3.G–5.G`, `4.MD.5–7`, `5.MD.3–5`, plus `6.G` / `6.NS.C` 4-quadrant stretch) — requires spatial canvas/protractor/3D-isometric-cube/coordinate-grid interaction.
   - **Science Data, CER & Engineering Lab** (`3-5-ETS1`, missing NGSS `3-PS2/LS/ESS`, `4-PS4/LS1/ESS`, `5-PS1/ESS2–3`, plus `3–5.MD` data/line plots) — requires data tables, fair-test variable selectors, and Claim-Evidence-Reasoning builders that trivia-only `science-explorer` cannot express without a structural overhaul.
   - **Grammar & Editing Studio** (`L.3–5.1–2`, `W.3–5.1–5` revision/editing) — requires interactive sentence-editing (click-to-fix punctuation, verb tense, run-ons, and paragraph evidence ordering) rather than 4-choice word trivia.
