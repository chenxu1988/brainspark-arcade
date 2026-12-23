(function (global) {
    'use strict';

    const MAX_PROMPT_CHARS = 140;
    const MAX_CHOICE_CHARS = 28;
    const WEAK_SKILL_CAP = 0.65;
    const NON_WEAK_FLOOR = 0.35;
    const EXCLUDED_BANKS = Object.freeze([
        'starMarket',
        'logic',
        'dinoSentences',
        'readingBank',
        'FOSSIL_MINER_BANK'
    ]);

    const ZONES = Object.freeze({
        math: Object.freeze({
            id: 'math',
            slug: 'emerald_circuit',
            name: 'Emerald Circuit',
            subjectLabel: 'MATH',
            badge: 'MATH ZONE • EMERALD CIRCUIT',
            menuLabel: 'Emerald Circuit — Math'
        }),
        ela: Object.freeze({
            id: 'ela',
            slug: 'cloudspire_library',
            name: 'Cloudspire Library',
            subjectLabel: 'ELA',
            badge: 'ELA ZONE • CLOUDSPIRE LIBRARY',
            menuLabel: 'Cloudspire Library — ELA'
        }),
        science: Object.freeze({
            id: 'science',
            slug: 'volt_canyon',
            name: 'Volt Canyon',
            subjectLabel: 'SCI',
            badge: 'SCIENCE ZONE • VOLT CANYON',
            menuLabel: 'Volt Canyon — Science'
        }),
        history: Object.freeze({
            id: 'history',
            slug: 'sunstone_ruins',
            name: 'Sunstone Ruins',
            subjectLabel: 'HIST',
            badge: 'HISTORY ZONE • SUNSTONE RUINS',
            menuLabel: 'Sunstone Ruins — History'
        }),
        mixed: Object.freeze({
            id: 'mixed',
            slug: 'starlight_speedway',
            name: 'Starlight Speedway',
            subjectLabel: 'MIX',
            badge: 'MIXED TRACK • STARLIGHT SPEEDWAY',
            menuLabel: 'Starlight Speedway — Mixed Track'
        })
    });

    function normalizeZone(zone) {
        const key = String(zone || 'math').toLowerCase().trim();
        return Object.prototype.hasOwnProperty.call(ZONES, key) ? key : 'math';
    }

    function normalizeGrade(grade, allowGrade6) {
        const n = Number(grade);
        if (n === 6 && allowGrade6) return 6;
        return (n === 3 || n === 4 || n === 5) ? n : 4;
    }

    function hashString(str) {
        const s = String(str || '');
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0) || 1;
    }

    function isGrade6Allowed(grade, opts) {
        if (Number(grade) !== 5) return false;
        if (opts && opts.practiceMode) return false;
        if (opts && typeof opts.allowGrade6 === 'boolean') return opts.allowGrade6;
        const shell = (opts && opts.shell) || global.ArcadeShell || null;
        if (shell && typeof shell.shouldLoadGrade6Bank === 'function') {
            try {
                return Boolean(shell.shouldLoadGrade6Bank({
                    grade: 5,
                    skillIds: Array.isArray(opts && opts.skillIds) ? opts.skillIds : [],
                    practiceMode: Boolean(opts && opts.practiceMode)
                }));
            } catch (_err) {
                return false;
            }
        }
        return false;
    }

    function getFastTrackChecker(opts, grade) {
        const ftRaw = opts && opts.fastTrackedSkills;
        const ftSet = new Set();
        if (ftRaw instanceof Set) {
            ftRaw.forEach((s) => ftSet.add(String(s)));
        } else if (Array.isArray(ftRaw)) {
            ftRaw.forEach((s) => ftSet.add(String(s)));
        } else if (ftRaw && typeof ftRaw === 'object') {
            Object.keys(ftRaw).forEach((k) => { if (ftRaw[k]) ftSet.add(k); });
        }
        const hook = (opts && typeof opts.isSkillFastTracked === 'function')
            ? opts.isSkillFastTracked
            : null;
        const shell = (opts && opts.shell) || global.ArcadeShell || null;
        const shellHook = (!hook && shell && typeof shell.isSkillFastTracked === 'function')
            ? shell.isSkillFastTracked
            : null;

        return function isFastTracked(skillId) {
            if (!skillId) return false;
            if (ftSet.has(skillId)) return true;
            if (hook) return Boolean(hook(skillId, grade));
            if (shellHook) {
                try { return Boolean(shellHook(skillId, grade)); } catch (_err) { return false; }
            }
            return false;
        };
    }

    function normalizeSkillWeights(rawWeights, weakSkills) {
        if (!rawWeights || typeof rawWeights !== 'object') return null;
        const keys = Object.keys(rawWeights).filter((k) => Number(rawWeights[k]) > 0);
        if (keys.length === 0) return null;

        const weakSet = new Set(Array.isArray(weakSkills) ? weakSkills : []);
        const totalRaw = keys.reduce((acc, k) => acc + Number(rawWeights[k]), 0);
        if (totalRaw <= 0) return null;

        const out = {};
        let weakSum = 0;
        let nonWeakSum = 0;
        for (let i = 0; i < keys.length; i++) {
            const k = keys[i];
            const w = Number(rawWeights[k]) / totalRaw;
            out[k] = w;
            if (weakSet.has(k)) weakSum += w;
            else nonWeakSum += w;
        }

        // Enforce 65% weak cap / 35% non-weak floor when both groups are present
        if (weakSum > WEAK_SKILL_CAP && nonWeakSum > 0) {
            const weakScale = WEAK_SKILL_CAP / weakSum;
            const nonWeakScale = NON_WEAK_FLOOR / nonWeakSum;
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                out[k] = weakSet.has(k) ? out[k] * weakScale : out[k] * nonWeakScale;
            }
        }
        return out;
    }

    function pickWeightedKey(keys, weights, rng) {
        if (!keys.length) return null;
        if (!weights) return keys[Math.floor(rng() * keys.length)];
        let sum = 0;
        for (let i = 0; i < keys.length; i++) sum += Number(weights[keys[i]]) || 0;
        if (sum <= 0) return keys[Math.floor(rng() * keys.length)];
        const r = rng() * sum;
        let acc = 0;
        for (let i = 0; i < keys.length; i++) {
            acc += Number(weights[keys[i]]) || 0;
            if (r < acc) return keys[i];
        }
        return keys[keys.length - 1];
    }

    function applyAdaptiveSelection(pool, count, opts, rng, grade) {
        if (!Array.isArray(pool) || pool.length === 0) return [];
        const hasFastTrack = Boolean(
            (opts && opts.fastTrackedSkills) ||
            (opts && typeof opts.isSkillFastTracked === 'function')
        );
        const hasWeights = Boolean(opts && opts.skillWeights && typeof opts.skillWeights === 'object');
        if (!hasFastTrack && !hasWeights) {
            return pool.slice(0, count);
        }

        const isFt = getFastTrackChecker(opts, grade);
        const weights = hasWeights ? normalizeSkillWeights(opts.skillWeights, opts.weakSkills) : null;

        const nonFt = [];
        const ft = [];
        for (let i = 0; i < pool.length; i++) {
            const it = pool[i];
            if (!it) continue;
            if (isFt(it.skillId)) ft.push(it);
            else nonFt.push(it);
        }

        const selectFromBucket = (bucket, needed) => {
            if (needed <= 0 || bucket.length === 0) return [];
            if (!weights) return bucket.slice(0, needed);

            const bySkill = {};
            for (let i = 0; i < bucket.length; i++) {
                const it = bucket[i];
                if (!bySkill[it.skillId]) bySkill[it.skillId] = [];
                bySkill[it.skillId].push(it);
            }
            const picked = [];
            while (picked.length < needed) {
                const availSkills = Object.keys(bySkill).filter((sk) => bySkill[sk].length > 0);
                if (availSkills.length === 0) break;
                const chosenSkill = pickWeightedKey(availSkills, weights, rng);
                const list = bySkill[chosenSkill];
                picked.push(list.shift());
            }
            return picked;
        };

        const out = selectFromBucket(nonFt, count);
        if (out.length < count) {
            out.push(...selectFromBucket(ft, count - out.length));
        }
        return out;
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

    function normalizeItem(raw, allowGrade6) {
        if (!raw || typeof raw !== 'object') return null;
        const grade = normalizeGrade(raw.grade, allowGrade6);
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

    function generateGrade6StretchItem(seed) {
        const numericSeed = (Number(seed) >>> 0) || 1;
        const rng = createRng(numericSeed);
        const roll = rng();
        let prompt, answer, skillId, standard, explain, offsets;

        if (roll < 0.4) {
            const base = randInt(rng, 2, 7);
            const exp = roll < 0.2 ? 2 : 3;
            const addend = randInt(rng, 4, 25);
            const pow = Math.pow(base, exp);
            answer = pow + addend;
            prompt = `Grade 6+ Challenge: ${base}^${exp} + ${addend}`;
            explain = `${base}^${exp} = ${pow}, and ${pow} + ${addend} = ${answer}.`;
            skillId = 'math_order_of_ops';
            standard = '6.EE.1';
            offsets = [-base, -2, 2, base, addend];
        } else if (roll < 0.75) {
            const pcts = [10, 20, 25, 50, 75];
            const pct = pcts[randInt(rng, 0, pcts.length - 1)];
            const mult = randInt(rng, 2, 12);
            const whole = mult * (pct === 25 || pct === 75 ? 4 : pct === 20 ? 5 : pct === 10 ? 10 : 2);
            answer = Math.round((pct / 100) * whole);
            prompt = `Grade 6+ Challenge: What is ${pct}% of ${whole}?`;
            explain = `${pct}% of ${whole} is (${pct} / 100) × ${whole} = ${answer}.`;
            skillId = 'math_multiplication';
            standard = '6.RP.3';
            offsets = [-4, -2, 2, 4, 5, 10];
        } else {
            const a = randInt(rng, 12, 36);
            const b = randInt(rng, 3, 9);
            const c = randInt(rng, 2, 6);
            answer = a * b - c * c;
            prompt = `Grade 6+ Challenge: ${a} × ${b} − ${c}^2`;
            explain = `${a} × ${b} = ${a * b} and ${c}^2 = ${c * c}. Subtract to get ${answer}.`;
            skillId = 'math_order_of_ops';
            standard = '6.EE.1';
            offsets = [-c, -2, 2, c, 10];
        }

        const picked = makeNumericChoices(rng, answer, offsets);
        return normalizeItem({
            id: `sd_g6stretch_${numericSeed}`,
            key: `math:grade6Stretch:g6:${numericSeed}`,
            subject: 'math',
            grade: 6,
            skillId,
            standard,
            prompt,
            choices: picked.choices,
            answerIndex: picked.answerIndex,
            explain,
            sourceBank: 'grade6Stretch',
            meta: { subject: 'math', bank: 'grade6Stretch', grade: 6, seed: numericSeed }
        }, true);
    }

    function buildMathQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const allowG6 = isGrade6Allowed(grade, opts);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};
        const hasAdaptive = Boolean(
            opts.fastTrackedSkills ||
            typeof opts.isSkillFastTracked === 'function' ||
            (opts.skillWeights && typeof opts.skillWeights === 'object')
        );
        const targetPoolSize = hasAdaptive ? Math.max(count * 3, 24) : count;

        const tankItems = [];
        if (db.MATH_TANKS_BANK && typeof db.MATH_TANKS_BANK.generateWave === 'function') {
            for (let i = 0; i < targetPoolSize * 2 && tankItems.length < targetPoolSize; i++) {
                const waveSeed = seed + 17 + i * 13;
                let wave = db.MATH_TANKS_BANK.generateWave(grade, 'number', waveSeed);
                // Re-generate through reconstruct() so the emitted wave matches fresh-RNG missed-item reconstruction
                if (wave && wave.reconstructMeta && typeof db.MATH_TANKS_BANK.reconstruct === 'function') {
                    const canon = db.MATH_TANKS_BANK.reconstruct(wave.reconstructMeta);
                    if (canon) wave = canon;
                }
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

        while (queue.length < targetPoolSize) {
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

        const selected = hasAdaptive
            ? applyAdaptiveSelection(queue, count, opts, rng, grade)
            : queue.slice(0, count);

        // Inject Grade 6+ stretch items strictly when entitled on Grade 5
        if (allowG6 && grade === 5) {
            const stretchCount = Math.max(1, Math.min(3, Math.floor(selected.length / 4)));
            for (let i = 0; i < stretchCount; i++) {
                const replaceIdx = Math.min(selected.length - 1, (i + 1) * 3 - 1);
                const g6Item = generateGrade6StretchItem(seed + 1301 + i * 41);
                if (g6Item) selected[replaceIdx] = g6Item;
            }
        }

        return selected;
    }

    function normalizeBankMcq(raw, subject, sourceBank, skillId, standard, keyPrefix, index, rng, extraMeta) {
        if (!raw || typeof raw !== 'object') return null;
        if (EXCLUDED_BANKS.indexOf(sourceBank) !== -1) return null;
        const grade = normalizeGrade(raw.grade);
        const prompt = String(raw.prompt || '').trim();
        const rawChoices = Array.isArray(raw.choices) ? raw.choices.map((c) => String(c).trim()) : [];
        const answerText = raw.answer !== undefined ? String(raw.answer).trim() : '';
        if (!answerText || rawChoices.indexOf(answerText) === -1) return null;
        const choices = rng ? shuffle(rng, rawChoices) : rawChoices;
        const answerIndex = choices.indexOf(answerText);
        if (answerIndex < 0) return null;
        const itemKey = String(raw.key || raw.id || index);
        const explain = String(raw.explain || raw.explanation || `The correct answer is ${answerText}.`).trim();
        const meta = Object.assign({
            subject,
            bank: sourceBank,
            grade,
            seed: itemKey
        }, extraMeta && typeof extraMeta === 'object' ? extraMeta : null);
        return normalizeItem({
            id: `sd_${keyPrefix}_g${grade}_${index}`,
            key: `${subject}:${sourceBank}:g${grade}:${itemKey}`,
            subject,
            grade,
            skillId,
            standard,
            prompt,
            choices,
            answerIndex,
            explain,
            sourceBank,
            meta
        });
    }

    function mapElaSkillAndStandard(raw, grade) {
        const mode = String(raw && raw.mode || '').toLowerCase();
        const isGrammar = mode === 'grammar';
        const skillId = (raw && raw.skillId) ? raw.skillId : (isGrammar ? 'ela_grammar' : 'ela_vocabulary');
        const standard = (raw && raw.standard) ? raw.standard : `${grade}.L.${isGrammar ? '1' : '4'}`;
        return { skillId, standard };
    }

    function buildElaWordsPool(grade, elaWords, rng) {
        const g = normalizeGrade(grade);
        const out = [];
        if (!elaWords || !elaWords.definitions) return out;
        const gradeKey = `grade${g}`;
        const rawList = Array.isArray(elaWords[gradeKey]) ? elaWords[gradeKey] : [];
        const defs = elaWords.definitions;
        const usable = [];
        for (let i = 0; i < rawList.length; i++) {
            const word = String(rawList[i] || '').trim();
            if (!word || word.length > MAX_CHOICE_CHARS) continue;
            const def = defs[word] || defs[word.toLowerCase()];
            if (typeof def !== 'string') continue;
            const cleanDef = def.trim();
            if (!cleanDef) continue;
            const prompt = `Which word matches: "${cleanDef}"?`;
            if (prompt.length > MAX_PROMPT_CHARS) continue;
            usable.push({ word, def: cleanDef, prompt });
        }
        if (usable.length < 4) return out;

        const shuffled = shuffle(rng, usable);
        for (let i = 0; i < shuffled.length; i++) {
            const entry = shuffled[i];
            const choiceSet = new Set([entry.word]);
            const candidates = shuffle(rng, usable.map((u) => u.word));
            const rawChoices = [entry.word];
            for (let c = 0; c < candidates.length && rawChoices.length < 4; c++) {
                const w = candidates[c];
                if (!choiceSet.has(w)) {
                    choiceSet.add(w);
                    rawChoices.push(w);
                }
            }
            if (rawChoices.length < 4) continue;
            const choices = shuffle(rng, rawChoices);
            const item = normalizeItem({
                id: `sd_elaword_g${g}_${i}`,
                key: `ela:elaWords:g${g}:${entry.word.toLowerCase()}`,
                subject: 'ela',
                grade: g,
                skillId: 'ela_vocabulary',
                standard: `${g}.L.4`,
                prompt: entry.prompt,
                choices,
                answerIndex: choices.indexOf(entry.word),
                explain: `"${entry.word}" means: ${entry.def}`,
                sourceBank: 'elaWords',
                meta: {
                    subject: 'ela',
                    bank: 'elaWords',
                    grade: g,
                    seed: entry.word.toLowerCase()
                }
            });
            if (item) out.push(item);
        }
        return out;
    }

    function buildElaQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};

        const questPool = [];
        if (Array.isArray(db.wordQuestBank)) {
            const filtered = db.wordQuestBank.filter((r) => Number(r && r.grade) === grade);
            for (let i = 0; i < filtered.length; i++) {
                const raw = filtered[i];
                const meta = mapElaSkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'ela', 'wordQuestBank', meta.skillId, meta.standard, 'wq', i, rng);
                if (item) questPool.push(item);
            }
        }

        const tplPool = [];
        if (typeof db.expandWordQuestTemplates === 'function' && db.templateUtils) {
            const tplSeed = seed + 11;
            const tplCount = count * 2;
            const expanded = db.expandWordQuestTemplates(grade, tplCount, tplSeed);
            for (let i = 0; i < expanded.length; i++) {
                const raw = expanded[i];
                if (Number(raw && raw.grade) !== grade) continue;
                const meta = mapElaSkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'ela', 'wordQuestTemplates', meta.skillId, meta.standard, 'wqt', i, rng, { tplSeed, tplCount });
                if (item) tplPool.push(item);
            }
        }

        const wordPool = buildElaWordsPool(grade, db.elaWords, rng);

        const pools = [shuffle(rng, questPool), shuffle(rng, tplPool), wordPool];
        const idxs = [0, 0, 0];
        const queue = [];
        const usedKeys = new Set();

        let slot = 0;
        let guard = 0;
        while (queue.length < count && guard < count * 8) {
            guard++;
            const pIdx = slot % pools.length;
            slot++;
            const pool = pools[pIdx];
            while (idxs[pIdx] < pool.length && usedKeys.has(pool[idxs[pIdx]].key)) {
                idxs[pIdx]++;
            }
            if (idxs[pIdx] < pool.length) {
                const item = pool[idxs[pIdx]++];
                usedKeys.add(item.key);
                queue.push(item);
            }
        }
        // Top up from any remaining pool item if one bucket ran short
        for (let p = 0; p < pools.length && queue.length < count; p++) {
            while (idxs[p] < pools[p].length && queue.length < count) {
                const item = pools[p][idxs[p]++];
                if (!usedKeys.has(item.key)) {
                    usedKeys.add(item.key);
                    queue.push(item);
                }
            }
        }
        return queue;
    }

    function mapScienceSkillAndStandard(raw, grade) {
        const topic = String(raw && raw.topic || '').toLowerCase();
        let skillId = 'science_earth_space';
        let standard = `${grade}-ESS1-1`;
        if (topic === 'foodchain' || topic === 'life' || topic === 'ecosystems') {
            skillId = 'science_life';
            standard = `${grade}-LS2-1`;
        } else if (topic === 'matter' || topic === 'circuits' || topic === 'physical') {
            skillId = 'science_physical';
            standard = `${grade}-PS1-1`;
        }
        return {
            skillId: (raw && raw.skillId) ? raw.skillId : skillId,
            standard: (raw && raw.standard) ? raw.standard : standard
        };
    }

    function buildScienceQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};

        const bankPool = [];
        if (Array.isArray(db.scienceBank)) {
            const filtered = db.scienceBank.filter((r) => Number(r && r.grade) === grade);
            for (let i = 0; i < filtered.length; i++) {
                const raw = filtered[i];
                const meta = mapScienceSkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'science', 'scienceBank', meta.skillId, meta.standard, 'sci', i, rng);
                if (item) bankPool.push(item);
            }
        }

        const tplPool = [];
        if (typeof db.expandScienceTemplates === 'function' && db.templateUtils) {
            const tplSeed = seed + 23;
            const tplCount = count * 2;
            const expanded = db.expandScienceTemplates(grade, tplCount, tplSeed);
            for (let i = 0; i < expanded.length; i++) {
                const raw = expanded[i];
                if (Number(raw && raw.grade) !== grade) continue;
                const meta = mapScienceSkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'science', 'scienceTemplates', meta.skillId, meta.standard, 'scit', i, rng, { tplSeed, tplCount });
                if (item) tplPool.push(item);
            }
        }

        const pools = [shuffle(rng, bankPool), shuffle(rng, tplPool)];
        const idxs = [0, 0];
        const queue = [];
        const usedKeys = new Set();

        let slot = 0;
        let guard = 0;
        while (queue.length < count && guard < count * 6) {
            guard++;
            const pIdx = slot % 3 === 2 ? 1 : 0;
            slot++;
            const pool = pools[pIdx];
            while (idxs[pIdx] < pool.length && usedKeys.has(pool[idxs[pIdx]].key)) {
                idxs[pIdx]++;
            }
            if (idxs[pIdx] < pool.length) {
                const item = pool[idxs[pIdx]++];
                usedKeys.add(item.key);
                queue.push(item);
            }
        }
        for (let p = 0; p < pools.length && queue.length < count; p++) {
            while (idxs[p] < pools[p].length && queue.length < count) {
                const item = pools[p][idxs[p]++];
                if (!usedKeys.has(item.key)) {
                    usedKeys.add(item.key);
                    queue.push(item);
                }
            }
        }
        return queue;
    }

    function mapHistorySkillAndStandard(raw, grade) {
        const topic = String(raw && raw.topic || '').toLowerCase();
        const isGeo = topic === 'geo' || topic === 'geography';
        return {
            skillId: (raw && raw.skillId) ? raw.skillId : (isGeo ? 'social_geography' : 'social_history_civics'),
            standard: (raw && raw.standard) ? raw.standard : `HSS.${grade}.${isGeo ? '1' : '2'}`
        };
    }

    function buildUsStatesPool(grade, usStatesBank, rng) {
        const g = normalizeGrade(grade);
        const out = [];
        if (!usStatesBank || !Array.isArray(usStatesBank.states) || usStatesBank.states.length === 0) return out;
        const allStates = usStatesBank.states;
        const regionNames = Array.isArray(usStatesBank.regions)
            ? usStatesBank.regions.map((r) => r.name)
            : ['West', 'Southwest', 'Midwest', 'Southeast', 'Northeast'];
        const regionById = {};
        if (Array.isArray(usStatesBank.regions)) {
            for (let i = 0; i < usStatesBank.regions.length; i++) {
                regionById[usStatesBank.regions[i].id] = usStatesBank.regions[i].name;
            }
        }
        const std = (usStatesBank.meta && usStatesBank.meta.standards && usStatesBank.meta.standards[g]) || `HSS.${g}.1`;

        let allowedIds = null;
        if (g === 3 && Array.isArray(usStatesBank.grade3Anchors)) {
            allowedIds = new Set(usStatesBank.grade3Anchors);
        } else if (g === 4 && Array.isArray(usStatesBank.grade4Capitals)) {
            allowedIds = new Set(usStatesBank.grade4Capitals);
        }
        const subset = allowedIds ? allStates.filter((s) => allowedIds.has(s.id)) : allStates.slice();
        const shuffled = shuffle(rng, subset);

        for (let i = 0; i < shuffled.length; i++) {
            const st = shuffled[i];
            if (g === 3) {
                const correctRegion = regionById[st.region] || st.region;
                const others = shuffle(rng, regionNames.filter((n) => n !== correctRegion)).slice(0, 3);
                const choices = shuffle(rng, [correctRegion, ...others]);
                const item = normalizeItem({
                    id: `sd_us_g${g}_${st.id}_${i}`,
                    key: `history:usStatesBank:g${g}:region:${st.id}`,
                    subject: 'history',
                    grade: g,
                    skillId: 'social_geography',
                    standard: std,
                    prompt: `Which U.S. region is ${st.name} in?`,
                    choices,
                    answerIndex: choices.indexOf(correctRegion),
                    explain: `${st.name} is located in the ${correctRegion} region of the United States.`,
                    sourceBank: 'usStatesBank',
                    meta: { subject: 'history', bank: 'usStatesBank', grade: g, seed: st.id }
                });
                if (item) out.push(item);
            } else {
                const others = shuffle(rng, allStates.filter((s) => s.id !== st.id).map((s) => s.capital)).slice(0, 3);
                const choices = shuffle(rng, [st.capital, ...others]);
                const item = normalizeItem({
                    id: `sd_us_g${g}_${st.id}_${i}`,
                    key: `history:usStatesBank:g${g}:capital:${st.id}`,
                    subject: 'history',
                    grade: g,
                    skillId: 'social_geography',
                    standard: std,
                    prompt: `What is the state capital of ${st.name}?`,
                    choices,
                    answerIndex: choices.indexOf(st.capital),
                    explain: `${st.capital} is the capital of ${st.name}.`,
                    sourceBank: 'usStatesBank',
                    meta: { subject: 'history', bank: 'usStatesBank', grade: g, seed: st.id }
                });
                if (item) out.push(item);
            }
        }
        return out;
    }

    function buildHistoryQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};

        const histPool = [];
        if (Array.isArray(db.historyBank)) {
            const filtered = db.historyBank.filter((r) => Number(r && r.grade) === grade);
            for (let i = 0; i < filtered.length; i++) {
                const raw = filtered[i];
                const meta = mapHistorySkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'history', 'historyBank', meta.skillId, meta.standard, 'hist', i, rng);
                if (item) histPool.push(item);
            }
        }

        const histTplPool = [];
        if (typeof db.expandHistoryTemplates === 'function' && db.templateUtils) {
            const tplSeed = seed + 31;
            const tplCount = count * 2;
            const expanded = db.expandHistoryTemplates(grade, tplCount, tplSeed);
            for (let i = 0; i < expanded.length; i++) {
                const raw = expanded[i];
                if (Number(raw && raw.grade) !== grade) continue;
                const meta = mapHistorySkillAndStandard(raw, grade);
                const item = normalizeBankMcq(raw, 'history', 'historyTemplates', meta.skillId, meta.standard, 'histt', i, rng, { tplSeed, tplCount });
                if (item) histTplPool.push(item);
            }
        }

        const usPool = buildUsStatesPool(grade, db.usStatesBank, rng);

        const usTplPool = [];
        if (typeof db.expandUsStatesTemplates === 'function' && db.templateUtils) {
            const tplSeed = seed + 47;
            const tplCount = count * 2;
            const expanded = db.expandUsStatesTemplates(grade, tplCount, tplSeed);
            for (let i = 0; i < expanded.length; i++) {
                const raw = expanded[i];
                if (Number(raw && raw.grade) !== grade) continue;
                const item = normalizeBankMcq(
                    raw,
                    'history',
                    'usStatesTemplates',
                    raw.skillId || 'social_geography',
                    raw.standard || `HSS.${grade}.1`,
                    'ust',
                    i,
                    rng,
                    { tplSeed, tplCount }
                );
                if (item) usTplPool.push(item);
            }
        }

        const pools = [shuffle(rng, histPool), usPool, shuffle(rng, histTplPool), shuffle(rng, usTplPool)];
        const idxs = [0, 0, 0, 0];
        const queue = [];
        const usedKeys = new Set();

        let slot = 0;
        let guard = 0;
        while (queue.length < count && guard < count * 8) {
            guard++;
            const pIdx = slot % pools.length;
            slot++;
            const pool = pools[pIdx];
            while (idxs[pIdx] < pool.length && usedKeys.has(pool[idxs[pIdx]].key)) {
                idxs[pIdx]++;
            }
            if (idxs[pIdx] < pool.length) {
                const item = pool[idxs[pIdx]++];
                usedKeys.add(item.key);
                queue.push(item);
            }
        }
        for (let p = 0; p < pools.length && queue.length < count; p++) {
            while (idxs[p] < pools[p].length && queue.length < count) {
                const item = pools[p][idxs[p]++];
                if (!usedKeys.has(item.key)) {
                    usedKeys.add(item.key);
                    queue.push(item);
                }
            }
        }
        return queue;
    }

    function buildMixedQueue(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = normalizeGrade(opts.grade);
        const count = Math.max(1, Number(opts.count) || 10);
        const seed = (opts.seed === undefined || opts.seed === null)
            ? Math.floor(Math.random() * 1000000) + 1
            : (Number(opts.seed) >>> 0) || 1;
        const rng = typeof opts.rng === 'function' ? opts.rng : createRng(seed);
        const db = opts.db || global.ArcadeDB || {};
        const shell = opts.shell || global.ArcadeShell || null;

        const hasExplicitWeights = Boolean(opts.skillWeights && typeof opts.skillWeights === 'object');
        const perSubjectCount = hasExplicitWeights
            ? Math.max(count * 2, 24)
            : Math.max(4, Math.ceil(count / 2) + 2);
        const bySubject = {
            math: buildMathQueue({
                grade,
                count: perSubjectCount,
                seed: seed + 101,
                db,
                rng,
                skillWeights: hasExplicitWeights ? opts.skillWeights : undefined,
                weakSkills: hasExplicitWeights ? opts.weakSkills : undefined
            }),
            ela: buildElaQueue({ grade, count: perSubjectCount, seed: seed + 211, db, rng }),
            science: buildScienceQueue({ grade, count: perSubjectCount, seed: seed + 307, db, rng }),
            history: buildHistoryQueue({ grade, count: perSubjectCount, seed: seed + 401, db, rng })
        };

        const activeSubjects = ['math', 'ela', 'science', 'history'].filter((s) => bySubject[s].length > 0);
        if (activeSubjects.length === 0) return [];

        const cursors = { math: 0, ela: 0, science: 0, history: 0 };
        const usedKeys = new Set();
        let rawCandidates = null;

        const hasFastTrack = Boolean(opts.fastTrackedSkills || typeof opts.isSkillFastTracked === 'function');
        const normalizedWeights = hasExplicitWeights
            ? normalizeSkillWeights(opts.skillWeights, opts.weakSkills)
            : null;

        // If caller provides explicit skillWeights / fastTrackedSkills, build a weighted candidate list directly
        if (hasExplicitWeights || hasFastTrack) {
            const combined = [];
            for (let i = 0; i < activeSubjects.length; i++) {
                combined.push(...bySubject[activeSubjects[i]]);
            }
            if (hasExplicitWeights && normalizedWeights) {
                const isFt = getFastTrackChecker(opts, grade);
                const poolNonFt = combined.filter((it) => !isFt(it.skillId));
                const poolFt = combined.filter((it) => isFt(it.skillId));
                const bySkill = {};
                const addToMap = (arr) => {
                    for (let i = 0; i < arr.length; i++) {
                        const it = arr[i];
                        if (!bySkill[it.skillId]) bySkill[it.skillId] = [];
                        bySkill[it.skillId].push(it);
                    }
                };
                addToMap(poolNonFt);
                const weightedQueue = [];
                while (weightedQueue.length < count) {
                    const availSkills = Object.keys(bySkill).filter((sk) => bySkill[sk].length > 0);
                    if (availSkills.length === 0) break;
                    const chosenSkill = pickWeightedKey(availSkills, normalizedWeights, rng);
                    weightedQueue.push(bySkill[chosenSkill].shift());
                }
                if (weightedQueue.length < count && poolFt.length > 0) {
                    weightedQueue.push(...poolFt.slice(0, count - weightedQueue.length));
                }
                return weightedQueue;
            }
            rawCandidates = applyAdaptiveSelection(combined, combined.length, opts, rng, grade);
        }

        // Use ArcadeShell.buildPacedQueue when available to honor Weakness Focus / Fast Track
        if (!rawCandidates && shell && typeof shell.buildPacedQueue === 'function') {
            const combined = [];
            for (let i = 0; i < activeSubjects.length; i++) {
                combined.push(...bySubject[activeSubjects[i]]);
            }
            const skillSet = new Set(combined.map((it) => it.skillId));
            try {
                const paced = shell.buildPacedQueue({
                    gameId: 'spark_dash',
                    grade,
                    count: Math.min(combined.length, count * 2),
                    rng,
                    freshItems: combined,
                    skillIds: Array.from(skillSet)
                });
                if (Array.isArray(paced) && paced.length > 0) {
                    rawCandidates = paced;
                }
            } catch (_err) {
                rawCandidates = null;
            }
        }

        const queue = [];
        const subjectOrder = shuffle(rng, activeSubjects);

        // First guarantee balanced non-repeating subject rotation
        for (let i = 0; i < count; i++) {
            const prevSubject = i > 0 ? queue[i - 1].subject : null;
            let picked = null;

            // Try paced candidate first if it avoids repeating the previous subject
            if (rawCandidates) {
                for (let r = 0; r < rawCandidates.length; r++) {
                    const cand = rawCandidates[r];
                    if (!cand || usedKeys.has(cand.key)) continue;
                    if (cand.subject === prevSubject && activeSubjects.length > 1) continue;
                    picked = cand;
                    break;
                }
            }

            // Deterministic round-robin fallback ensuring all 4 subjects appear without back-to-back repeats
            if (!picked) {
                for (let offset = 0; offset < subjectOrder.length; offset++) {
                    const s = subjectOrder[(i + offset) % subjectOrder.length];
                    if (s === prevSubject && activeSubjects.length > 1) continue;
                    const list = bySubject[s];
                    while (cursors[s] < list.length && usedKeys.has(list[cursors[s]].key)) {
                        cursors[s]++;
                    }
                    if (cursors[s] < list.length) {
                        picked = list[cursors[s]++];
                        break;
                    }
                }
            }

            // Last-resort pick if pools ran nearly dry
            if (!picked) {
                for (let offset = 0; offset < subjectOrder.length; offset++) {
                    const s = subjectOrder[offset];
                    const list = bySubject[s];
                    while (cursors[s] < list.length && usedKeys.has(list[cursors[s]].key)) {
                        cursors[s]++;
                    }
                    if (cursors[s] < list.length) {
                        picked = list[cursors[s]++];
                        break;
                    }
                }
            }

            if (picked) {
                usedKeys.add(picked.key);
                queue.push(picked);
            }
        }

        return queue;
    }

    function reconstructSingleItem(entry, db, fallbackGrade) {
        if (!entry) return null;
        const rawKey = String(entry.key || (typeof entry.item === 'string' ? entry.item.split(' — ')[0] : '') || '').trim();
        const meta = (entry.meta && typeof entry.meta === 'object') ? entry.meta : {};
        const keyParts = rawKey.split(':');
        const subject = String(meta.subject || keyParts[0] || '').toLowerCase();
        const bank = String(meta.bank || keyParts[1] || '');
        const gradeToken = keyParts[2] && keyParts[2].startsWith('g') ? Number(keyParts[2].slice(1)) : NaN;
        const allowG6 = Number(meta.grade) === 6 || gradeToken === 6;
        const grade = normalizeGrade(meta.grade || gradeToken || fallbackGrade, allowG6);
        const seedToken = meta.seed !== undefined ? meta.seed : keyParts.slice(3).join(':');
        const detRng = createRng(hashString(rawKey || `${subject}:${bank}:${grade}:${seedToken}`));

        // 1. Math banks
        if (bank === 'MATH_TANKS_BANK' && db.MATH_TANKS_BANK) {
            let wave = null;
            if (typeof db.MATH_TANKS_BANK.reconstruct === 'function' && meta.generator) {
                wave = db.MATH_TANKS_BANK.reconstruct({
                    grade,
                    generator: meta.generator,
                    seed: Number(meta.seed) || 1
                });
            }
            if (!wave && typeof db.MATH_TANKS_BANK.generateWave === 'function') {
                wave = db.MATH_TANKS_BANK.generateWave(grade, 'number', Number(meta.seed) || 1);
            }
            return adaptMathTanksWave(wave);
        }

        if (bank === 'proceduralArithmetic') {
            return generateArithmeticItem(grade, Number(seedToken) || 1);
        }

        if (bank === 'grade6Stretch') {
            return generateGrade6StretchItem(Number(seedToken) || 1);
        }

        if (bank === 'fractionBank' && db.fractionBank) {
            const kind = meta.kind || keyParts[3];
            const index = meta.index !== undefined ? Number(meta.index) : Number(keyParts[4]);
            const cfg = (db.fractionBank.gradeConfig && (db.fractionBank.gradeConfig[grade] || db.fractionBank.gradeConfig[4])) || {};
            if (kind === 'equiv' && Array.isArray(db.fractionBank.equiv) && Number.isInteger(index) && db.fractionBank.equiv[index]) {
                const p = db.fractionBank.equiv[index];
                const factor = p.targetDenom / p.denom;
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
                const shuffled = shuffle(detRng, choiceList);
                return normalizeItem({
                    id: `sd_frac_g${grade}_eq_${index}`,
                    key: `math:fractionBank:g${grade}:equiv:${index}`,
                    subject: 'math',
                    grade,
                    skillId: 'math_fractions',
                    standard: grade === 3 ? '3.NF.3' : grade === 4 ? '4.NF.1' : '5.NF.1',
                    prompt: `Which fraction equals ${p.num}/${p.denom}?`,
                    choices: shuffled,
                    answerIndex: shuffled.indexOf(correctLabel),
                    explain: `Multiply top and bottom of ${p.num}/${p.denom} by ${factor} to get ${correctLabel}.`,
                    sourceBank: 'fractionBank',
                    meta: { subject: 'math', bank: 'fractionBank', grade, kind: 'equiv', index }
                });
            }
            if (kind === 'compare' && Array.isArray(db.fractionBank.compare) && Number.isInteger(index) && db.fractionBank.compare[index]) {
                const p = db.fractionBank.compare[index];
                const a = p.a;
                const b = p.b;
                const choices = ['<', '>', '='];
                const answerIndex = choices.indexOf(p.op);
                if (answerIndex >= 0 && cfg) {
                    return normalizeItem({
                        id: `sd_frac_g${grade}_cmp_${index}`,
                        key: `math:fractionBank:g${grade}:compare:${index}`,
                        subject: 'math',
                        grade,
                        skillId: 'math_fractions',
                        standard: grade === 3 ? '3.NF.3' : grade === 4 ? '4.NF.2' : '5.NF.1',
                        prompt: `Compare: ${a[0]}/${a[1]}  ?  ${b[0]}/${b[1]}`,
                        choices,
                        answerIndex,
                        explain: `${a[0]}/${a[1]} is ${p.op === '<' ? 'less than' : p.op === '>' ? 'greater than' : 'equal to'} ${b[0]}/${b[1]}.`,
                        sourceBank: 'fractionBank',
                        meta: { subject: 'math', bank: 'fractionBank', grade, kind: 'compare', index }
                    });
                }
            }
        }

        // 2. ELA banks
        if (bank === 'wordQuestBank' && Array.isArray(db.wordQuestBank)) {
            const target = String(seedToken);
            const idx = db.wordQuestBank.findIndex((r) => Number(r && r.grade) === grade && String(r.key || r.id || '') === target);
            const found = idx >= 0 ? db.wordQuestBank[idx] : db.wordQuestBank.find((r) => Number(r && r.grade) === grade && entry.prompt && r.prompt === entry.prompt);
            if (found) {
                const sk = mapElaSkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'ela', 'wordQuestBank', sk.skillId, sk.standard, 'wq', idx >= 0 ? idx : 0, detRng);
            }
        }

        if (bank === 'wordQuestTemplates' && typeof db.expandWordQuestTemplates === 'function' && db.templateUtils) {
            const tplSeed = Number(meta.tplSeed) || 11;
            const tplCount = Number(meta.tplCount) || 40;
            const expanded = db.expandWordQuestTemplates(grade, tplCount, tplSeed);
            const target = String(seedToken);
            const idx = expanded.findIndex((r) => String(r.key || r.id || '') === target || (entry.prompt && r.prompt === entry.prompt));
            if (idx >= 0) {
                const found = expanded[idx];
                const sk = mapElaSkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'ela', 'wordQuestTemplates', sk.skillId, sk.standard, 'wqt', idx, detRng, { tplSeed, tplCount });
            }
        }

        if (bank === 'elaWords' && db.elaWords && db.elaWords.definitions) {
            const targetWord = String(seedToken || '').toLowerCase();
            const gradeList = Array.isArray(db.elaWords[`grade${grade}`]) ? db.elaWords[`grade${grade}`] : [];
            const match = gradeList.find((w) => String(w || '').toLowerCase() === targetWord);
            if (match) {
                const def = db.elaWords.definitions[match] || db.elaWords.definitions[targetWord];
                if (typeof def === 'string' && def.trim()) {
                    const usable = gradeList.filter((w) => w && String(w).length <= MAX_CHOICE_CHARS && String(w).toLowerCase() !== targetWord);
                    const distractors = shuffle(detRng, usable).slice(0, 3);
                    const choices = shuffle(detRng, [match, ...distractors]);
                    return normalizeItem({
                        id: `sd_elaword_g${grade}_${targetWord}`,
                        key: `ela:elaWords:g${grade}:${targetWord}`,
                        subject: 'ela',
                        grade,
                        skillId: 'ela_vocabulary',
                        standard: `${grade}.L.4`,
                        prompt: `Which word matches: "${def.trim()}"?`,
                        choices,
                        answerIndex: choices.indexOf(match),
                        explain: `"${match}" means: ${def.trim()}`,
                        sourceBank: 'elaWords',
                        meta: { subject: 'ela', bank: 'elaWords', grade, seed: targetWord }
                    });
                }
            }
        }

        // 3. Science banks
        if (bank === 'scienceBank' && Array.isArray(db.scienceBank)) {
            const target = String(seedToken);
            const idx = db.scienceBank.findIndex((r) => Number(r && r.grade) === grade && String(r.key || r.id || '') === target);
            const found = idx >= 0 ? db.scienceBank[idx] : db.scienceBank.find((r) => Number(r && r.grade) === grade && entry.prompt && r.prompt === entry.prompt);
            if (found) {
                const sk = mapScienceSkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'science', 'scienceBank', sk.skillId, sk.standard, 'sci', idx >= 0 ? idx : 0, detRng);
            }
        }

        if (bank === 'scienceTemplates' && typeof db.expandScienceTemplates === 'function' && db.templateUtils) {
            const tplSeed = Number(meta.tplSeed) || 23;
            const tplCount = Number(meta.tplCount) || 40;
            const expanded = db.expandScienceTemplates(grade, tplCount, tplSeed);
            const target = String(seedToken);
            const idx = expanded.findIndex((r) => String(r.key || r.id || '') === target || (entry.prompt && r.prompt === entry.prompt));
            if (idx >= 0) {
                const found = expanded[idx];
                const sk = mapScienceSkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'science', 'scienceTemplates', sk.skillId, sk.standard, 'scit', idx, detRng, { tplSeed, tplCount });
            }
        }

        // 4. History banks
        if (bank === 'historyBank' && Array.isArray(db.historyBank)) {
            const target = String(seedToken);
            const filtered = db.historyBank.filter((r) => Number(r && r.grade) === grade);
            const idxByKey = filtered.findIndex((r, i) => String(r.key || r.id || i) === target);
            const found = idxByKey >= 0 ? filtered[idxByKey] : filtered.find((r) => entry.prompt && r.prompt === entry.prompt);
            if (found) {
                const sk = mapHistorySkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'history', 'historyBank', sk.skillId, sk.standard, 'hist', idxByKey >= 0 ? idxByKey : 0, detRng);
            }
        }

        if (bank === 'historyTemplates' && typeof db.expandHistoryTemplates === 'function' && db.templateUtils) {
            const tplSeed = Number(meta.tplSeed) || 31;
            const tplCount = Number(meta.tplCount) || 40;
            const expanded = db.expandHistoryTemplates(grade, tplCount, tplSeed);
            const target = String(seedToken);
            const idx = expanded.findIndex((r) => String(r.key || r.id || '') === target || (entry.prompt && r.prompt === entry.prompt));
            if (idx >= 0) {
                const found = expanded[idx];
                const sk = mapHistorySkillAndStandard(found, grade);
                return normalizeBankMcq(found, 'history', 'historyTemplates', sk.skillId, sk.standard, 'histt', idx, detRng, { tplSeed, tplCount });
            }
        }

        if (bank === 'usStatesBank' && db.usStatesBank && Array.isArray(db.usStatesBank.states)) {
            const stateId = String(meta.seed || keyParts[4] || keyParts[3] || '');
            const st = db.usStatesBank.states.find((s) => s.id === stateId);
            if (st) {
                const allStates = db.usStatesBank.states;
                const regionNames = Array.isArray(db.usStatesBank.regions)
                    ? db.usStatesBank.regions.map((r) => r.name)
                    : ['West', 'Southwest', 'Midwest', 'Southeast', 'Northeast'];
                const regionById = {};
                if (Array.isArray(db.usStatesBank.regions)) {
                    for (let i = 0; i < db.usStatesBank.regions.length; i++) {
                        regionById[db.usStatesBank.regions[i].id] = db.usStatesBank.regions[i].name;
                    }
                }
                const std = (db.usStatesBank.meta && db.usStatesBank.meta.standards && db.usStatesBank.meta.standards[grade]) || `HSS.${grade}.1`;
                if (grade === 3) {
                    const correctRegion = regionById[st.region] || st.region;
                    const others = shuffle(detRng, regionNames.filter((n) => n !== correctRegion)).slice(0, 3);
                    const choices = shuffle(detRng, [correctRegion, ...others]);
                    return normalizeItem({
                        id: `sd_us_g${grade}_${st.id}`,
                        key: `history:usStatesBank:g${grade}:region:${st.id}`,
                        subject: 'history',
                        grade,
                        skillId: 'social_geography',
                        standard: std,
                        prompt: `Which U.S. region is ${st.name} in?`,
                        choices,
                        answerIndex: choices.indexOf(correctRegion),
                        explain: `${st.name} is located in the ${correctRegion} region of the United States.`,
                        sourceBank: 'usStatesBank',
                        meta: { subject: 'history', bank: 'usStatesBank', grade, seed: st.id }
                    });
                }
                const others = shuffle(detRng, allStates.filter((s) => s.id !== st.id).map((s) => s.capital)).slice(0, 3);
                const choices = shuffle(detRng, [st.capital, ...others]);
                return normalizeItem({
                    id: `sd_us_g${grade}_${st.id}`,
                    key: `history:usStatesBank:g${grade}:capital:${st.id}`,
                    subject: 'history',
                    grade,
                    skillId: 'social_geography',
                    standard: std,
                    prompt: `What is the state capital of ${st.name}?`,
                    choices,
                    answerIndex: choices.indexOf(st.capital),
                    explain: `${st.capital} is the capital of ${st.name}.`,
                    sourceBank: 'usStatesBank',
                    meta: { subject: 'history', bank: 'usStatesBank', grade, seed: st.id }
                });
            }
        }

        if (bank === 'usStatesTemplates' && typeof db.expandUsStatesTemplates === 'function' && db.templateUtils) {
            const tplSeed = Number(meta.tplSeed) || 47;
            const tplCount = Number(meta.tplCount) || 40;
            const expanded = db.expandUsStatesTemplates(grade, tplCount, tplSeed);
            const target = String(seedToken);
            const idx = expanded.findIndex((r) => String(r.key || r.id || '') === target || (entry.prompt && r.prompt === entry.prompt));
            if (idx >= 0) {
                const found = expanded[idx];
                return normalizeBankMcq(
                    found,
                    'history',
                    'usStatesTemplates',
                    found.skillId || 'social_geography',
                    found.standard || `HSS.${grade}.1`,
                    'ust',
                    idx,
                    detRng,
                    { tplSeed, tplCount }
                );
            }
        }

        return null;
    }

    function reconstructFromMissed(missedItems, options) {
        if (!Array.isArray(missedItems) || missedItems.length === 0) return [];
        const opts = options && typeof options === 'object' ? options : {};
        const db = opts.db || global.ArcadeDB || {};
        const fallbackGrade = normalizeGrade(opts.grade);
        const out = [];
        const seen = new Set();

        for (let i = 0; i < missedItems.length; i++) {
            const rebuilt = reconstructSingleItem(missedItems[i], db, fallbackGrade);
            if (rebuilt && !seen.has(rebuilt.key)) {
                seen.add(rebuilt.key);
                out.push(rebuilt);
            }
        }
        return out;
    }

    function buildZoneQueue(zone, options) {
        const z = normalizeZone(zone);
        if (z === 'ela') return buildElaQueue(options);
        if (z === 'science') return buildScienceQueue(options);
        if (z === 'history') return buildHistoryQueue(options);
        if (z === 'mixed') return buildMixedQueue(options);
        return buildMathQueue(options);
    }

    global.SparkDashCurriculum = Object.freeze({
        MAX_PROMPT_CHARS,
        MAX_CHOICE_CHARS,
        WEAK_SKILL_CAP,
        NON_WEAK_FLOOR,
        EXCLUDED_BANKS,
        ZONES,
        normalizeGrade,
        normalizeZone,
        normalizeSkillWeights,
        isGrade6Allowed,
        isReadableItem,
        adaptMathTanksWave,
        generateArithmeticItem,
        generateGrade6StretchItem,
        reconstructFromMissed,
        buildMathQueue,
        buildElaQueue,
        buildScienceQueue,
        buildHistoryQueue,
        buildMixedQueue,
        buildZoneQueue
    });
})(typeof window !== 'undefined' ? window : globalThis);
