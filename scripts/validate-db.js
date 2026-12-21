'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dbDir = path.join(__dirname, '..', 'db');
const profilePath = path.join(__dirname, '..', 'shared', 'profile.js');
const skillsPath = path.join(__dirname, '..', 'shared', 'skills.js');
const catalogJsonPath = path.join(dbDir, 'standards-catalog.json');
const sourcesJsonPath = path.join(dbDir, 'sources.json');
const { checkSync } = require('./sync-catalog-js');
const { BANNED_META_CHOICE_RE, APPROVED_LICENSES } = require('./ingest/common');

const sandbox = { window: {}, Promise, Error, TypeError, Object, Array, Set, Map, JSON, Date, Math, Number, String, Boolean };
sandbox.global = sandbox;
sandbox.globalThis = sandbox;
sandbox.window = sandbox;

vm.runInNewContext(fs.readFileSync(skillsPath, 'utf8'), sandbox, { filename: 'shared/skills.js' });
vm.runInNewContext(fs.readFileSync(profilePath, 'utf8'), sandbox, { filename: 'shared/profile.js' });
for (const file of ['standards-catalog.js', 'sources.js', 'ela-words.js', 'dino-sentences.js', 'word-quest-bank.js', 'science-bank.js', 'fossil-miner-bank.js', 'fraction-bank.js', 'history-bank.js', 'logic-patterns-bank.js', 'star-market-bank.js', 'reading-bank.js', 'us-states-bank.js', 'math-tanks-bank.js']) {
    const code = fs.readFileSync(path.join(dbDir, file), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: file });
}

const db = sandbox.window.ArcadeDB;
const skillsApi = sandbox.window.ArcadeSkills;
let failures = 0;
let warnings = 0;

function fail(msg) {
    console.error('FAIL:', msg);
    failures++;
}

function warn(msg) {
    console.warn('WARN:', msg);
    warnings++;
}

// 0. Validate standards-catalog.json, sources.json, and .json/.js wrapper sync
const syncRes = checkSync();
if (!syncRes.ok) {
    fail(`Catalog/sources JS wrappers out of sync: ${syncRes.outOfSync.join(', ')} (run "node scripts/sync-catalog-js.js")`);
}

const catalogData = JSON.parse(fs.readFileSync(catalogJsonPath, 'utf8'));
const sourcesData = JSON.parse(fs.readFileSync(sourcesJsonPath, 'utf8'));
const catalogIndex = new Map();
const approvedSources = new Set();

const VALID_FRAMEWORKS = new Set(['CA-CCSS-Math', 'CA-CCSS-ELA', 'CA-NGSS', 'CA-HSS']);

if (!catalogData || !Array.isArray(catalogData.standards)) {
    fail('standards-catalog.json: missing standards array');
} else {
    catalogData.standards.forEach((entry, idx) => {
        const pfx = `standards-catalog[${idx}] (${entry && entry.code || 'no-code'})`;
        if (!entry || typeof entry.code !== 'string' || !entry.code.trim()) {
            fail(`${pfx}: missing code`);
            return;
        }
        const code = entry.code.trim().toUpperCase();
        if (!VALID_FRAMEWORKS.has(entry.framework)) fail(`${pfx}: invalid framework "${entry.framework}"`);
        if (![3, 4, 5].includes(entry.grade)) fail(`${pfx}: invalid grade "${entry.grade}"`);
        if (!skillsApi || !skillsApi.getSkill(entry.skillId)) {
            fail(`${pfx}: unknown skillId "${entry.skillId}" (not in shared/skills.js)`);
        } else if (skillsApi.getSkillForStandard(code) !== entry.skillId) {
            fail(`${pfx}: ArcadeSkills.getSkillForStandard("${code}") did not resolve to "${entry.skillId}"`);
        }
        const grades = Array.isArray(entry.grades) ? entry.grades : [entry.grade];
        if (catalogIndex.has(code)) fail(`${pfx}: duplicate code "${code}"`);
        catalogIndex.set(code, { entry, grades });
        if (Array.isArray(entry.aliases)) {
            entry.aliases.forEach((al) => {
                const normAl = String(al || '').trim().toUpperCase();
                if (normAl && !catalogIndex.has(normAl)) {
                    catalogIndex.set(normAl, { entry, grades });
                }
            });
        }
    });
}

