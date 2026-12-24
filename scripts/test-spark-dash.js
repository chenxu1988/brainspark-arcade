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
sb.ArcadeDB = sb.ArcadeDB || {};
// Provide templateUtils identical to shared/profile.js so real bank templates expand in Node
sb.ArcadeDB.templateUtils = (function () {
    function createSeededRng(seed) {
        let a = (Number(seed) >>> 0) || 1;
        return function () {
            a |= 0;
            a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }
    function pickOne(arr, rng) {
        return arr[Math.floor(rng() * arr.length)];
    }
    function shuffleCopy(arr, rng) {
        const out = arr.slice();
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = out[i];
            out[i] = out[j];
            out[j] = tmp;
        }
        return out;
    }
    function expandTemplates(templates, grade, count, seed, gradeSalt) {
        const g = (Number(grade) === 3 || Number(grade) === 4 || Number(grade) === 5) ? Number(grade) : 4;
        const matching = templates.filter((t) => t.grade === g);
        if (matching.length === 0) return [];
        const rng = createSeededRng(seed + g * (gradeSalt || 1));
        const out = [];
        const seen = new Set();
        let guard = 0;
        while (out.length < count && guard < count * 12) {
            const tpl = matching[guard % matching.length];
            const item = tpl.expand(rng);
            guard++;
            if (item && !seen.has(item.prompt)) {
                seen.add(item.prompt);
                out.push(item);
            }
        }
        return out;
    }
    return Object.freeze({ createSeededRng, pickOne, shuffleCopy, expandTemplates });
})();

loadScript('db/math-tanks-bank.js', sb);
loadScript('db/fraction-bank.js', sb);
loadScript('db/word-quest-bank.js', sb);
loadScript('db/ela-words.js', sb);
loadScript('db/science-bank.js', sb);
loadScript('db/history-bank.js', sb);
loadScript('db/us-states-bank.js', sb);
loadScript('games/spark-dash/curriculum-adapter.js', sb);
loadScript('games/spark-dash/engine.js', sb);

const Curriculum = sb.SparkDashCurriculum;
const Engine = sb.SparkDashEngine;

function assertNormalizedItem(item, expectedGrade, expectedSubject) {
    assert.strictEqual(item.grade, expectedGrade, `grade leak in grade ${expectedGrade}: got ${item.grade}`);
    if (expectedSubject) {
        assert.strictEqual(item.subject, expectedSubject, `expected subject ${expectedSubject}, got ${item.subject}`);
    } else {
        assert.ok(['math', 'ela', 'science', 'history'].includes(item.subject), `invalid subject: ${item.subject}`);
    }
    assert.ok(typeof item.id === 'string' && item.id.length > 0);
    assert.ok(typeof item.key === 'string' && item.key.length > 0);
    assert.ok(VALID_SKILL_IDS.has(item.skillId), `invalid skillId: ${item.skillId}`);
    assert.ok(typeof item.standard === 'string' && item.standard.length > 0);
    assert.ok(typeof item.prompt === 'string' && item.prompt.length > 0 && item.prompt.length <= 140, `prompt length invalid: ${item.prompt.length}`);
    assert.ok(Array.isArray(item.choices) && (item.choices.length === 3 || item.choices.length === 4));
    for (const c of item.choices) {
        assert.ok(typeof c === 'string' && c.length > 0 && c.length <= 28, `choice length invalid: "${c}"`);
        assert.ok(!c.includes('...'), `truncated choice forbidden: "${c}"`);
    }
    assert.ok(Number.isInteger(item.answerIndex) && item.answerIndex >= 0 && item.answerIndex < item.choices.length);
    assert.ok(typeof item.explain === 'string' && item.explain.length > 0);
    assert.ok(item.meta && typeof item.meta === 'object');
    assert.strictEqual(item.meta.grade, expectedGrade);
    assert.strictEqual(item.meta.subject, item.subject);
}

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

// --- FEN-174 Platforming Tests ---

test('Jump launches Bolt upward with gravity and lands back onto rolling ground', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 2, seed: 101, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3 });

    assert.strictEqual(typeof Engine.jump, 'function', 'Engine.jump must be exported');
    assert.strictEqual(run.player.onGround, true);
    const groundBefore = Engine.groundY(run, run.player.x) - Engine.ENGINE_CONSTANTS.boltHalfHeight;
    assert.ok(Math.abs(run.player.y - groundBefore) < 2, 'Bolt should start on ground');

    const jumped = Engine.jump(run);
    assert.strictEqual(jumped, true);
    assert.strictEqual(run.player.onGround, false);
    assert.ok(run.player.vy < 0, 'jump must set upward negative vy');

    // Double jump while airborne must be rejected
    assert.strictEqual(Engine.jump(run), false);

    // Peak height should rise noticeably above ground
    let minY = run.player.y;
    for (let i = 0; i < 120 && !run.player.onGround; i++) {
        Engine.step(run, 1 / 60);
        if (run.player.y < minY) minY = run.player.y;
    }
    assert.ok(minY < groundBefore - 60, `expected jump arc apex above ground, minY=${minY} ground=${groundBefore}`);
    assert.strictEqual(run.player.onGround, true, 'Bolt should land cleanly back on ground');
    assert.strictEqual(run.player.vy, 0);
});

test('Hill slope applies uphill drag with zero stall, downhill speed boost, and atan tilt', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 202, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const hillSeg = run.segments.find((s) => s.type === 'hill');
    assert.ok(hillSeg, 'expected at least one hill segment');

    // Check continuity at hill boundaries
    assert.strictEqual(Engine.groundY(run, hillSeg.startX), Engine.ENGINE_CONSTANTS.groundY);
    assert.ok(Math.abs(Engine.groundY(run, hillSeg.endX) - Engine.ENGINE_CONSTANTS.groundY) < 0.01);
    assert.ok(Math.abs(Engine.groundSlope(run, hillSeg.startX)) < 0.001);
    assert.ok(Math.abs(Engine.groundSlope(run, hillSeg.endX)) < 0.001);

    // Peak should be higher (smaller Y) than base ground
    const peakY = Engine.groundY(run, hillSeg.startX + hillSeg.length * 0.5);
    assert.ok(peakY < Engine.ENGINE_CONSTANTS.groundY - 30, `expected hill crest above ground, got ${peakY}`);

    // Sample uphill speed (0 -> 0.5 of hill) and downhill speed (0.5 -> 1.0 of hill)
    run.player.x = hillSeg.startX + 40;
    run.player.y = Engine.groundY(run, run.player.x) - Engine.ENGINE_CONSTANTS.boltHalfHeight;
    run.player.onGround = true;
    run.player.speed = Engine.ENGINE_CONSTANTS.baseSpeed;
    run.player.springs = undefined;

    // Disable spring & clankbots on this segment for isolated slope measurement
    const savedSprings = hillSeg.springs;
    const savedClankbots = run.clankbots;
    hillSeg.springs = [];
    run.clankbots = [];

    let minUphillSpeed = Infinity;
    let sawUphillTilt = false;
    let maxDownhillSpeed = 0;
    let sawDownhillTilt = false;

    for (let i = 0; i < 200 && run.player.x < hillSeg.endX - 10; i++) {
        Engine.step(run, 1 / 60);
        const rel = (run.player.x - hillSeg.startX) / hillSeg.length;
        if (rel > 0.15 && rel < 0.4) {
            minUphillSpeed = Math.min(minUphillSpeed, run.player.speed);
            if (run.player.tilt < -0.05) sawUphillTilt = true;
        }
        if (rel > 0.6 && rel < 0.9) {
            maxDownhillSpeed = Math.max(maxDownhillSpeed, run.player.speed);
            if (run.player.tilt > 0.05) sawDownhillTilt = true;
        }
    }
    hillSeg.springs = savedSprings;
    run.clankbots = savedClankbots;

    assert.ok(minUphillSpeed >= Engine.ENGINE_CONSTANTS.minPlatformSpeed, `uphill stalled: ${minUphillSpeed}`);
    assert.ok(minUphillSpeed < Engine.ENGINE_CONSTANTS.baseSpeed, `expected gentle uphill drag, got ${minUphillSpeed}`);
    assert.ok(maxDownhillSpeed > Engine.ENGINE_CONSTANTS.baseSpeed, `expected mild downhill boost, got ${maxDownhillSpeed}`);
    assert.ok(sawUphillTilt, 'expected negative tilt angle while climbing uphill');
    assert.ok(sawDownhillTilt, 'expected positive tilt angle while descending downhill');
});

test('Spring at segment-local dx launches Bolt upward with vy boost', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 2, seed: 303, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3 });
    const segWithSpring = run.segments.find((s) => Array.isArray(s.springs) && s.springs.length > 0);
    assert.ok(segWithSpring, 'expected segment with spring');

    const spring = segWithSpring.springs[0];
    const wx = segWithSpring.startX + spring.dx;
    run.player.x = wx - 12;
    run.player.y = Engine.groundY(run, run.player.x) - Engine.ENGINE_CONSTANTS.boltHalfHeight;
    run.player.onGround = true;
    run.player.vy = 0;

    let launched = false;
    for (let i = 0; i < 15; i++) {
        Engine.step(run, 1 / 60);
        if (run.player.vy <= Engine.ENGINE_CONSTANTS.springVy + 40) {
            launched = true;
            break;
        }
    }
    assert.strictEqual(launched, true, `expected spring to launch Bolt with ~${Engine.ENGINE_CONSTANTS.springVy} vy`);
    assert.strictEqual(run.player.onGround, false);
});

