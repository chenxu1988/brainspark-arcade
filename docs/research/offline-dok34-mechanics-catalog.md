# Offline-Gradable DOK 3–4 Mechanics Catalog

- **Ticket:** [FEN-64](https://linear.app/fengyan-studio/issue/FEN-64/research-offline-gradable-dok-3-4-mechanics-catalog) (Child of [FEN-62](https://linear.app/fengyan-studio/issue/FEN-62/wayfinder-pedagogical-audit-game-design-polish-and-giftedgate))
- **Platform Boundary:** `PLAT-1` (zero-build vanilla HTML/CSS/JS, `file://` and static HTTP safe, 100% deterministic offline auto-grading, no LLM/free-form essay scoring)
- **Target Audience:** California / LAUSD Grades 3–5 + Gifted/GATE horizontal depth & optional Grade 6+ vertical stretch

---

## Executive Summary

Webb's Depth of Knowledge (DOK) 3 (*Strategic Thinking / Reasoning*) and DOK 4 (*Extended Thinking*) do **not** require open-ended essays or LLM scoring. Across primary K–12 assessment and competition frameworks—**Smarter Balanced (CAASPP)**, **California Science Test (CAST / NGSS)**, **MOEMS Division E**, **Math Kangaroo (Grades 3–6)**, **Library of Congress / Digital Inquiry Group (formerly SHEG)**, and **Raven's Progressive Matrices**—high cognitive rigor is achieved offline by:

1. **Removing step-by-step scaffolding** so the student must formulate a plan or isolate relevant data from extraneous noise.
2. **Requiring multi-constraint satisfaction** (often with *multiple valid solutions* verified by a pure JS predicate rather than a single answer key).
3. **Coupling interdependent selections** (e.g., Claim + Proof/Evidence + Reasoning, or Flawed Step + Justification) so random guessing collapses mathematically.
4. **Requiring cross-source or multi-rule synthesis** (two paired texts, two conflicting eyewitness sources, or 2–3 simultaneous matrix rules).

Across all 12 cataloged mechanics below, **100% of grading reduces to six dependency-free JS primitives** (`exactNormalized`, `setEquals`, `interdependentTuple`, `matrixMatch`, `orderValidator`, `constraintPredicate`). Seven of the 12 shipped games can host DOK 3–4 modes directly; three speed-drill games (`plane-game`, `astro-math`, `castle-siege`) are structurally misaligned with reflective DOK 3–4 work; and 2–3 focused new game loops are justified where existing loops cannot carry interactive labs, editing, or coordinate/spatial modeling.

---

## Master Summary Matrix

| ID | Mechanic Pattern | Subject(s) | Webb's DOK | Deterministic Grader | Host Verdict (12 Shipped Games vs. New Loop) |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **M1** | Multi-Rule Raven's 3×3 Matrix | Math / Logic | 3–4 | Exact choice + 1-feature-off foil generator | **Extend `logic-patterns`** (upgrade SVG matrix engine) |
| **M2** | Multi-Constraint Manipulative Grid | Math | 3–4 | `constraintPredicate(state)` (multi-solution) | **Extend `life-math` & `fraction-dash`**; **New Loop** for Coordinate/Volume |
| **M3** | Non-Routine Unscaffolded Numeric / Combinatorics | Math | 3 | `exactNormalized(input, key)` | **Extend `star-market`** (GATE Challenge Orders, strip scaffolding) |
| **M4** | Counterexample & Error Critique ("Find the Flaw") | Math / Logic | 3 | `constraintPredicate` or `interdependentTuple` | **Extend `star-market` & `logic-patterns`** (Debug-the-Bot rounds) |
| **E1** | Interdependent EBSR (Claim + Hot-Text Proof) | ELA | 3 | `interdependentTuple(partA, partB)` | **Extend `story-detective`** (couple existing MCQ + `evidenceSentences`) |
| **E2** | Cross-Text Synthesis Matrix (Paired Passages) | ELA | 4 | `matrixMatch(grid, key)` | **Extend `story-detective`** (Paired Case File mode) |
| **E3** | Interactive Revision & Discourse Ordering | ELA | 3 | `interdependentTuple` / `orderValidator` | **New Loop** (Grammar/Editing Studio) or extend `word-quest` |
| **S1** | Structured Claim–Evidence–Reasoning (CER) Builder | Science | 3–4 | `interdependentTuple(claim, evidenceSet, reason)` | **Extend `science-explorer`** (or New Science Data/CER Lab) |
| **S2** | Fair-Test Experiment Designer & Data Predictor | Science | 3–4 | `constraintPredicate(trials)` + numeric tolerance | **New Loop** (Science Data & CER Lab) |
| **S3** | System-Perturbation & Causal Model Builder | Science | 3 | `matrixMatch(deltaVector)` / graph topology check | **Extend `science-explorer`** (interactive SVG diagram nodes) |
| **H1** | Primary-Source Sourcing & Reliability Audit | Social Studies | 3 | `interdependentTuple(verdict, cueId)` | **Extend `story-detective`** (HSS Case Files) or **New Loop** |
| **H2** | Multi-Source Corroboration & Causal Timeline | Social Studies | 3–4 | `matrixMatch` / `orderValidator(dag)` | **Extend `story-detective`** / **`us-states`** (route/era layer) or **New Loop** |

---

## 1. Math & Logic Mechanics (DOK 3–4)

### M1. Multi-Rule Raven's Progressive Matrix (3×3 Visual Deduction)

- **Target Subject(s) & Webb's DOK:** Math / Non-Verbal Logic; **DOK 3** (2 simultaneous rules) to **DOK 3–4** (3 simultaneous rules or figure addition/XOR across rows and columns).
- **Primary-Source Citation:**
  - Raven, J. C. (1938), *Standard & Coloured Progressive Matrices*.
  - Carpenter, P. A., Just, M. A., & Shell, P. (1990), *"What One Intelligence Test Measures: A Theoretical Account of the Processing in the Raven Progressive Matrices Test,"* *Psychological Review*, 97(4), 404–431 — establishes the five formal rule families: (1) *Constant in a Row*, (2) *Quantitative Pairwise Progression*, (3) *Figure Addition/Subtraction*, (4) *Distribution of Three Values* (row/column permutation requiring global working memory), and (5) *Distribution of Two Values* (XOR/cancellation).
- **Deterministic Input & Grading Contract:**
  - **Input:** Student selects 1 of 6–8 SVG tiles (using 6–8 options instead of 4 drops blind guessing from 25% to 12.5–16.7% and matches Raven's standard response bank).
  - **Distractor Generation Contract:** Every distractor must violate *exactly one* active rule (1-feature-off foils) so students cannot eliminate choices by a single surface cue.
  - **Grader:** `selectedTileId === matrix.solutionId`.
  - **Hint Contract (`PLAT-8`):** Progressive hints may highlight *one* dimension to inspect ("Compare shape counts across Row 1") but must **never** print the rule formula or target attribute.
- **Host Mapping:** **Extend `games/logic-patterns/`** (`Pattern Factory`). `logic-patterns` already renders 3×3 SVG matrices (`POLYGON_POINTS`, `COLOR_HEX`, `rotation`) in `renderVisual()`. Upgrading it to compose 2–3 Carpenter–Just–Shell rules simultaneously with 6–8 choices and non-spoiling hints requires no new game loop.
- **Concrete Example:**
  - *Grid:* Row 1 has `[1 cyan triangle 0°, 2 amber square 90°, 3 magenta hex 180°]`; Row 2 permutes shape & color (*Distribution of 3*) while incrementing count +1 and rotation +90° (*Pairwise Progression*); Row 3 omits cell `(2,2)`.
  - *Interaction:* Student inspects all 8 filled cells, deduces the missing `{shape, color, count, rotation}` tuple, and clicks the matching SVG tile from 6 options.

---

### M2. Multi-Constraint Manipulative / Optimization Grid

- **Target Subject(s) & Webb's DOK:** Math (Geometry, Measurement, Fractions); **DOK 3–4** (non-routine construction with multiple valid answers).
- **Primary-Source Citation:**
  - Smarter Balanced (SBAC) Mathematics Item Specifications, **Grid Item (`gi`)** & **Claim 2 (Problem Solving) / Claim 4 (Modeling)** — targets open-ended visual construction where multiple distinct valid models exist.
  - MOEMS Division E (Grades 4–6) Geometry & Measurement problems (area/perimeter relationships, rectilinear grid partitions, paper-folding area invariants).
- **Deterministic Input & Grading Contract:**
  - **Input:** Interactive grid bitmask (`boolean[rows][cols]`), coordinate point set (`[{x, y}, ...]`), or fraction-bar partition vector (`[{num, den}, ...]`).
  - **Grader (Pure JS Constraint-Satisfaction Predicate):**
    ```js
    // Example: Build a connected shape with Area = 12 AND Perimeter = 16 AND not a 3x4 rectangle
    function gradeRectilinear(grid, spec) {
      const cells = getFilledCells(grid);
      const area = cells.length;
      const perimeter = computeExposedEdges(grid);
      const connected = isFourConnected(grid, cells);
      const matchesSpec = (area === spec.area) && (perimeter === spec.perimeter) && connected;
      const passesExtra = !spec.extraPredicate || spec.extraPredicate(grid, cells);
      return { pass: matchesSpec && passesExtra, diagnostics: { area, perimeter, connected } };
    }
    ```
  - **Why DOK 3–4:** Because the grader evaluates *mathematical invariants* rather than one hardcoded bitmap, students must plan, test, and optimize across competing constraints (e.g., minimizing perimeter for a fixed area, or partitioning a whole into unequal unit fractions summing to `1`).
- **Host Mapping:**
  - **Extend `games/life-math/`** (`Time, Money & Area Dash`) — already has an interactive unit-square Area/Perimeter grid; add multi-constraint challenges ("Same area, larger perimeter", "Build an L-shape with Area 10 and Perimeter 14").
  - **Extend `games/fraction-dash/`** (`Fraction Pizza Dash`) — add multi-constraint orders ("Serve 2 different non-unit fractions that sum to `5/6`").
  - **New Game Loop** justified if expanding into **Coordinate Plane, Volume (3D isometric unit-cube builder), and Cube Nets** (Grade 5–6 CA CCSS 5.G / 5.MD.C / Math Kangaroo spatial folding), which none of the 12 shipped games currently render.
- **Concrete Example:**
  - *Prompt:* "Design a single connected garden bed on the 6×6 grid with **Area = 12 square units** and **Perimeter = 18 units** (a 3×4 rectangle has perimeter 14 and will not pass)."
  - *Interaction:* Student toggles unit squares on the grid; live area/perimeter counters can be hidden in GATE mode until `Check` is clicked, returning exact diagnostic feedback (`Area: 12 ✓, Perimeter: 16 ✗ — try creating an indentation`).

---

### M3. Non-Routine Unscaffolded Numeric & Combinatorics Solver

- **Target Subject(s) & Webb's DOK:** Math (Number Theory, Combinatorics, Multi-Step Word Problems); **DOK 3**.
- **Primary-Source Citation:**
  - MOEMS Division E official format: 5 non-routine, calculator-free, exact free-response problems per 30-minute contest (consecutive numbers, digit-sum counting, working backwards, rate/age/coin twists).
  - Smarter Balanced (SBAC) Math **Claim 4 (Modeling & Data Analysis)** & **Equation/Numeric (`eq`)** item specifications — emphasizes *un-packaged* scenarios with superfluous/distractor data and reduced scaffolding as DOK increases from 2 to 3.
- **Deterministic Input & Grading Contract:**
  - **Input:** Numpad / text entry for exact integer, decimal, or simplified fraction (`a/b`), optionally paired with a structured scratchpad or tag-selection of *relevant* givens.
  - **Grader:**
    ```js
    function gradeNumeric(rawInput, expected) {
      const parsed = parseRationalOrDecimal(rawInput.trim()); // exact BigInt/GCD ratio comparison
      return parsed !== null && ratiosEqual(parsed, expected.ratio);
    }
    ```
  - **Scaffolding Lever:** Standard mode provides Step 1 → Step 2 checkpoints (DOK 2); GATE/Challenge mode strips intermediate prompts and includes 1–2 extraneous numbers in the problem stem (DOK 3).
- **Host Mapping:** **Extend `games/star-market/`** (`Star Market`). `star-market` already features a full numpad dock (`numpadDock`, `decimalKeyBtn`), two-step cargo orders, and bar-model hints. Adding a **GATE Challenge Shift** (unscaffolded MOEMS-style counting, working-backwards, and extraneous-data cargo orders) fits cleanly into the existing loop.
- **Concrete Example (MOEMS Division E style):**
  - *Prompt:* "A space-crate code is a 3-digit number whose digits add up to 4. (The first digit cannot be 0.) The station has 12 crates in Bay B. How many different valid 3-digit codes exist?"
  - *Interaction:* Student ignores the superfluous "12 crates in Bay B", systematically counts `{400; 310, 301, 130, 103; 220, 202; 211, 121, 112}`, and enters `10` on the numpad.

---

### M4. Counterexample & Error Critique ("Find the Flaw")

- **Target Subject(s) & Webb's DOK:** Math / Logic; **DOK 3**.
- **Primary-Source Citation:**
  - Smarter Balanced (SBAC) Math **Claim 3 (Communicating Reasoning)**, Target B (*Construct autonomous chains of reasoning to justify or refute propositions*) and Target D (*Identify the flaw in a flawed argument*) — aligned to CCSS Mathematical Practice **MP 3** (*Construct viable arguments and critique the reasoning of others*).
  - Math Kangaroo Grades 3–6 deductive logic & balance-scale equivalence problems.
- **Deterministic Input & Grading Contract:**
  - **Variant A (Flawed Worked Solution):** Student clicks the *first* flawed step in a 4-step worked solution (`stepId`) AND selects the mathematical reason why it fails (`reasonId`) from 4 options.
    - **Grader:** `selectedStep === key.flawStep && selectedReason === key.reasonId`.
  - **Variant B (Refute a Conjecture by Counterexample):** Prompt presents a false generalization (e.g., *"For any two numbers $a$ and $b$, $a \times b > a + b$"*). Student enters or picks a pair `(a, b)` from a constrained tile bank or numpad.
    - **Grader:** `premisePredicate(a, b) && !conjecturePredicate(a, b)` (e.g., `a = 1, b = 5` gives `5 < 6`, passing regardless of which valid counterexample the student invents!).
- **Host Mapping:** **Extend `games/star-market/`** (broken cargo-bot invoices) and **`games/logic-patterns/`** (malfunctioning function-machine/logic-scale proofs). Both already have step-by-step visual containers and non-twitch pacing.
- **Concrete Example:**
  - *Prompt:* "Cargo-Bot claims: *'If two rectangles have the same perimeter, they always have the same area.'* Enter dimensions `(length, width)` for **two** different rectangles that have **Perimeter = 12** but **different areas** to disprove Cargo-Bot."
  - *Grader:* `2*(l1+w1) === 12 && 2*(l2+w2) === 12 && (l1*w1 !== l2*w2)` (accepts `(1,5)` & `(2,4)`, `(1,5)` & `(3,3)`, `(2,4)` & `(3,3)`).

---

## 2. ELA Mechanics (DOK 3–4)

### E1. Interdependent Evidence-Based Selected Response (EBSR: Claim + Hot-Text Proof)

- **Target Subject(s) & Webb's DOK:** ELA (Reading Literature & Informational Text — CA CCSS RL/RI.3–5.1, .2, .3, .6); **DOK 3**.
- **Primary-Source Citation:**
  - Smarter Balanced (SBAC) ELA Item Specifications & SmarterApp Assessment Item Format (SAAIF): **Evidence-Based Selected Response (`EBSR`)** combined with **Hot Text (`htq`)** — Part A asks for an inference, theme, or author's point of view; Part B requires clicking the exact sentence(s) in the passage that prove Part A.
  - Hess Cognitive Rigor Matrix (CRM) ELA DOK 3: *"Support ideas with details and examples; cite evidence and develop a logical argument for concepts."*
- **Deterministic Input & Grading Contract:**
  - **Input:** `{ partA: choiceIndex, partB: Set<sentenceId> }` (student locks Part A, then highlights 1 or 2 sentences directly in the passage for Part B before submitting both together—no reveal of Part A before Part B is chosen).
  - **Grader (SBAC Interdependent Scoring):**
    ```js
    function gradeEBSR(sub, key) {
      const aOk = sub.partA === key.partA;
      const bOk = setEquals(sub.partB, key.partB);
      if (aOk && bOk) return { score: 2, status: 'full' };
      if (aOk && !bOk) return { score: 1, status: 'partial_claim_only' };
      return { score: 0, status: 'miss' }; // Part B without valid Part A scores 0
    }
    ```
- **Host Mapping:** **Extend `games/story-detective/`** (`Story Detective`). `story-detective` already renders clickable in-passage sentences (`evidenceSentences`) and MCQ items (`mcq`). Coupling them into a single two-part interdependent EBSR step (hiding Part A correctness until Part B is submitted) is a direct, high-impact upgrade to DOK 3.
- **Concrete Example:**
  - *Part A:* "Why did Maya hesitate before opening the brass compass box?" (4 inference choices).
  - *Part B:* "Click the **two sentences** in the Case File that best support your answer in Part A."

---

### E2. Cross-Text Synthesis Matrix (Paired-Passage Matching Table)

- **Target Subject(s) & Webb's DOK:** ELA (Integration of Knowledge & Ideas — CA CCSS RL.4–5.9, RI.3–5.9); **DOK 4** (multi-source synthesis).
- **Primary-Source Citation:**
  - Smarter Balanced (SBAC) ELA **Performance Tasks (PT)** & **Matching Tables (`mi` / Table Interaction)** — students read two paired sources and classify claims, themes, or evidence across a row-by-column matrix.
  - Webb's DOK 4 / Hess CRM ELA DOK 4: *"Synthesize information across multiple sources or texts; articulate a new voice, alternate theme, or new perspective."*
- **Deterministic Input & Grading Contract:**
  - **Input:** `Map<rowId, colId>` (e.g., 4–5 analytical statements mapped to columns `["Text A Only", "Text B Only", "Both Texts", "Neither Text"]`).
  - **Grader:** Exact matrix match for full mastery, or polytomous credit (`correctRows / totalRows >= 0.75`) for partial stars, with per-row explanation on review.
- **Host Mapping:** **Extend `games/story-detective/`** via a **Paired Case File** tab (`[File A] [File B]` toggle above the reading pane) + compact 4-row radio matrix below. Fits cleanly without a new game loop.
- **Concrete Example:**
  - *Texts:* File A (1850s newspaper notice celebrating a new canal) + File B (a farmer's letter describing flooded fields near the same canal).
  - *Matrix Rows:* (1) "Mentions faster shipping of grain" → `Both`; (2) "Argues the project harmed local crops" → `File B Only`; (3) "Uses persuasive exaggeration to attract investors" → `File A Only`; (4) "Claims the canal was built in winter" → `Neither`.

---

### E3. Interactive Revision & Discourse Ordering (Hot-Text Reorder / Proofread)

- **Target Subject(s) & Webb's DOK:** ELA (Writing, Language, Grammar & Cohesion — CA CCSS W.3–5.1–.5, L.3–5.1–.3); **DOK 3**.
- **Primary-Source Citation:**
  - Smarter Balanced (SBAC) ELA **Claim 2 (Writing — Revise & Edit)**, **Hot Text (`Select Text` & `Reorder Text`)** item specifications.
- **Deterministic Input & Grading Contract:**
  - **Variant A (Targeted Revision):** Paragraph displays 6–8 clickable underlined spans. Student clicks the span that weakens cohesion, shifts tense/POV, or introduces a vague pronoun (`spanId`), then picks the best revision (`replacementId`).
    - **Grader:** `spanId === key.targetSpanId && replacementId === key.bestReplacementId`.
  - **Variant B (Discourse Ordering):** Student arranges 4–5 scrambled sentences (using keyboard arrows or click-to-swap, Chromebook-friendly without requiring mouse drag) into a logical paragraph (Topic Claim → Evidence → Counter-transition → Conclusion).
    - **Grader:** `key.validOrders.some(order => arrayEquals(studentOrder, order))` (supporting multiple valid orderings when two middle evidence sentences are interchangeable).
- **Host Mapping:** **New Game Loop** (*Grammar & Editing Studio*, already flagged in FEN-62's "Not yet specified" list) is the cleanest home because neither `dino-game` (typing fluency) nor `plane-game` (spelling shooter) supports paragraph-level revision. A lightweight Variant A could also run as a bonus station inside `word-quest`.
- **Concrete Example:**
  - *Prompt:* "A student wrote a paragraph arguing for longer recess. Click the **one sentence that breaks the argument's focus**, then choose the **best transition sentence** to replace it."

---

## 3. Science Mechanics (DOK 3–4)

### S1. Structured Claim–Evidence–Reasoning (CER) Builder

- **Target Subject(s) & Webb's DOK:** Science (CA NGSS SEP 7 *Engaging in Argument from Evidence*, SEP 6 *Constructing Explanations*); **DOK 3–4**.
- **Primary-Source Citation:**
  - McNeill, K. L., & Krajcik, J. (2011), *Supporting Grade 5–8 Students in Constructing Explanations in Science: The Claim, Evidence, and Reasoning Framework for Talk and Writing* (Pearson / NSTA).
  - California Department of Education (CDE), **CAST Grade 5 Practice Test Scoring Guides & Item Specifications** — uses two-part items and structured drop-down/drag-and-drop argument builders to auto-score three-dimensional NGSS reasoning.
- **Deterministic Input & Grading Contract:**
  - **Input:** `{ claimId: string, evidenceIds: Set<string>, reasoningId: string }` selected from three distinct banks while inspecting a phenomenon card + data table/graph.
  - **Anti-Guessing Design:** Include **true-but-irrelevant** data points in the Evidence bank (data that actually appears in the table, so students cannot match by fact-checking alone—they must verify *relevance* to the Claim).
  - **Grader:**
    ```js
    function gradeCER(sub, key) {
      const c = sub.claimId === key.claimId;
      const e = setEquals(sub.evidenceIds, key.evidenceIds);
      const r = sub.reasoningId === key.reasoningId;
      return {
        pass: c && e && r,
        score: (c ? 1 : 0) + (c && e ? 1 : 0) + (c && e && r ? 1 : 0), // 0..3 interdependent
        feedbackKey: !c ? 'claim_err' : !e ? 'evidence_err' : !r ? 'reasoning_err' : 'ok'
      };
    }
    ```
- **Host Mapping:** **Extend `games/science-explorer/`** (`Science Explorer`) as a dedicated **Investigation / CER Mission** mode, OR fold into a **New Game Loop** (*Science Data & CER Lab*) paired with S2.
- **Concrete Example (NGSS 5-PS1-2 Conservation of Matter):**
  - *Stimulus:* Data table showing closed jar with baking soda + vinegar (`Before: 142 g`, `After fizzing: 142 g`) vs. open jar (`Before: 142 g`, `After: 139 g`).
  - *Slots:* **Claim** ("Gas produced during the reaction has mass"), **Evidence** (select *both* closed-jar `142 g -> 142 g` AND open-jar `142 g -> 139 g`; ignore distractor "Vinegar was clear"), **Reasoning** ("Matter is conserved in a closed system, so mass only drops when gas escapes into the air").

---

### S2. Fair-Test Experiment Designer & Data-Table Predictor

- **Target Subject(s) & Webb's DOK:** Science (CA NGSS SEP 3 *Planning and Carrying Out Investigations*, SEP 4 *Analyzing and Interpreting Data*); **DOK 3–4**.
- **Primary-Source Citation:**
  - CDE **CAST Performance Tasks** (phenomenon-driven multi-part investigations where students configure variables, inspect generated trial tables/graphs, and draw conclusions).
  - NGSS Evidence Statements (Grades 3–5): *"Make observations and/or measurements to produce data to serve as the basis for evidence for an explanation of a phenomenon or test a design solution (controlling variables)."*
- **Deterministic Input & Grading Contract:**
  - **Phase 1 (Fair-Test Setup):** Student configures `Trial A` and `Trial B` across 3–4 variable dials (e.g., `{light, water, soilType, temp}`) to test a target hypothesis (e.g., *"Does soil type affect bean sprout height?"*).
    - **Grader (Fair-Test Predicate):**
      ```js
      function isFairTest(trialA, trialB, targetVar, controlVars) {
        const targetDiffers = trialA[targetVar] !== trialB[targetVar];
        const controlsEqual = controlVars.every(v => trialA[v] === trialB[v]);
        return { pass: targetDiffers && controlsEqual, brokenControls: controlVars.filter(v => trialA[v] !== trialB[v]) };
      }
      ```
  - **Phase 2 (Deterministic Simulation + Prediction):** Once a fair test runs, a pure JS formula renders the resulting bar chart/data table; student then predicts an untested intermediate value (interpolation within tolerance `|input - expected| <= tol`) or selects the valid trend conclusion.
- **Host Mapping:** **New Game Loop** (*Science Data & CER Lab*). `science-explorer` is currently a single-question-per-stop rover quiz with static SVG diagrams and cannot naturally host multi-trial variable configuration + simulated data generation.
- **Concrete Example (NGSS 4-PS3-1 Energy & Speed):**
  - *Task:* Test whether **ramp height** changes how far a rolling marble pushes a paper cup. Student sets Trial A (`Height: 10 cm, Marble: 20 g, Surface: Wood`) and Trial B (`Height: 20 cm, Marble: 20 g, Surface: Wood`). If student changes both Height and Marble mass, grader rejects with specific feedback ("Unfair test: you changed both ramp height and marble mass").

---

### S3. Interactive System-Perturbation & Causal Model Builder

- **Target Subject(s) & Webb's DOK:** Science (CA NGSS SEP 2 *Developing and Using Models*, CCC *Systems and System Models* / *Cause and Effect*); **DOK 3**.
- **Primary-Source Citation:**
  - CDE **CAST Item Specifications** — Technology-Enhanced drag-and-drop food webs, energy-transfer flowcharts, and circuit models.
  - Hess Cognitive Rigor Matrix Science DOK 3: *"Use concepts to solve non-routine problems; explain phenomena in terms of concepts; predict system-level effects."*
- **Deterministic Input & Grading Contract:**
  - **Variant A (Cascading Perturbation Matrix):** Given an SVG ecosystem food web or water cycle, an event occurs ("A drought cuts pond algae in half"). Student sets a 3-state toggle (`↑ Increase | — No Change | ↓ Decrease`) on 3–4 downstream nodes.
    - **Grader:** Exact state-vector match `nodes.every(n => studentDelta[n] === key.delta[n])`.
  - **Variant B (Circuit / Energy-Flow Wiring):** Student clicks switches/wires on an SVG circuit to make Bulb A light while Bulb B stays off (parallel vs. series logic).
    - **Grader:** Pure JS graph reachability (`isClosedLoop(battery+, bulbA, battery-) && !isClosedLoop(battery+, bulbB, battery-)`).
- **Host Mapping:** **Extend `games/science-explorer/`** (`Science Explorer`). `science-explorer` already ships custom SVG diagrams for Food Chains, Water Cycle, Matter, and Circuits—making those diagram nodes interactive upgrades existing assets to DOK 3 with minimal overhead.
- **Concrete Example (NGSS 5-LS2-1 Ecosystems):**
  - *Prompt:* "In this kelp-forest web (`Kelp → Sea Urchins → Sea Otters`), a disease removes most **Sea Otters**. Set the expected population change (`↑ / ↓ / —`) for **Sea Urchins** and **Kelp**, then pick the energy-flow explanation."

---

## 4. Social Studies & Historical Thinking Mechanics (DOK 3–4)

### H1. Primary-Source Sourcing & Reliability Audit

- **Target Subject(s) & Webb's DOK:** Social Studies / History (CA HSS Framework 2016 *Research, Evidence, and Point of View*); **DOK 3**.
- **Primary-Source Citation:**
  - **Library of Congress (LOC)**, *Primary Source Analysis Tool* (*Observe – Reflect – Question*).
  - **Digital Inquiry Group (DIG, formerly Stanford History Education Group / SHEG)**, *History Assessments of Thinking (HATs)* & *Reading Like a Historian* — operationalizes **Sourcing** (interrogating author, date, audience, and bias *before* trusting a claim) and **Contextualization** in short, structured assessment items.
  - **California Department of Education (2016)**, *History–Social Science Framework for California Public Schools*, K–5 Historical and Social Sciences Analysis Skills.
- **Deterministic Input & Grading Contract:**
  - **Input:** Student inspects a short public-domain primary-source card displaying structured metadata (`Author`, `Date`, `Document Type`, `Audience`) + a 2–4 sentence excerpt, then submits an interdependent pair:
    1. **Verdict:** `More Reliable / Less Reliable` (or `Source A vs. Source B`) for a specific historical inquiry question.
    2. **Sourcing Cue (Hot-Text on Metadata/Excerpt):** Click the exact metadata chip or sentence that justifies the verdict (e.g., `Date: Written 35 years after the event` or `Audience: Pamphlet selling land to settlers`).
  - **Grader:** `sub.verdict === key.verdict && setEquals(sub.cueIds, key.cueIds)` (interdependent tuple).
- **Host Mapping:**
  - **Do NOT put in `games/castle-siege/`** — `castle-siege` uses 30-second speed waves to summon knights, which structurally rewards snap recall and punishes reflective source interrogation.
  - **Extend `games/story-detective/`** with an **HSS Historical Case Files** track (reusing the exact passage + clickable Hot-Text UI + metadata header card), OR build a dedicated **New Game Loop** (*Historical Inquiry Lab*) if combining H1 + H2.
- **Concrete Example (CA HSS 4.3 California Gold Rush):**
  - *Inquiry Question:* "What were daily living conditions really like in an 1849 mining camp?"
  - *Sources:* **Doc A** — 1849 private letter from a miner in Coloma to his sister; **Doc B** — 1850 East Coast shipping-company poster advertising steamship tickets to California.
  - *Interaction:* Student selects `Doc A is more reliable` AND clicks the `Audience: Ticket advertisement` metadata chip on Doc B as the bias cue.

---

### H2. Multi-Source Corroboration & Causal Timeline Sequencer

- **Target Subject(s) & Webb's DOK:** Social Studies / History & Geography (CA HSS Framework 2016 *Chronological and Spatial Thinking* & *Historical Interpretation*); **DOK 3–4**.
- **Primary-Source Citation:**
  - **Digital Inquiry Group (DIG / SHEG)**, *Corroboration* & *Contextualization* HATs (comparing multiple perspectives to detect agreement, contradiction, and historical causation).
  - **California HSS Framework (2016)**, Grades 3–5 Analysis Skills: placing key events in chronological order, distinguishing cause from coincidence, and connecting physical geography to human migration/settlement.
- **Deterministic Input & Grading Contract:**
  - **Variant A (Corroboration Matrix — DOK 4):** Two short opposing primary-source excerpts (e.g., Grade 5 Patriot vs. Loyalist pamphlet; Grade 4 Indigenous vs. Mission-era account). Student completes a 4-row matrix (`Both Agree | Sources Disagree | Only Source A | Only Source B`).
    - **Grader:** `matrixMatch(studentGrid, keyGrid)`.
  - **Variant B (Causal Timeline / Spatial-Route Sequencer — DOK 3):** Student orders 4–5 undated event cards (using contextual text clues rather than memorized years) into a timeline AND links 1–2 `Cause → Effect` pairs.
    - **Grader:** Directed Acyclic Graph (DAG) partial-order check (`edges.every(([a, b]) => pos[a] < pos[b])`) so concurrent events don't cause false negatives.
- **Host Mapping:**
  - **Variant A (Corroboration Matrix):** **Extend `games/story-detective/`** (shares exact Paired-Passage Matrix UI with **E2**!).
  - **Variant B (Spatial-Historical Sequencing):** **Extend `games/us-states/`** (`US 50 States & Capitals`) with a Grade 5 Historical Routes / Statehood & Westward Expansion layer on the existing SVG map, or pair with H1 in a **Historical Inquiry Lab**.
- **Concrete Example (CA HSS 5.5 American Revolution):**
  - *Task:* Compare two 1770 eyewitness accounts of the Boston Massacre (a colonial broadside vs. a British officer's testimony). Classify 4 statements (`Shots were fired in the street` → `Both Agree`; `Crowd attacked first` → `Sources Disagree`; `Names the snowballs/clubs` → `Only Source B`; `Calls it a planned slaughter` → `Only Source A`).

---

## 5. Cross-Game Architecture & `PLAT-1` Design Rules

### 1. Shared Deterministic Grading Core (`shared/dok-graders.js` candidate)
All 12 mechanics above compile down to **six tiny, pure, zero-dependency JS functions** (< 150 LOC total, 100% `file://` safe, unit-testable in `scripts/check-all.js`):
1. `gradeExactNormalized(input, expected)` — exact integer, decimal, or reduced rational equivalence (`M3`).
2. `gradeSetEquals(selectedSet, expectedSet)` — multi-select & evidence-set matching (`E1`, `S1`, `H1`).
3. `gradeInterdependent(parts, rubric)` — gated multi-part scoring where Part B earns credit only when Part A holds (`E1`, `M4`, `S1`, `H1`).
4. `gradeMatrix(rowMap, keyMap, minRatio)` — dichotomous or polytomous table matching (`E2`, `S3`, `H2`).
5. `gradePartialOrder(sequence, dagEdges)` — chronological/discourse ordering tolerant of interchangeable concurrent steps (`E3`, `H2`).
6. `gradeConstraintPredicate(state, predicates)` — open-ended multi-solution verification for grids, counterexamples, circuits, and fair-test trials (`M2`, `M4`, `S2`, `S3`).

### 2. Pacing & Game-Loop Compatibility Audit (12 Shipped Games)
- **Strong DOK 3–4 Hosts (7 games):**
  - `logic-patterns` → **M1** (3×3 Multi-Rule Raven's), **M4** (Rule/Scale Critique)
  - `story-detective` → **E1** (Interdependent EBSR), **E2** (Paired-Text Matrix), **H1/H2** (Historical Case Files & Corroboration Matrix)
  - `star-market` → **M3** (Unscaffolded MOEMS/Claim 4 Orders), **M4** (Cargo-Bot Error Critique)
  - `life-math` → **M2** (Multi-Constraint Area/Perimeter Grid)
  - `fraction-dash` → **M2** (Multi-Constraint Fraction Composition)
  - `science-explorer` → **S1** (Structured CER), **S3** (Interactive Perturbation/Circuit Models)
  - `us-states` → **H2** (Spatial-Historical Sequencing / Geography-Causation Layer)
- **Structurally Misaligned for DOK 3–4 (3 speed/fluency games — keep at DOK 1–2):**
  - `plane-game` (real-time typing/spelling shooter)
  - `astro-math` (falling-meteor arithmetic fluency)
  - `castle-siege` (30s-wave trivia defense — *do not* place DOK 3–4 historical sourcing under a 30s twitch timer)
  - *(plus `dino-game`, which is sentence-typing fluency; keep focused on WPM/accuracy)*
  - *(plus `word-quest`, which is 4-choice vocab/grammar; can optionally add DOK 2–3 word-nuance/revision stations, but full paragraph revision fits a dedicated studio)*
- **Justified New Game Loops (up to 3, prioritized by curriculum gap):**
  1. **Science Data & CER Lab** (`S2` + `S1`): Multi-trial fair-test variable configurator + deterministic data-table/chart simulator + CER builder.
  2. **Geometry, Volume & Coordinate Studio** (`M2`): 1st-quadrant coordinate plane, 3D unit-cube volume builder, and polygon/net spatial reasoning (covers missing CA CCSS 4.G / 5.G / 5.MD.C domains).
  3. **Grammar & Editing Studio** (`E3`): Paragraph-level Hot-Text proofreading, precision revision, and discourse ordering.
  *(Note: Historical Inquiry `H1`/`H2` can launch immediately inside `story-detective` as an HSS Case File pack before deciding whether a 4th standalone game is warranted.)*

### 3. Anti-Patterns to Enforce in Specs & Reviews
- **No Speed Timers on DOK 3–4:** Timed countdowns force heuristic guessing and collapse DOK 3–4 into DOK 1 pattern-matching. DOK 3–4 modes must default to untimed (`Chill`) with optional generous mastery timers.
- **No Answer-Spoiling Hints (`PLAT-8`):** Never display the exact rule string, equation, or target sentence on a hint click; hints must direct *attention* (e.g., highlight a row, list the control variables to compare).
- **No Isolated 4-Choice MCQ Disguised as DOK 3:** A single 4-choice question with a hard word problem still has a 25% blind-guess rate. True offline DOK 3–4 requires either numeric/manipulative construction (`M2`/`M3`/`S2`), 6–8 choice visual foils (`M1`), or interdependent multi-part/matrix contracts (`E1`/`E2`/`S1`/`H1`/`H2`).

---

## Primary Sources Cited

1. **Webb, N. L. (1997, 2002)** & **Hess, K. K. (2009, 2013)** — *Cognitive Rigor Matrix (CRM) & Webb's Depth of Knowledge (DOK) Levels 3–4 Definitions* (CCSSO / Center for Assessment).
2. **Smarter Balanced Assessment Consortium (SBAC)** — *Content & Item Specifications (Mathematics Claims 2, 3, 4; ELA Claims 1, 2)* and *SmarterApp Assessment Item Format (SAAIF)* (`EBSR`, `htq` Hot Text, `gi` Grid Item, `mi` Matching Tables, `ms` Multi-Select, `eq` Equation).
3. **California Department of Education (CDE)** — *California Science Test (CAST) Item Specifications & Grade 5 Practice Test Scoring Guides* (Three-Dimensional NGSS Performance Tasks & TEIs).
4. **McNeill, K. L., & Krajcik, J. (2011)** — *Claim–Evidence–Reasoning (CER) Framework* aligned to NGSS SEP 6 & SEP 7.
5. **MOEMS (Mathematical Olympiads for Elementary and Middle Schools)** — *Division E (Grades 4–6) Contest Format & Non-Routine Problem Taxonomy*; **Math Kangaroo USA** — *Levels 3–6 (3-, 4-, 5-point visual/logical problem formats)*.
6. **Library of Congress (LOC)** — *Primary Source Analysis Tool (Observe–Reflect–Question)*; **Digital Inquiry Group (DIG, formerly Stanford History Education Group / SHEG)** — *History Assessments of Thinking (HATs): Sourcing, Corroboration, Contextualization*; **CDE (2016)** — *History–Social Science Framework for California Public Schools (Grades 3–5 Analysis Skills)*.
7. **Raven, J. C. (1938)** & **Carpenter, P. A., Just, M. A., & Shell, P. (1990)** — *"What One Intelligence Test Measures: A Theoretical Account of the Processing in the Raven Progressive Matrices Test,"* *Psychological Review*, 97(4), 404–431.
