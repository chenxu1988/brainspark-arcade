'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const profilePath = path.join(__dirname, '..', 'shared', 'profile.js');
const skillsPath = path.join(__dirname, '..', 'shared', 'skills.js');
const bankPath = path.join(__dirname, '..', 'db', 'ela-words.js');
const gamePath = path.join(__dirname, '..', 'games', 'spelling-bee', 'game.js');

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
    vm.runInContext(fs.readFileSync(skillsPath, 'utf8'), sandbox, { filename: 'shared/skills.js' });
    vm.runInContext(fs.readFileSync(bankPath, 'utf8'), sandbox, { filename: 'db/ela-words.js' });
    vm.runInContext(fs.readFileSync(gamePath, 'utf8'), sandbox, { filename: 'games/spelling-bee/game.js' });
    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        ArcadeSkills: sandbox.ArcadeSkills,
        elaWords: sandbox.ArcadeDB && sandbox.ArcadeDB.elaWords,
        Engine: sandbox.SpellingBeeEngine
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

test('computeLetterDiff: exact match (case and whitespace insensitive)', () => {
    const { Engine } = createHarness();
    const res = Engine.computeLetterDiff('  Friend ', 'friend');
    assert.strictEqual(res.exact, true);
    assert.strictEqual(res.distance, 0);
    assert.strictEqual(res.tiles.length, 6);
    assert.ok(res.tiles.every((t) => t.type === 'correct'));
});

test('computeLetterDiff: detects wrong, missing, and extra letters deterministically', () => {
    const { Engine } = createHarness();

    const sub = Engine.computeLetterDiff('frienx', 'friend');
    assert.strictEqual(sub.exact, false);
    assert.strictEqual(sub.distance, 1);
    assert.deepStrictEqual(
        Array.from(sub.tiles.map((t) => t.type)),
        ['correct', 'correct', 'correct', 'correct', 'correct', 'wrong']
    );
    assert.strictEqual(sub.tiles[5].typed, 'x');
    assert.strictEqual(sub.tiles[5].expected, 'd');

    const miss = Engine.computeLetterDiff('frend', 'friend');
    assert.strictEqual(miss.distance, 1);
    assert.strictEqual(miss.tiles.filter((t) => t.type === 'missing').length, 1);
    assert.strictEqual(miss.tiles.find((t) => t.type === 'missing').expected, 'i');

    const extra = Engine.computeLetterDiff('frieend', 'friend');
    assert.strictEqual(extra.distance, 1);
    assert.strictEqual(extra.tiles.filter((t) => t.type === 'extra').length, 1);
    assert.strictEqual(extra.tiles.find((t) => t.type === 'extra').typed, 'e');

    const mixed = Engine.computeLetterDiff('beutifull', 'beautiful');
    assert.strictEqual(mixed.distance, 2);
    assert.strictEqual(mixed.tiles.filter((t) => t.type === 'missing').length, 1);
    assert.strictEqual(mixed.tiles.filter((t) => t.type === 'extra').length, 1);
});

test('scoreWordAttempt: Reveal Letter halves word bonus and marks word assisted', () => {
    const { Engine } = createHarness();
    const unassisted = Engine.scoreWordAttempt({ isCorrect: true, streak: 2, revealedCount: 0, timedMode: false });
    const assisted = Engine.scoreWordAttempt({ isCorrect: true, streak: 2, revealedCount: 1, timedMode: false });
    const wrong = Engine.scoreWordAttempt({ isCorrect: false, streak: 2, revealedCount: 0, timedMode: false });

    assert.strictEqual(unassisted.assisted, false);
    assert.strictEqual(unassisted.basePoints, 60);
    assert.strictEqual(unassisted.bonusPoints, 60);
    assert.strictEqual(unassisted.totalPoints, 120);

    assert.strictEqual(assisted.assisted, true);
    assert.strictEqual(assisted.basePoints, 60);
    assert.strictEqual(assisted.bonusPoints, 30);
    assert.strictEqual(assisted.totalPoints, 90);

    assert.strictEqual(wrong.totalPoints, 0);
});

test('Strict grade isolation: G3, G4, and G5 queues pull exclusively from their own pools', () => {
    const { Engine, elaWords } = createHarness();
    const g3Set = new Set(elaWords.grade3.map((w) => w.toLowerCase()));
    const g4Set = new Set(elaWords.grade4.map((w) => w.toLowerCase()));
    const g5Set = new Set(elaWords.grade5.map((w) => w.toLowerCase()));

    for (const [grade, expectedSet] of [[3, g3Set], [4, g4Set], [5, g5Set]]) {
        const q = Engine.buildRunQueue({ mode: 'grade', grade, count: 10, rng: makeSeededRng(grade * 101) });
        assert.strictEqual(q.length, 10, `Expected 10 words for Grade ${grade}`);
        const unique = new Set(q.map((item) => item.word));
        assert.strictEqual(unique.size, 10, `Expected 10 unique words for Grade ${grade}`);
        q.forEach((item) => {
            assert.ok(expectedSet.has(item.word), `Grade ${grade} leaked unexpected word "${item.word}"`);
        });
    }
});

