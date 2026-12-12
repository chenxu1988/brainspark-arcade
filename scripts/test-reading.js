'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const profilePath = path.join(__dirname, '..', 'shared', 'profile.js');
const bankPath = path.join(__dirname, '..', 'db', 'reading-bank.js');
const gamePath = path.join(__dirname, '..', 'games', 'story-detective', 'game.js');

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
    vm.runInContext(fs.readFileSync(bankPath, 'utf8'), sandbox, { filename: 'db/reading-bank.js' });
    vm.runInContext(fs.readFileSync(gamePath, 'utf8'), sandbox, { filename: 'games/story-detective/game.js' });
    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        readingBank: sandbox.ArcadeDB && sandbox.ArcadeDB.readingBank,
        Engine: sandbox.StoryDetectiveEngine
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

test('Normal run builds 3 distinct grade-isolated passages x 3 scaffolded questions (9 total) with RL+RI mix', () => {
    const { readingBank, Engine } = createHarness();
    for (const grade of [3, 4, 5]) {
        const steps = Engine.buildNormalQueue(readingBank, grade, 'mixed', makeSeededRng(100 + grade));
        assert.strictEqual(steps.length, 9, `G${grade} run should have 9 questions`);

        const passageIds = new Set(steps.map((s) => s.passage.id));
        assert.strictEqual(passageIds.size, 3, `G${grade} run should use 3 distinct passages`);

        const genres = new Set(steps.map((s) => s.passage.genre));
        assert.ok(genres.has('RL') && genres.has('RI'), `G${grade} mixed run must include both RL and RI`);

        steps.forEach((s, i) => {
            assert.strictEqual(s.passage.grade, grade, `G${grade} leaked grade ${s.passage.grade}`);
            const expectedSkills = ['inference', 'evidence', 'main_idea'];
            assert.strictEqual(s.question.skill, expectedSkills[i % 3], `Expected fixed 3-skill scaffold at step ${i}`);
        });
    }
});

test('Genre filters (RL and RI) isolate passages strictly by genre', () => {
    const { readingBank, Engine } = createHarness();
    for (const genre of ['RL', 'RI']) {
        const steps = Engine.buildNormalQueue(readingBank, 4, genre, makeSeededRng(42));
        assert.strictEqual(steps.length, 9);
        steps.forEach((s) => {
            assert.strictEqual(s.passage.genre, genre, `Filter ${genre} leaked ${s.passage.genre}`);
        });
    }
});

test('Hybrid grading handles MCQ and single-pick Text Evidence with multi-sentence schema support', () => {
    const { readingBank, Engine } = createHarness();
    const g4Passage = readingBank[4][0]; // g4_rl_01 (q2 has evidenceSentences: [5, 6])
    const mcqQ = g4Passage.questions[0];
    const evQ = g4Passage.questions[1];

    const mcqRight = Engine.gradeAnswer(mcqQ, mcqQ.answerIndex);
    assert.strictEqual(mcqRight.correct, true);
    assert.ok(mcqRight.evidenceSentences.length > 0, 'MCQ verdict must return evidenceSentences for highlighting');

    const mcqWrong = Engine.gradeAnswer(mcqQ, (mcqQ.answerIndex + 1) % 4);
    assert.strictEqual(mcqWrong.correct, false);

    assert.strictEqual(Engine.gradeAnswer(evQ, 5).correct, true);
    assert.strictEqual(Engine.gradeAnswer(evQ, 6).correct, true);
    assert.strictEqual(Engine.gradeAnswer(evQ, 0).correct, false);
});