test('Speed Pad guarantees loopMinSpeed and full 0 -> 2pi parametric loop traversal', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 404, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const loopSeg = run.segments.find((s) => s.type === 'loop');
    assert.ok(loopSeg, 'expected at least one loop segment');
    assert.ok(loopSeg.speedPad, 'loop segment must have a speedPad before entry');
    assert.ok(loopSeg.loopCenter, 'loop segment must have a loopCenter');

    // Start Bolt slow right before the Speed Pad to verify guarantee
    run.currentForkIndex = loopSeg.forkIndex;
    run.phase = 'running';
    run.player.x = loopSeg.startX + 10;
    run.player.y = Engine.groundY(run, run.player.x) - Engine.ENGINE_CONSTANTS.boltHalfHeight;
    run.player.onGround = true;
    run.player.speed = Engine.ENGINE_CONSTANTS.minPlatformSpeed;

    let sawSpeedPadBoost = false;
    let enteredLoop = false;
    let maxTheta = 0;
    let sawInverted = false;
    const baseY = Engine.ENGINE_CONSTANTS.groundY;

    for (let i = 0; i < 240; i++) {
        Engine.step(run, 1 / 60);
        if (run.player.speed >= Engine.ENGINE_CONSTANTS.loopMinSpeed) sawSpeedPadBoost = true;
        if (run.loop) {
            enteredLoop = true;
            if (run.loop.theta > maxTheta) maxTheta = run.loop.theta;
            if (run.player.y < baseY - loopSeg.loopCenter.radius) sawInverted = true;
        }
        if (loopSeg.loopCompleted && !run.loop) break;
    }

    assert.strictEqual(sawSpeedPadBoost, true, 'Speed Pad must boost speed to at least loopMinSpeed');
    assert.strictEqual(enteredLoop, true, 'Bolt must enter parametric loop traversal');
    assert.strictEqual(sawInverted, true, 'Bolt must traverse upper half of loop');
    assert.ok(maxTheta > Math.PI * 1.5, `expected near-full 2pi traversal, maxTheta=${maxTheta}`);
    assert.strictEqual(loopSeg.loopCompleted, true, 'loop segment must complete without soft-lock');
    assert.strictEqual(run.loop, null, 'loop state must clear after exit');
    assert.strictEqual(run.loopsCompleted, 1);
    assert.strictEqual(run.player.onGround, true);
    assert.strictEqual(run.player.tilt, 0);
});

test('Fixed-step platforming is deterministic across identical dt streams', () => {
    const promptsA = Curriculum.buildMathQueue({ grade: 5, count: 3, seed: 777, db: sb.ArcadeDB });
    const promptsB = Curriculum.buildMathQueue({ grade: 5, count: 3, seed: 777, db: sb.ArcadeDB });
    const runA = Engine.createRun({ prompts: promptsA, mode: 'relaxed', grade: 5 });
    const runB = Engine.createRun({ prompts: promptsB, mode: 'relaxed', grade: 5 });

    // Apply identical inputs with chunked vs single maxFrameDt steps
    for (let i = 0; i < 60; i++) {
        if (i === 5) {
            Engine.jump(runA);
            Engine.jump(runB);
        }
        Engine.step(runA, 1 / 60);
        Engine.step(runB, 1 / 60);
    }

    assert.strictEqual(runA.player.x, runB.player.x);
    assert.strictEqual(runA.player.y, runB.player.y);
    assert.strictEqual(runA.player.speed, runB.player.speed);
    assert.strictEqual(runA.player.tilt, runB.player.tilt);
    assert.strictEqual(runA.score, runB.score);
    assert.strictEqual(runA.rings, runB.rings);

    // Oversized dt clamp check (maxFrameDt = 0.05s)
    const runC = Engine.createRun({ prompts: promptsA, mode: 'relaxed', grade: 5 });
    const runD = Engine.createRun({ prompts: promptsB, mode: 'relaxed', grade: 5 });
    Engine.step(runC, 2.5);
    Engine.step(runD, Engine.ENGINE_CONSTANTS.maxFrameDt);
    assert.strictEqual(runC.player.x, runD.player.x);
    assert.strictEqual(runC.player.y, runD.player.y);
});

// --- FEN-175: Multi-Zone & Mixed Track Tests ---

test('SparkDashCurriculum exposes all 5 Zones with expected labels', () => {
    assert.ok(Curriculum.ZONES && typeof Curriculum.ZONES === 'object');
    assert.strictEqual(Curriculum.ZONES.math.name, 'Emerald Circuit');
    assert.strictEqual(Curriculum.ZONES.ela.name, 'Cloudspire Library');
    assert.strictEqual(Curriculum.ZONES.science.name, 'Volt Canyon');
    assert.strictEqual(Curriculum.ZONES.history.name, 'Sunstone Ruins');
    assert.strictEqual(Curriculum.ZONES.mixed.name, 'Starlight Speedway');
    assert.ok(Curriculum.EXCLUDED_BANKS.includes('dinoSentences'));
    assert.ok(Curriculum.EXCLUDED_BANKS.includes('readingBank'));
    assert.ok(Curriculum.EXCLUDED_BANKS.includes('FOSSIL_MINER_BANK'));
});

test('ELA Zone enforces schema, grade 3/4/5 isolation, and excludes dinoSentences and reading-bank', () => {
    for (const grade of [3, 4, 5]) {
        const items = Curriculum.buildZoneQueue('ela', {
            grade,
            count: 24,
            seed: 2000 + grade * 19,
            db: sb.ArcadeDB
        });
        assert.strictEqual(items.length, 24, `expected 24 ELA items for grade ${grade}`);
        const banks = new Set();
        for (const item of items) {
            assertNormalizedItem(item, grade, 'ela');
            assert.ok(
                item.sourceBank === 'wordQuestBank' ||
                item.sourceBank === 'wordQuestTemplates' ||
                item.sourceBank === 'elaWords',
                `unexpected ELA sourceBank: ${item.sourceBank}`
            );
            banks.add(item.sourceBank);
        }
        assert.ok(banks.has('wordQuestBank'), `missing wordQuestBank in G${grade} ELA`);
        assert.ok(banks.has('elaWords'), `missing elaWords in G${grade} ELA`);
    }
});

test('Science Zone enforces schema, grade 3/4/5 isolation, and excludes FOSSIL_MINER_BANK', () => {
    for (const grade of [3, 4, 5]) {
        const items = Curriculum.buildZoneQueue('science', {
            grade,
            count: 20,
            seed: 3000 + grade * 23,
            db: sb.ArcadeDB
        });
        assert.strictEqual(items.length, 20, `expected 20 Science items for grade ${grade}`);
        const banks = new Set();
        for (const item of items) {
            assertNormalizedItem(item, grade, 'science');
            assert.ok(
                item.sourceBank === 'scienceBank' || item.sourceBank === 'scienceTemplates',
                `unexpected Science sourceBank: ${item.sourceBank}`
            );
            banks.add(item.sourceBank);
        }
        assert.ok(banks.has('scienceBank'), `missing scienceBank in G${grade} Science`);
    }
});

test('History Zone enforces schema, grade 3/4/5 isolation, and uses historyBank and usStatesBank', () => {
    for (const grade of [3, 4, 5]) {
        const items = Curriculum.buildZoneQueue('history', {
            grade,
            count: 24,
            seed: 4000 + grade * 29,
            db: sb.ArcadeDB
        });
        assert.strictEqual(items.length, 24, `expected 24 History items for grade ${grade}`);
        const banks = new Set();
        for (const item of items) {
            assertNormalizedItem(item, grade, 'history');
            assert.ok(
                item.sourceBank === 'historyBank' ||
                item.sourceBank === 'historyTemplates' ||
                item.sourceBank === 'usStatesBank' ||
                item.sourceBank === 'usStatesTemplates',
                `unexpected History sourceBank: ${item.sourceBank}`
            );
            banks.add(item.sourceBank);
        }
        assert.ok(banks.has('historyBank'), `missing historyBank in G${grade} History`);
        assert.ok(banks.has('usStatesBank') || banks.has('usStatesTemplates'), `missing usStates bank in G${grade} History`);
    }
});

