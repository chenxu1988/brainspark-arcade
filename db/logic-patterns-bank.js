(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    const SHAPES = ['circle', 'square', 'triangle', 'diamond', 'star', 'hex'];
    const SHAPE_NAMES = {
        circle: 'Circle',
        square: 'Square',
        triangle: 'Triangle',
        diamond: 'Diamond',
        star: 'Star',
        hex: 'Hexagon'
    };
    const COLORS = ['cyan', 'amber', 'magenta', 'emerald'];
    const COLOR_NAMES = {
        cyan: 'Cyan',
        amber: 'Amber',
        magenta: 'Pink',
        emerald: 'Green'
    };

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
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function gcd(a, b) {
        let x = Math.abs(a);
        let y = Math.abs(b);
        while (y !== 0) {
            const t = y;
            y = x % y;
            x = t;
        }
        return x || 1;
    }

    function formatFraction(num, denom) {
        const g = gcd(num, denom);
        const n = num / g;
        const d = denom / g;
        if (d === 1) return String(n);
        if (n > d) {
            const whole = Math.floor(n / d);
            const rem = n % d;
            return `${whole} ${rem}/${d}`;
        }
        return `${n}/${d}`;
    }

    function formatDecimal(val) {
        return String(Number(val.toFixed(2)));
    }

    function tileLabel(tile) {
        const colorName = COLOR_NAMES[tile.color] || tile.color;
        const shapeName = SHAPE_NAMES[tile.shape] || tile.shape;
        const count = tile.count || 1;
        const rot = tile.rotation || 0;
        const parts = [];
        if (count > 1) parts.push(`${count}×`);
        parts.push(colorName);
        parts.push(count > 1 ? `${shapeName}s` : shapeName);
        if (rot) parts.push(`${rot}°`);
        return parts.join(' ');
    }

    function buildNumericChoices(rng, answerNum, offsets, formatter = String) {
        const ansStr = formatter(answerNum);
        const set = new Set([ansStr]);
        const shuffledOffsets = shuffle(rng, offsets);
        for (let i = 0; i < shuffledOffsets.length && set.size < 4; i++) {
            const candidate = answerNum + shuffledOffsets[i];
            if (candidate >= 0) {
                const str = formatter(candidate);
                if (str !== ansStr) set.add(str);
            }
        }
        let step = 1;
        while (set.size < 4) {
            const cand = answerNum + step;
            set.add(formatter(cand));
            step++;
        }
        return shuffle(rng, Array.from(set));
    }

    function buildFractionChoices(rng, ansNum, denom) {
        const ansStr = formatFraction(ansNum, denom);
        const set = new Set([ansStr]);
        const deltas = shuffle(rng, [-2, -1, 1, 2, 3, -3]);
        for (let i = 0; i < deltas.length && set.size < 4; i++) {
            const cand = ansNum + deltas[i];
            if (cand > 0) set.add(formatFraction(cand, denom));
        }
        let k = 1;
        while (set.size < 4) {
            set.add(formatFraction(ansNum + k, denom));
            k++;
        }
        return shuffle(rng, Array.from(set));
    }

    function buildRuleChoices(rng, correctRule, distractors) {
        const set = new Set([correctRule]);
        shuffle(rng, distractors).forEach(d => {
            if (set.size < 4 && d && d !== correctRule) set.add(d);
        });
        let pad = 1;
        while (set.size < 4) {
            set.add(`+${pad + 9}`);
            pad++;
        }
        return shuffle(rng, Array.from(set));
    }

    function makeTile(shape, color, count = 1, rotation = 0) {
        return { shape, color, count, rotation, label: tileLabel({ shape, color, count, rotation }) };
    }

    function buildTileChoices(rng, correctTile, candidates) {
        const byLabel = new Map();
        const ans = makeTile(correctTile.shape, correctTile.color, correctTile.count || 1, correctTile.rotation || 0);
        byLabel.set(ans.label, ans);
        for (const c of shuffle(rng, candidates)) {
            if (byLabel.size >= 4) break;
            const t = makeTile(c.shape, c.color, c.count || 1, c.rotation || 0);
            if (!byLabel.has(t.label)) byLabel.set(t.label, t);
        }
        for (const sh of SHAPES) {
            for (const co of COLORS) {
                if (byLabel.size >= 4) break;
                const t = makeTile(sh, co, ans.count, ans.rotation);
                if (!byLabel.has(t.label)) byLabel.set(t.label, t);
            }
        }
        const tileChoices = shuffle(rng, Array.from(byLabel.values()));
        return {
            tileChoices,
            choices: tileChoices.map(t => t.label),
            answer: ans.label
        };
    }

    // -------------------------------------------------------------------------
    // Curated Template Bank (24 templates: 8 Grade 3, 8 Grade 4, 8 Grade 5)
    // -------------------------------------------------------------------------
    function curatedMatrix(cfg) {
        const grid = cfg.grid.map(cell => cell ? makeTile(cell.shape, cell.color, cell.count || 1, cell.rotation || 0) : null);
        const tileChoices = cfg.tileChoices.map(c => makeTile(c.shape, c.color, c.count || 1, c.rotation || 0));
        return {
            key: cfg.key,
            grade: cfg.grade,
            station: 'matrix',
            prompt: cfg.prompt,
            rule: cfg.rule,
            hint: cfg.hint,
            gridSize: cfg.gridSize,
            grid,
            missingIndex: cfg.missingIndex,
            tileChoices,
            choices: tileChoices.map(t => t.label),
            answer: makeTile(cfg.answerTile.shape, cfg.answerTile.color, cfg.answerTile.count || 1, cfg.answerTile.rotation || 0).label,
            standard: cfg.standard,
            source: cfg.source
        };
    }

    const templates = [
        // --- Grade 3 (8 templates) ---
        {
            key: 'cur_g3_conv_1', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 5, 9, 13, ?, 21',
            rule: '+4 each step', hint: 'Each crate adds +4 to the one before it.',
            sequence: ['5', '9', '13', '?', '21'], missingIndex: 3,
            deltas: ['+4', '+4', '+4', '+4'],
            choices: ['15', '17', '18', '19'], answer: '17'
        },
        {
            key: 'cur_g3_conv_2', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 40, 34, 28, ?, 16',
            rule: '-6 each step', hint: 'Each crate subtracts 6 from the previous number.',
            sequence: ['40', '34', '28', '?', '16'], missingIndex: 3,
            deltas: ['-6', '-6', '-6', '-6'],
            choices: ['20', '22', '24', '25'], answer: '22'
        },
        {
            key: 'cur_g3_conv_3', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 2, 4, 8, 16, ?',
            rule: '×2 each step', hint: 'Double each number (×2) to get the next crate.',
            sequence: ['2', '4', '8', '16', '?'], missingIndex: 4,
            deltas: ['×2', '×2', '×2', '×2'],
            choices: ['24', '30', '32', '36'], answer: '32'
        },
        {
            key: 'cur_g3_mach_1', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Function Machine: IN 3→10, 6→13, 9→16. What comes OUT for IN 12?',
            rule: 'Add 7 (x + 7)', hint: 'Compare IN and OUT: 3 + 7 = 10, 6 + 7 = 13.',
            pairs: [{ in: '3', out: '10' }, { in: '6', out: '13' }, { in: '9', out: '16' }],
            targetIn: '12',
            choices: ['17', '18', '19', '21'], answer: '19'
        },
        {
            key: 'cur_g3_mach_2', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'machine', mode: 'find_rule',
            prompt: 'Decode the Machine rule: IN 2→6, 4→12, 5→15',
            rule: '×3', hint: 'Check how many times bigger OUT is than IN: 2 × 3 = 6.',
            pairs: [{ in: '2', out: '6' }, { in: '4', out: '12' }, { in: '5', out: '15' }],
            targetIn: null,
            choices: ['+4', '×3', '×2', '+10'], answer: '×3'
        },
        {
            key: 'cur_g3_mach_3', grade: 3, standard: '3.OA.9', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Function Machine: IN 15→11, 20→16, 25→21. What comes OUT for IN 30?',
            rule: 'Subtract 4 (x - 4)', hint: 'Each OUT is 4 less than IN: 15 - 4 = 11.',
            pairs: [{ in: '15', out: '11' }, { in: '20', out: '16' }, { in: '25', out: '21' }],
            targetIn: '30',
            choices: ['24', '25', '26', '27'], answer: '26'
        },
        curatedMatrix({
            key: 'cur_g3_mat_1', grade: 3, standard: '3.OA.9', source: 'arcade-original',
            prompt: 'Complete the 2×2 Shape Matrix (same shape in each row)',
            rule: 'Row 1 is Circles, Row 2 is Stars',
            hint: 'Look across Row 2: every tile in Row 2 is a Cyan Star.',
            gridSize: 2, missingIndex: 3,
            grid: [
                { shape: 'circle', color: 'cyan' }, { shape: 'circle', color: 'cyan' },
                { shape: 'star', color: 'cyan' }, null
            ],
            answerTile: { shape: 'star', color: 'cyan' },
            tileChoices: [
                { shape: 'star', color: 'cyan' },
                { shape: 'circle', color: 'cyan' },
                { shape: 'triangle', color: 'cyan' },
                { shape: 'square', color: 'cyan' }
            ]
        }),
        curatedMatrix({
            key: 'cur_g3_mat_2', grade: 3, standard: '3.OA.9', source: 'arcade-original',
            prompt: 'Complete the 3×3 Color Matrix (each column shares one color)',
            rule: 'Col 1 Cyan, Col 2 Amber, Col 3 Pink',
            hint: 'Look down Column 3: every tile in Column 3 is a Pink Circle.',
            gridSize: 3, missingIndex: 8,
            grid: [
                { shape: 'circle', color: 'cyan' }, { shape: 'circle', color: 'amber' }, { shape: 'circle', color: 'magenta' },
                { shape: 'circle', color: 'cyan' }, { shape: 'circle', color: 'amber' }, { shape: 'circle', color: 'magenta' },
                { shape: 'circle', color: 'cyan' }, { shape: 'circle', color: 'amber' }, null
            ],
            answerTile: { shape: 'circle', color: 'magenta' },
            tileChoices: [
                { shape: 'circle', color: 'magenta' },
                { shape: 'circle', color: 'cyan' },
                { shape: 'circle', color: 'amber' },
                { shape: 'circle', color: 'emerald' }
            ]
        }),

        // --- Grade 4 (8 templates) ---
        {
            key: 'cur_g4_conv_1', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 3, 4, 6, 9, ?, 18',
            rule: 'Growing differences (+1, +2, +3, +4, +5)',
            hint: 'Steps grow by +1 each hop: +1, +2, +3, so next hop is +4.',
            sequence: ['3', '4', '6', '9', '?', '18'], missingIndex: 4,
            deltas: ['+1', '+2', '+3', '+4', '+5'],
            choices: ['12', '13', '14', '15'], answer: '13'
        },
        {
            key: 'cur_g4_conv_2', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 2, 4, 8, 14, ?',
            rule: 'Growing even steps (+2, +4, +6, +8)',
            hint: 'Differences increase by 2: +2, +4, +6, then +8.',
            sequence: ['2', '4', '8', '14', '?'], missingIndex: 4,
            deltas: ['+2', '+4', '+6', '+8'],
            choices: ['20', '22', '24', '28'], answer: '22'
        },
        {
            key: 'cur_g4_conv_3', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 3, 9, 27, ?, 243',
            rule: '×3 each step', hint: 'Multiply each crate by 3: 3×3=9, 9×3=27, 27×3=?.',
            sequence: ['3', '9', '27', '?', '243'], missingIndex: 3,
            deltas: ['×3', '×3', '×3', '×3'],
            choices: ['54', '72', '81', '90'], answer: '81'
        },
        {
            key: 'cur_g4_mach_1', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Function Machine: IN 12→3, 24→6, 36→9. What comes OUT for IN 48?',
            rule: 'Divide by 4 (x ÷ 4)', hint: 'Each OUT is IN divided by 4: 12 ÷ 4 = 3.',
            pairs: [{ in: '12', out: '3' }, { in: '24', out: '6' }, { in: '36', out: '9' }],
            targetIn: '48',
            choices: ['10', '12', '14', '16'], answer: '12'
        },
        {
            key: 'cur_g4_mach_2', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'machine', mode: 'find_rule',
            prompt: 'Decode the Machine rule: IN 4→28, 6→42, 8→56',
            rule: '×7', hint: 'Compare IN to OUT: 4 × 7 = 28, 6 × 7 = 42.',
            pairs: [{ in: '4', out: '28' }, { in: '6', out: '42' }, { in: '8', out: '56' }],
            targetIn: null,
            choices: ['×6', '×7', '×8', '+24'], answer: '×7'
        },
        {
            key: 'cur_g4_mach_3', grade: 4, standard: '4.OA.5', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Function Machine: IN 18→3, 30→5, 42→7. What comes OUT for IN 54?',
            rule: 'Divide by 6 (x ÷ 6)', hint: 'Divide each IN by 6: 18 ÷ 6 = 3, 30 ÷ 6 = 5.',
            pairs: [{ in: '18', out: '3' }, { in: '30', out: '5' }, { in: '42', out: '7' }],
            targetIn: '54',
            choices: ['8', '9', '10', '11'], answer: '9'
        },
        curatedMatrix({
            key: 'cur_g4_mat_1', grade: 4, standard: '4.OA.5', source: 'arcade-original',
            prompt: 'Complete the 3×3 Matrix (Row = Shape, Column = Color)',
            rule: 'Row 3 is Triangles, Column 3 is Green',
            hint: 'Row 3 uses Triangles and Column 3 uses Green.',
            gridSize: 3, missingIndex: 8,
            grid: [
                { shape: 'circle', color: 'cyan' }, { shape: 'circle', color: 'amber' }, { shape: 'circle', color: 'emerald' },
                { shape: 'square', color: 'cyan' }, { shape: 'square', color: 'amber' }, { shape: 'square', color: 'emerald' },
                { shape: 'triangle', color: 'cyan' }, { shape: 'triangle', color: 'amber' }, null
            ],
            answerTile: { shape: 'triangle', color: 'emerald' },
            tileChoices: [
                { shape: 'triangle', color: 'emerald' },
                { shape: 'triangle', color: 'cyan' },
                { shape: 'square', color: 'emerald' },
                { shape: 'circle', color: 'emerald' }
            ]
        }),
        curatedMatrix({
            key: 'cur_g4_mat_2', grade: 4, standard: '4.OA.5', source: 'arcade-original',
            prompt: 'Complete the 3×3 Matrix (Row = Color, Column = Shape)',
            rule: 'Row 3 is Pink, Column 3 is Diamonds',
            hint: 'Row 3 tiles are Pink; Column 3 tiles are Diamonds.',
            gridSize: 3, missingIndex: 8,
            grid: [
                { shape: 'star', color: 'cyan' }, { shape: 'hex', color: 'cyan' }, { shape: 'diamond', color: 'cyan' },
                { shape: 'star', color: 'amber' }, { shape: 'hex', color: 'amber' }, { shape: 'diamond', color: 'amber' },
                { shape: 'star', color: 'magenta' }, { shape: 'hex', color: 'magenta' }, null
            ],
            answerTile: { shape: 'diamond', color: 'magenta' },
            tileChoices: [
                { shape: 'diamond', color: 'magenta' },
                { shape: 'hex', color: 'magenta' },
                { shape: 'diamond', color: 'amber' },
                { shape: 'star', color: 'magenta' }
            ]
        }),

        // --- Grade 5 (8 templates) ---
        {
            key: 'cur_g5_conv_1', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 1.5, 2.25, 3, ?, 4.5',
            rule: '+0.75 each step', hint: 'Add 0.75 each hop: 1.5 + 0.75 = 2.25, 3 + 0.75 = ?.',
            sequence: ['1.5', '2.25', '3', '?', '4.5'], missingIndex: 3,
            deltas: ['+0.75', '+0.75', '+0.75', '+0.75'],
            choices: ['3.5', '3.75', '4', '3.25'], answer: '3.75'
        },
        {
            key: 'cur_g5_conv_2', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 1/4, 1/2, 3/4, ?, 1 1/4',
            rule: '+1/4 each step', hint: 'Add 1/4 each hop: 3/4 + 1/4 = 4/4 = 1.',
            sequence: ['1/4', '1/2', '3/4', '?', '1 1/4'], missingIndex: 3,
            deltas: ['+1/4', '+1/4', '+1/4', '+1/4'],
            choices: ['7/8', '1', '1 1/8', '5/4'], answer: '1'
        },
        {
            key: 'cur_g5_conv_3', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'conveyor',
            prompt: 'Fill the missing crate: 2, 5, 11, 23, ?',
            rule: '×2 then +1', hint: 'Multiply by 2 then add 1: 2×2+1=5, 5×2+1=11, 23×2+1=?.',
            sequence: ['2', '5', '11', '23', '?'], missingIndex: 4,
            deltas: ['×2+1', '×2+1', '×2+1', '×2+1'],
            choices: ['45', '46', '47', '49'], answer: '47'
        },
        {
            key: 'cur_g5_mach_1', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Two-Step Machine: IN 2→7, 4→11, 6→15. What comes OUT for IN 9?',
            rule: '2x + 3', hint: 'Double IN and add 3: 2(2)+3=7, 2(4)+3=11.',
            pairs: [{ in: '2', out: '7' }, { in: '4', out: '11' }, { in: '6', out: '15' }],
            targetIn: '9',
            choices: ['19', '20', '21', '23'], answer: '21'
        },
        {
            key: 'cur_g5_mach_2', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'machine', mode: 'find_rule',
            prompt: 'Decode the Two-Step rule: IN 2→5, 3→8, 5→14',
            rule: '3x - 1', hint: 'Multiply IN by 3, then subtract 1: 3(2)-1=5, 3(3)-1=8.',
            pairs: [{ in: '2', out: '5' }, { in: '3', out: '8' }, { in: '5', out: '14' }],
            targetIn: null,
            choices: ['2x + 1', '3x - 1', '3x + 1', '2x + 3'], answer: '3x - 1'
        },
        {
            key: 'cur_g5_mach_3', grade: 5, standard: '5.OA.3', source: 'arcade-original', station: 'machine', mode: 'predict_out',
            prompt: 'Two-Step Machine: IN 1→6, 3→14, 5→22. What comes OUT for IN 7?',
            rule: '4x + 2', hint: 'Multiply IN by 4 and add 2: 4(1)+2=6, 4(3)+2=14.',
            pairs: [{ in: '1', out: '6' }, { in: '3', out: '14' }, { in: '5', out: '22' }],
            targetIn: '7',
            choices: ['28', '30', '32', '34'], answer: '30'
        },
        curatedMatrix({
            key: 'cur_g5_mat_1', grade: 5, standard: '5.OA.3', source: 'arcade-original',
            prompt: 'Complete the Growing Matrix (shape count grows 1 → 2 → 3 across each row)',
            rule: 'Row 3 is Green Hexagons; Column 3 has 3× count',
            hint: 'Across each row, count grows 1 → 2 → 3. Row 3 is Green Hexagons.',
            gridSize: 3, missingIndex: 8,
            grid: [
                { shape: 'circle', color: 'cyan', count: 1 }, { shape: 'circle', color: 'cyan', count: 2 }, { shape: 'circle', color: 'cyan', count: 3 },
                { shape: 'star', color: 'amber', count: 1 }, { shape: 'star', color: 'amber', count: 2 }, { shape: 'star', color: 'amber', count: 3 },
                { shape: 'hex', color: 'emerald', count: 1 }, { shape: 'hex', color: 'emerald', count: 2 }, null
            ],
            answerTile: { shape: 'hex', color: 'emerald', count: 3 },
            tileChoices: [
                { shape: 'hex', color: 'emerald', count: 3 },
                { shape: 'hex', color: 'emerald', count: 2 },
                { shape: 'hex', color: 'cyan', count: 3 },
                { shape: 'star', color: 'emerald', count: 3 }
            ]
        }),
        curatedMatrix({
            key: 'cur_g5_mat_2', grade: 5, standard: '5.OA.3', source: 'arcade-original',
            prompt: 'Complete the Rotation Matrix (rotates +90° across each row)',
            rule: 'Row 3 is Pink Triangles rotating 0° → 90° → 180°',
            hint: 'Each step to the right turns +90°. Column 3 is at 180°.',
            gridSize: 3, missingIndex: 8,
            grid: [
                { shape: 'triangle', color: 'cyan', rotation: 0 }, { shape: 'triangle', color: 'cyan', rotation: 90 }, { shape: 'triangle', color: 'cyan', rotation: 180 },
                { shape: 'triangle', color: 'amber', rotation: 0 }, { shape: 'triangle', color: 'amber', rotation: 90 }, { shape: 'triangle', color: 'amber', rotation: 180 },
                { shape: 'triangle', color: 'magenta', rotation: 0 }, { shape: 'triangle', color: 'magenta', rotation: 90 }, null
            ],
            answerTile: { shape: 'triangle', color: 'magenta', rotation: 180 },
            tileChoices: [
                { shape: 'triangle', color: 'magenta', rotation: 180 },
                { shape: 'triangle', color: 'magenta', rotation: 90 },
                { shape: 'triangle', color: 'magenta', rotation: 270 },
                { shape: 'triangle', color: 'amber', rotation: 180 }
            ]
        })
    ];

    // -------------------------------------------------------------------------
    // Procedural Generators (Grades 3, 4, 5 × conveyor, machine, matrix)
    // -------------------------------------------------------------------------
    function generateConveyor(grade, rng) {
        const g = normalizeGrade(grade);

        if (g === 3) {
            const variant = randInt(rng, 0, 2);
            if (variant === 0) {
                const start = randInt(rng, 2, 20);
                const step = randInt(rng, 2, 9);
                const nums = [0, 1, 2, 3, 4].map(i => start + i * step);
                const missingIndex = randInt(rng, 2, 4);
                const answerNum = nums[missingIndex];
                const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
                return {
                    key: `proc_g3_conv_add_${start}_${step}_${missingIndex}`,
                    grade: 3,
                    station: 'conveyor',
                    prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                    rule: `+${step} each step`,
                    hint: `Add +${step} from each crate to the next.`,
                    sequence,
                    missingIndex,
                    deltas: [`+${step}`, `+${step}`, `+${step}`, `+${step}`],
                    choices: buildNumericChoices(rng, answerNum, [-step, -2, -1, 1, 2, step]),
                    answer: String(answerNum)
                };
            }
            if (variant === 1) {
                const step = randInt(rng, 2, 8);
                const end = randInt(rng, 4, 18);
                const nums = [4, 3, 2, 1, 0].map(i => end + i * step);
                const missingIndex = randInt(rng, 2, 4);
                const answerNum = nums[missingIndex];
                const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
                return {
                    key: `proc_g3_conv_sub_${nums[0]}_${step}_${missingIndex}`,
                    grade: 3,
                    station: 'conveyor',
                    prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                    rule: `-${step} each step`,
                    hint: `Subtract ${step} from each crate to get the next.`,
                    sequence,
                    missingIndex,
                    deltas: [`-${step}`, `-${step}`, `-${step}`, `-${step}`],
                    choices: buildNumericChoices(rng, answerNum, [-step, -2, -1, 1, 2, step]),
                    answer: String(answerNum)
                };
            }
            const start = randInt(rng, 1, 4);
            const mult = pick(rng, [2, 3]);
            const nums = [0, 1, 2, 3, 4].map(i => start * Math.pow(mult, i));
            const missingIndex = randInt(rng, 3, 4);
            const answerNum = nums[missingIndex];
            const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
            return {
                key: `proc_g3_conv_mul_${start}_${mult}_${missingIndex}`,
                grade: 3,
                station: 'conveyor',
                prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                rule: `×${mult} each step`,
                hint: `Multiply each crate by ${mult} (×${mult}) to get the next.`,
                sequence,
                missingIndex,
                deltas: [`×${mult}`, `×${mult}`, `×${mult}`, `×${mult}`],
                choices: buildNumericChoices(rng, answerNum, [-mult * 2, -mult, mult, mult * 2, Math.round(answerNum / 2)]),
                answer: String(answerNum)
            };
        }

        if (g === 4) {
            const variant = randInt(rng, 0, 2);
            if (variant === 0) {
                const start = randInt(rng, 2, 15);
                const baseStep = randInt(rng, 1, 3);
                const inc = pick(rng, [1, 2]);
                const nums = [start];
                const deltas = [];
                for (let i = 0; i < 4; i++) {
                    const d = baseStep + i * inc;
                    deltas.push(`+${d}`);
                    nums.push(nums[nums.length - 1] + d);
                }
                const missingIndex = randInt(rng, 3, 4);
                const answerNum = nums[missingIndex];
                const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
                return {
                    key: `proc_g4_conv_grow_${start}_${baseStep}_${inc}_${missingIndex}`,
                    grade: 4,
                    station: 'conveyor',
                    prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                    rule: `Growing steps (${deltas.join(', ')})`,
                    hint: `Each hop grows by +${inc}: ${deltas.join(', ')}.`,
                    sequence,
                    missingIndex,
                    deltas,
                    choices: buildNumericChoices(rng, answerNum, [-3, -2, -1, 1, 2, 3]),
                    answer: String(answerNum)
                };
            }
            if (variant === 1) {
                const start = randInt(rng, 11, 35);
                const step = randInt(rng, 7, 15);
                const nums = [0, 1, 2, 3, 4].map(i => start + i * step);
                const missingIndex = randInt(rng, 2, 4);
                const answerNum = nums[missingIndex];
                const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
                return {
                    key: `proc_g4_conv_add_${start}_${step}_${missingIndex}`,
                    grade: 4,
                    station: 'conveyor',
                    prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                    rule: `+${step} each step`,
                    hint: `Add +${step} at every crate hop.`,
                    sequence,
                    missingIndex,
                    deltas: [`+${step}`, `+${step}`, `+${step}`, `+${step}`],
                    choices: buildNumericChoices(rng, answerNum, [-step, -4, -2, 2, 4, step]),
                    answer: String(answerNum)
                };
            }
            const start = randInt(rng, 2, 5);
            const mult = pick(rng, [2, 3]);
            const nums = [0, 1, 2, 3, 4].map(i => start * Math.pow(mult, i));
            const missingIndex = randInt(rng, 3, 4);
            const answerNum = nums[missingIndex];
            const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
            return {
                key: `proc_g4_conv_mul_${start}_${mult}_${missingIndex}`,
                grade: 4,
                station: 'conveyor',
                prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                rule: `×${mult} each step`,
                hint: `Multiply each term by ${mult}.`,
                sequence,
                missingIndex,
                deltas: [`×${mult}`, `×${mult}`, `×${mult}`, `×${mult}`],
                choices: buildNumericChoices(rng, answerNum, [-6, -3, 3, 6, 9]),
                answer: String(answerNum)
            };
        }

        // Grade 5: two-step, decimal steps, or fraction steps
        const variant = randInt(rng, 0, 2);
        if (variant === 0) {
            const start = randInt(rng, 1, 4);
            const addB = pick(rng, [1, 2, 3, -1]);
            const nums = [start];
            for (let i = 0; i < 4; i++) {
                nums.push(nums[nums.length - 1] * 2 + addB);
            }
            const missingIndex = 4;
            const answerNum = nums[missingIndex];
            const sequence = nums.map((n, i) => (i === missingIndex ? '?' : String(n)));
            const opLabel = addB >= 0 ? `×2+${addB}` : `×2${addB}`;
            return {
                key: `proc_g5_conv_2step_${start}_${addB}`,
                grade: 5,
                station: 'conveyor',
                prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                rule: addB >= 0 ? `×2 then +${addB}` : `×2 then ${addB}`,
                hint: `Double each term, then ${addB >= 0 ? `add ${addB}` : `subtract ${Math.abs(addB)}`}.`,
                sequence,
                missingIndex,
                deltas: [opLabel, opLabel, opLabel, opLabel],
                choices: buildNumericChoices(rng, answerNum, [-4, -2, -1, 1, 2, 4]),
                answer: String(answerNum)
            };
        }
        if (variant === 1) {
            const step = pick(rng, [0.25, 0.5, 0.75, 1.5]);
            const start = randInt(rng, 1, 5) + pick(rng, [0, 0.5]);
            const nums = [0, 1, 2, 3, 4].map(i => Number((start + i * step).toFixed(2)));
            const missingIndex = randInt(rng, 2, 4);
            const answerNum = nums[missingIndex];
            const sequence = nums.map((n, i) => (i === missingIndex ? '?' : formatDecimal(n)));
            const stepStr = `+${formatDecimal(step)}`;
            return {
                key: `proc_g5_conv_dec_${start}_${step}_${missingIndex}`,
                grade: 5,
                station: 'conveyor',
                prompt: `Fill the missing crate: ${sequence.join(', ')}`,
                rule: `${stepStr} each step`,
                hint: `Add ${formatDecimal(step)} to each decimal crate.`,
                sequence,
                missingIndex,
                deltas: [stepStr, stepStr, stepStr, stepStr],
                choices: buildNumericChoices(rng, answerNum, [-step, -0.25, 0.25, step, step * 2], formatDecimal),
                answer: formatDecimal(answerNum)
            };
        }
        const denom = pick(rng, [3, 4, 5]);
        const startNum = randInt(rng, 1, denom);
        const stepNum = pick(rng, [1, 2]);
        const nums = [0, 1, 2, 3, 4].map(i => startNum + i * stepNum);
        const missingIndex = randInt(rng, 2, 4);
        const ansNum = nums[missingIndex];
        const sequence = nums.map((n, i) => (i === missingIndex ? '?' : formatFraction(n, denom)));
        const stepLabel = `+${formatFraction(stepNum, denom)}`;
        return {
            key: `proc_g5_conv_frac_${startNum}_${stepNum}_${denom}_${missingIndex}`,
            grade: 5,
            station: 'conveyor',
            prompt: `Fill the missing crate: ${sequence.join(', ')}`,
            rule: `${stepLabel} each step`,
            hint: `Add ${formatFraction(stepNum, denom)} at every hop.`,
            sequence,
            missingIndex,
            deltas: [stepLabel, stepLabel, stepLabel, stepLabel],
            choices: buildFractionChoices(rng, ansNum, denom),
            answer: formatFraction(ansNum, denom)
        };
    }

    function generateMachine(grade, rng) {
        const g = normalizeGrade(grade);
        const mode = rng() < 0.6 ? 'predict_out' : 'find_rule';

        if (g === 3) {
            const opType = randInt(rng, 0, 2);
            const k = opType === 2 ? randInt(rng, 2, 5) : randInt(rng, 3, 12);
            const base = opType === 1 ? k + randInt(rng, 3, 10) : randInt(rng, 2, 8);
            const ins = [base, base + 2, base + 4];
            const targetIn = base + 6;
            const apply = (x) => (opType === 0 ? x + k : opType === 1 ? x - k : x * k);
            const ruleSym = opType === 0 ? `+${k}` : opType === 1 ? `-${k}` : `×${k}`;
            const ruleLong = opType === 0 ? `Add ${k} (x + ${k})` : opType === 1 ? `Subtract ${k} (x - ${k})` : `Multiply by ${k} (×${k})`;
            const pairs = ins.map(x => ({ in: String(x), out: String(apply(x)) }));
            const pairStr = pairs.map(p => `${p.in}→${p.out}`).join(', ');

            if (mode === 'predict_out') {
                const ansNum = apply(targetIn);
                return {
                    key: `proc_g3_mach_out_${opType}_${k}_${base}`,
                    grade: 3,
                    station: 'machine',
                    mode: 'predict_out',
                    prompt: `Function Machine: IN ${pairStr}. What comes OUT for IN ${targetIn}?`,
                    rule: ruleLong,
                    hint: `Test the rule ${ruleSym} on IN ${pairs[0].in} → OUT ${pairs[0].out}.`,
                    pairs,
                    targetIn: String(targetIn),
                    choices: buildNumericChoices(rng, ansNum, [-4, -2, -1, 1, 2, 4]),
                    answer: String(ansNum)
                };
            }
            const distractors = [
                `+${k + 2}`, `-${Math.max(1, k - 1)}`, `×${Math.max(2, k + 1)}`, `+${k + 4}`, `×${Math.max(2, k - 1)}`
            ];
            return {
                key: `proc_g3_mach_rule_${opType}_${k}_${base}`,
                grade: 3,
                station: 'machine',
                mode: 'find_rule',
                prompt: `Decode the Machine rule: IN ${pairStr}`,
                rule: ruleSym,
                hint: `Look at how IN ${pairs[0].in} becomes OUT ${pairs[0].out} and check all 3 rows.`,
                pairs,
                targetIn: null,
                choices: buildRuleChoices(rng, ruleSym, distractors),
                answer: ruleSym
            };
        }

        if (g === 4) {
            const isDiv = rng() < 0.5;
            const k = isDiv ? randInt(rng, 2, 6) : randInt(rng, 3, 9);
            const base = randInt(rng, 2, 6);
            const ins = isDiv ? [base * k, (base + 2) * k, (base + 4) * k] : [base, base + 2, base + 4];
            const targetIn = isDiv ? (base + 6) * k : base + 6;
            const apply = (x) => (isDiv ? x / k : x * k);
            const ruleSym = isDiv ? `÷${k}` : `×${k}`;
            const ruleLong = isDiv ? `Divide by ${k} (x ÷ ${k})` : `Multiply by ${k} (×${k})`;
            const pairs = ins.map(x => ({ in: String(x), out: String(apply(x)) }));
            const pairStr = pairs.map(p => `${p.in}→${p.out}`).join(', ');

            if (mode === 'predict_out') {
                const ansNum = apply(targetIn);
                return {
                    key: `proc_g4_mach_out_${isDiv ? 'div' : 'mul'}_${k}_${base}`,
                    grade: 4,
                    station: 'machine',
                    mode: 'predict_out',
                    prompt: `Function Machine: IN ${pairStr}. What comes OUT for IN ${targetIn}?`,
                    rule: ruleLong,
                    hint: `Each row uses ${ruleSym}: ${pairs[0].in} ${ruleSym} = ${pairs[0].out}.`,
                    pairs,
                    targetIn: String(targetIn),
                    choices: buildNumericChoices(rng, ansNum, [-k, -2, -1, 1, 2, k]),
                    answer: String(ansNum)
                };
            }
            const distractors = isDiv
                ? [`÷${k + 1}`, `÷${Math.max(2, k - 1)}`, `-${ins[0] - apply(ins[0])}`, `×${k}`]
                : [`×${k + 1}`, `×${Math.max(2, k - 1)}`, `+${apply(ins[0]) - ins[0]}`, `÷${k}`];
            return {
                key: `proc_g4_mach_rule_${isDiv ? 'div' : 'mul'}_${k}_${base}`,
                grade: 4,
                station: 'machine',
                mode: 'find_rule',
                prompt: `Decode the Machine rule: IN ${pairStr}`,
                rule: ruleSym,
                hint: `Check the ratio between IN and OUT across all 3 rows.`,
                pairs,
                targetIn: null,
                choices: buildRuleChoices(rng, ruleSym, distractors),
                answer: ruleSym
            };
        }

        // Grade 5: Two-step ax + b
        const a = randInt(rng, 2, 4);
        const b = pick(rng, [-3, -2, -1, 1, 2, 3, 4, 5]);
        const start = randInt(rng, 2, 4);
        const ins = [start, start + 2, start + 4];
        const targetIn = start + 6;
        const apply = (x) => a * x + b;
        const ruleSym = b >= 0 ? `${a}x + ${b}` : `${a}x - ${Math.abs(b)}`;
        const pairs = ins.map(x => ({ in: String(x), out: String(apply(x)) }));
        const pairStr = pairs.map(p => `${p.in}→${p.out}`).join(', ');

        if (mode === 'predict_out') {
            const ansNum = apply(targetIn);
            return {
                key: `proc_g5_mach_out_${a}_${b}_${start}`,
                grade: 5,
                station: 'machine',
                mode: 'predict_out',
                prompt: `Two-Step Machine: IN ${pairStr}. What comes OUT for IN ${targetIn}?`,
                rule: ruleSym,
                hint: `Multiply IN by ${a}, then ${b >= 0 ? `add ${b}` : `subtract ${Math.abs(b)}`}: ${a}(${pairs[0].in})${b >= 0 ? `+${b}` : b}=${pairs[0].out}.`,
                pairs,
                targetIn: String(targetIn),
                choices: buildNumericChoices(rng, ansNum, [-a, -2, -1, 1, 2, a]),
                answer: String(ansNum)
            };
        }
        const distractors = [
            `${a}x ${b >= 0 ? '-' : '+'} ${Math.abs(b)}`,
            `${a + 1}x ${b >= 0 ? '+' : '-'} ${Math.abs(b)}`,
            `${Math.max(2, a - 1)}x + ${Math.abs(b) + 2}`,
            `${a}x + ${Math.abs(b) + 2}`
        ];
        return {
            key: `proc_g5_mach_rule_${a}_${b}_${start}`,
            grade: 5,
            station: 'machine',
            mode: 'find_rule',
            prompt: `Decode the Two-Step rule: IN ${pairStr}`,
            rule: ruleSym,
            hint: `When IN grows by 2, OUT grows by ${2 * a} — so multiply IN by ${a} first.`,
            pairs,
            targetIn: null,
            choices: buildRuleChoices(rng, ruleSym, distractors),
            answer: ruleSym
        };
    }

    function generateMatrix(grade, rng) {
        const g = normalizeGrade(grade);
        const pickedShapes = shuffle(rng, SHAPES).slice(0, 3);
        const pickedColors = shuffle(rng, COLORS).slice(0, 3);

        if (g === 3) {
            // 1-attribute 3x3 matrix (either shape by row OR color by column)
            const byShape = rng() < 0.5;
            const fixedColor = pickedColors[0];
            const fixedShape = pickedShapes[0];
            const missingIndex = 8;
            const grid = [];
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) {
                    const idx = r * 3 + c;
                    if (idx === missingIndex) {
                        grid.push(null);
                    } else if (byShape) {
                        grid.push(makeTile(pickedShapes[r], fixedColor));
                    } else {
                        grid.push(makeTile(fixedShape, pickedColors[c]));
                    }
                }
            }
            const ansTile = byShape
                ? makeTile(pickedShapes[2], fixedColor)
                : makeTile(fixedShape, pickedColors[2]);
            const candidates = byShape
                ? pickedShapes.map(sh => ({ shape: sh, color: fixedColor })).concat([{ shape: SHAPES.find(s => !pickedShapes.includes(s)), color: fixedColor }])
                : COLORS.map(co => ({ shape: fixedShape, color: co }));
            const { tileChoices, choices, answer } = buildTileChoices(rng, ansTile, candidates);
            return {
                key: `proc_g3_mat_${byShape ? 'sh' : 'co'}_${pickedShapes.join('')}_${pickedColors.join('')}`,
                grade: 3,
                station: 'matrix',
                prompt: byShape
                    ? 'Complete the 3×3 Shape Matrix (each row repeats one shape)'
                    : 'Complete the 3×3 Color Matrix (each column repeats one color)',
                rule: byShape
                    ? `Row 3 repeats ${COLOR_NAMES[fixedColor]} ${SHAPE_NAMES[pickedShapes[2]]}s`
                    : `Column 3 repeats ${COLOR_NAMES[pickedColors[2]]} ${SHAPE_NAMES[fixedShape]}s`,
                hint: byShape
                    ? `Look across Row 3: every tile is a ${COLOR_NAMES[fixedColor]} ${SHAPE_NAMES[pickedShapes[2]]}.`
                    : `Look down Column 3: every tile is a ${COLOR_NAMES[pickedColors[2]]} ${SHAPE_NAMES[fixedShape]}.`,
                gridSize: 3,
                grid,
                missingIndex,
                tileChoices,
                choices,
                answer
            };
        }

        if (g === 4) {
            // 2-attribute 3x3 matrix: row = shape, col = color
            const missingIndex = pick(rng, [5, 7, 8]);
            const missR = Math.floor(missingIndex / 3);
            const missC = missingIndex % 3;
            const grid = [];
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) {
                    const idx = r * 3 + c;
                    grid.push(idx === missingIndex ? null : makeTile(pickedShapes[r], pickedColors[c]));
                }
            }
            const ansTile = makeTile(pickedShapes[missR], pickedColors[missC]);
            const candidates = [
                { shape: pickedShapes[missR], color: pickedColors[(missC + 1) % 3] },
                { shape: pickedShapes[(missR + 1) % 3], color: pickedColors[missC] },
                { shape: pickedShapes[(missR + 2) % 3], color: pickedColors[(missC + 2) % 3] },
                { shape: pickedShapes[missR], color: pickedColors[(missC + 2) % 3] }
            ];
            const { tileChoices, choices, answer } = buildTileChoices(rng, ansTile, candidates);
            return {
                key: `proc_g4_mat_${pickedShapes.join('')}_${pickedColors.join('')}_${missingIndex}`,
                grade: 4,
                station: 'matrix',
                prompt: 'Complete the 2-Attribute Matrix (match Row shape + Column color)',
                rule: `Row ${missR + 1} = ${SHAPE_NAMES[pickedShapes[missR]]}, Col ${missC + 1} = ${COLOR_NAMES[pickedColors[missC]]}`,
                hint: `Match Row ${missR + 1}'s shape (${SHAPE_NAMES[pickedShapes[missR]]}) with Column ${missC + 1}'s color (${COLOR_NAMES[pickedColors[missC]]}).`,
                gridSize: 3,
                grid,
                missingIndex,
                tileChoices,
                choices,
                answer
            };
        }

        // Grade 5: growing count (1 -> 2 -> 3) OR progressive rotation (0 -> 90 -> 180)
        const isCount = rng() < 0.55;
        const missingIndex = pick(rng, [5, 7, 8]);
        const missR = Math.floor(missingIndex / 3);
        const missC = missingIndex % 3;
        const grid = [];

        if (isCount) {
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 3; c++) {
                    const idx = r * 3 + c;
                    grid.push(idx === missingIndex ? null : makeTile(pickedShapes[r], pickedColors[r], c + 1, 0));
                }
            }
            const ansTile = makeTile(pickedShapes[missR], pickedColors[missR], missC + 1, 0);
            const candidates = [
                { shape: pickedShapes[missR], color: pickedColors[missR], count: ((missC + 1) % 3) + 1 },
                { shape: pickedShapes[(missR + 1) % 3], color: pickedColors[missR], count: missC + 1 },
                { shape: pickedShapes[missR], color: pickedColors[(missR + 1) % 3], count: missC + 1 },
                { shape: pickedShapes[missR], color: pickedColors[missR], count: ((missC + 2) % 3) + 1 }
            ];
            const { tileChoices, choices, answer } = buildTileChoices(rng, ansTile, candidates);
            return {
                key: `proc_g5_mat_cnt_${pickedShapes.join('')}_${pickedColors.join('')}_${missingIndex}`,
                grade: 5,
                station: 'matrix',
                prompt: 'Complete the Growing Matrix (each row grows 1 → 2 → 3 tiles)',
                rule: `Row ${missR + 1} = ${COLOR_NAMES[pickedColors[missR]]} ${SHAPE_NAMES[pickedShapes[missR]]}, Count = ${missC + 1}`,
                hint: `Row ${missR + 1} uses ${COLOR_NAMES[pickedColors[missR]]} ${SHAPE_NAMES[pickedShapes[missR]]}s, and Column ${missC + 1} has ${missC + 1}× count.`,
                gridSize: 3,
                grid,
                missingIndex,
                tileChoices,
                choices,
                answer
            };
        }

        const rotShape = 'triangle';
        const rots = [0, 90, 180];
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
                const idx = r * 3 + c;
                grid.push(idx === missingIndex ? null : makeTile(rotShape, pickedColors[r], 1, rots[c]));
            }
        }
        const ansTile = makeTile(rotShape, pickedColors[missR], 1, rots[missC]);
        const candidates = [
            { shape: rotShape, color: pickedColors[missR], rotation: rots[(missC + 1) % 3] },
            { shape: rotShape, color: pickedColors[missR], rotation: 270 },
            { shape: rotShape, color: pickedColors[(missR + 1) % 3], rotation: rots[missC] },
            { shape: rotShape, color: pickedColors[(missR + 2) % 3], rotation: rots[missC] }
        ];
        const { tileChoices, choices, answer } = buildTileChoices(rng, ansTile, candidates);
        return {
            key: `proc_g5_mat_rot_${pickedColors.join('')}_${missingIndex}`,
            grade: 5,
            station: 'matrix',
            prompt: 'Complete the Rotation Matrix (+90° clockwise across each row)',
            rule: `Row ${missR + 1} = ${COLOR_NAMES[pickedColors[missR]]} Triangle at ${rots[missC]}°`,
            hint: `Each column turns +90° clockwise: 0° → 90° → 180°.`,
            gridSize: 3,
            grid,
            missingIndex,
            tileChoices,
            choices,
            answer
        };
    }

    function generateStation(grade, stationType, seedOrRng) {
        const rng = createRng(seedOrRng);
        const g = normalizeGrade(grade);
        if (stationType === 'conveyor') return generateConveyor(g, rng);
        if (stationType === 'machine') return generateMachine(g, rng);
        return generateMatrix(g, rng);
    }

    function serializeMissedItem(station) {
        if (!station) return null;
        const meta = {
            grade: station.grade,
            station: station.station,
            hint: station.hint || '',
            choices: Array.isArray(station.choices) ? station.choices.slice() : []
        };
        if (station.station === 'conveyor') {
            meta.sequence = station.sequence;
            meta.missingIndex = station.missingIndex;
            meta.deltas = station.deltas;
        } else if (station.station === 'machine') {
            meta.mode = station.mode;
            meta.pairs = station.pairs;
            meta.targetIn = station.targetIn;
        } else if (station.station === 'matrix') {
            meta.gridSize = station.gridSize;
            meta.grid = station.grid;
            meta.missingIndex = station.missingIndex;
            meta.tileChoices = station.tileChoices;
        }
        return {
            item: `${station.prompt} — ${station.answer}`,
            key: station.key,
            prompt: station.prompt,
            rule: station.rule,
            answer: station.answer,
            meta
        };
    }

    function buildMissedStation(entry, fallbackGrade = 3, rng = Math.random) {
        if (!entry) return null;
        const eKey = String(entry.key || '').trim();
        const curated = templates.find(t => t.key === eKey);
        if (curated) {
            return {
                ...curated,
                choices: shuffle(rng, curated.choices),
                tileChoices: curated.tileChoices ? shuffle(rng, curated.tileChoices) : undefined,
                isMissedReplay: true
            };
        }
        const meta = entry.meta && typeof entry.meta === 'object' ? entry.meta : null;
        if (meta && Array.isArray(meta.choices) && meta.choices.length === 4 && entry.prompt && entry.answer) {
            return {
                key: eKey || entry.prompt,
                grade: normalizeGrade(meta.grade || fallbackGrade),
                station: meta.station || 'conveyor',
                prompt: entry.prompt,
                rule: entry.rule || 'Decode the pattern rule',
                hint: meta.hint || (entry.rule ? `Rule hint: ${entry.rule}` : 'Look closely at the step between items.'),
                choices: shuffle(rng, meta.choices),
                answer: entry.answer,
                sequence: meta.sequence,
                missingIndex: meta.missingIndex,
                deltas: meta.deltas,
                mode: meta.mode,
                pairs: meta.pairs,
                targetIn: meta.targetIn,
                gridSize: meta.gridSize,
                grid: meta.grid,
                tileChoices: meta.tileChoices ? shuffle(rng, meta.tileChoices) : undefined,
                isMissedReplay: true
            };
        }
        // Fallback reconstruction if only { key, prompt/item, rule, answer } exists
        const rawPrompt = entry.prompt || String(entry.item || '').split(' — ')[0].trim();
        const rawAnswer = entry.answer || String(entry.item || '').split(' — ')[1] || '';
        if (!rawPrompt || !rawAnswer) return null;
        const numAns = Number(rawAnswer);
        const choices = !Number.isNaN(numAns) && rawAnswer.trim() !== ''
            ? buildNumericChoices(rng, numAns, [-4, -2, -1, 1, 2, 4])
            : buildRuleChoices(rng, rawAnswer, ['+2', '+5', '×2', '×3']);
        const seqMatch = rawPrompt.match(/:\s*([^.]+)$/);
        const parsedSeq = seqMatch
            ? seqMatch[1].split(',').map(s => s.trim()).filter(Boolean)
            : [];
        const hasValidSeq = parsedSeq.length >= 2 && parsedSeq.includes('?');
        const sequence = hasValidSeq ? parsedSeq : ['?'];
        const missingIndex = hasValidSeq ? parsedSeq.indexOf('?') : 0;
        return {
            key: eKey || rawPrompt,
            grade: normalizeGrade(fallbackGrade),
            station: 'conveyor',
            prompt: rawPrompt,
            rule: entry.rule || 'Find the pattern rule',
            hint: entry.rule ? `Rule hint: ${entry.rule}` : 'Check the step between terms.',
            sequence,
            missingIndex,
            deltas: [entry.rule || '?'],
            choices,
            answer: rawAnswer,
            isMissedReplay: true
        };
    }

    function generateRun(grade, options = {}) {
        const g = normalizeGrade(grade);
        const count = Math.max(1, Number(options.count) || 10);
        const rng = createRng(options.seed);
        const recentSet = new Set(Array.isArray(options.recentKeys) ? options.recentKeys : []);
        const usedKeys = new Set();
        const run = [];

        // 1. Prioritize missed items for ?practice=missed replay
        if (Array.isArray(options.missedEntries) && options.missedEntries.length > 0) {
            for (const entry of options.missedEntries) {
                if (run.length >= count) break;
                const rebuilt = buildMissedStation(entry, g, rng);
                if (rebuilt && !usedKeys.has(rebuilt.key)) {
                    usedKeys.add(rebuilt.key);
                    run.push(rebuilt);
                }
            }
        }

        // 2. Mix curated templates (up to 3 per run, respecting grade & recentKeys)
        const curatedPool = shuffle(
            rng,
            templates.filter(t => t.grade === g && !recentSet.has(t.key) && !usedKeys.has(t.key))
        );
        const targetCurated = Math.min(3, curatedPool.length, count - run.length);
        for (let i = 0; i < targetCurated; i++) {
            const tpl = curatedPool[i];
            usedKeys.add(tpl.key);
            run.push({
                ...tpl,
                choices: shuffle(rng, tpl.choices),
                tileChoices: tpl.tileChoices ? shuffle(rng, tpl.tileChoices) : undefined
            });
        }

        // 3. Fill remaining slots with balanced procedural stations across all 3 types
        const stationOrder = ['conveyor', 'machine', 'matrix'];
        let cursor = 0;
        let guard = 0;
        while (run.length < count && guard < 200) {
            guard++;
            const stType = stationOrder[cursor % stationOrder.length];
            cursor++;
            const generated = generateStation(g, stType, rng);
            if (!usedKeys.has(generated.key) && !recentSet.has(generated.key)) {
                usedKeys.add(generated.key);
                run.push(generated);
            }
        }

        // Fallback if recentSet exhausted small pools
        while (run.length < count) {
            const stType = stationOrder[cursor % stationOrder.length];
            cursor++;
            const generated = generateStation(g, stType, rng);
            if (!usedKeys.has(generated.key)) {
                usedKeys.add(generated.key);
                run.push(generated);
            }
        }

        // Keep missed replay items at the front, shuffle the rest
        const replayPrefix = run.filter(s => s.isMissedReplay);
        const freshSuffix = shuffle(rng, run.filter(s => !s.isMissedReplay));
        return [...replayPrefix, ...freshSuffix];
    }

    global.ArcadeDB.logic = {
        templates,
        SHAPES,
        COLORS,
        SHAPE_NAMES,
        COLOR_NAMES,
        tileLabel,
        generateStation,
        generateRun,
        serializeMissedItem,
        buildMissedStation
    };
})(typeof window !== 'undefined' ? window : globalThis);
