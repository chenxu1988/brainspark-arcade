'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dbDir = path.join(__dirname, '..', 'db');
const profilePath = path.join(__dirname, '..', 'shared', 'profile.js');
const sandbox = { window: {}, Promise, Error, TypeError, Object, Array, Set, Map, JSON, Date, Math, Number, String, Boolean };
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
sandbox.window = sandbox;

for (const file of ['ela-words.js', 'dino-sentences.js', 'word-quest-bank.js', 'science-bank.js', 'fraction-bank.js', 'history-bank.js', 'logic-patterns-bank.js', 'star-market-bank.js', 'reading-bank.js', 'us-states-bank.js']) {
    const code = fs.readFileSync(path.join(dbDir, file), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: file });
}
vm.runInNewContext(fs.readFileSync(profilePath, 'utf8'), sandbox, { filename: 'shared/profile.js' });

const db = sandbox.window.ArcadeDB;
let failures = 0;

function fail(msg) {
    console.error('FAIL:', msg);
    failures++;
}

// 1. Check Plane ELA words for cross-grade overlaps
const g3 = new Set(db.elaWords.grade3);
const g4 = new Set(db.elaWords.grade4);
const g5 = new Set(db.elaWords.grade5);
for (const w of g3) {
    if (g4.has(w)) fail(`elaWords overlap G3 & G4: ${w}`);
    if (g5.has(w)) fail(`elaWords overlap G3 & G5: ${w}`);
}
for (const w of g4) {
    if (g5.has(w)) fail(`elaWords overlap G4 & G5: ${w}`);
}

// 2. Check Word Quest, Science Explorer & Castle Siege banks
for (const [name, bank] of [['wordQuestBank', db.wordQuestBank], ['scienceBank', db.scienceBank], ['historyBank', db.historyBank]]) {
    const seenPrompts = new Set();
    bank.forEach((q, idx) => {
        if (![3, 4, 5].includes(q.grade)) fail(`${name}[${idx}] invalid grade: ${q.grade}`);
        if (!q.prompt || !Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) fail(`${name}[${idx}] invalid or duplicate choices`);
        if (!q.choices.includes(q.answer)) fail(`${name}[${idx}] answer not in choices: ${q.answer}`);
        if (seenPrompts.has(q.prompt)) fail(`${name}[${idx}] duplicate prompt: ${q.prompt}`);
        seenPrompts.add(q.prompt);
    });
}

// 3. Check Fraction Bank math validity & procedural gradeConfig
if (!db.fractionBank.gradeConfig || !db.fractionBank.gradeConfig[3] || !db.fractionBank.gradeConfig[4] || !db.fractionBank.gradeConfig[5]) {
    fail('fractionBank.gradeConfig missing grade 3/4/5 definitions');
} else {
    const g3d = db.fractionBank.gradeConfig[3].denoms;
    const g4d = db.fractionBank.gradeConfig[4].denoms;
    const g5cfg = db.fractionBank.gradeConfig[5];
    if (!Array.isArray(g3d) || g3d.length < 4) fail('fractionBank G3 denoms too small');
    if (!g4d.includes(5) || !g4d.includes(10) || !g4d.includes(12)) fail('fractionBank G4 denoms must include 5, 10, 12');
    if (!g5cfg.allowImproper) fail('fractionBank G5 must enable improper/mixed fractions');
}
db.fractionBank.equiv.forEach((eq, idx) => {
    if ((eq.num * eq.targetDenom) % eq.denom !== 0) fail(`fractionBank.equiv[${idx}] non-integer target numerator`);
});
db.fractionBank.compare.forEach((cmp, idx) => {
    const lv = cmp.a[0] / cmp.a[1];
    const rv = cmp.b[0] / cmp.b[1];
    const expected = Math.abs(lv - rv) < 1e-6 ? '=' : (lv < rv ? '<' : '>');
    if (cmp.op !== expected) fail(`fractionBank.compare[${idx}] wrong op ${cmp.op}, expected ${expected}`);
});