test('Mixed Track interleaves all 4 subjects with no back-to-back identical subjects', () => {
    for (const grade of [3, 4, 5]) {
        const items = Curriculum.buildZoneQueue('mixed', {
            grade,
            count: 20,
            seed: 5000 + grade * 31,
            db: sb.ArcadeDB
        });
        assert.strictEqual(items.length, 20, `expected 20 Mixed items for grade ${grade}`);
        const subjects = new Set();
        for (let i = 0; i < items.length; i++) {
            const item = items[i];
            assertNormalizedItem(item, grade, null);
            subjects.add(item.subject);
            if (i > 0) {
                assert.notStrictEqual(
                    item.subject,
                    items[i - 1].subject,
                    `back-to-back identical subject "${item.subject}" at index ${i} in G${grade}`
                );
            }
        }
        assert.strictEqual(subjects.size, 4, `expected all 4 subjects in G${grade} Mixed Track, got ${Array.from(subjects).join(',')}`);
    }
});

test('Engine emits canonical skillBreakdown, standardBreakdown, and scheduleUpdates per answered fork', () => {
    const prompts = Curriculum.buildZoneQueue('mixed', { grade: 4, count: 3, seed: 88, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4, zone: 'starlight_speedway' });

    // Fork 1: correct
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, run.activePrompt.answerIndex);
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);

    // Fork 2: wrong -> dismiss
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length);
    Engine.dismissDetour(run);

    // Fork 3: correct
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, run.activePrompt.answerIndex);
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);

    const summary = Engine.getState(run);
    assert.ok(Array.isArray(summary.scheduleUpdates), 'missing scheduleUpdates array');
    assert.strictEqual(summary.scheduleUpdates.length, 3);
    assert.strictEqual(summary.scheduleUpdates[0].correct, true);
    assert.strictEqual(summary.scheduleUpdates[1].correct, false);
    assert.strictEqual(summary.scheduleUpdates[2].correct, true);
    for (let i = 0; i < 3; i++) {
        const su = summary.scheduleUpdates[i];
        assert.strictEqual(su.key, prompts[i].key);
        assert.strictEqual(su.grade, 4);
        assert.ok(VALID_SKILL_IDS.has(su.skillId), `invalid scheduleUpdates skillId: ${su.skillId}`);
        assert.ok(typeof su.standard === 'string' && su.standard.length > 0);
    }
    assert.ok(Object.keys(summary.standardBreakdown).length >= 1);
    for (const sk of Object.keys(summary.skillBreakdown)) {
        assert.ok(VALID_SKILL_IDS.has(sk), `invalid skillBreakdown key: ${sk}`);
    }
});

// --- FEN-179 Clankbots, Spin Attack, Rings & Ring Scatter Tests ---

test('Clankbot defeat via airborne, spin-orb, Mach-Boost, and Homing Dash awards +100, bounce vy=-340, and burst event', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 501, db: sb.ArcadeDB });
    const cases = [
        {
            name: 'airborne',
            setup(run, bot) {
                run.player.x = bot.x - 4;
                run.player.y = bot.y - 10;
                run.player.onGround = false;
                run.player.vy = 80;
            }
        },
        {
            name: 'spin-orb',
            setup(run, bot) {
                assert.strictEqual(typeof Engine.setSpinning, 'function', 'Engine.setSpinning must be exported');
                run.player.x = bot.x - 4;
                run.player.y = bot.y;
                run.player.onGround = true;
                Engine.setSpinning(run, true);
            }
        },
        {
            name: 'mach-boost',
            setup(run, bot) {
                run.phase = 'mach_boost';
                run.machBoostTimer = 0.5;
                run.player.x = bot.x - 4;
                run.player.y = bot.y;
                run.player.onGround = true;
            }
        },
        {
            name: 'homing-dash',
            setup(run, bot) {
                run.player.x = bot.x - 4;
                run.player.y = bot.y;
                run.player.onGround = true;
                run.player.homingTimer = 0.1;
                run.player.startY = bot.y;
                run.player.targetY = bot.y;
            }
        }
    ];

    for (const c of cases) {
        const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
        assert.ok(Array.isArray(run.clankbots) && run.clankbots.length > 0, 'run must spawn clankbots');
        assert.ok(run.clankbots.some((b) => b.type === 'roller'), 'must spawn rollerbot');
        assert.ok(run.clankbots.some((b) => b.type === 'buzz'), 'must spawn buzzbot');

        const bot = run.clankbots[0];
        bot.vx = 0;
        run.ringsList = [];
        const scoreBefore = run.score;
        c.setup(run, bot);

        Engine.step(run, 1 / 60);

        assert.strictEqual(bot.defeated, true, `${c.name}: clankbot should be defeated`);
        assert.strictEqual(run.score, scoreBefore + 100, `${c.name}: expected +100 score`);
        assert.strictEqual(run.player.vy, -340, `${c.name}: expected bounce vy = -340`);
        const summary = Engine.getState(run);
        assert.ok(summary.burstEvents.some((e) => e.type === 'clankbot_defeat' && e.botType === bot.type),
            `${c.name}: expected clankbot_defeat burst event`);
    }
});

test('Grounded non-spinning Clankbot hit with rings scatters min(rings, 10) non-collectible rings, 1.5s i-frames, and speed dip', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 502, db: sb.ArcadeDB });

    // Case A: 14 rings -> lose 10, keep 4
    const runA = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const botA = runA.clankbots.find((b) => b.type === 'roller');
    botA.vx = 0;
    runA.ringsList = [];
    runA.rings = 14;
    runA.player.x = botA.x - 4;
    runA.player.y = botA.y;
    runA.player.onGround = true;
    runA.player.speed = 390;

    Engine.step(runA, 1 / 60);

    assert.strictEqual(botA.defeated, false, 'roller should survive grounded non-spinning hit');
    assert.strictEqual(runA.rings, 4, 'expected 14 - 10 = 4 rings remaining');
    assert.strictEqual(runA.ringScatter.length, 10, 'expected 10 scattered rings');
    assert.ok(runA.ringScatter.every((r) => r.collectible === false), 'scattered rings must not be collectible');
    assert.ok(runA.player.invulnTimer > 1.4 && runA.player.invulnTimer <= 1.5, `expected ~1.5s i-frames, got ${runA.player.invulnTimer}`);
    assert.ok(runA.player.speed < 390, `expected speed dip on hit, got ${runA.player.speed}`);
    assert.strictEqual(runA.phase, 'running', 'must never Game Over on clankbot hit');

    // Stepping further must NOT re-collect scattered rings
    const ringsAfterHit = runA.rings;
    const scoreAfterHit = runA.score;
    for (let i = 0; i < 30; i++) Engine.step(runA, 1 / 60);
    assert.strictEqual(runA.rings, ringsAfterHit, 'scattered rings must not be re-collected');
    assert.strictEqual(runA.score, scoreAfterHit, 'scattered rings must not grant score');

    // Case B: 3 rings -> lose all 3, scatter 3
    const runB = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const botB = runB.clankbots.find((b) => b.type === 'roller');
    botB.vx = 0;
    runB.ringsList = [];
    runB.rings = 3;
    runB.player.x = botB.x - 4;
    runB.player.y = botB.y;
    runB.player.onGround = true;
    runB.player.speed = 390;

    Engine.step(runB, 1 / 60);

    assert.strictEqual(runB.rings, 0, 'expected 3 - 3 = 0 rings remaining');
    assert.strictEqual(runB.ringScatter.length, 3, 'expected 3 scattered rings');
    assert.ok(Engine.getState(runB).burstEvents.some((e) => e.type === 'ring_scatter' && e.count === 3));
});

test('Grounded Clankbot hit during invulnerability frames does not scatter additional rings', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 503, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const bot = run.clankbots.find((b) => b.type === 'roller');
    bot.vx = 0;
    run.ringsList = [];
    run.rings = 12;
    run.player.invulnTimer = 1.0;
    run.player.x = bot.x - 4;
    run.player.y = bot.y;
    run.player.onGround = true;

    Engine.step(run, 1 / 60);

    assert.strictEqual(run.rings, 12, 'i-frames must prevent ring loss');
    assert.strictEqual(run.ringScatter.length, 0, 'i-frames must prevent ring scatter');
});

test('Grounded Clankbot hit with 0 rings causes brief stumble and i-frames, never Game Over', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 504, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const bot = run.clankbots.find((b) => b.type === 'roller');
    bot.vx = 0;
    run.ringsList = [];
    run.rings = 0;
    run.player.x = bot.x - 4;
    run.player.y = bot.y;
    run.player.onGround = true;
    run.player.speed = 390;

    Engine.step(run, 1 / 60);

    assert.strictEqual(run.phase, 'running', '0-ring hit must never trigger Game Over');
    assert.strictEqual(run.rings, 0);
    assert.strictEqual(run.ringScatter.length, 0);
    assert.ok(run.player.invulnTimer > 1.4 && run.player.invulnTimer <= 1.5, '0-ring hit must grant 1.5s i-frames');
    assert.ok(run.player.stumbleTimer > 0, '0-ring hit must set brief stumbleTimer');
    assert.ok(run.player.speed < 390, '0-ring hit must dip speed briefly');
    assert.ok(Engine.getState(run).burstEvents.some((e) => e.type === 'stumble'));
});

