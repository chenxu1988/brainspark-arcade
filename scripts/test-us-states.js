'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const profilePath = path.join(__dirname, '..', 'shared', 'profile.js');
const bankPath = path.join(__dirname, '..', 'db', 'us-states-bank.js');
const gamePath = path.join(__dirname, '..', 'games', 'us-states', 'game.js');

function createHarness() {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };
    const sandbox = {
        localStorage,
        location: { search: '', protocol: 'file:' },
        URLSearchParams,
        Promise,
        Date,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Map,
        Set,
        JSON,
        Error,
        TypeError,
        console
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(profilePath, 'utf8'), sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(fs.readFileSync(bankPath, 'utf8'), sandbox, { filename: 'db/us-states-bank.js' });
    vm.runInContext(fs.readFileSync(gamePath, 'utf8'), sandbox, { filename: 'games/us-states/game.js' });
    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        bank: sandbox.ArcadeDB && sandbox.ArcadeDB.usStatesBank,
        Engine: sandbox.UsStatesEngine
    };
}

function makeSeededRng(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('Strict grade isolation: G3 has 20 anchor states (4/region) & no capitals; G4 has 50 states & 15 capitals; G5 has 50/50', () => {
    const { bank, Engine } = createHarness();
    assert.strictEqual(Engine.getGradePool(bank, 3).length, 20);
    assert.strictEqual(Engine.getGradePool(bank, 3, 'west').length, 4);
    assert.strictEqual(Engine.getGradePool(bank, 4).length, 50);
    assert.strictEqual(Engine.getGradePool(bank, 5).length, 50);

    assert.deepStrictEqual(Array.from(Engine.getAllowedModes(3)), ['identify', 'locate']);
    assert.deepStrictEqual(Array.from(Engine.getAllowedModes(4)), ['identify', 'locate', 'recall']);
    assert.deepStrictEqual(Array.from(Engine.getAllowedModes(5)), ['identify', 'locate', 'recall']);

    assert.strictEqual(Engine.isCapitalAllowed(bank, 3, 'CA'), false);
    assert.strictEqual(Engine.isCapitalAllowed(bank, 4, 'CA'), true);
    assert.strictEqual(Engine.isCapitalAllowed(bank, 4, 'SD'), false);
    assert.strictEqual(Engine.isCapitalAllowed(bank, 5, 'SD'), true);
});

test('Identify MCQ draws 3 distractors from real geographic neighbors / same-region states (including AK/HI and G3 regions)', () => {
    const { bank, Engine } = createHarness();
    const rng = makeSeededRng(7);
    const ca = bank.states.find((s) => s.id === 'CA');
    const caChoices = Engine.buildIdentifyChoices(bank, ca, 5, 'state', rng);
    assert.strictEqual(caChoices.length, 4);
    assert.strictEqual(new Set(caChoices).size, 4);
    assert.ok(caChoices.includes('California'));
    // CA has 3 land neighbors: OR, NV, AZ -> all 3 distractors must be from neighbors
    const neighborNames = new Set(['Oregon', 'Nevada', 'Arizona']);
    caChoices.filter((c) => c !== 'California').forEach((c) => {
        assert.ok(neighborNames.has(c), `Expected CA neighbor distractor, got ${c}`);
    });

    // AK has no land neighbors -> pulls from West region
    const ak = bank.states.find((s) => s.id === 'AK');
    const akChoices = Engine.buildIdentifyChoices(bank, ak, 5, 'state', rng);
    assert.strictEqual(akChoices.length, 4);
    assert.ok(akChoices.includes('Alaska'));
    const westNames = new Set(bank.states.filter((s) => s.region === 'west').map((s) => s.name));
    akChoices.forEach((c) => assert.ok(westNames.has(c), `AK distractor ${c} must be from West`));

    // Grade 3 region prompt draws from the 5 canonical regions
    const regChoices = Engine.buildIdentifyChoices(bank, ca, 3, 'region', rng);
    assert.strictEqual(regChoices.length, 4);
    assert.ok(regChoices.includes('West'));
});

test('Recall evaluator enforces Forgiving Practice (Levenshtein <= 1 for >= 5 chars, St./Saint, collision guard) vs Strict Exam', () => {
    const { bank, Engine } = createHarness();
    const allTargets = bank.states.flatMap((s) => [s.name, s.capital]);

    // Case-insensitive & St./Saint normalization
    assert.strictEqual(Engine.evaluateRecall('st. paul', 'Saint Paul', allTargets, false).correct, true);
    assert.strictEqual(Engine.evaluateRecall('St. Paul', 'Saint Paul', allTargets, true).correct, true);

    // Forgiving Levenshtein <= 1 for >= 5 chars -> closeMatch
    const close = Engine.evaluateRecall('Sacramnto', 'Sacramento', allTargets, false);
    assert.strictEqual(close.correct, true);
    assert.strictEqual(close.closeMatch, true);

    // Short names (< 5 chars, e.g. Iowa/Ohio) do NOT allow Levenshtein 1 typo
    const shortTypo = Engine.evaluateRecall('Iowx', 'Iowa', allTargets, false);
    assert.strictEqual(shortTypo.correct, false);

    // Strict mode rejects Levenshtein 1 typo
    const strictTypo = Engine.evaluateRecall('Sacramnto', 'Sacramento', allTargets, true);
    assert.strictEqual(strictTypo.correct, false);
    assert.ok(Array.isArray(strictTypo.diff) && strictTypo.diff.length > 0);

    // Collision guard: typing another valid state/capital within distance 1 must NOT pass
    const collision = Engine.evaluateRecall('Maine', 'Wayne', [...allTargets, 'Wayne'], false);
    assert.strictEqual(collision.correct, false);
    assert.strictEqual(collision.collision, true);
});

test('3-step Letter-Slot Hint reveals slots, word initials, then 1 extra letter', () => {
    const { Engine } = createHarness();
    const h1 = Engine.buildHintMask('Saint Paul', 1);
    const h2 = Engine.buildHintMask('Saint Paul', 2);
    const h3 = Engine.buildHintMask('Saint Paul', 3);
    assert.ok(h1.includes('_') && !/[A-Za-z]/.test(h1), `Hint 1 should be blank slots: ${h1}`);
    assert.ok(h2.startsWith('S') && h2.includes('P'), `Hint 2 should reveal initials: ${h2}`);
    assert.ok(h3.replace(/[^A-Za-z]/g, '').length > h2.replace(/[^A-Za-z]/g, '').length, `Hint 3 should reveal 1 extra letter: ${h3}`);
});

test('Unified 70/80/90% star/stamp bands and PLAT-7 Defeat / zero-attempt guardrails', () => {
    const { Engine } = createHarness();
    const gold = Engine.computeRunOutcome({ correctCount: 45, totalCount: 50, attemptCount: 50, timedOut: false, isExam: true });
    assert.strictEqual(gold.completed, true);
    assert.strictEqual(gold.stars, 3);
    assert.strictEqual(gold.tier, 'gold');

    const silver = Engine.computeRunOutcome({ correctCount: 40, totalCount: 50, attemptCount: 50, timedOut: false, isExam: true });
    assert.strictEqual(silver.stars, 2);
    assert.strictEqual(silver.tier, 'silver');

    const bronze = Engine.computeRunOutcome({ correctCount: 35, totalCount: 50, attemptCount: 50, timedOut: false, isExam: true });
    assert.strictEqual(bronze.stars, 1);
    assert.strictEqual(bronze.tier, 'bronze');

    const below70 = Engine.computeRunOutcome({ correctCount: 34, totalCount: 50, attemptCount: 50, timedOut: false, isExam: true });
    assert.strictEqual(below70.completed, false);
    assert.strictEqual(below70.stars, 0);
    assert.strictEqual(below70.tier, null);

    const timedOut = Engine.computeRunOutcome({ correctCount: 9, totalCount: 10, attemptCount: 9, timedOut: true, isExam: false });
    assert.strictEqual(timedOut.completed, false);
    assert.strictEqual(timedOut.stars, 0);
    assert.strictEqual(timedOut.tier, null);

    const zeroAttempt = Engine.computeRunOutcome({ correctCount: 0, totalCount: 10, attemptCount: 0, timedOut: false, isExam: false });
    assert.strictEqual(zeroAttempt.completed, false);
    assert.strictEqual(zeroAttempt.stars, 0);
});

test('Smart Review (<stateId>:<skill>) strictly isolates by active grade and pads to 10 items', () => {
    const { bank, Engine } = createHarness();
    const rng = makeSeededRng(99);
    const g5CapitalMiss = Engine.makeMissedEntry(bank.states.find((s) => s.id === 'SD'), 'capital', 5);
    const g3LocateMiss = Engine.makeMissedEntry(bank.states.find((s) => s.id === 'CA'), 'locate', 3);

    assert.strictEqual(g5CapitalMiss.key, 'SD:capital');
    assert.strictEqual(Engine.isMissedEntryValidForGrade(bank, g5CapitalMiss, 3), false);
    assert.strictEqual(Engine.isMissedEntryValidForGrade(bank, g5CapitalMiss, 4), false);
    assert.strictEqual(Engine.isMissedEntryValidForGrade(bank, g5CapitalMiss, 5), true);
    assert.strictEqual(Engine.isMissedEntryValidForGrade(bank, g3LocateMiss, 3), true);

    const g3Queue = Engine.buildRunQueue(bank, {
        runType: 'smart_review',
        grade: 3,
        mode: 'locate',
        missedItems: [g5CapitalMiss, g3LocateMiss]
    }, rng);
    assert.strictEqual(g3Queue.length, 10, 'Smart Review must pad to 10 items');
    assert.strictEqual(g3Queue[0].state.id, 'CA');
    assert.strictEqual(g3Queue[0].skill, 'locate');
    assert.strictEqual(g3Queue[0].isMissedReview, true);
    assert.ok(g3Queue.every((q) => bank.grade3Anchors.includes(q.state.id) && q.skill !== 'capital'), 'G3 Smart Review must never leak G5 capitals or non-anchor states');
});

test('Voice Narration applies phonetic overrides and never speaks raw 2-letter postal codes', () => {
    const { bank, Engine } = createHarness();
    const sd = bank.states.find((s) => s.id === 'SD');
    const prompt = Engine.buildSpokenPrompt(bank, { state: sd, mode: 'locate', skill: 'locate', promptKind: 'capital' });
    assert.ok(prompt.includes('Peer'), `Expected phonetic override "Peer" for Pierre, got: ${prompt}`);
    assert.ok(!/\bSD\b/.test(prompt), `Must never speak raw 2-letter postal code: ${prompt}`);
});

test('ArcadeProfile integration: recordSession logs us_states badge, mastery, and <stateId>:<skill> missed items', () => {
    const { ArcadeProfile, bank, Engine } = createHarness();
    const sd = bank.states.find((s) => s.id === 'SD');
    const miss = Engine.makeMissedEntry(sd, 'capital', 5);
    const res = ArcadeProfile.recordSession({
        gameId: 'us_states',
        grade: 5,
        score: 900,
        accuracy: 90,
        completed: true,
        attempts: 10,
        badgeId: 'us_navigator',
        missedItems: [miss],
        masteryThresholds: { bronze: 70, silver: 80, gold: 90 }
    });
    assert.ok(res.profile.badges.includes('us_navigator'), 'us_navigator badge must unlock on valid run');
    assert.strictEqual(res.profile.mastery.us_states['5'], 'gold', '90% accuracy must award Gold mastery');
    const logged = ArcadeProfile.getMissedItems('us_states');
    assert.strictEqual(logged.length, 1);
    assert.strictEqual(logged[0].key, 'SD:capital');
    assert.strictEqual(ArcadeProfile.clearMissedItem('us_states', 'SD:capital'), true);
    assert.strictEqual(ArcadeProfile.getMissedItems('us_states').length, 0);
});

let failed = 0;
for (const t of tests) {
    try {
        t.fn();
    } catch (err) {
        failed++;
        console.error(`FAIL [${t.name}]:`, err.message);
    }
}
if (failed > 0) {
    process.exit(1);
}
console.log(`test-us-states OK: ${tests.length} tests passed (grade isolation, neighbor distractors, Forgiving/Strict Recall, Exam bands, Smart Review, TTS overrides).`);
