(function (global) {
    'use strict';

    const MAX_PROMPT_CHARS = 140;
    const MAX_CHOICE_CHARS = 28;
    const EXCLUDED_BANKS = Object.freeze(['starMarket', 'logic']);

    function normalizeGrade(grade) {
        const n = Number(grade);
        return (n === 3 || n === 4 || n === 5) ? n : 4;
    }

    function createRng(seedOrRng) {
        if (typeof seedOrRng === 'function') return seedOrRng;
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

    function shuffle(rng, arr) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = out[i];
            out[i] = out[j];
            out[j] = tmp;
        }
        return out;
    }

    function isReadableItem(item) {
        if (!item || typeof item !== 'object') return false;
        if (typeof item.prompt !== 'string') return false;
        const prompt = item.prompt.trim();
        if (!prompt || prompt.length > MAX_PROMPT_CHARS) return false;
        if (!Array.isArray(item.choices)) return false;
        if (item.choices.length !== 3 && item.choices.length !== 4) return false;
        const seen = new Set();
        for (let i = 0; i < item.choices.length; i++) {
            const c = item.choices[i];
            if (typeof c !== 'string') return false;
            const trimmed = c.trim();
            if (!trimmed || trimmed.length > MAX_CHOICE_CHARS) return false;
            if (seen.has(trimmed)) return false;
            seen.add(trimmed);
        }
        return true;
    }

    function normalizeItem(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const grade = normalizeGrade(raw.grade);
        const prompt = String(raw.prompt || '').trim();
        const choices = Array.isArray(raw.choices) ? raw.choices.map((c) => String(c).trim()) : [];
        const answerIndex = Number(raw.answerIndex);
        if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= choices.length) {
            return null;
        }
        if (EXCLUDED_BANKS.indexOf(raw.sourceBank) !== -1) return null;
        if (!isReadableItem({ prompt, choices })) return null;
        const meta = raw.meta && typeof raw.meta === 'object'
            ? Object.assign({}, raw.meta, { subject: raw.subject || 'math', grade })
            : { subject: raw.subject || 'math', bank: raw.sourceBank || 'unknown', grade, seed: String(raw.id || raw.key || '0') };
        return {
            id: String(raw.id || raw.key),
            key: String(raw.key || raw.id),
            subject: raw.subject || 'math',
            grade,
            skillId: raw.skillId || 'math_add_sub',
            standard: raw.standard || `${grade}.OA.1`,
            prompt,
            choices,
            answerIndex,
            explain: String(raw.explain || `The correct answer is ${choices[answerIndex]}.`).trim(),
            sourceBank: raw.sourceBank || 'unknown',
            meta
        };
    }

    function adaptMathTanksWave(wave) {
        if (!wave || !Array.isArray(wave.tanks) || wave.tanks.length < 3 || wave.tanks.length > 4) {
            return null;
        }
        let correctCount = 0;
        let answerIndex = -1;
        const choices = [];
        for (let i = 0; i < wave.tanks.length; i++) {
            const t = wave.tanks[i];
            if (!t || t.glyph) return null;
            const label = String(t.label || '').trim();
            if (!label) return null;
            choices.push(label);
            if (t.correct) {
                correctCount++;
                answerIndex = i;
            }
        }
        if (correctCount !== 1 || answerIndex < 0) return null;

        const grade = normalizeGrade(wave.grade);
        const prompt = String(wave.prompt || '').replace(/^SHOOT:\s*/i, '').trim();
        const explain = (wave.tanks[answerIndex] && wave.tanks[answerIndex].explain) ||
            `${choices[answerIndex]} matches "${prompt}".`;
        const meta = wave.reconstructMeta || { grade, generator: 'unknown', seed: 1 };

        return normalizeItem({
            id: `sd_mt_g${grade}_${meta.generator || 'gen'}_${meta.seed || 1}`,
            key: `math:MATH_TANKS_BANK:g${grade}:${meta.generator || 'gen'}:${meta.seed || 1}`,
            subject: 'math',
            grade,
            skillId: wave.skillId || 'math_multiplication',
            standard: wave.standard || `${grade}.OA.4`,
            prompt,
            choices,
            answerIndex,
            explain,
            sourceBank: 'MATH_TANKS_BANK',
            meta: {
                subject: 'math',
                bank: 'MATH_TANKS_BANK',
                grade,
                generator: meta.generator || null,
                seed: meta.seed || 1
            }
        });
    }

    function buildFractionPool(grade, fractionBank, rng) {
        const g = normalizeGrade(grade);
        const out = [];
        if (!fractionBank || !fractionBank.gradeConfig) return out;
        const cfg = fractionBank.gradeConfig[g] || fractionBank.gradeConfig[4];
        const allowed = new Set(cfg.denoms || []);

        const equivList = Array.isArray(fractionBank.equiv) ? fractionBank.equiv : [];
        for (let i = 0; i < equivList.length; i++) {
            const p = equivList[i];
            if (!allowed.has(p.denom) || !allowed.has(p.targetDenom)) continue;
            const factor = p.targetDenom / p.denom;
            if (!Number.isInteger(factor) || factor <= 1) continue;
            const targetNum = p.num * factor;
            const correctLabel = `${targetNum}/${p.targetDenom}`;
            const distractorNums = new Set([targetNum]);
            const candidates = [targetNum + 1, targetNum - 1, targetNum + 2, p.num + 1, p.num];
            const choiceList = [correctLabel];
            for (let c = 0; c < candidates.length && choiceList.length < 4; c++) {
                const n = candidates[c];
                if (n > 0 && n < p.targetDenom && !distractorNums.has(n)) {
                    distractorNums.add(n);
                    choiceList.push(`${n}/${p.targetDenom}`);
                }
            }
            let step = 1;
            while (choiceList.length < 4) {
                const n = targetNum + step;
                if (n > 0 && !distractorNums.has(n)) {
                    distractorNums.add(n);
                    choiceList.push(`${n}/${p.targetDenom}`);
                }
                step++;
            }
            const shuffled = shuffle(rng, choiceList);
            const item = normalizeItem({
                id: `sd_frac_g${g}_eq_${i}`,
                key: `math:fractionBank:g${g}:equiv:${i}`,
                subject: 'math',
                grade: g,
                skillId: 'math_fractions',
                standard: g === 3 ? '3.NF.3' : g === 4 ? '4.NF.1' : '5.NF.1',
                prompt: `Which fraction equals ${p.num}/${p.denom}?`,
                choices: shuffled,
                answerIndex: shuffled.indexOf(correctLabel),
                explain: `Multiply top and bottom of ${p.num}/${p.denom} by ${factor} to get ${correctLabel}.`,
                sourceBank: 'fractionBank',
                meta: { subject: 'math', bank: 'fractionBank', grade: g, kind: 'equiv', index: i }
            });
            if (item) out.push(item);
        }

        const compareList = Array.isArray(fractionBank.compare) ? fractionBank.compare : [];
        for (let i = 0; i < compareList.length; i++) {
            const p = compareList[i];
            const a = p.a;
            const b = p.b;
            if (!allowed.has(a[1]) || !allowed.has(b[1])) continue;
            if (!cfg.allowImproper && (a[0] > a[1] || b[0] > b[1])) continue;
            const choices = ['<', '>', '='];
            const answerIndex = choices.indexOf(p.op);
            if (answerIndex < 0) continue;
            const item = normalizeItem({
                id: `sd_frac_g${g}_cmp_${i}`,
                key: `math:fractionBank:g${g}:compare:${i}`,
                subject: 'math',
                grade: g,
                skillId: 'math_fractions',
                standard: g === 3 ? '3.NF.3' : g === 4 ? '4.NF.2' : '5.NF.1',
                prompt: `Compare: ${a[0]}/${a[1]}  ?  ${b[0]}/${b[1]}`,
                choices,
                answerIndex,
                explain: `${a[0]}/${a[1]} is ${p.op === '<' ? 'less than' : p.op === '>' ? 'greater than' : 'equal to'} ${b[0]}/${b[1]}.`,
                sourceBank: 'fractionBank',
                meta: { subject: 'math', bank: 'fractionBank', grade: g, kind: 'compare', index: i }
            });
            if (item) out.push(item);
        }

        return shuffle(rng, out);
    }

    function makeNumericChoices(rng, answer, offsets) {
        const used = new Set([String(answer)]);
        const list = [String(answer)];
        const pool = shuffle(rng, offsets);
        for (let i = 0; i < pool.length && list.length < 4; i++) {
            const val = answer + pool[i];
            if (val >= 0 && !used.has(String(val))) {
                used.add(String(val));
                list.push(String(val));
            }
        }
        let step = 1;
        while (list.length < 4) {
            const val = answer + step;
            if (!used.has(String(val))) {
                used.add(String(val));
                list.push(String(val));
            }
            step++;
        }
        const shuffled = shuffle(rng, list);
        return { choices: shuffled, answerIndex: shuffled.indexOf(String(answer)) };
    }

    function generateArithmeticItem(grade, seed) {
        const g = normalizeGrade(grade);
        const numericSeed = (Number(seed) >>> 0) || 1;
        const rng = createRng(numericSeed);
        const opRoll = rng();

        let prompt, answer, skillId, standard, explain, offsets;

        if (g === 3) {
            if (opRoll < 0.35) {
                const a = randInt(rng, 24, 185);
                const b = randInt(rng, 15, 98);
                if (rng() < 0.5) {
                    answer = a + b;
                    prompt = `What is ${a} + ${b}?`;
                    explain = `${a} + ${b} = ${answer}.`;
                } else {
                    const big = Math.max(a, b);
                    const small = Math.min(a, b);
                    answer = big - small;
                    prompt = `What is ${big} − ${small}?`;
                    explain = `${big} − ${small} = ${answer}.`;
                }
                skillId = 'math_add_sub';
                standard = '3.NBT.2';
                offsets = [-10, -2, -1, 1, 2, 10];
            } else if (opRoll < 0.7) {
                const a = randInt(rng, 3, 9);
                const b = randInt(rng, 3, 9);
                answer = a * b;
                prompt = `What is ${a} × ${b}?`;
                explain = `${a} groups of ${b} equals ${answer}.`;
                skillId = 'math_multiplication';
                standard = '3.OA.7';
                offsets = [-a, -b, -1, 1, b, a];
            } else {
                const b = randInt(rng, 2, 9);
                const q = randInt(rng, 3, 9);
                const a = b * q;
                answer = q;
                prompt = `What is ${a} ÷ ${b}?`;
                explain = `Because ${b} × ${q} = ${a}, ${a} ÷ ${b} = ${q}.`;
                skillId = 'math_division';
                standard = '3.OA.2';
                offsets = [-2, -1, 1, 2, 3];
            }
        } else if (g === 4) {
            if (opRoll < 0.3) {
                const a = randInt(rng, 120, 680);
                const b = randInt(rng, 45, 290);
                answer = a + b;
                prompt = `What is ${a} + ${b}?`;
                explain = `${a} + ${b} = ${answer}.`;
                skillId = 'math_add_sub';
                standard = '4.NBT.4';
                offsets = [-100, -10, -1, 1, 10, 100];
            } else if (opRoll < 0.65) {
                const a = randInt(rng, 12, 29);
                const b = randInt(rng, 4, 9);
                answer = a * b;
                prompt = `What is ${a} × ${b}?`;
                explain = `${a} × ${b} = ${answer}.`;
                skillId = 'math_multiplication';
                standard = '4.NBT.5';
                offsets = [-b, -10, 10, b, 2 * b];
            } else {
                const b = randInt(rng, 4, 12);
                const q = randInt(rng, 6, 15);
                const a = b * q;
                answer = q;
                prompt = `What is ${a} ÷ ${b}?`;
                explain = `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`;
                skillId = 'math_division';
                standard = '4.NBT.6';
                offsets = [-2, -1, 1, 2, 4];
            }
        } else {
            if (opRoll < 0.45) {
                const a = randInt(rng, 2, 8);
                const b = randInt(rng, 2, 6);
                const c = randInt(rng, 3, 12);
                if (rng() < 0.5) {
                    answer = a + b * c;
                    prompt = `Evaluate: ${a} + ${b} × ${c}`;
                    explain = `Multiply first: ${b} × ${c} = ${b * c}. Then add ${a}: ${answer}.`;
                } else {
                    answer = (a + b) * c;
                    prompt = `Evaluate: (${a} + ${b}) × ${c}`;
                    explain = `Parentheses first: ${a} + ${b} = ${a + b}. Then multiply by ${c}: ${answer}.`;
                }
                skillId = 'math_order_of_ops';
                standard = '5.OA.1';
                offsets = [-c, -a, 2, c, (a + b) + c - answer];
            } else if (opRoll < 0.75) {
                const a = randInt(rng, 14, 32);
                const b = randInt(rng, 6, 12);
                answer = a * b;
                prompt = `What is ${a} × ${b}?`;
                explain = `${a} × ${b} = ${answer}.`;
                skillId = 'math_multiplication';
                standard = '5.NBT.5';
                offsets = [-b, -10, 10, b, 20];
            } else {
                const b = randInt(rng, 6, 15);
                const q = randInt(rng, 8, 24);
                const a = b * q;
                answer = q;
                prompt = `What is ${a} ÷ ${b}?`;
                explain = `${b} × ${q} = ${a}, so ${a} ÷ ${b} = ${q}.`;
                skillId = 'math_division';
                standard = '5.NBT.6';
                offsets = [-3, -1, 1, 2, 4];
            }
        }

        const picked = makeNumericChoices(rng, answer, offsets);
        return normalizeItem({
            id: `sd_arith_g${g}_${numericSeed}`,
            key: `math:proceduralArithmetic:g${g}:${numericSeed}`,
            subject: 'math',
            grade: g,
            skillId,
            standard,
            prompt,
            choices: picked.choices,
            answerIndex: picked.answerIndex,
            explain,
            sourceBank: 'proceduralArithmetic',
            meta: { subject: 'math', bank: 'proceduralArithmetic', grade: g, seed: numericSeed }
        });
    }

    function buildMathQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};

        const tankItems = [];
        if (db.MATH_TANKS_BANK && typeof db.MATH_TANKS_BANK.generateWave === 'function') {
            for (let i = 0; i < count * 3 && tankItems.length < count; i++) {
                const waveSeed = seed + 17 + i * 13;
                const wave = db.MATH_TANKS_BANK.generateWave(grade, 'number', waveSeed);
                const adapted = adaptMathTanksWave(wave);
                if (adapted) tankItems.push(adapted);
            }
        }

        const fractionItems = buildFractionPool(grade, db.fractionBank, rng);

        const queue = [];
        const usedKeys = new Set();
        let ti = 0;
        let fi = 0;
        let ai = 0;

        while (queue.length < count) {
            const slot = queue.length % 3;
            let item = null;

            if (slot === 0 && ti < tankItems.length) {
                item = tankItems[ti++];
            } else if (slot === 1 && fi < fractionItems.length) {
                item = fractionItems[fi++];
            } else {
                item = generateArithmeticItem(grade, seed + 503 + ai * 29);
                ai++;
            }

            if (!item || usedKeys.has(item.key)) {
                item = generateArithmeticItem(grade, seed + 997 + ai * 37);
                ai++;
            }

            if (item) {
                usedKeys.add(item.key);
                queue.push(item);
            }
        }

        return queue;
    }

    global.SparkDashCurriculum = Object.freeze({
        MAX_PROMPT_CHARS,
        MAX_CHOICE_CHARS,
        EXCLUDED_BANKS,
        normalizeGrade,
        isReadableItem,
        adaptMathTanksWave,
        generateArithmeticItem,
        buildMathQueue
    });
})(typeof window !== 'undefined' ? window : globalThis);