test('Rings award +10 score each and activate cosmetic Golden Aura at >= 25 rings', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 2, seed: 505, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3 });

    run.ringsList = [{ x: run.player.x + 6, y: run.player.y, collected: false }];
    run.rings = 24;
    run.score = 240;
    assert.strictEqual(Engine.getState(run).goldenAura, false, '24 rings should not activate Golden Aura');

    Engine.step(run, 1 / 60);

    assert.strictEqual(run.rings, 25, 'expected ring collection to increment rings to 25');
    assert.strictEqual(run.score, 250, 'expected +10 score per ring');
    assert.strictEqual(Engine.getState(run).goldenAura, true, '25 rings must activate Golden Aura');

    // Losing rings below 25 clears Golden Aura
    const bot = run.clankbots.find((b) => b.type === 'roller');
    bot.vx = 0;
    run.player.x = bot.x - 4;
    run.player.y = bot.y;
    run.player.onGround = true;
    Engine.step(run, 1 / 60);

    assert.strictEqual(run.rings, 15);
    assert.strictEqual(Engine.getState(run).goldenAura, false, 'dropping below 25 rings clears Golden Aura');
});

test('Wrong fork tier never scatters rings even when rings >= 1', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 506, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    run.rings = 26;

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    run.rings = 26;
    run.goldenAura = true;
    run.ringScatter = [];
    const ringsBefore = run.rings;
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    Engine.commitTier(run, wrongIdx);

    assert.strictEqual(run.phase, 'detour');
    assert.strictEqual(run.rings, ringsBefore, 'wrong fork tier must never lose rings');
    assert.strictEqual(run.ringScatter.length, 0, 'wrong fork tier must never scatter rings');
    assert.strictEqual(Engine.getState(run).goldenAura, true, 'Golden Aura remains when rings stay >= 25');
});

// --- FEN-178 Fork Controls Tests ---

test('Fork tier jump up and drop down move selectedTier within dynamic 3- or 4-tier bounds', () => {
    assert.strictEqual(typeof Engine.moveTierUp, 'function', 'Engine.moveTierUp must be exported');
    assert.strictEqual(typeof Engine.moveTierDown, 'function', 'Engine.moveTierDown must be exported');

    const prompts4 = [{
        id: 'fk_4', key: 'math:test:4', subject: 'math', grade: 4,
        skillId: 'math_add_sub', standard: '4.NBT.4',
        prompt: 'What is 5 + 5?', choices: ['8', '9', '10', '11'],
        answerIndex: 2, explain: '5 + 5 = 10.', sourceBank: 'test',
        meta: { subject: 'math', bank: 'test', grade: 4, seed: '4' }
    }];
    const run = Engine.createRun({ prompts: prompts4, mode: 'relaxed', grade: 4 });
    // Before focus_cruise, tier controls are no-ops
    assert.strictEqual(Engine.moveTierUp(run), false);
    assert.strictEqual(Engine.moveTierDown(run), false);

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'focus_cruise');
    assert.strictEqual(run.activeTiers.length, 4);
    assert.strictEqual(run.player.selectedTier, 3, 'should default to bottom tier on fork entry');

    // Bottom boundary clamp
    assert.strictEqual(Engine.moveTierDown(run), false);
    assert.strictEqual(run.player.selectedTier, 3);

    // Move up one tier at a time to top (0)
    assert.strictEqual(Engine.moveTierUp(run), true);
    assert.strictEqual(run.player.selectedTier, 2);
    assert.strictEqual(run.player.targetY, run.activeTiers[2].centerY);

    assert.strictEqual(Engine.moveTierUp(run), true);
    assert.strictEqual(run.player.selectedTier, 1);
    assert.strictEqual(Engine.moveTierUp(run), true);
    assert.strictEqual(run.player.selectedTier, 0);

    // Top boundary clamp
    assert.strictEqual(Engine.moveTierUp(run), false);
    assert.strictEqual(run.player.selectedTier, 0);

    // Drop down one tier
    assert.strictEqual(Engine.moveTierDown(run), true);
    assert.strictEqual(run.player.selectedTier, 1);
    assert.strictEqual(run.player.targetY, run.activeTiers[1].centerY);
    assert.strictEqual(Engine.getState(run).selectedTier, 1);

    // 3-tier dynamic layout check inside 504px band below 96px prompt band
    const prompts3 = [{
        id: 'fk_3', key: 'math:test:3', subject: 'math', grade: 3,
        skillId: 'math_add_sub', standard: '3.NBT.2',
        prompt: 'What is 2 + 2?', choices: ['3', '4', '5'],
        answerIndex: 1, explain: '2 + 2 = 4.', sourceBank: 'test',
        meta: { subject: 'math', bank: 'test', grade: 3, seed: '3' }
    }];
    const run3 = Engine.createRun({ prompts: prompts3, mode: 'relaxed', grade: 3 });
    while (run3.phase === 'running') Engine.step(run3, 1 / 60);
    assert.strictEqual(run3.activeTiers.length, 3);
    assert.strictEqual(run3.player.selectedTier, 2);
    assert.ok(run3.activeTiers[0].top >= Engine.ENGINE_CONSTANTS.promptBandHeight);
    assert.ok(run3.activeTiers[2].bottom <= Engine.ENGINE_CONSTANTS.canvasHeight);
});

test('startHomingDash snaps Bolt onto target tier over 0.14s eased arc and auto-commits', () => {
    assert.strictEqual(typeof Engine.startHomingDash, 'function', 'Engine.startHomingDash must be exported');

    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 610, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    while (run.phase === 'running') Engine.step(run, 1 / 60);

    const targetIdx = run.activePrompt.answerIndex;
    const startY = run.player.y;
    const targetY = run.activeTiers[targetIdx].centerY;

    // Invalid tier indices rejected
    assert.strictEqual(Engine.startHomingDash(run, -1), false);
    assert.strictEqual(Engine.startHomingDash(run, run.activePrompt.choices.length), false);

    const started = Engine.startHomingDash(run, targetIdx);
    assert.strictEqual(started, true);
    assert.strictEqual(run.player.selectedTier, targetIdx);
    assert.strictEqual(run.player.homingTimer, Engine.ENGINE_CONSTANTS.homingDashSec);
    assert.strictEqual(run.phase, 'focus_cruise', 'should dash for 0.14s before committing');

    // Step halfway (~0.07s = 4 ticks at 1/60) -> should be strictly eased ahead of linear midpoint
    for (let i = 0; i < 4; i++) Engine.step(run, 1 / 60);
    const linearMid = startY + (targetY - startY) * (4 / 60 / Engine.ENGINE_CONSTANTS.homingDashSec);
    if (Math.abs(targetY - startY) > 10) {
        const distFromTargetActual = Math.abs(run.player.y - targetY);
        const distFromTargetLinear = Math.abs(linearMid - targetY);
        assert.ok(distFromTargetActual < distFromTargetLinear || run.player.y < linearMid,
            'Homing Dash must follow an eased arc toward target tier');
    }

    // Complete 0.14s dash -> commits into mach_boost
    for (let i = 0; i < 10 && run.phase === 'focus_cruise'; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'mach_boost', 'Homing Dash completion must commit target tier');
    assert.strictEqual(run.correct, 1);
    assert.strictEqual(run.attempts, 1);
});

test('Enter / commitCurrentTier locks in current selectedTier immediately', () => {
    assert.strictEqual(typeof Engine.commitCurrentTier, 'function', 'Engine.commitCurrentTier must be exported');

    const prompts = [{
        id: 'fk_enter', key: 'math:test:enter', subject: 'math', grade: 4,
        skillId: 'math_add_sub', standard: '4.NBT.4',
        prompt: 'What is 3 × 4?', choices: ['10', '12', '14', '16'],
        answerIndex: 1, explain: '3 × 4 = 12.', sourceBank: 'test',
        meta: { subject: 'math', bank: 'test', grade: 4, seed: 'enter' }
    }];
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    while (run.phase === 'running') Engine.step(run, 1 / 60);

    // Move from tier 3 -> tier 2 -> tier 1 (correct answer: '12')
    Engine.moveTierUp(run);
    Engine.moveTierUp(run);
    assert.strictEqual(run.player.selectedTier, 1);

    const committed = Engine.commitCurrentTier(run);
    assert.strictEqual(committed, true);
    assert.strictEqual(run.phase, 'mach_boost');
    assert.strictEqual(run.correct, 1);
    assert.strictEqual(run.streak, 1);
});

test('Reaching Decision Gate in timed mode auto-commits selectedTier', () => {
    const prompts = [{
        id: 'fk_gate', key: 'math:test:gate', subject: 'math', grade: 4,
        skillId: 'math_add_sub', standard: '4.NBT.4',
        prompt: 'What is 8 + 7?', choices: ['14', '15', '16', '17'],
        answerIndex: 1, explain: '8 + 7 = 15.', sourceBank: 'test',
        meta: { subject: 'math', bank: 'test', grade: 4, seed: 'gate' }
    }];
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'focus_cruise');

    // Select tier 1 ('15') via manual jump up twice
    Engine.moveTierUp(run);
    Engine.moveTierUp(run);
    assert.strictEqual(run.player.selectedTier, 1);

    // Cruise all the way to the Decision Gate without pressing Enter or 1-4
    let ticks = 0;
    while (run.phase === 'focus_cruise' && ticks < 600) {
        Engine.step(run, 1 / 60);
        ticks++;
    }
    assert.strictEqual(run.phase, 'mach_boost', 'Decision Gate must auto-commit selectedTier');
    assert.strictEqual(run.correct, 1);
    assert.strictEqual(run.attempts, 1);
});