// 4. Check Logic & Number Patterns (ArcadeDB.logic) curated templates
const logicTemplates = (db.logic && Array.isArray(db.logic.templates)) ? db.logic.templates : null;
if (!logicTemplates || logicTemplates.length === 0) {
    fail('ArcadeDB.logic.templates missing or empty');
} else {
    const logicGrades = { 3: 0, 4: 0, 5: 0 };
    const seenLogicPrompts = new Set();
    const seenLogicKeys = new Set();
    logicTemplates.forEach((q, idx) => {
        if (![3, 4, 5].includes(q.grade)) fail(`logic.templates[${idx}] invalid grade: ${q.grade}`);
        else logicGrades[q.grade]++;
        if (!q.key || seenLogicKeys.has(q.key)) fail(`logic.templates[${idx}] missing or duplicate key: ${q.key}`);
        seenLogicKeys.add(q.key);
        if (!q.prompt || !Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) {
            fail(`logic.templates[${idx}] invalid or duplicate choices`);
        }
        if (!q.choices.includes(q.answer)) fail(`logic.templates[${idx}] answer not in choices: ${q.answer}`);
        if (seenLogicPrompts.has(q.prompt)) fail(`logic.templates[${idx}] duplicate prompt: ${q.prompt}`);
        seenLogicPrompts.add(q.prompt);
    });
    if (logicGrades[3] === 0 || logicGrades[4] === 0 || logicGrades[5] === 0) {
        fail(`logic.templates must cover Grades 3, 4, and 5 (got G3:${logicGrades[3]}, G4:${logicGrades[4]}, G5:${logicGrades[5]})`);
    }
}

async function checkEnsureBankSeam() {
    if (typeof db.ensureBank !== 'function') {
        fail('ArcadeDB.ensureBank is not a function');
        return;
    }
    if (typeof db.setBankLoader !== 'function') {
        fail('ArcadeDB.setBankLoader is not a function');
        return;
    }

    // 1. Static loaded banks resolve immediately
    const ela = await db.ensureBank('elaWords');
    if (ela !== db.elaWords) fail('ArcadeDB.ensureBank("elaWords") did not resolve loaded static bank');
    const sci = await db.ensureBank('scienceBank');
    if (sci !== db.scienceBank) fail('ArcadeDB.ensureBank("scienceBank") did not resolve loaded static bank');

    // 2. Missing bank with no loader rejects cleanly
    let rejectedMissing = false;
    try {
        await db.ensureBank('missingExpansionPack');
    } catch (err) {
        rejectedMissing = Boolean(err && /missingExpansionPack/.test(String(err.message || err)));
    }
    if (!rejectedMissing) fail('ArcadeDB.ensureBank should reject with descriptive error when bank is missing and no loader is configured');

    // 3. Custom async bank loader loads and caches expansion pack
    let loaderCalls = 0;
    db.setBankLoader(async (bankName) => {
        loaderCalls++;
        if (bankName === 'grade6Preview') return [{ prompt: 'Sample', choices: ['A', 'B', 'C', 'D'], answer: 'A' }];
        return null;
    });
    const loaded = await db.ensureBank('grade6Preview');
    if (!Array.isArray(loaded) || loaded.length !== 1 || loaderCalls !== 1) {
        fail('ArcadeDB.ensureBank failed to load via custom bank loader');
    }
    const cached = await db.ensureBank('grade6Preview');
    if (cached !== loaded || loaderCalls !== 1) {
        fail('ArcadeDB.ensureBank should return cached bank on subsequent calls');
    }

    // Clearing loader restores missing-bank rejection
    db.setBankLoader(null);
    let rejectedAfterClear = false;
    try {
        await db.ensureBank('anotherMissingPack');
    } catch {
        rejectedAfterClear = true;
    }
    if (!rejectedAfterClear) fail('ArcadeDB.setBankLoader(null) did not clear custom loader');
}

