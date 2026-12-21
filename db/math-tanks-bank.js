(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    function normalizeGrade(grade) {
        const n = Number(grade);
        return (n === 3 || n === 4 || n === 5) ? n : 3;
    }

    function createRng(seedOrRng) {
        if (typeof seedOrRng === 'function') return seedOrRng;
        if (seedOrRng === undefined || seedOrRng === null) return () => Math.random();
        let a = (Number(seedOrRng) >>> 0) || 1;
        return function mulberry32() {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function randInt(rng, min, max) {
        return min + Math.floor(rng() * (max - min + 1));
    }

    function pick(rng, arr) {
        return arr[Math.floor(rng() * arr.length)];
    }

    function shuffle(rng, arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function isPrime(n) {
        if (n < 2) return false;
        for (let i = 2; i * i <= n; i++) {
            if (n % i === 0) return false;
        }
        return true;
    }

    function pickDistinctNumericDistractors(rng, answerNum, offsets, predicate, explainFn) {
        const used = new Set([String(answerNum)]);
        const out = [];
        const pool = shuffle(rng, offsets);
        for (let i = 0; i < pool.length && out.length < 3; i++) {
            const val = answerNum + pool[i];
            const str = String(val);
            if (val > 0 && str.length <= 4 && !used.has(str) && !predicate({ label: str })) {
                used.add(str);
                out.push({ label: str, glyph: null, correct: false, explain: explainFn(val) });
            }
        }
        let step = 1;
        while (out.length < 3) {
            const val = answerNum + step;
            const str = String(val);
            if (val > 0 && str.length <= 4 && !used.has(str) && !predicate({ label: str })) {
                used.add(str);
                out.push({ label: str, glyph: null, correct: false, explain: explainFn(val) });
            }
            step++;
        }
        return out;
    }

    function buildWaveObject(cfg, rng) {
        return {
            key: `mt:${cfg.grade}:${cfg.generator}:${cfg.seed}`,
            grade: cfg.grade,
            topic: cfg.topic,
            standard: cfg.standard,
            skillId: cfg.skillId,
            source: 'arcade-original',
            waveType: cfg.waveType,
            prompt: cfg.prompt,
            speechText: cfg.speechText,
            targetsNeeded: cfg.waveType === 'hunt' ? 1 : 2,
            tanks: shuffle(rng, cfg.tanks),
            reconstructMeta: {
                grade: cfg.grade,
                generator: cfg.generator,
                seed: cfg.seed
            },
            predicate: cfg.predicate
        };
    }

    // -------------------------------------------------------------------------
    // Grade 3 Generators (3.OA.4, 3.OA.5, 3.OA.9, 3.G.1)
    // -------------------------------------------------------------------------

    function genG3UnknownFactor(rng, seed) {
        const a = randInt(rng, 2, 9);
        const b = randInt(rng, 2, 9);
        const prod = a * b;
        const leftBlank = rng() < 0.5;
        const prompt = leftBlank ? `SOLVE: ? × ${b} = ${prod}` : `SOLVE: ${a} × ? = ${prod}`;
        const ans = leftBlank ? a : b;
        const other = leftBlank ? b : a;
        const predicate = (t) => Number(t.label) * other === prod;
        const distractors = pickDistinctNumericDistractors(
            rng,
            ans,
            [-3, -2, -1, 1, 2, 3, 4, -4],
            predicate,
            (v) => `${v} × ${other} = ${v * other}, not ${prod}.`
        );
        return buildWaveObject({
            grade: 3,
            generator: 'g3_unknown_factor',
            seed,
            topic: 'number',
            standard: '3.OA.4',
            skillId: 'math_multiplication',
            waveType: 'hunt',
            prompt,
            speechText: leftBlank ? `What times ${b} equals ${prod}?` : `${a} times what equals ${prod}?`,
            predicate,
            tanks: [
                { label: String(ans), glyph: null, correct: true, explain: `${ans} × ${other} = ${prod}.` },
                ...distractors
            ]
        }, rng);
    }

    function genG3MultProps(rng, seed) {
        const useDist = rng() < 0.45;
        if (!useDist) {
            const a = randInt(rng, 3, 9);
            let b = randInt(rng, 2, 9);
            if (b === a) b = (a % 9) + 1;
            const predicate = (t) => Number(t.label) === a;
            const distractors = pickDistinctNumericDistractors(
                rng,
                a,
                [b - a, -2, -1, 1, 2, 3],
                predicate,
                (v) => `${a} × ${b} equals ${b} × ${a}, not ${b} × ${v}.`
            );
            return buildWaveObject({
                grade: 3,
                generator: 'g3_mult_props',
                seed,
                topic: 'number',
                standard: '3.OA.5',
                skillId: 'math_multiplication',
                waveType: 'hunt',
                prompt: `FILL ?: ${a} × ${b} = ${b} × ?`,
                speechText: `${a} times ${b} equals ${b} times what?`,
                predicate,
                tanks: [
                    { label: String(a), glyph: null, correct: true, explain: `Commutative property: ${a} × ${b} = ${b} × ${a}.` },
                    ...distractors
                ]
            }, rng);
        }

        const f = randInt(rng, 2, 6);
        const p1 = randInt(rng, 2, 5);
        const p2 = randInt(rng, 2, 5);
        const sum = p1 + p2;
        const predicate = (t) => Number(t.label) === p2;
        const distractors = pickDistinctNumericDistractors(
            rng,
            p2,
            [-1, 1, 2, 3, sum - p2, f - p2],
            predicate,
            (v) => `${sum} splits into ${p1} + ${p2}, so the missing part is ${p2}, not ${v}.`
        );
        return buildWaveObject({
            grade: 3,
            generator: 'g3_mult_props',
            seed,
            topic: 'number',
            standard: '3.OA.5',
            skillId: 'math_multiplication',
            waveType: 'hunt',
            prompt: `${f} × ${sum} = ${f}×${p1} + ${f}×?`,
            speechText: `${f} times ${sum} equals ${f} times ${p1} plus ${f} times what?`,
            predicate,
            tanks: [
                { label: String(p2), glyph: null, correct: true, explain: `Distributive property: ${f} × (${p1} + ${p2}) = ${f}×${p1} + ${f}×${p2}.` },
                ...distractors
            ]
        }, rng);
    }

    function genG3Patterns(rng, seed) {
        const mode = pick(rng, ['even', 'odd', 'mult5', 'mult10']);
        if (mode === 'even' || mode === 'odd') {
            const wantEven = mode === 'even';
            const predicate = (t) => (Number(t.label) % 2 === 0) === wantEven;
            const poolGood = [];
            const poolBad = [];
            for (let n = 10; n <= 49; n++) {
                if ((n % 2 === 0) === wantEven) poolGood.push(n);
                else poolBad.push(n);
            }
            const g = shuffle(rng, poolGood).slice(0, 2);
            const b = shuffle(rng, poolBad).slice(0, 2);
            return buildWaveObject({
                grade: 3,
                generator: 'g3_patterns',
                seed,
                topic: 'number',
                standard: '3.OA.9',
                skillId: 'math_logic_patterns',
                waveType: 'sweep',
                prompt: wantEven ? 'SHOOT: EVEN NUMBERS' : 'SHOOT: ODD NUMBERS',
                speechText: wantEven ? 'Shoot all even numbers.' : 'Shoot all odd numbers.',
                predicate,
                tanks: [
                    ...g.map((n) => ({ label: String(n), glyph: null, correct: true, explain: `${n} is ${wantEven ? 'even' : 'odd'}.` })),
                    ...b.map((n) => ({ label: String(n), glyph: null, correct: false, explain: `${n} is ${wantEven ? 'odd, not even' : 'even, not odd'}.` }))
                ]
            }, rng);
        }

        const step = mode === 'mult5' ? 5 : 10;
        const predicate = (t) => Number(t.label) % step === 0;
        const goodPool = step === 5 ? [15, 20, 25, 30, 35, 40, 45, 55, 65] : [20, 30, 40, 50, 60, 70, 80, 90];
        const badPool = step === 5 ? [12, 18, 23, 27, 34, 41, 48, 52] : [15, 25, 35, 42, 55, 63, 75, 84];
        const g = shuffle(rng, goodPool).slice(0, 2);
        const b = shuffle(rng, badPool).slice(0, 2);
        return buildWaveObject({
            grade: 3,
            generator: 'g3_patterns',
            seed,
            topic: 'number',
            standard: '3.OA.9',
            skillId: 'math_logic_patterns',
            waveType: 'sweep',
            prompt: `SHOOT: MULTIPLES OF ${step}`,
            speechText: `Shoot all multiples of ${step}.`,
            predicate,
            tanks: [
                ...g.map((n) => ({ label: String(n), glyph: null, correct: true, explain: `${n} is a multiple of ${step}.` })),
                ...b.map((n) => ({ label: String(n), glyph: null, correct: false, explain: `${n} is not a multiple of ${step}.` }))
            ]
        }, rng);
    }

    function genG3Polygons(rng, seed) {
        const quads = [
            { glyph: 'square', name: 'Square', sides: 4 },
            { glyph: 'rectangle', name: 'Rectangle', sides: 4 },
            { glyph: 'trapezoid', name: 'Trapezoid', sides: 4 },
            { glyph: 'rhombus', name: 'Rhombus', sides: 4 }
        ];
        const nonQuads = [
            { glyph: 'triangle', name: 'Triangle', sides: 3 },
            { glyph: 'pentagon', name: 'Pentagon', sides: 5 },
            { glyph: 'hexagon', name: 'Hexagon', sides: 6 }
        ];
        const quadGlyphs = new Set(quads.map((q) => q.glyph));
        const predicate = (t) => quadGlyphs.has(t.glyph);
        const g = shuffle(rng, quads).slice(0, 2);
        const b = shuffle(rng, nonQuads).slice(0, 2);
        return buildWaveObject({
            grade: 3,
            generator: 'g3_polygons',
            seed,
            topic: 'geometry',
            standard: '3.G.1',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: 'SHOOT: QUADRILATERALS (4 SIDES)',
            speechText: 'Shoot all quadrilaterals, shapes with 4 sides.',
            predicate,
            tanks: [
                ...g.map((s) => ({ label: '', glyph: s.glyph, correct: true, explain: `${s.name} has 4 sides, so it is a quadrilateral.` })),
                ...b.map((s) => ({ label: '', glyph: s.glyph, correct: false, explain: `${s.name} has ${s.sides} sides, not 4.` }))
            ]
        }, rng);
    }

    // -------------------------------------------------------------------------
    // Grade 4 Generators (4.OA.4, 4.OA.1, 4.MD.5, 4.G.1, 4.G.2, 4.G.3)
    // -------------------------------------------------------------------------

    function genG4Factors(rng, seed) {
        const targets = [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 48];
        const n = pick(rng, targets);
        const factors = [];
        const nonFactors = [];
        for (let d = 2; d < n && d <= 24; d++) {
            if (n % d === 0) factors.push(d);
            else nonFactors.push(d);
        }
        const predicate = (t) => {
            const v = Number(t.label);
            return v > 0 && n % v === 0;
        };
        const g = shuffle(rng, factors).slice(0, 2);
        const b = shuffle(rng, nonFactors).slice(0, 2);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_factors',
            seed,
            topic: 'number',
            standard: '4.OA.4',
            skillId: 'math_multiplication',
            waveType: 'sweep',
            prompt: `SHOOT: FACTORS OF ${n}`,
            speechText: `Shoot all factors of ${n}.`,
            predicate,
            tanks: [
                ...g.map((v) => ({ label: String(v), glyph: null, correct: true, explain: `${v} divides ${n} evenly (${v} × ${n / v} = ${n}).` })),
                ...b.map((v) => ({ label: String(v), glyph: null, correct: false, explain: `${v} does not divide ${n} evenly.` }))
            ]
        }, rng);
    }

    function genG4Primes(rng, seed) {
        const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37];
        const composites = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25, 27, 28];
        const predicate = (t) => isPrime(Number(t.label));
        const g = shuffle(rng, primes).slice(0, 2);
        const b = shuffle(rng, composites).slice(0, 2);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_primes',
            seed,
            topic: 'number',
            standard: '4.OA.4',
            skillId: 'math_multiplication',
            waveType: 'sweep',
            prompt: 'SHOOT: PRIME NUMBERS',
            speechText: 'Shoot all prime numbers.',
            predicate,
            tanks: [
                ...g.map((v) => ({ label: String(v), glyph: null, correct: true, explain: `${v} is prime (only factors are 1 and ${v}).` })),
                ...b.map((v) => ({ label: String(v), glyph: null, correct: false, explain: `${v} is composite (has more than 2 factors).` }))
            ]
        }, rng);
    }

    function genG4Comparison(rng, seed) {
        const mult = randInt(rng, 3, 9);
        const base = randInt(rng, 3, 12);
        const total = mult * base;
        const askTotal = rng() < 0.5;
        const ans = askTotal ? total : base;
        const predicate = (t) => Number(t.label) === ans;
        const prompt = askTotal ? `${mult} TIMES AS MANY AS ${base}` : `${total} IS ${mult} TIMES ?`;
        const distractors = pickDistinctNumericDistractors(
            rng,
            ans,
            askTotal ? [-mult, mult, -base, base, mult + base - ans] : [-2, -1, 1, 2, 3],
            predicate,
            (v) => askTotal ? `${mult} × ${base} = ${total}, not ${v}.` : `${mult} × ${v} = ${mult * v}, not ${total}.`
        );
        return buildWaveObject({
            grade: 4,
            generator: 'g4_comparison',
            seed,
            topic: 'number',
            standard: '4.OA.1',
            skillId: 'math_multiplication',
            waveType: 'hunt',
            prompt,
            speechText: askTotal ? `What is ${mult} times as many as ${base}?` : `${total} is ${mult} times what number?`,
            predicate,
            tanks: [
                { label: String(ans), glyph: null, correct: true, explain: `${mult} × ${base} = ${total}.` },
                ...distractors
            ]
        }, rng);
    }

    function genG4Angles(rng, seed) {
        const kinds = [
            {
                key: 'acute',
                prompt: 'SHOOT: ACUTE ANGLES (<90°)',
                speech: 'Shoot all acute angles, less than 90 degrees.',
                good: [
                    { glyph: 'acute_angle', explain: 'Acute angle opens less than 90°.' },
                    { glyph: 'acute_angle_wide', explain: 'Acute angle is narrower than a right corner.' }
                ],
                bad: [
                    { glyph: 'right_angle', explain: 'Right angle is 90°, not acute.' },
                    { glyph: 'obtuse_angle', explain: 'Obtuse angle is greater than 90°.' }
                ]
            },
            {
                key: 'right',
                prompt: 'SHOOT: RIGHT ANGLES (90°)',
                speech: 'Shoot all right angles, 90 degrees.',
                good: [
                    { glyph: 'right_angle', explain: 'Square corner marks a 90° right angle.' },
                    { glyph: 'right_angle_rot', explain: '90° right angle rotated.' }
                ],
                bad: [
                    { glyph: 'acute_angle', explain: 'Acute angle is smaller than 90°.' },
                    { glyph: 'obtuse_angle', explain: 'Obtuse angle is wider than 90°.' }
                ]
            },
            {
                key: 'obtuse',
                prompt: 'SHOOT: OBTUSE ANGLES (>90°)',
                speech: 'Shoot all obtuse angles, greater than 90 degrees.',
                good: [
                    { glyph: 'obtuse_angle', explain: 'Obtuse angle opens wider than 90°.' },
                    { glyph: 'obtuse_angle_wide', explain: 'Wide obtuse angle (>90°).' }
                ],
                bad: [
                    { glyph: 'right_angle', explain: 'Right angle is 90°, not obtuse.' },
                    { glyph: 'acute_angle', explain: 'Acute angle is less than 90°.' }
                ]
            }
        ];
        const chosen = pick(rng, kinds);
        const goodSet = new Set(chosen.good.map((x) => x.glyph));
        const predicate = (t) => goodSet.has(t.glyph);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_angles',
            seed,
            topic: 'geometry',
            standard: '4.MD.5',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: chosen.prompt,
            speechText: chosen.speech,
            predicate,
            tanks: [
                ...chosen.good.map((g) => ({ label: '', glyph: g.glyph, correct: true, explain: g.explain })),
                ...chosen.bad.map((b) => ({ label: '', glyph: b.glyph, correct: false, explain: b.explain }))
            ]
        }, rng);
    }

    function genG4Lines(rng, seed) {
        const wantParallel = rng() < 0.5;
        const parallel = [
            { glyph: 'parallel_lines', explain: 'Parallel lines stay the same distance apart.' },
            { glyph: 'parallel_lines_v', explain: 'Vertical parallel lines never cross.' }
        ];
        const perp = [
            { glyph: 'perp_lines', explain: 'Perpendicular lines meet at a 90° right angle.' },
            { glyph: 'perp_lines_rot', explain: 'Perpendicular lines form a square 90° corner.' }
        ];
        const good = wantParallel ? parallel : perp;
        const bad = wantParallel ? perp : parallel;
        const goodSet = new Set(good.map((x) => x.glyph));
        const predicate = (t) => goodSet.has(t.glyph);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_lines',
            seed,
            topic: 'geometry',
            standard: '4.G.1',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: wantParallel ? 'SHOOT: PARALLEL LINES (//)' : 'SHOOT: PERPENDICULAR LINES (⊥)',
            speechText: wantParallel ? 'Shoot all parallel lines.' : 'Shoot all perpendicular lines.',
            predicate,
            tanks: [
                ...good.map((g) => ({ label: '', glyph: g.glyph, correct: true, explain: g.explain })),
                ...bad.map((b) => ({ label: '', glyph: b.glyph, correct: false, explain: b.explain }))
            ]
        }, rng);
    }

    function genG4Classify2D(rng, seed) {
        const good = [
            { glyph: 'right_triangle', explain: 'Has a 90° right angle, so it is a right triangle.' },
            { glyph: 'right_triangle_flip', explain: 'Has a 90° right angle corner.' }
        ];
        const bad = [
            { glyph: 'acute_triangle', explain: 'All angles are acute (<90°), no right angle.' },
            { glyph: 'obtuse_triangle', explain: 'Has an obtuse angle (>90°), no right angle.' }
        ];
        const goodSet = new Set(good.map((x) => x.glyph));
        const predicate = (t) => goodSet.has(t.glyph);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_classify_2d',
            seed,
            topic: 'geometry',
            standard: '4.G.2',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: 'SHOOT: RIGHT TRIANGLES',
            speechText: 'Shoot all right triangles.',
            predicate,
            tanks: [
                ...good.map((g) => ({ label: '', glyph: g.glyph, correct: true, explain: g.explain })),
                ...bad.map((b) => ({ label: '', glyph: b.glyph, correct: false, explain: b.explain }))
            ]
        }, rng);
    }

    function genG4Symmetry(rng, seed) {
        const symPool = [
            { glyph: 'sym_heart', explain: 'Heart folds cleanly along a vertical line of symmetry.' },
            { glyph: 'sym_butterfly', explain: 'Left and right halves match across a symmetry line.' },
            { glyph: 'sym_isosceles', explain: 'Isosceles triangle has a vertical line of symmetry.' }
        ];
        const asymPool = [
            { glyph: 'asym_scalene', explain: 'Scalene triangle has no line of symmetry.' },
            { glyph: 'asym_flag', explain: 'Flag shape does not fold onto itself evenly.' },
            { glyph: 'asym_parallelogram', explain: 'A slanted parallelogram has no line of symmetry.' }
        ];
        const symSet = new Set(symPool.map((x) => x.glyph));
        const predicate = (t) => symSet.has(t.glyph);
        const g = shuffle(rng, symPool).slice(0, 2);
        const b = shuffle(rng, asymPool).slice(0, 2);
        return buildWaveObject({
            grade: 4,
            generator: 'g4_symmetry',
            seed,
            topic: 'geometry',
            standard: '4.G.3',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: 'SHOOT: LINE SYMMETRY',
            speechText: 'Shoot all shapes that have a line of symmetry.',
            predicate,
            tanks: [
                ...g.map((x) => ({ label: '', glyph: x.glyph, correct: true, explain: x.explain })),
                ...b.map((x) => ({ label: '', glyph: x.glyph, correct: false, explain: x.explain }))
            ]
        }, rng);
    }

    // -------------------------------------------------------------------------
    // Grade 5 Generators (5.OA.2, 5.NBT.2, 5.MD.5, 5.G.3, 5.G.4)
    // -------------------------------------------------------------------------

    function genG5Expressions(rng, seed) {
        const a = randInt(rng, 2, 7);
        const b = randInt(rng, 2, 7);
        const c = randInt(rng, 2, 5);
        const addFirst = rng() < 0.5;
        const ans = addFirst ? (a + b) * c : a * b + c;
        const prompt = addFirst ? `ADD ${a} AND ${b}, THEN × ${c}` : `MULTIPLY ${a} × ${b}, THEN + ${c}`;
        const speechText = addFirst ? `Add ${a} and ${b}, then multiply by ${c}.` : `Multiply ${a} times ${b}, then add ${c}.`;
        const predicate = (t) => Number(t.label) === ans;
        const wrongOrder = addFirst ? a + b * c : a * (b + c);
        const distractors = pickDistinctNumericDistractors(
            rng,
            ans,
            [wrongOrder - ans, -2, 2, -4, 4, 6],
            predicate,
            (v) => v === wrongOrder
                ? `Check order: ${addFirst ? `(${a} + ${b}) × ${c}` : `${a} × ${b} + ${c}`} = ${ans}, not ${v}.`
                : `Compute step-by-step to get ${ans}, not ${v}.`
        );
        return buildWaveObject({
            grade: 5,
            generator: 'g5_expressions',
            seed,
            topic: 'number',
            standard: '5.OA.2',
            skillId: 'math_order_of_ops',
            waveType: 'hunt',
            prompt,
            speechText,
            predicate,
            tanks: [
                { label: String(ans), glyph: null, correct: true, explain: `${addFirst ? `(${a} + ${b}) × ${c}` : `${a} × ${b} + ${c}`} = ${ans}.` },
                ...distractors
            ]
        }, rng);
    }

    function genG5Powers10(rng, seed) {
        const cases = [
            { prompt: '45 × 10² = ?', speech: '45 times 10 squared.', ans: '4500', bad: ['450', '45', '900'] },
            { prompt: '6 × 10³ = ?', speech: '6 times 10 cubed.', ans: '6000', bad: ['600', '60', '180'] },
            { prompt: '700 ÷ 10² = ?', speech: '700 divided by 10 squared.', ans: '7', bad: ['70', '700', '7000'] },
            { prompt: '3.5 × 10 = ?', speech: '3.5 times 10.', ans: '35', bad: ['350', '3.5', '0.35'] },
            { prompt: '0.4 × 10² = ?', speech: '0.4 times 10 squared.', ans: '40', bad: ['4', '400', '0.4'] },
            { prompt: '8.2 × 10² = ?', speech: '8.2 times 10 squared.', ans: '820', bad: ['82', '8200', '8.2'] },
            { prompt: '9000 ÷ 10³ = ?', speech: '9000 divided by 10 cubed.', ans: '9', bad: ['90', '900', '9000'] }
        ];
        const chosen = pick(rng, cases);
        const predicate = (t) => t.label === chosen.ans;
        return buildWaveObject({
            grade: 5,
            generator: 'g5_powers10',
            seed,
            topic: 'number',
            standard: '5.NBT.2',
            skillId: 'math_place_value',
            waveType: 'hunt',
            prompt: chosen.prompt,
            speechText: chosen.speech,
            predicate,
            tanks: [
                { label: chosen.ans, glyph: null, correct: true, explain: `Shifting digits by powers of 10 gives ${chosen.ans}.` },
                ...chosen.bad.map((b) => ({ label: b, glyph: null, correct: false, explain: `Check place-value shifts: answer is ${chosen.ans}, not ${b}.` }))
            ]
        }, rng);
    }

    function genG5Volume(rng, seed) {
        const l = randInt(rng, 2, 6);
        const w = randInt(rng, 2, 5);
        const h = randInt(rng, 2, 5);
        const vol = l * w * h;
        const perimLike = l + w + h;
        const predicate = (t) => Number(t.label) === vol;
        const distractors = pickDistinctNumericDistractors(
            rng,
            vol,
            [perimLike - vol, l * w - vol, -4, 4, 8, -8, 10],
            predicate,
            (v) => `Volume = ${l} × ${w} × ${h} = ${vol}, not ${v}.`
        );
        return buildWaveObject({
            grade: 5,
            generator: 'g5_volume',
            seed,
            topic: 'number',
            standard: '5.MD.5',
            skillId: 'math_area_perimeter',
            waveType: 'hunt',
            prompt: `VOLUME: ${l} × ${w} × ${h} = ?`,
            speechText: `Find the volume of a ${l} by ${w} by ${h} prism.`,
            predicate,
            tanks: [
                { label: String(vol), glyph: null, correct: true, explain: `Volume = ${l} × ${w} × ${h} = ${vol} cubic units.` },
                ...distractors
            ]
        }, rng);
    }

    function genG5HierarchySub(rng, seed) {
        const wantRect = rng() < 0.5;
        if (wantRect) {
            const good = [
                { glyph: 'square_ticks', explain: 'A square has 4 right angles, so it is a rectangle.' },
                { glyph: 'rectangle_ticks', explain: 'A rectangle has 4 right angles.' }
            ];
            const bad = [
                { glyph: 'rhombus_ticks', explain: 'A slanted rhombus does not have 4 right angles.' },
                { glyph: 'trapezoid_ticks', explain: 'A trapezoid does not have 4 right angles.' }
            ];
            const goodSet = new Set(good.map((x) => x.glyph));
            return buildWaveObject({
                grade: 5,
                generator: 'g5_hierarchy_sub',
                seed,
                topic: 'geometry',
                standard: '5.G.3',
                skillId: 'math_geometry',
                waveType: 'sweep',
                prompt: 'SHOOT: ALL RECTANGLES',
                speechText: 'Shoot all shapes that belong to the rectangle family.',
                predicate: (t) => goodSet.has(t.glyph),
                tanks: [
                    ...good.map((g) => ({ label: '', glyph: g.glyph, correct: true, explain: g.explain })),
                    ...bad.map((b) => ({ label: '', glyph: b.glyph, correct: false, explain: b.explain }))
                ]
            }, rng);
        }

        const good = [
            { glyph: 'square_ticks', explain: 'A square has 4 equal sides, so it is a rhombus.' },
            { glyph: 'rhombus_ticks', explain: 'A rhombus has 4 equal sides.' }
        ];
        const bad = [
            { glyph: 'rectangle_ticks', explain: 'This rectangle has unequal adjacent sides.' },
            { glyph: 'trapezoid_ticks', explain: 'A trapezoid does not have 4 equal sides.' }
        ];
        const goodSet = new Set(good.map((x) => x.glyph));
        return buildWaveObject({
            grade: 5,
            generator: 'g5_hierarchy_sub',
            seed,
            topic: 'geometry',
            standard: '5.G.3',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: 'SHOOT: ALL RHOMBUSES',
            speechText: 'Shoot all shapes that have 4 equal sides.',
            predicate: (t) => goodSet.has(t.glyph),
            tanks: [
                ...good.map((g) => ({ label: '', glyph: g.glyph, correct: true, explain: g.explain })),
                ...bad.map((b) => ({ label: '', glyph: b.glyph, correct: false, explain: b.explain }))
            ]
        }, rng);
    }

    function genG5HierarchyClass(rng, seed) {
        const paraPool = [
            { glyph: 'square_ticks', explain: 'A square has 2 pairs of parallel sides.' },
            { glyph: 'rectangle_ticks', explain: 'A rectangle has 2 pairs of parallel sides.' },
            { glyph: 'rhombus_ticks', explain: 'A rhombus has 2 pairs of parallel sides.' },
            { glyph: 'parallelogram_ticks', explain: 'Opposite sides are parallel.' }
        ];
        const nonParaPool = [
            { glyph: 'trapezoid_ticks', explain: 'This trapezoid has only 1 pair of parallel sides.' },
            { glyph: 'kite_glyph', explain: 'A kite does not have opposite parallel sides.' },
            { glyph: 'pentagon', explain: 'A pentagon has 5 sides, not 4.' }
        ];
        const paraSet = new Set(paraPool.map((x) => x.glyph));
        const g = shuffle(rng, paraPool).slice(0, 2);
        const b = shuffle(rng, nonParaPool).slice(0, 2);
        return buildWaveObject({
            grade: 5,
            generator: 'g5_hierarchy_class',
            seed,
            topic: 'geometry',
            standard: '5.G.4',
            skillId: 'math_geometry',
            waveType: 'sweep',
            prompt: 'SHOOT: PARALLELOGRAMS',
            speechText: 'Shoot all parallelograms with 2 pairs of parallel sides.',
            predicate: (t) => paraSet.has(t.glyph),
            tanks: [
                ...g.map((x) => ({ label: '', glyph: x.glyph, correct: true, explain: x.explain })),
                ...b.map((x) => ({ label: '', glyph: x.glyph, correct: false, explain: x.explain }))
            ]
        }, rng);
    }

    const GENERATORS = {
        g3_unknown_factor: { grade: 3, topic: 'number', skillId: 'math_multiplication', fn: genG3UnknownFactor },
        g3_mult_props: { grade: 3, topic: 'number', skillId: 'math_multiplication', fn: genG3MultProps },
        g3_patterns: { grade: 3, topic: 'number', skillId: 'math_logic_patterns', fn: genG3Patterns },
        g3_polygons: { grade: 3, topic: 'geometry', skillId: 'math_geometry', fn: genG3Polygons },

        g4_factors: { grade: 4, topic: 'number', skillId: 'math_multiplication', fn: genG4Factors },
        g4_primes: { grade: 4, topic: 'number', skillId: 'math_multiplication', fn: genG4Primes },
        g4_comparison: { grade: 4, topic: 'number', skillId: 'math_multiplication', fn: genG4Comparison },
        g4_angles: { grade: 4, topic: 'geometry', skillId: 'math_geometry', fn: genG4Angles },
        g4_lines: { grade: 4, topic: 'geometry', skillId: 'math_geometry', fn: genG4Lines },
        g4_classify_2d: { grade: 4, topic: 'geometry', skillId: 'math_geometry', fn: genG4Classify2D },
        g4_symmetry: { grade: 4, topic: 'geometry', skillId: 'math_geometry', fn: genG4Symmetry },

        g5_expressions: { grade: 5, topic: 'number', skillId: 'math_order_of_ops', fn: genG5Expressions },
        g5_powers10: { grade: 5, topic: 'number', skillId: 'math_place_value', fn: genG5Powers10 },
        g5_volume: { grade: 5, topic: 'number', skillId: 'math_area_perimeter', fn: genG5Volume },
        g5_hierarchy_sub: { grade: 5, topic: 'geometry', skillId: 'math_geometry', fn: genG5HierarchySub },
        g5_hierarchy_class: { grade: 5, topic: 'geometry', skillId: 'math_geometry', fn: genG5HierarchyClass }
    };

    const GRADE_GENERATORS = {
        3: {
            number: ['g3_unknown_factor', 'g3_mult_props', 'g3_patterns'],
            geometry: ['g3_polygons']
        },
        4: {
            number: ['g4_factors', 'g4_primes', 'g4_comparison'],
            geometry: ['g4_angles', 'g4_lines', 'g4_classify_2d', 'g4_symmetry']
        },
        5: {
            number: ['g5_expressions', 'g5_powers10', 'g5_volume'],
            geometry: ['g5_hierarchy_sub', 'g5_hierarchy_class']
        }
    };

    function pickWeightedGenerator(rng, genIds, skillWeights) {
        if (!skillWeights || typeof skillWeights !== 'object') {
            return pick(rng, genIds);
        }
        let totalWeight = 0;
        const weights = genIds.map((id) => {
            const w = Number(skillWeights[GENERATORS[id].skillId]) || 1;
            totalWeight += w;
            return w;
        });
        let r = rng() * totalWeight;
        for (let i = 0; i < genIds.length; i++) {
            r -= weights[i];
            if (r <= 0) return genIds[i];
        }
        return genIds[genIds.length - 1];
    }

    function generateWave(grade, topic, seed, opts) {
        const g = normalizeGrade(grade);
        const options = opts && typeof opts === 'object' ? opts : {};
        const numericSeed = (seed === undefined || seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(seed) >>> 0) || 1;
        const rng = createRng(numericSeed);

        if (options.generator && GENERATORS[options.generator] && GENERATORS[options.generator].grade === g) {
            return GENERATORS[options.generator].fn(rng, numericSeed);
        }

        const tNorm = (topic === 'number' || topic === 'geometry') ? topic : 'mixed';
        const byTopic = GRADE_GENERATORS[g];
        let subTopic = tNorm;
        if (subTopic === 'mixed') {
            const idx = typeof options.waveIndex === 'number' ? options.waveIndex : (numericSeed % 2);
            subTopic = (idx % 2 === 0) ? 'number' : 'geometry';
        }
        const pool = byTopic[subTopic];
        const genId = typeof options.waveIndex === 'number' && !options.skillWeights
            ? pool[Math.abs(options.waveIndex) % pool.length]
            : pickWeightedGenerator(rng, pool, options.skillWeights);
        return GENERATORS[genId].fn(rng, numericSeed);
    }

    function reconstruct(meta) {
        if (!meta || typeof meta !== 'object') return null;
        const g = normalizeGrade(meta.grade);
        const genId = meta.generator;
        const seed = (Number(meta.seed) >>> 0) || 1;
        if (!genId || !GENERATORS[genId] || GENERATORS[genId].grade !== g) {
            return null;
        }
        return GENERATORS[genId].fn(createRng(seed), seed);
    }

    global.ArcadeDB.MATH_TANKS_BANK = Object.freeze({
        createRng,
        generateWave,
        reconstruct
    });
})(typeof window !== 'undefined' ? window : globalThis);