test('Relaxed mode hovers before Decision Gate instead of auto-committing', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 615, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'focus_cruise');

    for (let i = 0; i < 400; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'focus_cruise', 'relaxed mode must hover cleanly awaiting input');
    assert.strictEqual(run.attempts, 0);
});

// --- FEN-180: 3-Act Sprint, Dr. Static Boss Chase & Victory Tests ---

test('3-Act Sprint sets Act 1/2/3 fork counts (3/4/3) and cruise multipliers (1.0/1.15/1.30)', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 10, seed: 801, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });

    const seenActs = [];
    const seenMultipliers = [];
    const cruiseSpeeds = [];

    for (let f = 0; f < 10; f++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        const snap = Engine.getState(run);
        assert.strictEqual(run.phase, 'focus_cruise');
        seenActs.push(snap.act);
        seenMultipliers.push(snap.actCruiseMultiplier);
        cruiseSpeeds.push(run.player.speed);

        if (f < 7) {
            assert.strictEqual(snap.bossActive, false, `boss must not be active on fork ${f}`);
        } else {
            assert.strictEqual(snap.bossActive, true, `boss must be active on Act 3 fork ${f}`);
            assert.strictEqual(snap.bossMaxHp, 3);
        }

        // Answer correctly to advance to next fork
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    assert.deepStrictEqual(seenActs, [1, 1, 1, 2, 2, 2, 2, 3, 3, 3]);
    assert.deepStrictEqual(seenMultipliers, [1.0, 1.0, 1.0, 1.15, 1.15, 1.15, 1.15, 1.30, 1.30, 1.30]);
    for (let f = 0; f < cruiseSpeeds.length; f++) {
        assert.strictEqual(
            cruiseSpeeds[f],
            Engine.ENGINE_CONSTANTS.focusCruiseSpeed,
            `Focus Cruise speed must remain constant across all 3 Acts (fork ${f})`
        );
    }

    const endSnap = Engine.getState(run);
    assert.strictEqual(endSnap.completed, true);
    assert.strictEqual(endSnap.bossDefeated, true);
    assert.strictEqual(endSnap.victory, true);
    assert.strictEqual(endSnap.bossHp, 0);
    assert.strictEqual(endSnap.bossActive, false);
});

test('Act 2 and Act 3 cruise speeds scale by actCruiseMultiplier while Focus Cruise stays constant', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 10, seed: 802, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });

    const speedsByAct = { 1: 0, 2: 0, 3: 0 };
    const focusByAct = { 1: 0, 2: 0, 3: 0 };

    for (let f = 0; f < 10; f++) {
        // Sample running speed on flat ground / after fork launch (clear slopes/loops)
        const snapRun = Engine.getState(run);
        if (f === 0 || f === 3 || f === 7) {
            speedsByAct[snapRun.act] = run.player.speed;
        }
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        const snapFocus = Engine.getState(run);
        focusByAct[snapFocus.act] = run.player.speed;
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    const base = Engine.ENGINE_CONSTANTS.baseSpeed;
    assert.strictEqual(speedsByAct[1], base * 1.0);
    assert.strictEqual(speedsByAct[2], base * 1.15);
    assert.strictEqual(speedsByAct[3], base * 1.30);

    assert.strictEqual(focusByAct[1], Engine.ENGINE_CONSTANTS.focusCruiseSpeed);
    assert.strictEqual(focusByAct[2], Engine.ENGINE_CONSTANTS.focusCruiseSpeed);
    assert.strictEqual(focusByAct[3], Engine.ENGINE_CONSTANTS.focusCruiseSpeed);
});

test('3-hit Dr. Static defeat decrements bossHp, triggers hit flash timer, and sets Victory', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 5, count: 10, seed: 803, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 5 });

    // Clear Acts 1 & 2 (7 forks)
    for (let f = 0; f < 7; f++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    // Verify entering Act 3 spawns boss-dropped Clankbots
    const act3Bots = run.clankbots.filter((b) => b.droppedByBoss);
    assert.ok(act3Bots.length > 0, 'Act 3 must spawn Dr. Static dropped Clankbots');

    // Hit 1, Hit 2, Hit 3
    for (let hit = 1; hit <= 3; hit++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        const pre = Engine.getState(run);
        assert.strictEqual(pre.act, 3);
        assert.strictEqual(pre.bossActive, true);
        assert.strictEqual(pre.bossHp, 4 - hit);

        Engine.commitTier(run, run.activePrompt.answerIndex);
        const during = Engine.getState(run);
        assert.strictEqual(during.bossHp, 3 - hit);
        assert.ok(during.bossHitFlashTimer > 0, `hit ${hit}: bossHitFlashTimer must trigger`);
        assert.ok(
            during.burstEvents.some((e) => e.type === 'boss_hit'),
            `hit ${hit}: expected boss_hit burst event`
        );

        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    const finalState = Engine.getState(run);
    assert.strictEqual(finalState.phase, 'ended');
    assert.strictEqual(finalState.bossHp, 0);
    assert.strictEqual(finalState.bossActive, false);
    assert.strictEqual(finalState.bossDefeated, true);
    assert.strictEqual(finalState.victory, true);
    assert.strictEqual(finalState.completed, true);
    assert.ok(finalState.burstEvents.some((e) => e.type === 'boss_defeat'));
});

test('Wrong Boss Fork splices extra pursuit fork and recycles missed items without softlock', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 10, seed: 804, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });

    // Clear Acts 1 & 2 (7 forks)
    for (let f = 0; f < 7; f++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    // Miss 5 consecutive Boss Forks (exceeds the 3 base Act 3 forks -> forces recycling)
    for (let miss = 1; miss <= 5; miss++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        assert.strictEqual(run.phase, 'focus_cruise');
        assert.ok(run.activePrompt !== null, `miss ${miss}: activePrompt must never be null`);
        const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
        Engine.commitTier(run, wrongIdx);

        assert.strictEqual(run.phase, 'detour');
        const snap = Engine.getState(run);
        assert.strictEqual(snap.bossHp, 3, 'wrong boss fork must not damage Dr. Static');
        assert.strictEqual(snap.bossDefeated, false);
        assert.strictEqual(snap.bossActive, true);
        assert.strictEqual(snap.splicedBossForks, miss, `expected ${miss} splicedBossForks`);
        assert.strictEqual(snap.totalForks, 10 + miss, 'splicing must extend totalForks queue');

        Engine.dismissDetour(run);
        assert.strictEqual(run.phase, 'running', 'must continue pursuit cleanly without softlock');
    }

    // Now land 3 correct hits to defeat Dr. Static and trigger Victory
    for (let hit = 1; hit <= 3; hit++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        assert.ok(run.activePrompt !== null, `recovery hit ${hit}: activePrompt must exist`);
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    const done = Engine.getState(run);
    assert.strictEqual(done.phase, 'ended');
    assert.strictEqual(done.bossDefeated, true);
    assert.strictEqual(done.victory, true);
    assert.strictEqual(done.completed, true);
    assert.strictEqual(done.bossHp, 0);
    assert.strictEqual(done.splicedBossForks, 5);
    assert.strictEqual(done.correct, 10);
    assert.strictEqual(done.attempts, 15);
});

// --- FEN-181: Timed Dash Clock & Time's Up Defeat Tests ---

test('Timed Dash is default mode with 150s countdown ticking during running, focus_cruise, and mach_boost', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 901, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, grade: 4 });
    const initSnap = Engine.getState(run);

    assert.strictEqual(initSnap.mode, 'timed', 'default mode must be timed');
    assert.strictEqual(initSnap.timeRemainingSec, Engine.ENGINE_CONSTANTS.timedDashSec, 'default clock must be 150s');
    assert.strictEqual(initSnap.timeRemainingSec, 150);
    assert.strictEqual(initSnap.timerPaused, false);
    assert.strictEqual(initSnap.defeat, false);
    assert.strictEqual(initSnap.endReason, null);

    // Running ticks down
    const t0 = Engine.getState(run).timeRemainingSec;
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const tFocusStart = Engine.getState(run).timeRemainingSec;
    assert.ok(tFocusStart < t0, `clock must tick down during running (${tFocusStart} < ${t0})`);

    // Focus Cruise ticks down
    for (let i = 0; i < 30; i++) Engine.step(run, 1 / 60);
    const tFocusLater = Engine.getState(run).timeRemainingSec;
    assert.strictEqual(run.phase, 'focus_cruise');
    assert.ok(tFocusLater < tFocusStart, `clock must tick down during focus_cruise (${tFocusLater} < ${tFocusStart})`);

    // Mach-Boost ticks down
    Engine.commitTier(run, run.activePrompt.answerIndex);
    assert.strictEqual(run.phase, 'mach_boost');
    const tMachStart = Engine.getState(run).timeRemainingSec;
    for (let i = 0; i < 20; i++) Engine.step(run, 1 / 60);
    const tMachLater = Engine.getState(run).timeRemainingSec;
    assert.ok(tMachLater < tMachStart, `clock must tick down during mach_boost (${tMachLater} < ${tMachStart})`);
});