if (!sourcesData || !Array.isArray(sourcesData.sources)) {
    fail('sources.json: missing sources array');
} else {
    sourcesData.sources.forEach((src, idx) => {
        const pfx = `sources[${idx}] (${src && src.id || 'no-id'})`;
        if (!src || typeof src.id !== 'string' || !src.id.trim()) {
            fail(`${pfx}: missing id`);
            return;
        }
        if (src.commercialSafe !== true || /BY-NC|BY-SA/i.test(String(src.license)) || !APPROVED_LICENSES.has(src.license)) {
            fail(`${pfx}: non-commercial or unapproved license "${src.license}"`);
        } else {
            approvedSources.add(src.id);
        }
    });
}

const coverage = {};
function recordCoverage(bankKey, hasStd, hasSrc) {
    if (!coverage[bankKey]) coverage[bankKey] = { total: 0, withStd: 0, withSrc: 0 };
    coverage[bankKey].total++;
    if (hasStd) coverage[bankKey].withStd++;
    if (hasSrc) coverage[bankKey].withSrc++;
}

function validateStandardValue(label, itemGrade, standardVal, required) {
    if (standardVal === undefined || standardVal === null || standardVal === '') {
        if (required) fail(`${label}: missing standard`);
        return false;
    }
    if (typeof standardVal === 'string') {
        const code = standardVal.trim().toUpperCase();
        const found = catalogIndex.get(code);
        if (!found) {
            fail(`${label}: unknown standard "${standardVal}"`);
        } else if ([3, 4, 5].includes(itemGrade) && !found.grades.includes(itemGrade)) {
            fail(`${label}: standard "${standardVal}" (G${found.grades.join('/')}) does not match item grade ${itemGrade}`);
        }
        return true;
    }
    if (Array.isArray(standardVal)) {
        if (standardVal.length === 0) {
            if (required) fail(`${label}: empty standard array`);
            return false;
        }
        standardVal.forEach((c) => validateStandardValue(label, itemGrade, c, true));
        return true;
    }
    if (typeof standardVal === 'object') {
        const keys = Object.keys(standardVal);
        if (keys.length === 0) {
            if (required) fail(`${label}: empty standard grade map`);
            return false;
        }
        keys.forEach((gKey) => {
            const gNum = Number(gKey);
            if (![3, 4, 5].includes(gNum)) {
                fail(`${label}: invalid grade key "${gKey}" in standard map`);
            } else {
                validateStandardValue(`${label}[G${gNum}]`, gNum, standardVal[gKey], true);
            }
        });
        return true;
    }
    fail(`${label}: invalid standard type "${typeof standardVal}"`);
    return false;
}

function validateSourceValue(label, sourceVal, required) {
    if (sourceVal === undefined || sourceVal === null || sourceVal === '') {
        if (required) fail(`${label}: missing source`);
        return false;
    }
    if (typeof sourceVal !== 'string' || !approvedSources.has(sourceVal)) {
        fail(`${label}: unapproved or unknown source "${sourceVal}"`);
    }
    return true;
}

function validateProvenance(bankKey, label, itemGrade, standardVal, sourceVal, required) {
    const hasStd = validateStandardValue(label, itemGrade, standardVal, required);
    const hasSrc = validateSourceValue(label, sourceVal, required);
    recordCoverage(bankKey, hasStd, hasSrc);
}

function lintMcqItem(label, choices, answerStr, explanationStr, sourceVal) {
    if (!Array.isArray(choices)) return;
    for (let i = 0; i < choices.length; i++) {
        const c = String(choices[i] == null ? '' : choices[i]).trim();
        if (!c) {
            fail(`${label}: empty or whitespace-only choice at index ${i}`);
        } else if (BANNED_META_CHOICE_RE.test(c)) {
            fail(`${label}: banned meta-choice "${c}"`);
        }
    }
    const isOer = Boolean(sourceVal && sourceVal !== 'arcade-original');
    if (isOer && (!explanationStr || typeof explanationStr !== 'string' || !explanationStr.trim())) {
        fail(`${label}: OER-tagged item (${sourceVal}) missing explanation/explain`);
    }
    const ansTrim = String(answerStr == null ? '' : answerStr).trim();
    const distractorLens = choices
        .map((c) => String(c == null ? '' : c).trim())
        .filter((c) => c !== ansTrim)
        .map((c) => c.length)
        .filter((len) => len > 0);
    if (ansTrim.length >= 20 && distractorLens.length > 0) {
        const minD = Math.min(...distractorLens);
        if (minD > 0 && ansTrim.length / minD > 2.5) {
            warn(`${label}: distractor length skew (answer ${ansTrim.length} chars vs shortest distractor ${minD} chars)`);
        }
    }
}