test('sanitizeCustomWords: filters invalid tokens, deduplicates, and caps list length', () => {
    const { Engine } = createHarness();
    const res = Engine.sanitizeCustomWords(' Astronaut, co-op, a, 123, bad--word, -dash, astronaut, volcano! , volcano ');
    assert.deepStrictEqual(Array.from(res.words), ['astronaut', 'co-op', 'volcano']);
    assert.strictEqual(res.rejectedCount, 5);

    const many = Array.from({ length: 60 }, (_, i) => `word${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`);
    const capped = Engine.sanitizeCustomWords(many, 50);
    assert.strictEqual(capped.words.length, 50);
    assert.strictEqual(capped.rejectedCount, 10);
});

test('Timed Mode durations: 120s standard and 90s Fast Track', () => {
    const { Engine } = createHarness();
    assert.strictEqual(Engine.getTimedDurationSeconds(false), 120);
    assert.strictEqual(Engine.getTimedDurationSeconds(true), 90);
});

test('ArcadeProfile & ArcadeSkills integration: registration, custom list isolation, sharp_shooter gating, and Smart Review', () => {
    const { ArcadeProfile, ArcadeSkills, Engine } = createHarness();

    assert.ok(ArcadeProfile.SMART_REVIEW_GAMES.includes('spelling_bee'), 'SMART_REVIEW_GAMES must include spelling_bee');
    assert.ok(ArcadeSkills.getSkill('ela_typing_spelling').games.includes('spelling_bee'), 'ela_typing_spelling must include spelling_bee');

    // Custom list per-profile isolation
    ArcadeProfile.switchUser('BeeKidA');
    ArcadeProfile.setGameData('spelling_bee', { customWords: ['astronaut', 'volcano'] });
    ArcadeProfile.switchUser('BeeKidB');
    assert.deepStrictEqual(Array.from(ArcadeProfile.getGameData('spelling_bee', { customWords: [] }).customWords), []);
    ArcadeProfile.switchUser('BeeKidA');
    assert.deepStrictEqual(Array.from(ArcadeProfile.getGameData('spelling_bee', { customWords: [] }).customWords), ['astronaut', 'volcano']);

    // Assisted 10/10 run (1 word assisted -> 90% unassisted) must NOT unlock sharp_shooter, but DOES unlock spelling_bee
    const assistedSummary = Engine.computeSessionSummary({ attempts: 10, correctCount: 10, unassistedCorrect: 9, completed: true });
    assert.strictEqual(assistedSummary.accuracy, 100);
    assert.strictEqual(assistedSummary.unassistedAccuracy, 90);

    const r1 = ArcadeProfile.recordSession({
        gameId: 'spelling_bee',
        grade: 3,
        score: 960,
        accuracy: assistedSummary.unassistedAccuracy,
        attempts: assistedSummary.attempts,
        completed: assistedSummary.completed,
        badgeId: 'spelling_bee',
        missedItems: [{ item: 'because', prompt: 'because', answer: 'because', explanation: 'For the reason that.' }],
        skillBreakdown: { ela_typing_spelling: { correct: 9, total: 10 } }
    });
    assert.ok(r1.profile.badges.includes('spelling_bee'), 'Completed run must unlock spelling_bee badge');
    assert.ok(!r1.profile.badges.includes('sharp_shooter'), 'Assisted 9/10 unassisted run must NOT unlock sharp_shooter');

    // Smart Review queue picks up logged missed word and clears when mastered
    const practiceQ = Engine.buildRunQueue({ mode: 'practice', grade: 3, rng: makeSeededRng(7) });
    assert.strictEqual(practiceQ.length, 1);
    assert.strictEqual(practiceQ[0].word, 'because');
    assert.strictEqual(ArcadeProfile.clearMissedItem('spelling_bee', 'because'), true);
    assert.strictEqual(ArcadeProfile.getMissedItems('spelling_bee').length, 0);

    // Unassisted 10/10 run unlocks sharp_shooter
    const r2 = ArcadeProfile.recordSession({
        gameId: 'spelling_bee',
        grade: 3,
        score: 1200,
        accuracy: 100,
        attempts: 10,
        completed: true,
        badgeId: 'spelling_bee',
        skillBreakdown: { ela_typing_spelling: { correct: 10, total: 10 } }
    });
    assert.ok(r2.profile.badges.includes('sharp_shooter'), 'Unassisted 10/10 run must unlock sharp_shooter');
});

let passed = 0;
let failed = 0;
for (const t of tests) {
    try {
        t.fn();
        passed++;
    } catch (err) {
        failed++;
        console.error(`FAIL [${t.name}]:`, err && err.stack ? err.stack : err);
    }
}

if (failed > 0) {
    console.error(`test-spelling-bee FAILED (${failed}/${tests.length} failed)`);
    process.exit(1);
}
console.log(`test-spelling-bee OK: ${passed}/${tests.length} passed.`);