test('Timed Dash pauses countdown clock during Detour and auto-resumes after 4.0s', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 902, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    Engine.commitTier(run, wrongIdx);
    assert.strictEqual(run.phase, 'detour');

    const pausedTime = Engine.getState(run).timeRemainingSec;
    assert.strictEqual(Engine.getState(run).timerPaused, true);

    // Step 3.0s (180 ticks) inside Detour -> still in Detour, clock unchanged
    for (let i = 0; i < 180; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'detour', 'Detour should remain open before 4.0s');
    assert.strictEqual(Engine.getState(run).timeRemainingSec, pausedTime, 'clock must stay paused during Detour');
    assert.strictEqual(Engine.getState(run).timerPaused, true);

    // Step remaining ~1.1s (66 ticks) -> crosses 4.0s auto-resume
    for (let i = 0; i < 66 && run.phase === 'detour'; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'running', 'Timed Dash Detour must auto-resume after 4.0s');
    assert.strictEqual(run.currentForkIndex, 1);
    assert.strictEqual(run.detour, null);
    assert.strictEqual(Engine.getState(run).timerPaused, false);

    // Clock resumes ticking once back in active play
    Engine.step(run, 1 / 60);
    assert.ok(Engine.getState(run).timeRemainingSec < pausedTime, 'clock must resume ticking after Detour');
});

test('Timed Dash supports early dismiss during Detour without losing paused time', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 903, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    Engine.commitTier(run, wrongIdx);
    const pausedTime = Engine.getState(run).timeRemainingSec;

    // Wait 1.0s inside Detour then dismiss early
    for (let i = 0; i < 60; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'detour');
    assert.strictEqual(Engine.getState(run).timeRemainingSec, pausedTime);

    const dismissed = Engine.dismissDetour(run);
    assert.strictEqual(dismissed, true);
    assert.strictEqual(run.phase, 'running');
    assert.strictEqual(run.currentForkIndex, 1);
    assert.strictEqual(Engine.getState(run).timeRemainingSec, pausedTime);
    assert.strictEqual(Engine.getState(run).timerPaused, false);
});

test('Relaxed mode has no countdown timer and hovers indefinitely in Detour until dismissed', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 904, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    assert.strictEqual(Engine.getState(run).timeRemainingSec, null);
    assert.strictEqual(Engine.getState(run).timerPaused, false);

    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    Engine.commitTier(run, wrongIdx);
    assert.strictEqual(run.phase, 'detour');

    // Step 10 seconds -> still in Detour in Relaxed mode
    for (let i = 0; i < 600; i++) Engine.step(run, 1 / 60);
    assert.strictEqual(run.phase, 'detour', 'Relaxed Detour must hover indefinitely until dismissed');
    assert.strictEqual(Engine.getState(run).timeRemainingSec, null);
    assert.strictEqual(Engine.dismissDetour(run), true);
    assert.strictEqual(run.phase, 'running');
});

test('Time\'s Up defeat transitions immediately to ended with timeout metadata and preserves stats', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 10, seed: 905, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });

    // Answer 1 fork wrong so missedItems and skillBreakdown are populated
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
    Engine.commitTier(run, wrongIdx);
    Engine.dismissDetour(run);
    assert.strictEqual(run.phase, 'running');

    // Force remaining time near zero and step past 0
    run.timeRemainingSec = 0.01;
    Engine.step(run, 1 / 60);

    const snap = Engine.getState(run);
    assert.strictEqual(snap.phase, 'ended');
    assert.strictEqual(snap.timeRemainingSec, 0);
    assert.strictEqual(snap.completed, false);
    assert.strictEqual(snap.bossDefeated, false);
    assert.strictEqual(snap.victory, false);
    assert.strictEqual(snap.defeat, true);
    assert.strictEqual(snap.endReason, 'timeout');
    assert.strictEqual(snap.missedItems.length, 1, 'timeout defeat must preserve missedItems');
    assert.ok(Object.keys(snap.skillBreakdown).length > 0, 'timeout defeat must preserve skillBreakdown');
    assert.ok(Object.keys(snap.standardBreakdown).length > 0, 'timeout defeat must preserve standardBreakdown');
    assert.strictEqual(snap.scheduleUpdates.length, 1, 'timeout defeat must preserve scheduleUpdates');
});

test('Victory sets endReason victory, defeat false, completed true, and bossDefeated true', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 10, seed: 906, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });

    for (let f = 0; f < 10; f++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        Engine.commitTier(run, run.activePrompt.answerIndex);
        while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    }

    const snap = Engine.getState(run);
    assert.strictEqual(snap.phase, 'ended');
    assert.strictEqual(snap.endReason, 'victory');
    assert.strictEqual(snap.defeat, false);
    assert.strictEqual(snap.completed, true);
    assert.strictEqual(snap.bossDefeated, true);
    assert.strictEqual(snap.victory, true);
});

// --- FEN-182: Missed items, Smart Review, Practice Drill, Weakness Focus, Fast Track ---

test('reconstructFromMissed deterministically rebuilds exact prompts across Math, ELA, Science, and History', () => {
    assert.strictEqual(typeof Curriculum.reconstructFromMissed, 'function', 'reconstructFromMissed must be exported');

    const mathItems = Curriculum.buildZoneQueue('math', { grade: 4, count: 9, seed: 1201, db: sb.ArcadeDB });
    const elaItems = Curriculum.buildZoneQueue('ela', { grade: 4, count: 9, seed: 1202, db: sb.ArcadeDB });
    const sciItems = Curriculum.buildZoneQueue('science', { grade: 4, count: 9, seed: 1203, db: sb.ArcadeDB });
    const histItems = Curriculum.buildZoneQueue('history', { grade: 4, count: 9, seed: 1204, db: sb.ArcadeDB });

    // Pick representatives from each subject and bank type
    const pickFirst = (arr, bank) => arr.find((it) => it.sourceBank === bank);
    const originals = [
        pickFirst(mathItems, 'MATH_TANKS_BANK'),
        pickFirst(mathItems, 'fractionBank'),
        pickFirst(mathItems, 'proceduralArithmetic'),
        pickFirst(elaItems, 'wordQuestBank'),
        pickFirst(elaItems, 'wordQuestTemplates'),
        pickFirst(elaItems, 'elaWords'),
        pickFirst(sciItems, 'scienceBank'),
        pickFirst(sciItems, 'scienceTemplates'),
        pickFirst(histItems, 'historyBank'),
        pickFirst(histItems, 'historyTemplates'),
        pickFirst(histItems, 'usStatesBank'),
        pickFirst(histItems, 'usStatesTemplates')
    ].filter(Boolean);

    assert.ok(originals.length >= 10, `expected >= 10 bank representatives, got ${originals.length}`);

    // Simulate serialized missedLog entries (as persisted by ArcadeProfile.recordSession)
    const missedLog = originals.map((it) => ({
        key: it.key,
        item: `${it.key} — ${it.choices[it.answerIndex]}`,
        answer: it.choices[it.answerIndex],
        prompt: it.prompt,
        rule: it.explain,
        meta: Object.assign({}, it.meta)
    }));

    const rebuilt = Curriculum.reconstructFromMissed(missedLog, { db: sb.ArcadeDB, grade: 4 });
    assert.strictEqual(rebuilt.length, originals.length, `expected ${originals.length} rebuilt items, got ${rebuilt.length}`);

    for (let i = 0; i < originals.length; i++) {
        const orig = originals[i];
        const rec = rebuilt.find((r) => r.key === orig.key);
        assert.ok(rec, `missing reconstructed item for key=${orig.key} (${orig.sourceBank})`);
        assertNormalizedItem(rec, orig.grade, orig.subject);
        assert.strictEqual(rec.prompt, orig.prompt, `prompt mismatch for ${orig.key}`);
        assert.strictEqual(
            rec.choices[rec.answerIndex],
            orig.choices[orig.answerIndex],
            `answer mismatch for ${orig.key}`
        );
    }

    // Round-trip stability: second call produces identical output
    const rebuiltAgain = Curriculum.reconstructFromMissed(missedLog, { db: sb.ArcadeDB, grade: 4 });
    assert.deepStrictEqual(
        rebuilt.map((r) => ({ key: r.key, prompt: r.prompt, answer: r.choices[r.answerIndex] })),
        rebuiltAgain.map((r) => ({ key: r.key, prompt: r.prompt, answer: r.choices[r.answerIndex] }))
    );

    // Grade 3 history (usStatesBank region question) also round-trips deterministically
    const g3Hist = Curriculum.buildZoneQueue('history', { grade: 3, count: 8, seed: 1205, db: sb.ArcadeDB });
    const g3Us = g3Hist.find((it) => it.sourceBank === 'usStatesBank');
    assert.ok(g3Us, 'expected G3 usStatesBank item');
    const g3Rebuilt = Curriculum.reconstructFromMissed([{ key: g3Us.key, meta: g3Us.meta }], { db: sb.ArcadeDB, grade: 3 });
    assert.strictEqual(g3Rebuilt.length, 1);
    assert.strictEqual(g3Rebuilt[0].prompt, g3Us.prompt);
    assert.strictEqual(g3Rebuilt[0].choices[g3Rebuilt[0].answerIndex], g3Us.choices[g3Us.answerIndex]);
});

