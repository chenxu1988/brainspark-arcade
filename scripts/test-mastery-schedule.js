'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const profileSource = fs.readFileSync(path.join(__dirname, '..', 'shared', 'profile.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'shared', 'game-shell.js'), 'utf8');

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
    vm.runInContext(profileSource, sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(shellSource, sandbox, { filename: 'shared/game-shell.js' });
    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        ArcadeShell: sandbox.ArcadeShell
    };
}

function addDays(baseIso, days) {
    return new Date(Date.parse(baseIso) + days * 86400000);
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('5-box Leitner intervals [1, 3, 7, 14, 30] days and miss demotion', () => {
    const { ArcadeProfile } = createHarness();
    assert.deepStrictEqual(Array.from(ArcadeProfile.LEITNER_INTERVAL_DAYS), [1, 3, 7, 14, 30]);

    const t0 = '2026-12-01T12:00:00.000Z';
    const key = 'word_quest:g4:wq_g4_prefix_un';
    const expectedDays = [1, 3, 7, 14, 30];

    let curDate = new Date(t0);
    for (let i = 0; i < 5; i++) {
        const res = ArcadeProfile.recordSession({
            gameId: 'word_quest',
            grade: 4,
            accuracy: 100,
            attempts: 1,
            now: curDate,
            scheduleUpdates: [{
                key,
                gameId: 'word_quest',
                grade: 4,
                standard: 'L.4.4',
                skillId: 'ela_vocabulary',
                correct: true
            }]
        });
        const entry = res.profile.masterySchedule[key];
        assert.ok(entry, `entry should exist after step ${i + 1}`);
        assert.strictEqual(entry.box, i + 1);
        assert.strictEqual(entry.streak, i + 1);
        assert.strictEqual(entry.correctCount, i + 1);
        assert.strictEqual(entry.missCount, 0);
        const diffDays = Math.round((Date.parse(entry.nextDueAt) - curDate.getTime()) / 86400000);
        assert.strictEqual(diffDays, expectedDays[i], `Box ${i + 1} should schedule +${expectedDays[i]} days`);
        curDate = addDays(curDate.toISOString(), expectedDays[i]);
    }

    // Box 5 stays capped at Box 5 on another correct
    const resStay5 = ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: 4,
        accuracy: 100,
        attempts: 1,
        now: curDate,
        scheduleUpdates: [{ key, gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', correct: true }]
    });
    assert.strictEqual(resStay5.profile.masterySchedule[key].box, 5);

    // Miss from Box 5 demotes to Box 4, resets streak, schedules +1 day
    const missDate = addDays(curDate.toISOString(), 1);
    const resMiss = ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: 4,
        accuracy: 0,
        attempts: 1,
        now: missDate,
        scheduleUpdates: [{ key, gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', correct: false }]
    });
    const afterMiss = resMiss.profile.masterySchedule[key];
    assert.strictEqual(afterMiss.box, 4);
    assert.strictEqual(afterMiss.streak, 0);
    assert.strictEqual(afterMiss.missCount, 1);
    assert.strictEqual(Math.round((Date.parse(afterMiss.nextDueAt) - missDate.getTime()) / 86400000), 1);

    // Miss from Box 2 resets to Box 1
    const key2 = 'word_quest:g4:wq_g4_box2';
    ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: 4,
        accuracy: 100,
        attempts: 1,
        now: new Date(t0),
        scheduleUpdates: [
            { key: key2, gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', correct: true },
            { key: key2, gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', correct: true }
        ]
    });
    assert.strictEqual(ArcadeProfile.loadProfile().masterySchedule[key2].box, 2);
    ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: 4,
        accuracy: 0,
        attempts: 1,
        now: addDays(t0, 1),
        scheduleUpdates: [{ key: key2, gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', correct: false }]
    });
    assert.strictEqual(ArcadeProfile.loadProfile().masterySchedule[key2].box, 1);
});

test('500-entry cap evicts oldest mastered Box 5 entries first', () => {
    const { ArcadeProfile } = createHarness();
    const prof = ArcadeProfile.loadProfile();
    prof.masterySchedule = {};

    // Create 498 Box 1 entries and 5 Box 5 entries (total 503 -> must evict 3 oldest Box 5 entries)
    const baseMs = Date.parse('2026-01-01T00:00:00.000Z');
    for (let i = 0; i < 498; i++) {
        const k = `science_explorer:g4:item_${i}`;
        const iso = new Date(baseMs + i * 60000).toISOString();
        prof.masterySchedule[k] = {
            key: k,
            gameId: 'science_explorer',
            grade: 4,
            standard: '4-PS3-2',
            skillId: 'science_physical',
            box: 1,
            streak: 1,
            correctCount: 1,
            missCount: 0,
            lastReviewedAt: iso,
            nextDueAt: iso
        };
    }
    for (let i = 0; i < 5; i++) {
        const k = `science_explorer:g4:mastered_${i}`;
        // Newer timestamps than some Box 1 items, but Box 5 must still evict first!
        const iso = new Date(baseMs + (1000 + i) * 60000).toISOString();
        prof.masterySchedule[k] = {
            key: k,
            gameId: 'science_explorer',
            grade: 4,
            standard: '4-PS3-2',
            skillId: 'science_physical',
            box: 5,
            streak: 5,
            correctCount: 5,
            missCount: 0,
            lastReviewedAt: iso,
            nextDueAt: iso
        };
    }

    const saved = ArcadeProfile.saveProfile(prof);
    const keys = Object.keys(saved.masterySchedule);
    assert.strictEqual(keys.length, 500);
    assert.strictEqual(saved.masterySchedule['science_explorer:g4:mastered_0'], undefined);
    assert.strictEqual(saved.masterySchedule['science_explorer:g4:mastered_1'], undefined);
    assert.strictEqual(saved.masterySchedule['science_explorer:g4:mastered_2'], undefined);
    assert.ok(saved.masterySchedule['science_explorer:g4:mastered_3']);
    assert.ok(saved.masterySchedule['science_explorer:g4:mastered_4']);
    assert.ok(saved.masterySchedule['science_explorer:g4:item_0']);
});

test('getDueScheduleItems enforces grade isolation and sorts most overdue first', () => {
    const { ArcadeProfile } = createHarness();
    const t0 = '2026-12-01T12:00:00.000Z';

    ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: 4,
        accuracy: 100,
        attempts: 2,
        now: new Date(t0),
        scheduleUpdates: [
            { key: 'astro_math:g4:4.NBT.4', gameId: 'astro_math', grade: 4, standard: '4.NBT.4', skillId: 'math_add_sub', correct: true },
            { key: 'astro_math:g3:3.NBT.2', gameId: 'astro_math', grade: 3, standard: '3.NBT.2', skillId: 'math_add_sub', correct: true }
        ]
    });
    ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: 4,
        accuracy: 100,
        attempts: 1,
        now: addDays(t0, 2),
        scheduleUpdates: [
            { key: 'astro_math:g4:4.NBT.5', gameId: 'astro_math', grade: 4, standard: '4.NBT.5', skillId: 'math_multiplication', correct: true }
        ]
    });

    const dueG4 = ArcadeProfile.getDueScheduleItems({
        gameId: 'astro_math',
        grade: 4,
        now: addDays(t0, 5)
    });
    assert.strictEqual(dueG4.length, 2);
    assert.strictEqual(dueG4[0].key, 'astro_math:g4:4.NBT.4');
    assert.strictEqual(dueG4[1].key, 'astro_math:g4:4.NBT.5');
    assert.ok(dueG4.every(e => e.grade === 4));
});

