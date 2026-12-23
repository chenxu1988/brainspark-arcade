'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');

function loadScript(relPath, sandbox) {
    const full = path.join(ROOT, relPath);
    const code = fs.readFileSync(full, 'utf8');
    vm.runInNewContext(code, sandbox, { filename: full });
}

function createSandbox() {
    const sandbox = {
        console,
        Math,
        Date,
        Object,
        Array,
        String,
        Number,
        Boolean,
        Set,
        Map,
        RegExp,
        Error,
        isFinite,
        parseInt,
        parseFloat
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    return sandbox;
}

const VALID_SKILL_IDS = new Set([
    'math_add_sub', 'math_multiplication', 'math_division', 'math_order_of_ops',
    'math_fractions', 'math_place_value', 'math_word_problems', 'math_time_money',
    'math_area_perimeter', 'math_logic_patterns', 'math_geometry',
    'ela_reading', 'ela_vocabulary', 'ela_grammar', 'ela_typing_spelling',
    'science_earth_space', 'science_life', 'science_physical',
    'social_history_civics', 'social_geography'
]);

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

// --- Load real banks + modules under test ---
const sb = createSandbox();
loadScript('db/math-tanks-bank.js', sb);
loadScript('db/fraction-bank.js', sb);
loadScript('games/spark-dash/curriculum-adapter.js', sb);
loadScript('games/spark-dash/engine.js', sb);

const Curriculum = sb.SparkDashCurriculum;
const Engine = sb.SparkDashEngine;

// --- Curriculum Adapter Tests ---

test('SparkDashCurriculum exposes expected constants and readability guards', () => {
    assert.strictEqual(Curriculum.MAX_PROMPT_CHARS, 140);
    assert.strictEqual(Curriculum.MAX_CHOICE_CHARS, 28);
    assert.strictEqual(Curriculum.isReadableItem({
        prompt: 'What is 6 × 7?',
        choices: ['42', '36', '48', '49']
    }), true);
    assert.strictEqual(Curriculum.isReadableItem({
        prompt: 'A'.repeat(141),
        choices: ['1', '2', '3', '4']
    }), false);
    assert.strictEqual(Curriculum.isReadableItem({
        prompt: 'Pick one',
        choices: ['ok', 'B'.repeat(29), 'no']
    }), false);
    assert.strictEqual(Curriculum.isReadableItem({
        prompt: 'Too few choices',
        choices: ['a', 'b']
    }), false);
    assert.strictEqual(Curriculum.isReadableItem({
        prompt: 'Too many choices',
        choices: ['a', 'b', 'c', 'd', 'e']
    }), false);
});

test('Math queue enforces normalized schema, 3-4 choices, length caps, and canonical skills for grades 3, 4, 5', () => {
    for (const grade of [3, 4, 5]) {
        const items = Curriculum.buildMathQueue({
            grade,
            count: 24,
            seed: 1000 + grade * 37,
            db: sb.ArcadeDB
        });
        assert.strictEqual(items.length, 24, `expected 24 items for grade ${grade}`);

        for (const item of items) {
            assert.strictEqual(item.subject, 'math');
            assert.strictEqual(item.grade, grade, `grade leak in grade ${grade}: got ${item.grade}`);
            assert.ok(typeof item.id === 'string' && item.id.length > 0);
            assert.ok(typeof item.key === 'string' && item.key.length > 0);
            assert.ok(VALID_SKILL_IDS.has(item.skillId), `invalid skillId: ${item.skillId}`);
            assert.ok(typeof item.standard === 'string' && item.standard.length > 0);
            assert.ok(typeof item.prompt === 'string' && item.prompt.length > 0 && item.prompt.length <= 140);
            assert.ok(Array.isArray(item.choices) && (item.choices.length === 3 || item.choices.length === 4));
            for (const c of item.choices) {
                assert.ok(typeof c === 'string' && c.length > 0 && c.length <= 28, `choice length invalid: "${c}"`);
                assert.ok(!c.includes('...'), `truncated choice forbidden: "${c}"`);
            }
            assert.ok(Number.isInteger(item.answerIndex) && item.answerIndex >= 0 && item.answerIndex < item.choices.length);
            assert.ok(typeof item.explain === 'string' && item.explain.length > 0);
            assert.ok(item.sourceBank !== 'starMarket' && item.sourceBank !== 'logic', `excluded bank used: ${item.sourceBank}`);
            assert.ok(item.meta && typeof item.meta === 'object');
            assert.strictEqual(item.meta.grade, grade);
            assert.strictEqual(item.meta.subject, 'math');
        }
    }
});

test('adaptMathTanks excludes glyph waves and multi-correct sweep waves', () => {
    const glyphWave = {
        key: 'mt:4:g4_angles:1',
        grade: 4,
        standard: '4.G.1',
        skillId: 'math_geometry',
        prompt: 'Pick acute',
        tanks: [
            { label: '', glyph: 'acute', correct: true, explain: 'yes' },
            { label: '', glyph: 'obtuse', correct: false, explain: 'no' },
            { label: '', glyph: 'right', correct: false, explain: 'no' }
        ],
        reconstructMeta: { grade: 4, generator: 'g4_angles', seed: 1 }
    };
    assert.strictEqual(Curriculum.adaptMathTanksWave(glyphWave), null);

    const sweepWave = {
        key: 'mt:3:g3_patterns:2',
        grade: 3,
        standard: '3.OA.9',
        skillId: 'math_logic_patterns',
        prompt: 'Pick even',
        tanks: [
            { label: '12', glyph: null, correct: true, explain: 'even' },
            { label: '14', glyph: null, correct: true, explain: 'even' },
            { label: '15', glyph: null, correct: false, explain: 'odd' },
            { label: '17', glyph: null, correct: false, explain: 'odd' }
        ],
        reconstructMeta: { grade: 3, generator: 'g3_patterns', seed: 2 }
    };
    assert.strictEqual(Curriculum.adaptMathTanksWave(sweepWave), null);

    const validWave = {
        key: 'mt:3:g3_unknown_factor:3',
        grade: 3,
        standard: '3.OA.4',
        skillId: 'math_multiplication',
        prompt: '6 × ? = 42',
        tanks: [
            { label: '6', glyph: null, correct: false, explain: '36' },
            { label: '7', glyph: null, correct: true, explain: '6 × 7 = 42' },
            { label: '8', glyph: null, correct: false, explain: '48' },
            { label: '9', glyph: null, correct: false, explain: '54' }
        ],
        reconstructMeta: { grade: 3, generator: 'g3_unknown_factor', seed: 3 }
    };
    const item = Curriculum.adaptMathTanksWave(validWave);
    assert.ok(item !== null);
    assert.strictEqual(item.answerIndex, 1);
    assert.strictEqual(item.choices[item.answerIndex], '7');
    assert.strictEqual(item.sourceBank, 'MATH_TANKS_BANK');
});

test('fractionBank Grade 3 excludes grade 4/5 denominators and improper fractions', () => {
    const g3Items = Curriculum.buildMathQueue({
        grade: 3,
        count: 60,
        seed: 77,
        db: sb.ArcadeDB
    }).filter((i) => i.sourceBank === 'fractionBank');

    assert.ok(g3Items.length > 0, 'expected fractionBank items in Grade 3 queue');
    for (const item of g3Items) {
        assert.ok(!/5\/4|7\/10|5\/12|\/10|\/12/.test(item.prompt), `grade 4/5 fraction leaked into G3: ${item.prompt}`);
    }
});

test('Math queue includes MATH_TANKS_BANK, fractionBank, and procedural arithmetic', () => {
    const items = Curriculum.buildMathQueue({
        grade: 4,
        count: 30,
        seed: 2026,
        db: sb.ArcadeDB
    });
    const banks = new Set(items.map((i) => i.sourceBank));
    assert.ok(banks.has('MATH_TANKS_BANK'), 'missing MATH_TANKS_BANK');
    assert.ok(banks.has('fractionBank'), 'missing fractionBank');
    assert.ok(banks.has('proceduralArithmetic'), 'missing proceduralArithmetic');
});

// --- Engine Tests ---

test('SparkDashEngine exposes expected constants and tier layout inside 504px band', () => {
    const C = Engine.ENGINE_CONSTANTS;
    assert.strictEqual(C.canvasWidth, 1280);
    assert.strictEqual(C.canvasHeight, 600);
    assert.strictEqual(C.promptBandHeight, 96);
    assert.strictEqual(C.fixedDt, 1 / 60);
    assert.strictEqual(C.maxFrameDt, 0.05);

    const tiers4 = Engine.getTierLayout(4);
    assert.strictEqual(tiers4.length, 4);
    for (const t of tiers4) {
        assert.ok(t.top >= C.promptBandHeight, 'tier overlaps top prompt band');
        assert.ok(t.bottom <= C.canvasHeight, 'tier overflows canvas bottom');
    }

    const tiers3 = Engine.getTierLayout(3);
    assert.strictEqual(tiers3.length, 3);
});

test('Engine fixed-timestep clamps huge frame dt and enters Focus Cruise at fork', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 3, seed: 42, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3, zone: 'emerald_circuit' });

    assert.strictEqual(run.phase, 'running');
    const startX = run.player.x;

    // Clamping: passing dt = 5.0 advances at most maxFrameDt (0.05s)
    Engine.step(run, 5.0);
    const dxClamped = run.player.x - startX;
    assert.ok(dxClamped > 0 && dxClamped < 40, `expected clamped step, got dx=${dxClamped}`);

    // Advance until Focus Cruise engages at Fork 1
    let ticks = 0;
    while (run.phase === 'running' && ticks < 1000) {
        Engine.step(run, Engine.ENGINE_CONSTANTS.fixedDt);
        ticks++;
    }
    assert.strictEqual(run.phase, 'focus_cruise', 'should enter focus_cruise at fork');
    assert.strictEqual(run.currentForkIndex, 0);
    assert.ok(run.activePrompt !== null);
});