test('Practice Drill mode generates flat-only fork segments with zero hills, loops, Clankbots, timer, or boss', () => {
    const prompts = Curriculum.buildZoneQueue('mixed', { grade: 4, count: 4, seed: 1301, db: sb.ArcadeDB });
    const run = Engine.createRun({
        prompts,
        mode: 'timed', // must still disable timer in Practice Drill
        grade: 4,
        zone: 'starlight_speedway',
        isPracticeDrill: true
    });

    assert.strictEqual(run.isPracticeDrill, true);
    assert.strictEqual(run.timeRemainingSec, null, 'Practice Drill must have zero timer even if mode=timed');
    assert.strictEqual(run.clankbots.length, 0, 'Practice Drill must have zero Clankbots');
    assert.strictEqual(run.bossActive, false, 'Practice Drill must never activate Dr. Static boss');
    assert.strictEqual(run.segments.every((s) => s.type === 'fork'), true, 'Practice Drill must generate flat-only fork segments');
    assert.strictEqual(run.segments.some((s) => s.type === 'hill' || s.type === 'loop'), false);

    // Run through all 4 drill forks (1 wrong to verify Detour has no timer)
    for (let i = 0; i < prompts.length; i++) {
        while (run.phase === 'running') Engine.step(run, 1 / 60);
        assert.strictEqual(run.phase, 'focus_cruise');
        assert.strictEqual(Engine.getState(run).timeRemainingSec, null);
        assert.strictEqual(Engine.getState(run).bossActive, false);

        if (i === 1) {
            const wrongIdx = (run.activePrompt.answerIndex + 1) % run.activePrompt.choices.length;
            Engine.commitTier(run, wrongIdx);
            assert.strictEqual(run.phase, 'detour');
            assert.strictEqual(Engine.getState(run).detourTimer, 0, 'Practice Drill Detour must have no countdown');
            for (let t = 0; t < 180; t++) Engine.step(run, 1 / 60);
            assert.strictEqual(run.phase, 'detour');
            Engine.dismissDetour(run);
        } else {
            Engine.commitTier(run, run.activePrompt.answerIndex);
            while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
        }
    }

    const done = Engine.getState(run);
    assert.strictEqual(done.phase, 'ended');
    assert.strictEqual(done.isPracticeDrill, true);
    assert.strictEqual(done.completed, true);
    assert.strictEqual(done.bossDefeated, false, 'Practice Drill must never award boss defeat');
    assert.strictEqual(done.endReason, 'practice_drill');
    assert.strictEqual(done.correct, 3);
    assert.strictEqual(done.attempts, 4);
});

test('Weakness Focus weighting caps weak skills at 65% and keeps >= 35% floor for non-weak skills', () => {
    // Provide extreme skillWeights where weak skill tries to dominate at 95%
    const seed = 1401;
    const rawItems = Curriculum.buildZoneQueue('mixed', { grade: 4, count: 40, seed, db: sb.ArcadeDB });
    const allSkills = Array.from(new Set(rawItems.map((it) => it.skillId)));
    assert.ok(allSkills.length >= 4, 'need >= 4 distinct skills in Mixed pool');

    const weakSkill = 'math_fractions';
    const extremeWeights = {};
    for (const sk of allSkills) {
        extremeWeights[sk] = sk === weakSkill ? 0.95 : (0.05 / Math.max(1, allSkills.length - 1));
    }

    // Verify normalized cap helper
    assert.strictEqual(typeof Curriculum.normalizeSkillWeights, 'function', 'normalizeSkillWeights must be exported');
    const capped = Curriculum.normalizeSkillWeights(extremeWeights, [weakSkill]);
    assert.ok(capped[weakSkill] <= 0.6501, `weak weight must be capped at <= 65%, got ${capped[weakSkill]}`);
    const nonWeakSum = Object.keys(capped)
        .filter((k) => k !== weakSkill)
        .reduce((acc, k) => acc + capped[k], 0);
    assert.ok(nonWeakSum >= 0.3499, `non-weak share must have >= 35% floor, got ${nonWeakSum}`);

    // Sample queue using Weakness Focus weighting over multiple seeds
    let weakCount = 0;
    let totalCount = 0;
    for (let s = 0; s < 12; s++) {
        const q = Curriculum.buildZoneQueue('mixed', {
            grade: 4,
            count: 20,
            seed: 1500 + s * 17,
            db: sb.ArcadeDB,
            skillWeights: extremeWeights,
            weakSkills: [weakSkill]
        });
        assert.strictEqual(q.length, 20);
        for (const it of q) {
            totalCount++;
            if (it.skillId === weakSkill) weakCount++;
        }
    }
    const weakShare = weakCount / totalCount;
    assert.ok(weakShare > 0.25 && weakShare <= 0.68, `expected boosted weakShare within 65% cap, got ${weakShare.toFixed(3)}`);
});

test('Fast Track de-prioritizes mastered skills and Grade 6+ entitlement gates Grade 6 items strictly to entitled Grade 5', () => {
    // Fast Track de-prioritizes fastTrackedSkills behind non-fast-tracked skills
    const normalQueue = Curriculum.buildZoneQueue('math', {
        grade: 4,
        count: 10,
        seed: 1601,
        db: sb.ArcadeDB
    });
    assert.ok(normalQueue.some((it) => it.skillId === 'math_fractions'), 'expected math_fractions in baseline math queue');

    const fastTrackedQueue = Curriculum.buildZoneQueue('math', {
        grade: 4,
        count: 10,
        seed: 1601,
        db: sb.ArcadeDB,
        fastTrackedSkills: ['math_fractions']
    });
    const normalFracCount = normalQueue.filter((it) => it.skillId === 'math_fractions').length;
    const ftFracCount = fastTrackedQueue.filter((it) => it.skillId === 'math_fractions').length;
    assert.ok(ftFracCount <= normalFracCount, `fast-tracked skill should be de-prioritized (${ftFracCount} vs ${normalFracCount})`);

    // isSkillFastTracked hook works identically
    const hookQueue = Curriculum.buildZoneQueue('math', {
        grade: 4,
        count: 10,
        seed: 1601,
        db: sb.ArcadeDB,
        isSkillFastTracked: (skillId) => skillId === 'math_fractions'
    });
    const hookFracCount = hookQueue.filter((it) => it.skillId === 'math_fractions').length;
    assert.strictEqual(hookFracCount, ftFracCount);

    // Grade 6+ gating: unentitled Grade 5 NEVER receives grade 6 items
    const g5NoEntitle = Curriculum.buildZoneQueue('math', {
        grade: 5,
        count: 12,
        seed: 1701,
        db: sb.ArcadeDB,
        allowGrade6: false
    });
    assert.strictEqual(g5NoEntitle.every((it) => it.grade === 5), true, 'unentitled Grade 5 must never receive grade 6 items');

    // Grade 6+ gating: Grade 3/4 NEVER receive grade 6 items even if allowGrade6 is true
    for (const g of [3, 4]) {
        const lowerQueue = Curriculum.buildZoneQueue('math', {
            grade: g,
            count: 12,
            seed: 1702 + g,
            db: sb.ArcadeDB,
            allowGrade6: true
        });
        assert.strictEqual(lowerQueue.every((it) => it.grade === g), true, `Grade ${g} must never receive grade 6 items`);
    }

    // Grade 6+ gating: entitled Grade 5 with allowGrade6=true receives Grade 6 stretch items
    const g5Entitled = Curriculum.buildZoneQueue('math', {
        grade: 5,
        count: 12,
        seed: 1705,
        db: sb.ArcadeDB,
        allowGrade6: true
    });
    assert.ok(g5Entitled.some((it) => it.grade === 6), 'entitled Grade 5 with allowGrade6=true should include Grade 6 stretch items');
    assert.ok(g5Entitled.every((it) => it.grade === 5 || it.grade === 6), 'entitled Grade 5 must only include Grade 5 or 6 items');
});

// --- #22 Loop Orbit, Camera Smoothness, Clankbot Immunity & Jump Feel Tests ---