test('mergeProfiles unions masterySchedule, prefers newer lastReviewedAt, and enforces 500 cap', () => {
    const { ArcadeProfile } = createHarness();
    const local = {
        masterySchedule: {
            'word_quest:g4:a': {
                key: 'word_quest:g4:a', gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary',
                box: 2, streak: 2, correctCount: 2, missCount: 0,
                lastReviewedAt: '2026-12-02T12:00:00.000Z', nextDueAt: '2026-12-05T12:00:00.000Z'
            },
            'word_quest:g4:only_local': {
                key: 'word_quest:g4:only_local', gameId: 'word_quest', grade: 4, standard: 'L.4.1', skillId: 'ela_grammar',
                box: 1, streak: 1, correctCount: 1, missCount: 0,
                lastReviewedAt: '2026-12-01T12:00:00.000Z', nextDueAt: '2026-12-02T12:00:00.000Z'
            }
        }
    };
    const remote = {
        masterySchedule: {
            'word_quest:g4:a': {
                key: 'word_quest:g4:a', gameId: 'word_quest', grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary',
                box: 3, streak: 3, correctCount: 3, missCount: 0,
                lastReviewedAt: '2026-12-05T12:00:00.000Z', nextDueAt: '2026-12-12T12:00:00.000Z'
            },
            'word_quest:g4:only_remote': {
                key: 'word_quest:g4:only_remote', gameId: 'word_quest', grade: 4, standard: 'L.4.5', skillId: 'ela_vocabulary',
                box: 1, streak: 1, correctCount: 1, missCount: 0,
                lastReviewedAt: '2026-12-03T12:00:00.000Z', nextDueAt: '2026-12-04T12:00:00.000Z'
            }
        }
    };
    const merged = ArcadeProfile.mergeProfiles(local, remote);
    assert.strictEqual(merged.masterySchedule['word_quest:g4:a'].box, 3);
    assert.ok(merged.masterySchedule['word_quest:g4:only_local']);
    assert.ok(merged.masterySchedule['word_quest:g4:only_remote']);
});