test('Question-level Missed Items round-trip through ArcadeProfile and pad Smart Review to 9 questions', () => {
    const { ArcadeProfile, readingBank, Engine } = createHarness();
    const pA = readingBank[3][0];
    const pB = readingBank[3][6];
    const missedA = Engine.makeMissedEntry(pA, pA.questions[1]); // Text Evidence on Passage A
    const missedB = Engine.makeMissedEntry(pB, pB.questions[2]); // Main Idea on Passage B

    ArcadeProfile.recordSession({
        gameId: 'story_detective',
        score: 700,
        accuracy: 78,
        completed: true,
        attempts: 9,
        grade: 3,
        badgeId: 'story_detective',
        missedItems: [missedA, missedB]
    });

    const saved = ArcadeProfile.getMissedItems('story_detective');
    assert.strictEqual(saved.length, 2, 'Expected 2 question-level missed items saved');

    const reviewQueue = Engine.buildSmartReviewQueue(readingBank, 3, saved, 'mixed', makeSeededRng(7));
    assert.strictEqual(reviewQueue.length, 9, 'Smart Review must pad to 9 questions');
    assert.strictEqual(reviewQueue[0].isSmartReview, true);
    assert.strictEqual(reviewQueue[0].passage.id, pA.id);
    assert.strictEqual(reviewQueue[0].question.id, pA.questions[1].id);
    assert.strictEqual(reviewQueue[1].isSmartReview, true);
    assert.strictEqual(reviewQueue[1].passage.id, pB.id);
    assert.strictEqual(reviewQueue[1].question.id, pB.questions[2].id);
    assert.strictEqual(reviewQueue[2].isSmartReview, false);

    // Ensure no duplicate (passageId, questionId) in the 9-question Smart Review queue
    const uniqueKeys = new Set(reviewQueue.map((s) => Engine.makeMissedKey(s.passage.id, s.question.id)));
    assert.strictEqual(uniqueKeys.size, 9, 'Smart Review queue must not repeat questions');

    // Clearing missed item removes it from profile
    ArcadeProfile.clearMissedItem('story_detective', missedA.key);
    const remaining = ArcadeProfile.getMissedItems('story_detective');
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(remaining[0].key, missedB.key);
});

test('Practice Drill replays only that run\'s missed questions without padding', () => {
    const { readingBank, Engine } = createHarness();
    const p = readingBank[5][0];
    const drill = Engine.buildPracticeDrillQueue([
        { passage: p, question: p.questions[0] },
        { passage: p, question: p.questions[2] }
    ]);
    assert.strictEqual(drill.length, 2);
    assert.strictEqual(drill[0].question.id, 'q1');
    assert.strictEqual(drill[1].question.id, 'q3');
    assert.strictEqual(drill[0].isSmartReview, true);
});

test('MCQ choice shuffling randomizes answer position and grades against shuffled index', () => {
    const { readingBank, Engine } = createHarness();
    const q = readingBank[3][0].questions[0];
    const correctText = q.choices[q.answerIndex];
    const seenPositions = new Set();

    for (let seed = 1; seed <= 25; seed++) {
        const prepared = Engine.prepareMcqChoices(q, makeSeededRng(seed * 97));
        assert.strictEqual(prepared.choices.length, 4);
        assert.strictEqual(prepared.choices[prepared.answerIndex], correctText);
        assert.strictEqual(Engine.gradeAnswer(q, prepared.answerIndex, prepared.answerIndex).correct, true);
        assert.strictEqual(Engine.gradeAnswer(q, (prepared.answerIndex + 1) % 4, prepared.answerIndex).correct, false);
        seenPositions.add(prepared.answerIndex);
    }
    assert.ok(seenPositions.size >= 3, 'Shuffled MCQs should place correct answers across multiple positions');
});

test('Timed Mode pauses during FEEDBACK and PAUSED states, and stars match ArcadeProfile', () => {
    const { ArcadeProfile, Engine } = createHarness();
    assert.strictEqual(Engine.TIMED_LIMITS[3], 300);
    assert.strictEqual(Engine.TIMED_LIMITS[4], 330);
    assert.strictEqual(Engine.TIMED_LIMITS[5], 360);
    assert.strictEqual(Engine.shouldTickTimer('PLAYING', 'ANSWERING', true), true);
    assert.strictEqual(Engine.shouldTickTimer('PLAYING', 'FEEDBACK', true), false);
    assert.strictEqual(Engine.shouldTickTimer('PAUSED', 'ANSWERING', true), false);
    assert.strictEqual(Engine.shouldTickTimer('PLAYING', 'ANSWERING', false), false);

    assert.strictEqual(Engine.computeStars(100, 0, true), 0);
    assert.strictEqual(Engine.computeStars(100, 9, false), 0);
    for (const acc of [50, 70, 80, 85, 95]) {
        assert.strictEqual(
            Engine.computeStars(acc, 9, true),
            ArcadeProfile.computeMasteryStars(acc, true, 9),
            `Star calculation at ${acc}% must match ArcadeProfile`
        );
    }
});

let failed = 0;
for (const t of tests) {
    try {
        t.fn();
    } catch (err) {
        failed++;
        console.error(`FAIL: ${t.name}\n  ${err && err.stack ? err.stack : err}`);
    }
}

if (failed > 0) {
    console.error(`\ntest-reading FAILED (${failed}/${tests.length} failed)`);
    process.exit(1);
}
console.log(`test-reading OK: ${tests.length}/${tests.length} tests passed.`);