test('Correct fork commit triggers Mach-Boost, awards score/rings, and advances', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 2, seed: 12, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3 });

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'focus_cruise');

    const ans = run.activePrompt.answerIndex;
    const ok = Engine.commitTier(run, ans);
    assert.strictEqual(ok, true);
    assert.strictEqual(run.phase, 'mach_boost');
    assert.strictEqual(run.correct, 1);
    assert.strictEqual(run.attempts, 1);
    assert.strictEqual(run.streak, 1);
    assert.ok(run.rings > 0);
    assert.ok(run.score > 0);

    // Step through Mach-Boost duration -> advances to Fork 2
    for (let i = 0; i < 90 && run.phase === 'mach_boost'; i++) {
        Engine.step(run, 1 / 60);
    }
    assert.strictEqual(run.currentForkIndex, 1);
    assert.strictEqual(run.phase, 'running');
});

test('Wrong fork commit enters Detour without scattering rings and dismisses cleanly', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 99, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    run.rings = 15;

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const ringsBeforeCommit = run.rings;
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    const ok = Engine.commitTier(run, wrongIdx);

    assert.strictEqual(ok, true);
    assert.strictEqual(run.phase, 'detour');
    assert.strictEqual(run.rings, ringsBeforeCommit, 'wrong fork must never scatter rings');
    assert.strictEqual(run.streak, 0);
    assert.strictEqual(run.missedItems.length, 1);
    assert.ok(run.detour !== null);
    assert.strictEqual(run.detour.correctChoice, run.activePrompt.choices[run.activePrompt.answerIndex]);
    assert.ok(run.detour.explain.length > 0);

    // In relaxed mode, Detour stays active until explicitly dismissed
    for (let i = 0; i < 300; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'detour');

    const dismissed = Engine.dismissDetour(run);
    assert.strictEqual(dismissed, true);
    assert.strictEqual(run.detour, null);
    assert.strictEqual(run.currentForkIndex, 1);
    assert.strictEqual(run.phase, 'running');
});

test('Relaxed run completes after final fork with accuracy and breakdown summary', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 5, count: 3, seed: 55, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 5 });

    // Fork 1: correct
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, run.activePrompt.answerIndex);
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);

    // Fork 2: wrong -> dismiss
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length);
    Engine.dismissDetour(run);

    // Fork 3 (final): correct
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, run.activePrompt.answerIndex);
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);

    assert.strictEqual(run.phase, 'ended');
    const summary = Engine.getState(run);
    assert.strictEqual(summary.completed, true);
    assert.strictEqual(summary.attempts, 3);
    assert.strictEqual(summary.correct, 2);
    assert.strictEqual(summary.accuracy, 67);
    assert.strictEqual(summary.missedItems.length, 1);
    assert.ok(Object.keys(summary.skillBreakdown).length > 0);
});

// --- Runner ---
let failed = 0;
for (const t of tests) {
    try {
        t.fn();
        console.log(`PASS ${t.name}`);
    } catch (err) {
        failed++;
        console.error(`FAIL ${t.name}: ${err.message}`);
    }
}
if (failed > 0) {
    console.error(`\n${failed}/${tests.length} test(s) failed.`);
    process.exit(1);
}
console.log(`\nAll ${tests.length} Spark Dash tests passed.`);