// 6. Check Star Market procedural bank
const sm = db.starMarket;
if (!sm || typeof sm.generateOrder !== 'function' || typeof sm.generateShift !== 'function' || typeof sm.reconstruct !== 'function') {
    fail('starMarket: missing generateOrder/generateShift/reconstruct API');
} else {
    for (const grade of [3, 4, 5]) {
        const shift = sm.generateShift(grade, { topic: 'mixed', count: 10, seed: 300 + grade });
        if (!Array.isArray(shift) || shift.length !== 10) fail(`starMarket G${grade}: generateShift did not return 10 orders`);
        for (const order of shift) {
            if (order.grade !== grade) fail(`starMarket G${grade}: leaked grade ${order.grade}`);
            if (!order.standard || !new RegExp(`^${grade}\\.(NBT|NF|OA)\\.`).test(order.standard)) {
                fail(`starMarket G${grade}: invalid standard "${order.standard}"`);
            }
            if (grade === 3 && (/\d\.\d/.test(order.prompt) || /\d\.\d/.test(String(order.answer)))) {
                fail(`starMarket G3: decimal leaked into Grade 3 order "${order.key}"`);
            }
            const rebuilt = sm.reconstruct(order.meta);
            if (!rebuilt || rebuilt.key !== order.key || String(rebuilt.answer) !== String(order.answer)) {
                fail(`starMarket G${grade}: reconstruct(meta) mismatch for "${order.key}"`);
            }
        }
    }
}

// 7. Check Story Detective (Reading Comprehension) bank
const readingBank = db.readingBank;
let totalReadingPassages = 0;
let totalReadingQuestions = 0;
if (!readingBank || typeof readingBank !== 'object') {
    fail('readingBank: missing ArcadeDB.readingBank');
} else {
    const wordBounds = { 3: [70, 110], 4: [100, 150], 5: [130, 180] };
    const expectedScaffold = [
        { skill: 'inference', type: 'mcq' },
        { skill: 'evidence', type: 'evidence' },
        { skill: 'main_idea', type: 'mcq' }
    ];
    const seenPassageIds = new Set();
    const seenPassageTitles = new Set();
    const seenReadingPrompts = new Set();

    for (const grade of [3, 4, 5]) {
        const list = readingBank[grade];
        if (!Array.isArray(list) || list.length < 12) {
            fail(`readingBank G${grade}: expected at least 12 passages, found ${Array.isArray(list) ? list.length : 0}`);
            continue;
        }
        let rlCount = 0;
        let riCount = 0;
        const [minW, maxW] = wordBounds[grade];

        list.forEach((p, idx) => {
            totalReadingPassages++;
            const prefix = `readingBank G${grade}[${idx}] (${p && p.id || 'no-id'})`;
            if (!p || typeof p !== 'object') { fail(`${prefix}: invalid passage object`); return; }
            if (p.grade !== grade) fail(`${prefix}: grade mismatch (${p.grade})`);
            if (!p.id || seenPassageIds.has(p.id)) fail(`${prefix}: missing or duplicate passage id`);
            seenPassageIds.add(p.id);
            if (!p.title || seenPassageTitles.has(p.title)) fail(`${prefix}: missing or duplicate title`);
            seenPassageTitles.add(p.title);
            if (p.genre === 'RL') rlCount++;
            else if (p.genre === 'RI') riCount++;
            else fail(`${prefix}: invalid genre "${p.genre}"`);
            if (!p.source) fail(`${prefix}: missing source metadata`);

            if (!Array.isArray(p.sentences) || p.sentences.length < 4) {
                fail(`${prefix}: expected >= 4 sentences`);
            } else {
                const words = p.sentences.join(' ').trim().split(/\s+/).filter(Boolean).length;
                if (words < minW || words > maxW) {
                    fail(`${prefix}: word count ${words} outside Grade ${grade} range [${minW}, ${maxW}]`);
                }
            }

            if (!Array.isArray(p.questions) || p.questions.length !== 3) {
                fail(`${prefix}: expected exactly 3 questions`);
                return;
            }
            const seenQIds = new Set();
            p.questions.forEach((q, qIdx) => {
                totalReadingQuestions++;
                const qPrefix = `${prefix}.q[${qIdx}]`;
                const expected = expectedScaffold[qIdx];
                if (!q.id || seenQIds.has(q.id)) fail(`${qPrefix}: missing or duplicate question id`);
                seenQIds.add(q.id);
                if (q.skill !== expected.skill || q.type !== expected.type) {
                    fail(`${qPrefix}: expected scaffold (${expected.skill}/${expected.type}), got (${q.skill}/${q.type})`);
                }
                const stdRe = new RegExp(`^${p.genre}\\.${grade}\\.\\d+$`);
                if (!q.standard || !stdRe.test(q.standard)) {
                    fail(`${qPrefix}: invalid CA CCSS standard "${q.standard}" for ${p.genre} G${grade}`);
                }
                if (!q.prompt || seenReadingPrompts.has(q.prompt)) {
                    fail(`${qPrefix}: missing or duplicate prompt "${q.prompt}"`);
                }
                seenReadingPrompts.add(q.prompt);
                if (!q.explanation || typeof q.explanation !== 'string') {
                    fail(`${qPrefix}: missing explanation`);
                }
                if (!Array.isArray(q.evidenceSentences) || q.evidenceSentences.length === 0) {
                    fail(`${qPrefix}: missing evidenceSentences array`);
                } else if (Array.isArray(p.sentences)) {
                    for (const sIdx of q.evidenceSentences) {
                        if (!Number.isInteger(sIdx) || sIdx < 0 || sIdx >= p.sentences.length) {
                            fail(`${qPrefix}: evidenceSentences index ${sIdx} out of bounds (0..${p.sentences.length - 1})`);
                        }
                    }
                }
                if (q.type === 'mcq') {
                    if (!Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) {
                        fail(`${qPrefix}: MCQ must have 4 unique choices`);
                    }
                    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
                        fail(`${qPrefix}: MCQ answerIndex must be 0..3`);
                    }
                }
            });
        });

        if (rlCount < 6 || riCount < 6) {
            fail(`readingBank G${grade}: expected >= 6 RL and >= 6 RI passages (got RL:${rlCount}, RI:${riCount})`);
        }
    }
}