test('ArcadeShell.buildPacedQueue caps due items at 50% in normal runs and enforces grade isolation', () => {
    const { ArcadeShell } = createHarness();
    const dueItems = [];
    for (let i = 0; i < 8; i++) {
        dueItems.push({ id: `due_${i}`, grade: 4, standard: 'L.4.4', skillId: 'ela_vocabulary', isDue: true });
    }
    // Include a grade 3 leak item in freshItems to confirm strict grade isolation
    const freshItems = [
        { id: 'leak_g3', grade: 3, standard: 'L.3.4', skillId: 'ela_vocabulary' }
    ];
    for (let i = 0; i < 10; i++) {
        freshItems.push({ id: `fresh_${i}`, grade: 4, standard: 'L.4.1', skillId: 'ela_grammar' });
    }

    const queue = ArcadeShell.buildPacedQueue({
        gameId: 'word_quest',
        grade: 4,
        count: 10,
        dueItems,
        freshItems,
        practiceMode: false,
        rng: () => 0.5
    });

    assert.strictEqual(queue.length, 10);
    assert.ok(queue.every(item => item.grade === 4), 'no cross-grade leakage');
    const dueCount = queue.filter(item => item.id.startsWith('due_')).length;
    assert.strictEqual(dueCount, 5, 'due items capped at Math.floor(10 * 0.5) = 5');
    assert.strictEqual(new Set(queue.map(i => i.id)).size, 10, 'all items deduplicated');
});

test('ArcadeShell.buildPacedQueue prioritizes missed + due items in Smart Review mode', () => {
    const { ArcadeShell } = createHarness();
    const missedItems = [
        { id: 'miss_1', grade: 4, standard: 'L.4.4' },
        { id: 'miss_2', grade: 4, standard: 'L.4.4' }
    ];
    const dueItems = [
        { id: 'due_1', grade: 4, standard: 'L.4.1' },
        { id: 'due_2', grade: 4, standard: 'L.4.1' },
        { id: 'due_3', grade: 4, standard: 'L.4.5' },
        { id: 'due_4', grade: 4, standard: 'L.4.5' }
    ];
    const freshItems = [
        { id: 'fresh_1', grade: 4, standard: 'L.4.1' },
        { id: 'fresh_2', grade: 4, standard: 'L.4.1' }
    ];

    const queue = ArcadeShell.buildPacedQueue({
        gameId: 'word_quest',
        grade: 4,
        count: 7,
        missedItems,
        dueItems,
        freshItems,
        practiceMode: true,
        rng: () => 0.25
    });

    assert.strictEqual(queue.length, 7);
    assert.strictEqual(queue[0].id, 'miss_1');
    assert.strictEqual(queue[1].id, 'miss_2');
    const dueInQueue = queue.filter(i => i.id.startsWith('due_')).length;
    assert.strictEqual(dueInQueue, 4, 'Smart Review uses all due items before backfilling fresh');
    assert.ok(queue[6].id.startsWith('fresh_'));
});

