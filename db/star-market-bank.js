(function (global) {
    'use strict';

    global.ArcadeDB = global.ArcadeDB || {};

    function createRng(seed) {
        let s = (Number(seed) >>> 0) || 1;
        return function next() {
            s = (s + 0x6D2B79F5) >>> 0;
            let t = Math.imul(s ^ (s >>> 15), 1 | s);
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

    function formatDecimal(intVal, scale) {
        const sign = intVal < 0 ? '-' : '';
        const abs = Math.abs(Math.round(intVal));
        if (scale === 1) return sign + String(abs);
        const digits = scale === 10 ? 1 : (scale === 100 ? 2 : 3);
        const whole = Math.floor(abs / scale);
        const frac = String(abs % scale).padStart(digits, '0').replace(/0+$/, '');
        return frac ? `${sign}${whole}.${frac}` : `${sign}${whole}`;
    }

    function formatMoneyCents(cents) {
        const whole = Math.floor(cents / 100);
        const rem = String(cents % 100).padStart(2, '0');
        return `${whole}.${rem}`;
    }

    function makeUniqueChoices(rng, correctStr, candidates) {
        const out = [String(correctStr)];
        for (const c of candidates) {
            const s = String(c);
            if (!out.includes(s)) out.push(s);
            if (out.length === 4) break;
        }
        let bump = 1;
        while (out.length < 4) {
            const fallback = Number.isFinite(Number(correctStr))
                ? String(Number(correctStr) + bump * 10)
                : `${correctStr} (${bump})`;
            if (!out.includes(fallback)) out.push(fallback);
            bump++;
        }
        return shuffle(rng, out);
    }

    const ITEMS = ['fuel cells', 'star crystals', 'solar chips', 'moon pods', 'astro snacks', 'plasma batteries'];
    const TRADERS = ['Captain Nova', 'Zara', 'Chef Orion', 'Bot-7', 'Pilot Vega', 'Ranger Kai'];

    function buildG3DigitValue(rng, seed) {
        const h = randInt(rng, 1, 9);
        let t = randInt(rng, 0, 9);
        while (t === h) t = randInt(rng, 0, 9);
        let o = randInt(rng, 0, 9);
        while (o === h || o === t) o = randInt(rng, 0, 9);
        const num = h * 100 + t * 10 + o;
        const pos = pick(rng, [
            { col: 'Hundreds', digit: h, val: h * 100, idx: 0 },
            { col: 'Tens', digit: t, val: t * 10, idx: 1 },
            { col: 'Ones', digit: o, val: o, idx: 2 }
        ]);
        const answer = String(pos.val);
        const choices = makeUniqueChoices(rng, answer, [
            String(pos.digit),
            String(pos.digit * 10),
            String(pos.digit * 100),
            String(pos.val + 10)
        ]);
        return {
            key: `sm:3:pv_g3_digit_value:${seed}`,
            grade: 3,
            topic: 'place_value',
            standard: '3.NBT.A.1',
            mode: 'single',
            inputType: 'choice',
            badge: 'PLACE VALUE',
            prompt: `Cargo tag #${num}: What is the VALUE of the digit ${pos.digit}?`,
            speechText: `Cargo tag ${num}. What is the value of the digit ${pos.digit}?`,
            choices,
            answer,
            hint: `Look at the highlighted ${pos.col} column in the place-value chart.`,
            explain: `The digit ${pos.digit} is in the ${pos.col} place, so its value is ${pos.val}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'Hundreds', digit: String(h), highlight: pos.idx === 0 },
                    { label: 'Tens', digit: String(t), highlight: pos.idx === 1 },
                    { label: 'Ones', digit: String(o), highlight: pos.idx === 2 }
                ],
                caption: `Cargo Tag #${num}`
            },
            meta: { grade: 3, templateId: 'pv_g3_digit_value', seed }
        };
    }

    function buildG3Round(rng, seed) {
        const place = pick(rng, [10, 100]);
        const num = place === 10 ? randInt(rng, 112, 988) : randInt(rng, 115, 885);
        const rounded = Math.round(num / place) * place;
        const low = Math.floor(num / place) * place;
        const high = low + place;
        const answer = String(rounded);
        const choices = makeUniqueChoices(rng, answer, [
            String(low),
            String(high),
            String(Math.max(0, rounded - place)),
            String(rounded + place)
        ]);
        const checkCol = place === 10 ? 'Ones' : 'Tens';
        return {
            key: `sm:3:pv_g3_round:${seed}`,
            grade: 3,
            topic: 'place_value',
            standard: '3.NBT.A.1',
            mode: 'single',
            inputType: 'choice',
            badge: 'ROUNDING',
            prompt: `A crate holds ${num} space bolts. Round ${num} to the nearest ${place}.`,
            speechText: `A crate holds ${num} space bolts. Round ${num} to the nearest ${place}.`,
            choices,
            answer,
            hint: `Check the ${checkCol} digit: 5 or more rounds up to ${high}; 4 or less rounds down to ${low}.`,
            explain: `${num} is between ${low} and ${high}. Rounding to the nearest ${place} gives ${rounded}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'Hundreds', digit: String(Math.floor(num / 100)), highlight: place === 100 },
                    { label: 'Tens', digit: String(Math.floor((num % 100) / 10)), highlight: place === 10 },
                    { label: 'Ones', digit: String(num % 10), highlight: false }
                ],
                caption: `Between ${low} and ${high}`
            },
            meta: { grade: 3, templateId: 'pv_g3_round', seed }
        };
    }

    function buildG3AddSub(rng, seed) {
        const isAdd = rng() < 0.55;
        let a, b, ans, opWord, opSym;
        if (isAdd) {
            a = randInt(rng, 125, 580);
            b = randInt(rng, 115, 999 - a);
            ans = a + b;
            opWord = 'receives';
            opSym = '+';
        } else {
            a = randInt(rng, 420, 960);
            b = randInt(rng, 125, a - 110);
            ans = a - b;
            opWord = 'ships out';
            opSym = '-';
        }
        const item = pick(rng, ITEMS);
        return {
            key: `sm:3:pv_g3_addsub:${seed}`,
            grade: 3,
            topic: 'place_value',
            standard: '3.NBT.A.2',
            mode: 'single',
            inputType: 'numeric',
            badge: 'CARGO COUNT',
            prompt: `Bay 3 has ${a} ${item} and ${opWord} ${b} more. How many ${item} are in Bay 3 now?`,
            speechText: `Bay 3 has ${a} ${item} and ${opWord} ${b}. How many ${item} are in Bay 3 now?`,
            answer: String(ans),
            hint: `Line up Hundreds, Tens, and Ones: compute ${a} ${opSym} ${b}.`,
            explain: `${a} ${opSym} ${b} = ${ans} ${item}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'Start', digit: String(a), highlight: false },
                    { label: 'Action', digit: `${opSym}${b}`, highlight: true },
                    { label: 'Total', digit: '?', highlight: false }
                ],
                caption: `Bay 3 Inventory (${opSym})`
            },
            meta: { grade: 3, templateId: 'pv_g3_addsub', seed }
        };
    }

    function buildG3TwoStep(rng, seed) {
        const trader = pick(rng, TRADERS);
        const item = pick(rng, ITEMS);
        const packs = randInt(rng, 3, 8);
        const perPack = randInt(rng, 4, 9);
        const step1Ans = packs * perPack;
        const isSubtract = rng() < 0.5;
        const extra = isSubtract ? randInt(rng, 5, Math.min(20, step1Ans - 4)) : randInt(rng, 6, 25);
        const step2Ans = isSubtract ? step1Ans - extra : step1Ans + extra;
        const story = isSubtract
            ? `${trader} buys ${packs} crates with ${perPack} ${item} in each crate, then uses ${extra} ${item}. How many ${item} are left?`
            : `${trader} buys ${packs} crates with ${perPack} ${item} in each crate, plus ${extra} loose ${item}. How many ${item} in all?`;
        const step2Prompt = isSubtract
            ? `Step 2: Now subtract the ${extra} ${item} used. How many are left?`
            : `Step 2: Now add the ${extra} loose ${item}. How many in all?`;
        return {
            key: `sm:3:wp_g3_twostep:${seed}`,
            grade: 3,
            topic: 'word_problem',
            standard: '3.OA.D.8',
            mode: 'twostep',
            inputType: 'numeric',
            badge: '2-STEP ORDER',
            prompt: story,
            speechText: story,
            answer: String(step2Ans),
            explain: `Step 1: ${packs} × ${perPack} = ${step1Ans}. Step 2: ${step1Ans} ${isSubtract ? '-' : '+'} ${extra} = ${step2Ans} ${item}.`,
            visual: {
                type: 'bar_model',
                unit: item,
                step1Label: `${packs} crates × ${perPack}`,
                step1Answer: String(step1Ans),
                step2Op: isSubtract ? `- ${extra} used` : `+ ${extra} loose`,
                finalLabel: 'Final Total'
            },
            steps: [
                {
                    prompt: `Step 1: How many ${item} are in ${packs} crates of ${perPack}?`,
                    inputType: 'numeric',
                    answer: String(step1Ans),
                    hint: `Multiply ${packs} × ${perPack} to find the total in the crates first.`
                },
                {
                    prompt: step2Prompt,
                    inputType: 'numeric',
                    answer: String(step2Ans),
                    hint: `Use Step 1's total (${step1Ans}) and ${isSubtract ? 'subtract' : 'add'} ${extra}.`
                }
            ],
            meta: { grade: 3, templateId: 'wp_g3_twostep', seed }
        };
    }

    function buildG4PlaceValue(rng, seed) {
        const isRounding = rng() < 0.45;
        if (isRounding) {
            const place = pick(rng, [1000, 10000, 100000]);
            const num = place === 1000
                ? randInt(rng, 12450, 88650)
                : (place === 10000 ? randInt(rng, 115200, 884900) : randInt(rng, 125000, 875000));
            const rounded = Math.round(num / place) * place;
            const low = Math.floor(num / place) * place;
            const high = low + place;
            const answer = String(rounded);
            const choices = makeUniqueChoices(rng, answer, [
                String(low),
                String(high),
                String(Math.max(0, rounded - place)),
                String(rounded + place)
            ]);
            const formatted = num.toLocaleString('en-US');
            return {
                key: `sm:4:pv_g4_expanded:${seed}`,
                grade: 4,
                topic: 'place_value',
                standard: '4.NBT.A.3',
                mode: 'single',
                inputType: 'choice',
                badge: 'ROUNDING',
                prompt: `Star ledger #${formatted}: Round ${formatted} to the nearest ${place.toLocaleString('en-US')}.`,
                speechText: `Star ledger ${num}. Round ${num} to the nearest ${place}.`,
                choices,
                answer,
                hint: `Look one place to the right of the ${place.toLocaleString('en-US')}s place (5 or more rounds up).`,
                explain: `${formatted} rounded to the nearest ${place.toLocaleString('en-US')} is ${rounded.toLocaleString('en-US')}.`,
                visual: {
                    type: 'place_value_chart',
                    columns: [
                        { label: 'Number', digit: formatted, highlight: true },
                        { label: 'Low', digit: low.toLocaleString('en-US'), highlight: false },
                        { label: 'High', digit: high.toLocaleString('en-US'), highlight: false }
                    ],
                    caption: `Multi-Digit Rounding (to 1,000,000)`
                },
                meta: { grade: 4, templateId: 'pv_g4_expanded', seed }
            };
        }

        const digit = randInt(rng, 2, 9);
        const places = [
            { name: 'Hundreds', mult: 100 },
            { name: 'Thousands', mult: 1000 },
            { name: 'Ten-Thousands', mult: 10000 },
            { name: 'Hundred-Thousands', mult: 100000 }
        ];
        const idx = randInt(rng, 1, 3);
        const hi = places[idx];
        const lo = places[idx - 1];
        const num = digit * hi.mult + randInt(rng, 1, 8) * lo.mult + randInt(rng, 11, 89);
        const answer = String(digit * hi.mult);
        const choices = makeUniqueChoices(rng, answer, [
            String(digit * lo.mult),
            String(digit * hi.mult * 10),
            String(digit),
            String(digit * 100)
        ]);
        const formatted = num.toLocaleString('en-US');
        return {
            key: `sm:4:pv_g4_expanded:${seed}`,
            grade: 4,
            topic: 'place_value',
            standard: '4.NBT.A.1',
            mode: 'single',
            inputType: 'choice',
            badge: 'PLACE VALUE',
            prompt: `Station ledger #${formatted}: What is the value of the digit ${digit} in the ${hi.name} place?`,
            speechText: `Station ledger ${num}. What is the value of the digit ${digit} in the ${hi.name} place?`,
            choices,
            answer,
            hint: `Each place to the left is 10 times greater: ${digit} × ${hi.mult.toLocaleString('en-US')}.`,
            explain: `${digit} in the ${hi.name} place equals ${digit} × ${hi.mult.toLocaleString('en-US')} = ${Number(answer).toLocaleString('en-US')}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: hi.name, digit: String(digit), highlight: true },
                    { label: lo.name, digit: String(Math.floor((num % hi.mult) / lo.mult)), highlight: false },
                    { label: 'Full ID', digit: formatted, highlight: false }
                ],
                caption: `10× Place-Value Relationship (to 1,000,000)`
            },
            meta: { grade: 4, templateId: 'pv_g4_expanded', seed }
        };
    }

    function buildG4DecimalModel(rng, seed) {
        const isTenths = rng() < 0.4;
        const hundredths = isTenths ? randInt(rng, 1, 9) * 10 : randInt(rng, 12, 95);
        const decStr = formatDecimal(hundredths, 100);
        return {
            key: `sm:4:pv_g4_decimal_model:${seed}`,
            grade: 4,
            topic: 'place_value',
            standard: '4.NF.C.6',
            mode: 'single',
            inputType: 'numeric',
            badge: 'DECIMAL GRID',
            prompt: `${hundredths} out of 100 solar cells are charged. Write this fraction (${hundredths}/100) as a decimal.`,
            speechText: `${hundredths} out of 100 solar cells are charged. Write ${hundredths} hundredths as a decimal.`,
            answer: decStr,
            hint: `${hundredths}/100 has ${Math.floor(hundredths / 10)} tenths and ${hundredths % 10} hundredths.`,
            explain: `${hundredths}/100 = ${decStr}.`,
            visual: {
                type: 'decimal_grid',
                shaded: hundredths,
                caption: `${hundredths} / 100 shaded`
            },
            meta: { grade: 4, templateId: 'pv_g4_decimal_model', seed }
        };
    }

    function buildG4DecimalCompare(rng, seed) {
        const aInt = randInt(rng, 11, 95);
        const variant = pick(rng, ['gt', 'lt', 'eq']);
        let bInt;
        if (variant === 'eq') {
            bInt = aInt;
        } else if (variant === 'gt') {
            bInt = Math.max(5, aInt - randInt(rng, 1, 25));
        } else {
            bInt = Math.min(99, aInt + randInt(rng, 1, 25));
        }
        const aStr = variant === 'eq' ? (aInt / 100).toFixed(2) : formatDecimal(aInt, 100);
        const bStr = variant === 'eq' && aInt % 10 === 0 ? formatDecimal(bInt, 100) : (bInt / 100).toFixed(2);
        const answer = aInt > bInt ? '>' : (aInt < bInt ? '<' : '=');
        return {
            key: `sm:4:pv_g4_decimal_compare:${seed}`,
            grade: 4,
            topic: 'place_value',
            standard: '4.NF.C.7',
            mode: 'single',
            inputType: 'choice',
            badge: 'COMPARE DECIMALS',
            prompt: `Compare two cargo weights: ${aStr} kg  [ ? ]  ${bStr} kg`,
            speechText: `Compare ${aStr} kilograms and ${bStr} kilograms. Choose less than, equal to, or greater than.`,
            choices: ['<', '=', '>'],
            answer,
            hint: `Compare the tenths digit first, then the hundredths digit.`,
            explain: `${aStr} ${answer} ${bStr} (${aInt} hundredths vs ${bInt} hundredths).`,
            visual: {
                type: 'compare_cards',
                left: `${aStr} kg`,
                right: `${bStr} kg`,
                caption: 'Cargo Scale Comparison'
            },
            meta: { grade: 4, templateId: 'pv_g4_decimal_compare', seed }
        };
    }

    function buildG4TwoStep(rng, seed) {
        const trader = pick(rng, TRADERS);
        const item = pick(rng, ITEMS);
        const boxes = randInt(rng, 4, 9);
        const perBox = randInt(rng, 12, 24);
        const total = boxes * perBox;
        const binSize = pick(rng, [4, 5, 6, 8]);
        const fullBins = Math.floor(total / binSize);
        const extraToShip = randInt(rng, 10, 35);
        const useRemainder = rng() < 0.5;

        if (useRemainder) {
            const rem = total % binSize;
            const totalNeeded = rem > 0 ? fullBins + 1 : fullBins;
            const story = `${trader} collects ${boxes} crates with ${perBox} ${item} each, then packs ALL of them into pods holding ${binSize} ${item} each. How many pods are needed to hold every item?`;
            return {
                key: `sm:4:wp_g4_twostep:${seed}`,
                grade: 4,
                topic: 'word_problem',
                standard: '4.OA.A.3',
                mode: 'twostep',
                inputType: 'numeric',
                badge: '2-STEP ORDER',
                prompt: story,
                speechText: story,
                answer: String(totalNeeded),
                explain: `Step 1: ${boxes} × ${perBox} = ${total} ${item}. Step 2: ${total} ÷ ${binSize} = ${fullBins} R${rem}, so ${totalNeeded} pods are needed.`,
                visual: {
                    type: 'bar_model',
                    unit: item,
                    step1Label: `${boxes} crates × ${perBox}`,
                    step1Answer: String(total),
                    step2Op: `÷ ${binSize} per pod`,
                    finalLabel: 'Pods Needed'
                },
                steps: [
                    {
                        prompt: `Step 1: How many total ${item} are in ${boxes} crates of ${perBox}?`,
                        inputType: 'numeric',
                        answer: String(total),
                        hint: `Multiply ${boxes} × ${perBox} first.`
                    },
                    {
                        prompt: `Step 2: Pack all ${total} ${item} into pods of ${binSize} (add 1 pod if there is a remainder). How many pods?`,
                        inputType: 'numeric',
                        answer: String(totalNeeded),
                        hint: `Divide ${total} ÷ ${binSize}. ${rem > 0 ? `There are ${rem} leftover, so round UP to the next pod!` : 'It divides evenly!'}`
                    }
                ],
                meta: { grade: 4, templateId: 'wp_g4_twostep', seed }
            };
        }

        const finalAns = total - extraToShip;
        const story = `${trader} stocks ${boxes} pallets with ${perBox} ${item} each, then ships ${extraToShip} ${item} to Mars Base. How many ${item} remain at Star Market?`;
        return {
            key: `sm:4:wp_g4_twostep:${seed}`,
            grade: 4,
            topic: 'word_problem',
            standard: '4.OA.A.3',
            mode: 'twostep',
            inputType: 'numeric',
            badge: '2-STEP ORDER',
            prompt: story,
            speechText: story,
            answer: String(finalAns),
            explain: `Step 1: ${boxes} × ${perBox} = ${total}. Step 2: ${total} - ${extraToShip} = ${finalAns} ${item}.`,
            visual: {
                type: 'bar_model',
                unit: item,
                step1Label: `${boxes} pallets × ${perBox}`,
                step1Answer: String(total),
                step2Op: `- ${extraToShip} shipped`,
                finalLabel: 'Remaining'
            },
            steps: [
                {
                    prompt: `Step 1: How many ${item} are stocked across ${boxes} pallets of ${perBox}?`,
                    inputType: 'numeric',
                    answer: String(total),
                    hint: `Multiply ${boxes} × ${perBox}.`
                },
                {
                    prompt: `Step 2: Subtract the ${extraToShip} shipped ${item}. How many remain?`,
                    inputType: 'numeric',
                    answer: String(finalAns),
                    hint: `Compute ${total} - ${extraToShip}.`
                }
            ],
            meta: { grade: 4, templateId: 'wp_g4_twostep', seed }
        };
    }

    function buildG5Powers10(rng, seed) {
        const baseHundredths = randInt(rng, 12, 485);
        const baseStr = formatDecimal(baseHundredths, 100);
        const power = pick(rng, [10, 100, 1000]);
        const isMul = power === 1000 ? true : rng() < 0.65;
        let ansStr;
        if (isMul) {
            ansStr = formatDecimal(baseHundredths * power, 100);
        } else {
            ansStr = formatDecimal(baseHundredths, 100 * power);
        }
        const opSym = isMul ? '×' : '÷';
        const shiftDir = isMul ? 'left' : 'right';
        const shifts = power === 10 ? 1 : (power === 100 ? 2 : 3);
        return {
            key: `sm:5:pv_g5_powers10:${seed}`,
            grade: 5,
            topic: 'place_value',
            standard: '5.NBT.A.2',
            mode: 'single',
            inputType: 'numeric',
            badge: 'POWERS OF 10',
            prompt: `Compute the cargo scaling: ${baseStr} ${opSym} ${power} = ?`,
            speechText: `Compute ${baseStr} ${isMul ? 'times' : 'divided by'} ${power}.`,
            answer: ansStr,
            hint: `${isMul ? 'Multiplying' : 'Dividing'} by ${power} shifts digits ${shifts} place${shifts > 1 ? 's' : ''} to the ${shiftDir}.`,
            explain: `${baseStr} ${opSym} ${power} = ${ansStr}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'Start', digit: baseStr, highlight: false },
                    { label: 'Scale', digit: `${opSym}${power}`, highlight: true },
                    { label: 'Result', digit: '?', highlight: false }
                ],
                caption: `Power-of-10 Place Shift`
            },
            meta: { grade: 5, templateId: 'pv_g5_powers10', seed }
        };
    }

    function buildG5ThousandthsRound(rng, seed) {
        const isCompare = rng() < 0.4;
        if (isCompare) {
            const aTh = randInt(rng, 1105, 8950);
            const delta = pick(rng, [-120, -15, 0, 15, 120]);
            const bTh = Math.max(1001, aTh + delta);
            const aStr = (aTh / 1000).toFixed(3);
            const bStr = delta === 0 && aTh % 10 === 0 ? formatDecimal(bTh, 1000) : (bTh / 1000).toFixed(3);
            const answer = aTh > bTh ? '>' : (aTh < bTh ? '<' : '=');
            return {
                key: `sm:5:pv_g5_thousandths_round:${seed}`,
                grade: 5,
                topic: 'place_value',
                standard: '5.NBT.A.3',
                mode: 'single',
                inputType: 'choice',
                badge: 'COMPARE THOUSANDTHS',
                prompt: `Compare two crystal masses: ${aStr} kg  [ ? ]  ${bStr} kg`,
                speechText: `Compare ${aStr} kilograms and ${bStr} kilograms.`,
                choices: ['<', '=', '>'],
                answer,
                hint: `Compare ones, then tenths, hundredths, and thousandths left to right.`,
                explain: `${aStr} ${answer} ${bStr}.`,
                visual: {
                    type: 'compare_cards',
                    left: `${aStr} kg`,
                    right: `${bStr} kg`,
                    caption: 'Thousandths Scale Comparison'
                },
                meta: { grade: 5, templateId: 'pv_g5_thousandths_round', seed }
            };
        }

        const thousandths = randInt(rng, 1125, 9875);
        const numStr = (thousandths / 1000).toFixed(3);
        const roundTo = pick(rng, ['tenth', 'hundredth']);
        const rounded = roundTo === 'tenth'
            ? formatDecimal(Math.round(thousandths / 100), 10)
            : formatDecimal(Math.round(thousandths / 10), 100);
        const down = roundTo === 'tenth'
            ? formatDecimal(Math.floor(thousandths / 100), 10)
            : formatDecimal(Math.floor(thousandths / 10), 100);
        const up = roundTo === 'tenth'
            ? formatDecimal(Math.floor(thousandths / 100) + 1, 10)
            : formatDecimal(Math.floor(thousandths / 10) + 1, 100);
        const choices = makeUniqueChoices(rng, rounded, [
            down,
            up,
            formatDecimal(Math.round(thousandths / 1000), 1),
            formatDecimal(Math.floor(thousandths / 10) + 2, 100)
        ]);
        const digits = numStr.split('');
        return {
            key: `sm:5:pv_g5_thousandths_round:${seed}`,
            grade: 5,
            topic: 'place_value',
            standard: '5.NBT.A.4',
            mode: 'single',
            inputType: 'choice',
            badge: 'ROUND DECIMALS',
            prompt: `A plasma crystal weighs ${numStr} kg. Round ${numStr} to the nearest ${roundTo}.`,
            speechText: `A plasma crystal weighs ${numStr} kilograms. Round ${numStr} to the nearest ${roundTo}.`,
            choices,
            answer: rounded,
            hint: `Look one place to the right of the ${roundTo}s place (5 or more rounds up).`,
            explain: `${numStr} rounded to the nearest ${roundTo} is ${rounded}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'Ones', digit: digits[0], highlight: false },
                    { label: 'Tenths', digit: digits[2], highlight: roundTo === 'tenth' },
                    { label: 'Hundredths', digit: digits[3], highlight: roundTo === 'hundredth' },
                    { label: 'Thousandths', digit: digits[4], highlight: false }
                ],
                caption: `Crystal Weight: ${numStr} kg`
            },
            meta: { grade: 5, templateId: 'pv_g5_thousandths_round', seed }
        };
    }

    function buildG5DecimalOps(rng, seed) {
        const op = pick(rng, ['+', '-', '×', '÷']);
        let aStr, bStr, ansStr, spokenOp, hint;
        if (op === '+') {
            const aCents = randInt(rng, 125, 875);
            const bCents = randInt(rng, 115, 745);
            aStr = formatMoneyCents(aCents);
            bStr = formatMoneyCents(bCents);
            ansStr = formatDecimal(aCents + bCents, 100);
            spokenOp = 'plus';
            hint = 'Line up the decimal points and add hundredths, tenths, then ones.';
        } else if (op === '-') {
            const aCents = randInt(rng, 525, 1495);
            const bCents = randInt(rng, 115, aCents - 105);
            aStr = formatMoneyCents(aCents);
            bStr = formatMoneyCents(bCents);
            ansStr = formatDecimal(aCents - bCents, 100);
            spokenOp = 'minus';
            hint = 'Line up the decimal points and subtract hundredths, tenths, then ones.';
        } else if (op === '×') {
            const decTenths = randInt(rng, 12, 48);
            const whole = randInt(rng, 2, 6);
            aStr = formatDecimal(decTenths, 10);
            bStr = String(whole);
            ansStr = formatDecimal(decTenths * whole, 10);
            spokenOp = 'times';
            hint = `Multiply ${decTenths} × ${whole} as whole numbers, then place 1 decimal digit.`;
        } else {
            const divisor = randInt(rng, 2, 6);
            const quotientTenths = randInt(rng, 12, 45);
            const dividendTenths = divisor * quotientTenths;
            aStr = formatDecimal(dividendTenths, 10);
            bStr = String(divisor);
            ansStr = formatDecimal(quotientTenths, 10);
            spokenOp = 'divided by';
            hint = `Divide ${dividendTenths} tenths by ${divisor}, then place the decimal point.`;
        }
        return {
            key: `sm:5:pv_g5_decimal_ops:${seed}`,
            grade: 5,
            topic: 'place_value',
            standard: '5.NBT.B.7',
            mode: 'single',
            inputType: 'numeric',
            badge: 'DECIMAL OPS',
            prompt: `Calculate the Star Market total: ${aStr} ${op} ${bStr} = ?`,
            speechText: `Calculate ${aStr} ${spokenOp} ${bStr}.`,
            answer: ansStr,
            hint,
            explain: `${aStr} ${op} ${bStr} = ${ansStr}.`,
            visual: {
                type: 'place_value_chart',
                columns: [
                    { label: 'First', digit: aStr, highlight: false },
                    { label: 'Op', digit: `${op} ${bStr}`, highlight: true },
                    { label: 'Answer', digit: '?', highlight: false }
                ],
                caption: `Decimal Operations`
            },
            meta: { grade: 5, templateId: 'pv_g5_decimal_ops', seed }
        };
    }

    function buildG5DecimalTwoStep(rng, seed) {
        const trader = pick(rng, TRADERS);
        const item = pick(rng, ITEMS);
        const qty = randInt(rng, 2, 5);
        const unitCents = randInt(rng, 12, 48) * 25; // clean .00, .25, .50, .75
        const subtotalCents = qty * unitCents;
        const isChange = rng() < 0.5;
        let step2AnsCents, extraCents, story, step2Prompt, step2OpLabel, explain;

        if (isChange) {
            const paidDollars = Math.ceil(subtotalCents / 100) + randInt(rng, 2, 10);
            extraCents = paidDollars * 100;
            step2AnsCents = extraCents - subtotalCents;
            story = `${trader} buys ${qty} ${item} at $${formatMoneyCents(unitCents)} each and pays with $${paidDollars}.00. How much change should ${trader} get back?`;
            step2Prompt = `Step 2: Subtract the subtotal from $${paidDollars}.00. How much change (in dollars)?`;
            step2OpLabel = `Change from $${paidDollars}.00`;
            explain = `Step 1: ${qty} × $${formatMoneyCents(unitCents)} = $${formatMoneyCents(subtotalCents)}. Step 2: $${paidDollars}.00 - $${formatMoneyCents(subtotalCents)} = $${formatMoneyCents(step2AnsCents)}.`;
        } else {
            extraCents = randInt(rng, 5, 18) * 25;
            step2AnsCents = subtotalCents + extraCents;
            story = `${trader} orders ${qty} ${item} at $${formatMoneyCents(unitCents)} each plus $${formatMoneyCents(extraCents)} for warp shipping. What is the total cost?`;
            step2Prompt = `Step 2: Add the $${formatMoneyCents(extraCents)} shipping fee. What is the total cost?`;
            step2OpLabel = `+ $${formatMoneyCents(extraCents)} shipping`;
            explain = `Step 1: ${qty} × $${formatMoneyCents(unitCents)} = $${formatMoneyCents(subtotalCents)}. Step 2: $${formatMoneyCents(subtotalCents)} + $${formatMoneyCents(extraCents)} = $${formatMoneyCents(step2AnsCents)}.`;
        }

        const step1Str = formatDecimal(subtotalCents, 100);
        const step2Str = formatDecimal(step2AnsCents, 100);

        return {
            key: `sm:5:wp_g5_decimal_twostep:${seed}`,
            grade: 5,
            topic: 'word_problem',
            standard: '5.NBT.B.7',
            mode: 'twostep',
            inputType: 'numeric',
            badge: '2-STEP DECIMAL',
            prompt: story,
            speechText: story,
            answer: step2Str,
            explain,
            visual: {
                type: 'bar_model',
                unit: 'dollars',
                step1Label: `${qty} × $${formatMoneyCents(unitCents)}`,
                step1Answer: `$${formatMoneyCents(subtotalCents)}`,
                step2Op: step2OpLabel,
                finalLabel: isChange ? 'Change ($)' : 'Total Cost ($)'
            },
            steps: [
                {
                    prompt: `Step 1: What is the cost of ${qty} ${item} at $${formatMoneyCents(unitCents)} each?`,
                    inputType: 'numeric',
                    answer: step1Str,
                    hint: `Multiply ${qty} × ${formatMoneyCents(unitCents)} first.`
                },
                {
                    prompt: step2Prompt,
                    inputType: 'numeric',
                    answer: step2Str,
                    hint: isChange
                        ? `Subtract ${formatMoneyCents(subtotalCents)} from ${formatMoneyCents(extraCents)}.`
                        : `Add ${formatMoneyCents(subtotalCents)} + ${formatMoneyCents(extraCents)}.`
                }
            ],
            meta: { grade: 5, templateId: 'wp_g5_decimal_twostep', seed }
        };
    }

    const BUILDERS = {
        pv_g3_digit_value: buildG3DigitValue,
        pv_g3_round: buildG3Round,
        pv_g3_addsub: buildG3AddSub,
        wp_g3_twostep: buildG3TwoStep,
        pv_g4_expanded: buildG4PlaceValue,
        pv_g4_decimal_model: buildG4DecimalModel,
        pv_g4_decimal_compare: buildG4DecimalCompare,
        wp_g4_twostep: buildG4TwoStep,
        pv_g5_powers10: buildG5Powers10,
        pv_g5_thousandths_round: buildG5ThousandthsRound,
        pv_g5_decimal_ops: buildG5DecimalOps,
        wp_g5_decimal_twostep: buildG5DecimalTwoStep
    };

    const GRADE_TEMPLATES = {
        3: {
            place_value: ['pv_g3_digit_value', 'pv_g3_round', 'pv_g3_addsub'],
            word_problem: ['wp_g3_twostep']
        },
        4: {
            place_value: ['pv_g4_expanded', 'pv_g4_decimal_model', 'pv_g4_decimal_compare'],
            word_problem: ['wp_g4_twostep']
        },
        5: {
            place_value: ['pv_g5_powers10', 'pv_g5_thousandths_round', 'pv_g5_decimal_ops'],
            word_problem: ['wp_g5_decimal_twostep']
        }
    };

    function normalizeGrade(raw) {
        const g = Number(raw);
        return (g === 3 || g === 4 || g === 5) ? g : 3;
    }

    function runBuilder(builder, rng, seed) {
        const order = builder(rng, seed);
        if (order && !order.source) order.source = 'arcade-original';
        return order;
    }

    function reconstruct(meta) {
        if (!meta || typeof meta !== 'object') return null;
        const builder = BUILDERS[meta.templateId];
        if (!builder) return null;
        const seed = (Number(meta.seed) >>> 0) || 1;
        return runBuilder(builder, createRng(seed), seed);
    }

    function generateOrder(grade, topic, seed) {
        const g = normalizeGrade(grade);
        const safeSeed = (Number(seed) >>> 0) || (Date.now() & 0xFFFFFF) || 1;
        const rng = createRng(safeSeed);
        const t = (topic === 'place_value' || topic === 'word_problem')
            ? topic
            : (rng() < 0.5 ? 'place_value' : 'word_problem');
        const pool = GRADE_TEMPLATES[g][t];
        const templateId = pool[safeSeed % pool.length];
        return runBuilder(BUILDERS[templateId], createRng(safeSeed), safeSeed);
    }

    function generateShift(grade, options) {
        const opts = options && typeof options === 'object' ? options : {};
        const g = normalizeGrade(grade);
        const topic = opts.topic || 'mixed';
        const count = Math.max(1, Number(opts.count) || 10);
        const baseSeed = (Number(opts.seed) >>> 0) || ((Date.now() ^ (g * 7919)) >>> 0) || 1;
        const orders = [];
        const seenKeys = new Set();

        const missedEntries = Array.isArray(opts.missedEntries) ? opts.missedEntries : [];
        for (const entry of missedEntries) {
            if (orders.length >= count) break;
            if (!entry || !entry.meta) continue;
            const rebuilt = reconstruct(entry.meta);
            if (!rebuilt) continue;
            if (rebuilt.grade !== g) continue;
            if (topic !== 'mixed' && rebuilt.topic !== topic) continue;
            if (seenKeys.has(rebuilt.key)) continue;
            rebuilt.isMissedReview = true;
            orders.push(rebuilt);
            seenKeys.add(rebuilt.key);
        }

        let offset = 0;
        while (orders.length < count) {
            const idx = orders.length;
            const slotTopic = topic === 'mixed'
                ? (idx % 2 === 0 ? 'place_value' : 'word_problem')
                : topic;
            const pool = GRADE_TEMPLATES[g][slotTopic];
            const templateId = pool[(idx + offset) % pool.length];
            const itemSeed = ((baseSeed + idx * 997 + offset * 313) >>> 0) || 1;
            const order = runBuilder(BUILDERS[templateId], createRng(itemSeed), itemSeed);
            offset++;
            if (seenKeys.has(order.key)) continue;
            orders.push(order);
            seenKeys.add(order.key);
        }

        return orders;
    }

    function checkAnswer(target, rawInput) {
        if (!target) return false;
        const expected = String(target.answer == null ? '' : target.answer).trim();
        const cleaned = String(rawInput == null ? '' : rawInput).trim();
        if (!cleaned) return false;
        if (target.inputType === 'choice') {
            return cleaned === expected;
        }
        const stripped = cleaned.replace(/[$,\s]/g, '');
        if (!/^-?\d*(?:\.\d+)?$/.test(stripped) || stripped === '' || stripped === '.' || stripped === '-') {
            return false;
        }
        const a = Number(stripped);
        const b = Number(expected.replace(/[$,\s]/g, ''));
        if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
        return Math.abs(a - b) < 1e-9;
    }

    global.ArcadeDB.starMarket = {
        GRADE_TEMPLATES,
        generateOrder,
        generateShift,
        reconstruct,
        checkAnswer
    };
})(typeof window !== 'undefined' ? window : globalThis);