test('Loop uses circular orbitR, ignores Clankbots mid-loop, and eases cameraX on exit', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 2201, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });
    const loopSeg = run.segments.find((s) => s.type === 'loop');
    assert.ok(loopSeg, 'expected a loop segment');

    const centerX = loopSeg.startX + loopSeg.loopCenter.dx;
    const radius = loopSeg.loopCenter.radius;
    const orbitR = radius - Engine.ENGINE_CONSTANTS.boltHalfHeight;

    // Place Bolt just before loop center and put a stationary Clankbot on the loop path
    run.currentForkIndex = loopSeg.forkIndex;
    run.phase = 'running';
    run.player.x = centerX - 10;
    run.player.y = Engine.ENGINE_CONSTANTS.groundY - Engine.ENGINE_CONSTANTS.boltHalfHeight;
    run.player.onGround = true;
    run.player.speed = Engine.ENGINE_CONSTANTS.loopMinSpeed;
    run.rings = 10;
    run.cameraX = centerX - 320;
    run.clankbots = [{
        id: 'loop_bot',
        type: 'buzz',
        baseX: centerX,
        baseY: Engine.ENGINE_CONSTANTS.groundY - radius - orbitR,
        x: centerX,
        y: Engine.ENGINE_CONSTANTS.groundY - radius - orbitR,
        minX: centerX,
        maxX: centerX,
        vx: 0,
        hoverAmp: 0,
        hoverPhase: 0,
        defeated: false
    }];

    let checkedOrbit = false;
    let camBeforeExit = run.cameraX;
    let maxCamJumpOnExit = 0;

    for (let i = 0; i < 240; i++) {
        const wasInLoop = Boolean(run.loop);
        const prevCam = run.cameraX;
        Engine.step(run, 1 / 60);

        if (run.loop) {
            const dx = run.player.x - run.loop.centerX;
            const dy = run.player.y - run.loop.centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            assert.ok(Math.abs(dist - orbitR) < 0.05, `expected circular orbitR=${orbitR}, got dist=${dist}`);
            checkedOrbit = true;
            camBeforeExit = run.cameraX;
        } else if (wasInLoop && loopSeg.loopCompleted) {
            maxCamJumpOnExit = Math.abs(run.cameraX - prevCam);
            break;
        }
    }

    assert.strictEqual(checkedOrbit, true, 'must verify circular orbit inside loop');
    assert.strictEqual(run.clankbots[0].defeated, false, 'Clankbot must not collide inside loop');
    assert.strictEqual(run.ringScatter.length, 0, 'rings must not scatter from Clankbot inside loop');
    assert.strictEqual(run.player.invulnTimer, 0, 'Clankbot inside loop must not trigger invulnTimer');
    assert.ok(run.rings >= 10, 'Bolt should keep or collect loop rings inside loop');
    assert.ok(maxCamJumpOnExit < 25, `expected smooth camera exit (<25px), got ${maxCamJumpOnExit}px (from ${camBeforeExit})`);
});

test('Jump supports coyote time, jump buffer, and variable jump height', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 3, count: 2, seed: 2202, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 3 });

    // Coyote time: walking off ground within 0.10s still allows jump
    run.player.onGround = false;
    run.player.coyoteTimer = Engine.ENGINE_CONSTANTS.coyoteTimeSec;
    assert.strictEqual(Engine.jump(run), true, 'coyote time must allow jump');
    assert.strictEqual(run.player.vy, Engine.ENGINE_CONSTANTS.jumpVy);

    // Variable jump height: releasing jump while rising cuts upward velocity
    const riseVy = run.player.vy;
    assert.strictEqual(Engine.releaseJump(run), true);
    assert.ok(run.player.vy > riseVy && run.player.vy < 0, `expected cut upward vy, got ${run.player.vy}`);

    // Jump buffer: pressing jump just before landing triggers immediate jump on touchdown
    run.player.y = Engine.groundY(run, run.player.x) - Engine.ENGINE_CONSTANTS.boltHalfHeight - 4;
    run.player.vy = 400;
    run.player.onGround = false;
    run.player.coyoteTimer = 0;
    assert.strictEqual(Engine.jump(run), false, 'mid-air jump without coyote must buffer, not fire');
    assert.ok(run.player.jumpBufferTimer > 0, 'jumpBufferTimer must be set');

    Engine.step(run, 1 / 60);
    assert.strictEqual(run.player.onGround, false, 'buffered jump must launch immediately on touchdown');
    assert.strictEqual(run.player.vy, Engine.ENGINE_CONSTANTS.jumpVy);
});

test('Mach-Boost after correct answer at gateX never skips next loop segment', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 3, seed: 2301, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'timed', grade: 4 });
    const loopSeg = run.segments.find((s) => s.type === 'loop');
    assert.ok(loopSeg, 'expected a loop segment at forkIndex 1');

    // Run to Fork 0 and commit correct answer right at gateX
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const fork0 = run.segments.find((s) => s.type === 'fork' && s.forkIndex === 0);
    run.player.x = fork0.gateX - 1;
    Engine.commitTier(run, run.activePrompt.answerIndex);
    assert.strictEqual(run.phase, 'mach_boost');

    let enteredLoop = false;
    let runTicksBeforeFork1 = 0;
    for (let i = 0; i < 600; i++) {
        Engine.step(run, 1 / 60);
        if (run.currentForkIndex === 1 && run.phase === 'running') {
            runTicksBeforeFork1++;
        }
        if (run.loop) enteredLoop = true;
        if (run.currentForkIndex === 1 && run.phase === 'focus_cruise') break;
    }

    assert.strictEqual(enteredLoop, true, 'Mach-Boost must not skip the loop segment');
    assert.strictEqual(loopSeg.loopCompleted, true, 'loop segment must finish before next fork');
    assert.ok(runTicksBeforeFork1 >= 120, `expected >=2s of running before next fork, got ${(runTicksBeforeFork1 / 60).toFixed(2)}s`);
});

// --- #26 Ring Scoring & End-of-Run Ring Bonus Tests ---

test('Mach-Boost awards +50 ring score (+10 per earned ring) and Victory adds +20/ring Ring Bonus', () => {
    const C = Engine.ENGINE_CONSTANTS;
    assert.strictEqual(C.machBoostRings, 5);
    assert.strictEqual(C.ringScore, 10);
    assert.strictEqual(C.ringBonusScore, 20);

    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 2601, db: sb.ArcadeDB });
    const run = Engine.createRun({ prompts, mode: 'relaxed', grade: 4 });

    // Reach Fork 1 and snapshot score/rings before committing correct answer
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    const scoreBefore = run.score;
    const ringsBefore = run.rings;
    Engine.commitTier(run, run.activePrompt.answerIndex);

    assert.strictEqual(run.rings, ringsBefore + C.machBoostRings);
    assert.strictEqual(
        run.score,
        scoreBefore + 150 + run.streak * 25 + C.machBoostRings * C.ringScore,
        'Mach-Boost must award +10 Score for each of its 5 rings'
    );

    // Finish Fork 2 to complete the run and verify Ring Bonus
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);
    while (run.phase === 'running') Engine.step(run, 1 / 60);
    Engine.commitTier(run, run.activePrompt.answerIndex);
    const scoreBeforeFinish = run.score;
    const ringsAtFinish = run.rings;
    while (run.phase === 'mach_boost') Engine.step(run, 1 / 60);

    assert.strictEqual(run.phase, 'ended');
    const summary = Engine.getState(run);
    assert.strictEqual(summary.completed, true);
    assert.strictEqual(summary.ringBonus, ringsAtFinish * C.ringBonusScore);
    assert.strictEqual(summary.score, scoreBeforeFinish + summary.ringBonus);
});

test('Time-out Defeat and Practice Drill award 0 Ring Bonus', () => {
    const prompts = Curriculum.buildMathQueue({ grade: 4, count: 2, seed: 2602, db: sb.ArcadeDB });

    // Time's Up Defeat with held rings -> 0 Ring Bonus
    const timedRun = Engine.createRun({ prompts, mode: 'timed', grade: 4 });
    timedRun.rings = 18;
    timedRun.timeRemainingSec = 0.01;
    Engine.step(timedRun, 1 / 60);
    assert.strictEqual(timedRun.phase, 'ended');
    const timedSummary = Engine.getState(timedRun);
    assert.strictEqual(timedSummary.defeat, true);
    assert.strictEqual(timedSummary.ringBonus, 0);

    // Practice Drill completion with held rings -> 0 Ring Bonus
    const drillRun = Engine.createRun({ prompts: [prompts[0]], isPracticeDrill: true, grade: 4 });
    drillRun.rings = 12;
    while (drillRun.phase === 'running') Engine.step(drillRun, 1 / 60);
    Engine.commitTier(drillRun, drillRun.activePrompt.answerIndex);
    const scoreBeforeEnd = drillRun.score;
    while (drillRun.phase === 'mach_boost') Engine.step(drillRun, 1 / 60);
    assert.strictEqual(drillRun.phase, 'ended');
    const drillSummary = Engine.getState(drillRun);
    assert.strictEqual(drillSummary.isPracticeDrill, true);
    assert.strictEqual(drillSummary.ringBonus, 0);
    assert.strictEqual(drillSummary.score, scoreBeforeEnd);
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