// 1. Check Plane ELA words & Dino sentences (legacy banks: valid-if-present)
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
validateProvenance('elaWords', 'elaWords.meta', null, db.elaWords.standard, db.elaWords.source, false);
if (db.dinoSentences && typeof db.dinoSentences === 'object') {
    validateProvenance('dinoSentences', 'dinoSentences.meta', null, db.dinoSentences.standard, db.dinoSentences.source, false);
}

// 2. Check Word Quest, Science Explorer & Castle Siege banks (legacy: valid-if-present + CAASPP lint)
for (const [name, bank] of [['wordQuestBank', db.wordQuestBank], ['scienceBank', db.scienceBank], ['historyBank', db.historyBank]]) {
    const seenPrompts = new Set();
    bank.forEach((q, idx) => {
        if (![3, 4, 5].includes(q.grade)) fail(`${name}[${idx}] invalid grade: ${q.grade}`);
        if (!q.prompt || !Array.isArray(q.choices) || q.choices.length !== 4 || new Set(q.choices).size !== 4) fail(`${name}[${idx}] invalid or duplicate choices`);
        if (!q.choices.includes(q.answer)) fail(`${name}[${idx}] answer not in choices: ${q.answer}`);
        if (seenPrompts.has(q.prompt)) fail(`${name}[${idx}] duplicate prompt: ${q.prompt}`);
        seenPrompts.add(q.prompt);
        validateProvenance(name, `${name}[${idx}]`, q.grade, q.standard, q.source, false);
        lintMcqItem(`${name}[${idx}]`, q.choices, q.answer, q.explanation || q.explain, q.source);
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
db.fractionBank.build.forEach((b, idx) => {
    validateProvenance('fractionBank', `fractionBank.build[${idx}]`, b.grade || null, b.standard, b.source, false);
});
db.fractionBank.equiv.forEach((eq, idx) => {
    if ((eq.num * eq.targetDenom) % eq.denom !== 0) fail(`fractionBank.equiv[${idx}] non-integer target numerator`);
    validateProvenance('fractionBank', `fractionBank.equiv[${idx}]`, eq.grade || null, eq.standard, eq.source, false);
});
db.fractionBank.compare.forEach((cmp, idx) => {
    const lv = cmp.a[0] / cmp.a[1];
    const rv = cmp.b[0] / cmp.b[1];
    const expected = Math.abs(lv - rv) < 1e-6 ? '=' : (lv < rv ? '<' : '>');
    if (cmp.op !== expected) fail(`fractionBank.compare[${idx}] wrong op ${cmp.op}, expected ${expected}`);
    validateProvenance('fractionBank', `fractionBank.compare[${idx}]`, cmp.grade || null, cmp.standard, cmp.source, false);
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
        validateProvenance('logic.templates', `logic.templates[${idx}]`, q.grade, q.standard, q.source, false);
        lintMcqItem(`logic.templates[${idx}]`, q.choices, q.answer, q.explanation || q.explain, q.source);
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
            validateProvenance('starMarket', `starMarket G${grade} (${order.key})`, order.grade, order.standard, order.source, true);
            if (order.inputType === 'choice' && Array.isArray(order.choices)) {
                lintMcqItem(`starMarket G${grade} (${order.key})`, order.choices, order.answer, order.explain || order.explanation, order.source);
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
                    } else if (Array.isArray(q.choices)) {
                        lintMcqItem(qPrefix, q.choices, q.choices[q.answerIndex], q.explanation, p.source);
                    }
                }
                validateProvenance('readingBank', qPrefix, grade, q.standard, p.source, true);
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
        validateProvenance('usStatesBank', pfx, null, st.standard, st.source, true);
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

// 9. Check CURRIC-2 Parameterized Question Templates across ELA, Science, History, and US States
const createValRng = db.templateUtils.createSeededRng;

const templateBanks = [
    { name: 'wordQuestTemplates', list: db.wordQuestTemplates, expandFn: db.expandWordQuestTemplates },
    { name: 'readingTemplates', list: db.readingTemplates, expandFn: db.expandReadingTemplates },
    { name: 'scienceTemplates', list: db.scienceTemplates, expandFn: db.expandScienceTemplates },
    { name: 'historyTemplates', list: db.historyTemplates, expandFn: db.expandHistoryTemplates },
    { name: 'usStatesTemplates', list: db.usStatesTemplates, expandFn: db.expandUsStatesTemplates }
];

let totalQuestionTemplates = 0;
templateBanks.forEach(({ name, list, expandFn }) => {
    if (!Array.isArray(list) || list.length === 0) {
        fail(`${name}: missing or empty Question Templates array`);
        return;
    }
    if (typeof expandFn !== 'function') {
        fail(`${name}: missing expander helper function`);
    }
    const gradesSeen = new Set();
    const idsSeen = new Set();

    list.forEach((tpl, idx) => {
        totalQuestionTemplates++;
        const pfx = `${name}[${idx}] (${tpl && tpl.id || 'no-id'})`;
        if (!tpl || typeof tpl !== 'object') { fail(`${pfx}: invalid template object`); return; }
        if (!tpl.id || idsSeen.has(tpl.id)) fail(`${pfx}: missing or duplicate template id`);
        idsSeen.add(tpl.id);
        if (![3, 4, 5].includes(tpl.grade)) fail(`${pfx}: invalid grade "${tpl.grade}"`);
        else gradesSeen.add(tpl.grade);
        if (!tpl.skillId || !skillsApi || !skillsApi.getSkill(tpl.skillId)) {
            fail(`${pfx}: unknown or missing skillId "${tpl.skillId}"`);
        }
        validateProvenance(name, pfx, tpl.grade, tpl.standard, tpl.source, true);
        if (!tpl.slots || typeof tpl.slots !== 'object' || Object.keys(tpl.slots).length === 0) {
            fail(`${pfx}: missing or empty slots object`);
        } else {
            Object.entries(tpl.slots).forEach(([slotName, arr]) => {
                if (!Array.isArray(arr) || arr.length === 0) {
                    fail(`${pfx}: slot "${slotName}" must be a non-empty array`);
                }
            });
        }
        if (typeof tpl.expand !== 'function') {
            fail(`${pfx}: missing expand(rng) function`);
            return;
        }
        // Determinism + sample expansion checks
        const sampleA = tpl.expand(createValRng(42 + idx));
        const sampleB = tpl.expand(createValRng(42 + idx));
        if (!sampleA || !sampleB || sampleA.prompt !== sampleB.prompt || sampleA.answer !== sampleB.answer) {
            fail(`${pfx}: expand(rng) is not deterministic for identical seed`);
        }
        for (let s = 0; s < 3; s++) {
            const item = tpl.expand(createValRng(100 + idx * 17 + s));
            if (!item || item.grade !== tpl.grade) fail(`${pfx}: expanded item grade mismatch`);
            if (item.standard !== tpl.standard || item.source !== tpl.source) fail(`${pfx}: expanded item standard/source mismatch`);
            if (!item.prompt || !Array.isArray(item.choices) || item.choices.length !== 4 || new Set(item.choices).size !== 4) {
                fail(`${pfx}: expanded item must have 4 unique choices`);
            } else if (!item.choices.includes(item.answer)) {
                fail(`${pfx}: expanded item answer "${item.answer}" not in choices`);
            } else {
                lintMcqItem(`${pfx}.sample[${s}]`, item.choices, item.answer, item.explanation || item.explain, item.source);
            }
        }
    });

    if (!gradesSeen.has(3) || !gradesSeen.has(4) || !gradesSeen.has(5)) {
        fail(`${name}: must cover Grades 3, 4, and 5 (got [${Array.from(gradesSeen).join(',')}])`);
    }
    if (typeof expandFn === 'function') {
        for (const g of [3, 4, 5]) {
            const expanded = expandFn(g, 4, 777);
            if (!Array.isArray(expanded) || expanded.length === 0) {
                fail(`${name}: expander returned empty list for Grade ${g}`);
            } else if (expanded.some((it) => it.grade !== g)) {
                fail(`${name}: expander leaked cross-grade item into Grade ${g}`);
            }
        }
    }
});

// 10. Verify procedural math tier standard mappings in games/* against standards-catalog.json
const mathTierFiles = [
    { slug: 'astro-math', constName: 'ASTRO_TIER_STANDARDS' },
    { slug: 'fraction-dash', constName: 'FRACTION_TIER_STANDARDS' },
    { slug: 'life-math', constName: 'LIFE_TIER_STANDARDS' },
    { slug: 'logic-patterns', constName: 'LOGIC_TIER_STANDARDS' }
];
mathTierFiles.forEach(({ slug, constName }) => {
    const filePath = path.join(__dirname, '..', 'games', slug, 'game.js');
    if (!fs.existsSync(filePath)) {
        fail(`games/${slug}/game.js: missing file for tier standard check`);
        return;
    }
    const src = fs.readFileSync(filePath, 'utf8');
    const match = src.match(new RegExp(`const\\s+${constName}\\s*=\\s*(\\{[\\s\\S]*?\\});`));
    if (!match) {
        fail(`games/${slug}/game.js: missing ${constName} tier mapping`);
        return;
    }
    let tierMap;
    try {
        tierMap = vm.runInNewContext(`(${match[1]})`);
    } catch (err) {
        fail(`games/${slug}/game.js: failed to parse ${constName}: ${err.message}`);
        return;
    }
    for (const g of [3, 4, 5]) {
        const entry = tierMap[g];
        if (!entry) {
            fail(`games/${slug}/game.js: ${constName} missing Grade ${g}`);
            continue;
        }
        if (typeof entry === 'string') {
            validateStandardValue(`games/${slug} ${constName}[G${g}]`, g, entry, true);
        } else if (typeof entry === 'object') {
            Object.entries(entry).forEach(([tierKey, code]) => {
                validateStandardValue(`games/${slug} ${constName}[G${g}].${tierKey}`, g, code, true);
            });
        }
    }
});

// 11. Validate Fossil Miner Dig Missions (db/fossil-miner-bank.js)
const fmBank = db.FOSSIL_MINER_BANK;
if (!Array.isArray(fmBank) || fmBank.length === 0) {
    fail('fossil-miner-bank.js: missing or empty ArcadeDB.FOSSIL_MINER_BANK');
} else {
    const fmIds = new Set();
    const fmByGrade = { 3: [], 4: [], 5: [] };
    const fmStrandsByGrade = { 3: new Set(), 4: new Set(), 5: new Set() };
    const validSciSkills = new Set(['science_earth_space', 'science_life', 'science_physical']);

    fmBank.forEach((m, idx) => {
        const pfx = `fossil-miner-bank[${idx}] (${m && m.id || 'no-id'})`;
        if (!m || typeof m.id !== 'string' || !m.id.trim()) fail(`${pfx}: missing id`);
        else if (fmIds.has(m.id)) fail(`${pfx}: duplicate mission id "${m.id}"`);
        else fmIds.add(m.id);

        if (![3, 4, 5].includes(m.grade)) {
            fail(`${pfx}: invalid grade "${m.grade}"`);
        } else {
            fmByGrade[m.grade].push(m);
            if (validSciSkills.has(m.skillId)) fmStrandsByGrade[m.grade].add(m.skillId);
        }

        if (!validSciSkills.has(m.skillId)) fail(`${pfx}: invalid science skillId "${m.skillId}"`);
        if (!m.title || !m.rule) fail(`${pfx}: missing title or rule`);

        // Validate standard & source
        const stdCode = String(m.standard || '').trim().toUpperCase();
        if (!stdCode || !catalogIndex.has(stdCode)) {
            fail(`${pfx}: unknown standard "${m.standard}"`);
        } else {
            const catRec = catalogIndex.get(stdCode);
            if (!catRec.grades.includes(m.grade)) {
                fail(`${pfx}: standard "${stdCode}" does not match grade ${m.grade}`);
            }
            if (catRec.entry.skillId !== m.skillId) {
                fail(`${pfx}: skillId "${m.skillId}" disagrees with catalog skillId "${catRec.entry.skillId}" for ${stdCode}`);
            }
        }
        if (!m.source || !approvedSources.has(m.source)) {
            fail(`${pfx}: unapproved or missing source "${m.source}"`);
        }

        if (!Array.isArray(m.targets) || m.targets.length < 6) fail(`${pfx}: needs >= 6 targets`);
        if (!Array.isArray(m.decoys) || m.decoys.length < 4) fail(`${pfx}: needs >= 4 decoys`);

        const specKeys = new Set();
        const checkSpec = (s, kind, sIdx) => {
            const sp = `${pfx}.${kind}[${sIdx}]`;
            if (!s || !s.key || !s.label || !s.category || !s.explain) {
                fail(`${sp}: missing key, label, category, or explain`);
                return;
            }
            if (specKeys.has(s.key)) fail(`${sp}: duplicate specimen key "${s.key}"`);
            specKeys.add(s.key);
            const wordCount = String(s.label).trim().split(/\s+/).length;
            if (wordCount > 4) fail(`${sp}: label "${s.label}" exceeds 4 words (${wordCount})`);
        };
        if (Array.isArray(m.targets)) m.targets.forEach((s, i) => checkSpec(s, 'targets', i));
        if (Array.isArray(m.decoys)) m.decoys.forEach((s, i) => checkSpec(s, 'decoys', i));
    });

    for (const g of [3, 4, 5]) {
        if (fmByGrade[g].length < 5) fail(`fossil-miner-bank: Grade ${g} has ${fmByGrade[g].length} missions (need >= 5 for 5-stage expedition)`);
        for (const strand of validSciSkills) {
            if (!fmStrandsByGrade[g].has(strand)) {
                fail(`fossil-miner-bank: Grade ${g} missing strand ${strand}`);
            }
        }
    }
}

// 12. Validate Math Tanks Procedural Bank (db/math-tanks-bank.js)
const mtBank = db.MATH_TANKS_BANK;
if (!mtBank || typeof mtBank.createRng !== 'function' || typeof mtBank.generateWave !== 'function' || typeof mtBank.reconstruct !== 'function') {
    fail('math-tanks-bank.js: missing ArcadeDB.MATH_TANKS_BANK (createRng/generateWave/reconstruct)');
} else {
    const allowedByGrade = {
        3: new Set(['3.OA.4', '3.OA.5', '3.OA.9', '3.G.1']),
        4: new Set(['4.OA.4', '4.OA.1', '4.MD.5', '4.G.1', '4.G.2', '4.G.3']),
        5: new Set(['5.OA.2', '5.NBT.2', '5.MD.5', '5.G.3', '5.G.4'])
    };
    const seenStandardsByGrade = { 3: new Set(), 4: new Set(), 5: new Set() };

    for (const grade of [3, 4, 5]) {
        for (const topic of ['mixed', 'number', 'geometry']) {
            for (let i = 0; i < 18; i++) {
                const seed = 1000 + grade * 100 + i * 7;
                const wave = mtBank.generateWave(grade, topic, seed, { waveIndex: i });
                const pfx = `math-tanks-bank G${grade} ${topic} seed=${seed}`;
                if (!wave || typeof wave !== 'object') {
                    fail(`${pfx}: generateWave returned invalid wave`);
                    continue;
                }
                if (wave.grade !== grade) fail(`${pfx}: grade mismatch (got ${wave.grade})`);
                if (!allowedByGrade[grade].has(wave.standard)) {
                    fail(`${pfx}: standard "${wave.standard}" violates Grade ${grade} isolation`);
                } else {
                    seenStandardsByGrade[grade].add(wave.standard);
                }
                if (wave.source !== 'arcade-original') {
                    fail(`${pfx}: source must be "arcade-original", got "${wave.source}"`);
                }
                validateProvenance('mathTanksBank', pfx, wave.grade, wave.standard, wave.source, true);
                if (!wave.skillId || !skillsApi || !skillsApi.getSkill(wave.skillId)) {
                    fail(`${pfx}: unknown skillId "${wave.skillId}"`);
                } else if (skillsApi.getSkillForStandard(wave.standard) !== wave.skillId) {
                    fail(`${pfx}: skillId "${wave.skillId}" disagrees with standard "${wave.standard}"`);
                }
                if (!wave.prompt || typeof wave.prompt !== 'string' || wave.prompt.length > 44) {
                    fail(`${pfx}: prompt missing or exceeds 44 chars (${wave.prompt && wave.prompt.length})`);
                }
                if (!['hunt', 'sweep'].includes(wave.waveType)) {
                    fail(`${pfx}: invalid waveType "${wave.waveType}"`);
                }
                const expectedTargets = wave.waveType === 'hunt' ? 1 : 2;
                if (wave.targetsNeeded !== expectedTargets) {
                    fail(`${pfx}: targetsNeeded ${wave.targetsNeeded} !== ${expectedTargets} for ${wave.waveType}`);
                }
                if (!Array.isArray(wave.tanks) || wave.tanks.length !== 4) {
                    fail(`${pfx}: tanks must be an array of 4`);
                    continue;
                }
                const correctCount = wave.tanks.filter((t) => t && t.correct === true).length;
                if (correctCount !== expectedTargets) {
                    fail(`${pfx}: expected ${expectedTargets} correct tanks, got ${correctCount}`);
                }
                const choiceKeys = new Set();
                wave.tanks.forEach((t, tIdx) => {
                    const tp = `${pfx}.tanks[${tIdx}]`;
                    if (!t || typeof t !== 'object') { fail(`${tp}: invalid tank`); return; }
                    const key = t.glyph ? `glyph:${t.glyph}` : `label:${t.label}`;
                    if (choiceKeys.has(key)) fail(`${tp}: duplicate choice "${key}" in wave`);
                    choiceKeys.add(key);
                    if (!t.glyph) {
                        if (typeof t.label !== 'string' || t.label.length < 1 || t.label.length > 4) {
                            fail(`${tp}: text/numeric label "${t.label}" must be 1..4 chars`);
                        }
                    }
                    if (!t.explain || typeof t.explain !== 'string' || !t.explain.trim()) {
                        fail(`${tp}: missing explain`);
                    }
                    if (typeof wave.predicate === 'function') {
                        const pred = Boolean(wave.predicate(t));
                        if (pred !== Boolean(t.correct)) {
                            fail(`${tp}: distractor unambiguity failed (predicate=${pred}, correct=${Boolean(t.correct)})`);
                        }
                    }
                });
                const rebuilt = mtBank.reconstruct(wave.reconstructMeta);
                if (!rebuilt || rebuilt.key !== wave.key || rebuilt.standard !== wave.standard || rebuilt.prompt !== wave.prompt || rebuilt.tanks.length !== 4) {
                    fail(`${pfx}: reconstruct(meta) mismatch for "${wave.key}"`);
                } else {
                    for (let j = 0; j < 4; j++) {
                        if (rebuilt.tanks[j].label !== wave.tanks[j].label || rebuilt.tanks[j].glyph !== wave.tanks[j].glyph || Boolean(rebuilt.tanks[j].correct) !== Boolean(wave.tanks[j].correct)) {
                            fail(`${pfx}: reconstruct(meta) tank[${j}] mismatch`);
                        }
                    }
                }
            }
        }
        for (const std of allowedByGrade[grade]) {
            if (!seenStandardsByGrade[grade].has(std)) {
                fail(`math-tanks-bank: Grade ${grade} never generated standard "${std}"`);
            }
        }
    }
}

checkEnsureBankSeam().then(() => {
    if (failures > 0) {
        process.exit(1);
    }
    const covSummary = Object.entries(coverage)
        .map(([k, v]) => `${k}:std=${v.withStd}/${v.total},src=${v.withSrc}/${v.total}`)
        .join(' | ');
    console.log(
        `DB OK: elaWords(G3:${g3.size}, G4:${g4.size}, G5:${g5.size}), ` +
        `wordQuest(${db.wordQuestBank.length}), science(${db.scienceBank.length}), history(${db.historyBank.length}), ` +
        `fractions(build:${db.fractionBank.build.length}, equiv:${db.fractionBank.equiv.length}, cmp:${db.fractionBank.compare.length}), ` +
        `logic(${logicTemplates ? logicTemplates.length : 0}), ` +
        `starMarket(G3-5 procedural), ` +
        `reading(${totalReadingPassages} passages, ${totalReadingQuestions} questions), ` +
        `usStates(${usBank && usBank.states ? usBank.states.length : 0} states)`
    );
    console.log(`Coverage (${warnings} lint warning${warnings === 1 ? '' : 's'}): ${covSummary}`);
}).catch((err) => {
    console.error('FAIL:', err);
    process.exit(1);
});