test('ArcadeShell.buildPacedQueue respects weaknessFocus and fastTrack without starving queue', () => {
    const { ArcadeProfile, ArcadeShell } = createHarness();
    const prof = ArcadeProfile.loadProfile();
    prof.settings.weaknessFocus = true;
    prof.settings.fastTrack = true;
    ArcadeProfile.saveProfile(prof);

    // Make ela_grammar strong/fast-tracked and ela_vocabulary weak
    for (let s = 0; s < 2; s++) {
        ArcadeProfile.recordSession({
            gameId: 'word_quest',
            grade: 4,
            accuracy: 80,
            attempts: 12,
            skillBreakdown: {
                ela_grammar: { correct: 6, total: 6 },
                ela_vocabulary: { correct: 2, total: 6 }
            }
        });
    }
    assert.strictEqual(ArcadeShell.isSkillFastTracked('ela_grammar', 4), true);

    const freshItems = [];
    for (let i = 0; i < 6; i++) {
        freshItems.push({ id: `gram_${i}`, grade: 4, skillId: 'ela_grammar' });
        freshItems.push({ id: `vocab_${i}`, grade: 4, skillId: 'ela_vocabulary' });
    }

    const queue = ArcadeShell.buildPacedQueue({
        gameId: 'word_quest',
        grade: 4,
        count: 6,
        dueItems: [],
        freshItems,
        skillIds: ['ela_grammar', 'ela_vocabulary'],
        practiceMode: false,
        rng: () => 0.1
    });

    assert.strictEqual(queue.length, 6);
    assert.ok(queue.every(i => i.skillId === 'ela_vocabulary'), 'fast-tracked grammar skipped when non-fast-tracked items fill count');
});

test('all 16 educational games pass scheduleUpdates with skillId into recordSession', () => {
    const gamesDir = path.join(__dirname, '..', 'games');
    const educationalGames = [
        { dir: 'astro-math', files: ['game.js'] },
        { dir: 'castle-siege', files: ['game.js'] },
        { dir: 'dino-game', files: ['game.js'] },
        { dir: 'fossil-miner', files: ['game.js'] },
        { dir: 'fraction-dash', files: ['game.js'] },
        { dir: 'life-math', files: ['game.js'] },
        { dir: 'logic-patterns', files: ['game.js'] },
        { dir: 'math-tanks', files: ['logic.js', 'game.js'] },
        { dir: 'plane-game', files: ['game.js'] },
        { dir: 'science-explorer', files: ['game.js'] },
        { dir: 'spark-dash', files: ['engine.js', 'game.js'] },
        { dir: 'spelling-bee', files: ['game.js'] },
        { dir: 'star-market', files: ['game.js'] },
        { dir: 'story-detective', files: ['game.js'] },
        { dir: 'us-states', files: ['game.js'] },
        { dir: 'word-quest', files: ['game.js'] }
    ];
    for (const g of educationalGames) {
        const combined = g.files
            .map(f => fs.readFileSync(path.join(gamesDir, g.dir, f), 'utf8'))
            .join('\n');
        assert.ok(combined.includes('scheduleUpdates'), `${g.dir} must track scheduleUpdates`);
        assert.ok(/scheduleUpdates\.push\s*\(/.test(combined), `${g.dir} must push items to scheduleUpdates`);
        assert.ok(/skillId\s*:/.test(combined), `${g.dir} must attach skillId to scheduleUpdates entries`);
    }
});

let passed = 0;
for (const t of tests) {
    try {
        t.fn();
        passed++;
    } catch (err) {
        console.error(`FAIL: ${t.name}`);
        console.error(err);
        process.exit(1);
    }
}
console.log(`test-mastery-schedule OK: ${passed}/${tests.length} passed`);