// 8. Check US 50 States & Capitals bank (GEO-1 / PLAT-2)
const usBank = db.usStatesBank;
if (!usBank || !Array.isArray(usBank.states)) {
    fail('usStatesBank missing or invalid');
} else {
    const expectedRegionCounts = { west: 11, southwest: 4, midwest: 12, southeast: 12, northeast: 11 };
    const regionCounts = { west: 0, southwest: 0, midwest: 0, southeast: 0, northeast: 0 };
    const stateMap = new Map();
    const seenNames = new Set();
    const seenCapitals = new Set();

    if (usBank.states.length !== 50) {
        fail(`usStatesBank: expected exactly 50 states, got ${usBank.states.length}`);
    }
    if (!usBank.meta || usBank.meta.source !== 'public-domain-us-federal' || usBank.meta.mapLicense !== 'CC0-1.0') {
        fail('usStatesBank: missing Public Domain / CC0-1.0 provenance metadata');
    }
    if (!Array.isArray(usBank.regions) || usBank.regions.length !== 5) {
        fail('usStatesBank: expected exactly 5 regions');
    }
    if (!Array.isArray(usBank.eastCoastCluster) || usBank.eastCoastCluster.length !== 16) {
        fail('usStatesBank: expected 16-state eastCoastCluster');
    }

    usBank.states.forEach((st, idx) => {
        const pfx = `usStatesBank.states[${idx}] (${st && st.id || 'no-id'})`;
        if (!st || !/^[A-Z]{2}$/.test(st.id) || st.id === 'DC') {
            fail(`${pfx}: invalid 2-letter USPS state id`);
            return;
        }
        if (stateMap.has(st.id)) fail(`${pfx}: duplicate state id`);
        stateMap.set(st.id, st);
        if (!st.name || seenNames.has(st.name)) fail(`${pfx}: missing or duplicate state name`);
        seenNames.add(st.name);
        if (!st.capital || seenCapitals.has(st.capital)) fail(`${pfx}: missing or duplicate capital`);
        seenCapitals.add(st.capital);
        if (!Object.prototype.hasOwnProperty.call(regionCounts, st.region)) {
            fail(`${pfx}: invalid region "${st.region}"`);
        } else {
            regionCounts[st.region]++;
        }
        if (!st.standard || st.standard[3] !== 'HSS.3.1' || st.standard[4] !== 'HSS.4.1' || st.standard[5] !== 'HSS.5.9') {
            fail(`${pfx}: missing CA HSS 3.1/4.1/5.9 standards`);
        }
        if (!st.source) fail(`${pfx}: missing source provenance`);
        if (!Array.isArray(st.neighbors)) fail(`${pfx}: neighbors must be an array`);
    });

    for (const [reg, expected] of Object.entries(expectedRegionCounts)) {
        if (regionCounts[reg] !== expected) {
            fail(`usStatesBank: region "${reg}" expected ${expected} states, got ${regionCounts[reg]}`);
        }
    }

    usBank.states.forEach((st) => {
        (st.neighbors || []).forEach((nId) => {
            if (!stateMap.has(nId) || nId === st.id) {
                fail(`usStatesBank: ${st.id} has invalid neighbor "${nId}"`);
            }
        });
    });

    const g3Set = new Set(usBank.grade3Anchors || []);
    if (g3Set.size !== 20 || (usBank.grade3Anchors || []).length !== 20) {
        fail(`usStatesBank: grade3Anchors expected 20 unique states, got ${g3Set.size}`);
    } else {
        const g3PerReg = { west: 0, southwest: 0, midwest: 0, southeast: 0, northeast: 0 };
        g3Set.forEach((id) => {
            const st = stateMap.get(id);
            if (!st) fail(`usStatesBank: unknown grade3Anchor "${id}"`);
            else g3PerReg[st.region]++;
        });
        for (const [reg, cnt] of Object.entries(g3PerReg)) {
            if (cnt !== 4) fail(`usStatesBank: grade3Anchors region "${reg}" expected 4 states, got ${cnt}`);
        }
    }

    const g4CapSet = new Set(usBank.grade4Capitals || []);
    if (g4CapSet.size !== 15 || (usBank.grade4Capitals || []).length !== 15) {
        fail(`usStatesBank: grade4Capitals expected 15 unique states, got ${g4CapSet.size}`);
    } else {
        const g4PerReg = { west: 0, southwest: 0, midwest: 0, southeast: 0, northeast: 0 };
        g4CapSet.forEach((id) => {
            const st = stateMap.get(id);
            if (!st) fail(`usStatesBank: unknown grade4Capital "${id}"`);
            else g4PerReg[st.region]++;
        });
        for (const [reg, cnt] of Object.entries(g4PerReg)) {
            if (cnt !== 3) fail(`usStatesBank: grade4Capitals region "${reg}" expected 3 capitals, got ${cnt}`);
        }
    }
}

checkEnsureBankSeam().then(() => {
    if (failures > 0) {
        process.exit(1);
    }
    console.log(
        `DB OK: elaWords(G3:${g3.size}, G4:${g4.size}, G5:${g5.size}), ` +
        `wordQuest(${db.wordQuestBank.length}), science(${db.scienceBank.length}), history(${db.historyBank.length}), ` +
        `fractions(build:${db.fractionBank.build.length}, equiv:${db.fractionBank.equiv.length}, cmp:${db.fractionBank.compare.length}), ` +
        `logic(${logicTemplates ? logicTemplates.length : 0}), ` +
        `starMarket(G3-5 procedural), ` +
        `reading(${totalReadingPassages} passages, ${totalReadingQuestions} questions), ` +
        `usStates(${usBank && usBank.states ? usBank.states.length : 0} states)`
    );
}).catch((err) => {
    console.error('FAIL:', err);
    process.exit(1);
});
