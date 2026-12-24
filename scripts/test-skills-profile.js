'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const skillsScriptPath = path.join(__dirname, '..', 'shared', 'skills.js');
const profileScriptPath = path.join(__dirname, '..', 'shared', 'profile.js');
const skillsSource = fs.readFileSync(skillsScriptPath, 'utf8');
const profileSource = fs.readFileSync(profileScriptPath, 'utf8');

function createHarness({ includeSkills = true } = {}) {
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
    if (includeSkills) {
        vm.runInContext(skillsSource, sandbox, { filename: 'shared/skills.js' });
    }
    vm.runInContext(profileSource, sandbox, { filename: 'shared/profile.js' });
    return {
        ArcadeSkills: sandbox.ArcadeSkills,
        ArcadeProfile: sandbox.ArcadeProfile,
        localStorage
    };
}

function isoAt(dayOffset) {
    return new Date(Date.UTC(2026, 11, 1 + dayOffset, 12, 0, 0)).toISOString();
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('ArcadeSkills exposes 20 canonical Skill Areas with subject counts and standard lookup seam', () => {
    const { ArcadeSkills } = createHarness();
    assert.ok(ArcadeSkills && Array.isArray(ArcadeSkills.SKILLS));
    assert.strictEqual(ArcadeSkills.SKILLS.length, 20);
    assert.strictEqual(Object.isFrozen(ArcadeSkills.SKILLS), true);

    const ids = new Set(ArcadeSkills.SKILLS.map((s) => s.id));
    assert.strictEqual(ids.size, 20, 'All Skill Area IDs must be unique');

    assert.strictEqual(ArcadeSkills.getSkillsBySubject('Math').length, 11);
    assert.strictEqual(ArcadeSkills.getSkillsBySubject('ELA').length, 4);
    assert.strictEqual(ArcadeSkills.getSkillsBySubject('Science').length, 3);
    assert.strictEqual(ArcadeSkills.getSkillsBySubject('Social Studies').length, 2);

    assert.deepStrictEqual(Array.from(ArcadeSkills.getSkill('social_geography').games), ['us_states', 'castle_siege', 'spark_dash']);
    assert.deepStrictEqual(Array.from(ArcadeSkills.getSkill('ela_typing_spelling').games), ['plane', 'dino', 'spelling_bee', 'spark_dash']);
    assert.strictEqual(ArcadeSkills.getSkill('nonexistent_skill'), null);
    assert.strictEqual(ArcadeSkills.getSkillForStandard('CA.CCSS.3.OA.A.1'), null);
});

test('Profile defaults, standalone decoupling, sanitization, and incomplete run recording', () => {
    const { ArcadeProfile } = createHarness({ includeSkills: false });
    const initial = ArcadeProfile.loadProfile();
    assert.deepStrictEqual({ ...initial.skillStats }, {});
    assert.strictEqual(initial.settings.weaknessFocus, false);
    assert.strictEqual(initial.settings.fastTrack, false);

    // Records incomplete run with total > 0, clamps correct, ignores invalid entries
    ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: '3',
        completed: false,
        attempts: 5,
        now: isoAt(0),
        skillBreakdown: {
            custom_skill_unregistered: { correct: 99, total: 5 },
            math_add_sub: { correct: -3, total: 4 },
            zero_entry: { correct: 0, total: 0 },
            bad_entry: null,
            '   ': { correct: 1, total: 1 }
        }
    });

    const prof = ArcadeProfile.loadProfile();
    assert.strictEqual(prof.skillStats.custom_skill_unregistered.correct, 5);
    assert.strictEqual(prof.skillStats.custom_skill_unregistered.total, 5);
    assert.strictEqual(prof.skillStats.custom_skill_unregistered.sessions, 1);
    assert.strictEqual(prof.skillStats.math_add_sub.correct, 0);
    assert.strictEqual(prof.skillStats.math_add_sub.total, 4);
    assert.strictEqual(prof.skillStats.zero_entry, undefined);
    assert.strictEqual(prof.skillStats.bad_entry, undefined);
    assert.strictEqual(prof.skillStats[''], undefined);
});

test('Skill Status bands (85% / 70% / <70% / unrated floor) and FIFO-20 / rolling-10 window', () => {
    const { ArcadeProfile } = createHarness();
    ArcadeProfile.switchUser('StatusKid');

    // Only 1 session with 12 questions -> still unrated (needs >= 2 sessions)
    ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: '4',
        completed: true,
        attempts: 12,
        now: isoAt(0),
        skillBreakdown: { math_multiplication: { correct: 12, total: 12 } }
    });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_multiplication').status, 'unrated');

    // 2 sessions totaling 9 questions -> still unrated (needs >= 10 questions)
    ArcadeProfile.recordSession({
        gameId: 'fraction_dash',
        grade: '4',
        completed: true,
        attempts: 5,
        now: isoAt(0),
        skillBreakdown: { math_fractions: { correct: 5, total: 5 } }
    });
    ArcadeProfile.recordSession({
        gameId: 'fraction_dash',
        grade: '4',
        completed: true,
        attempts: 4,
        now: isoAt(1),
        skillBreakdown: { math_fractions: { correct: 4, total: 4 } }
    });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_fractions').status, 'unrated');

    // Strong (>= 85%): 17/20 = 85.0%
    ArcadeProfile.recordSession({
        gameId: 'story_detective',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(0),
        skillBreakdown: { ela_reading: { correct: 9, total: 10 } }
    });
    ArcadeProfile.recordSession({
        gameId: 'story_detective',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(1),
        skillBreakdown: { ela_reading: { correct: 8, total: 10 } }
    });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('ela_reading').status, 'strong');
    assert.strictEqual(ArcadeProfile.getSkillPerformance('ela_reading').accuracy, 85);

    // Developing (70-84.9%): 14/20 = 70.0%
    ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(0),
        skillBreakdown: { ela_grammar: { correct: 7, total: 10 } }
    });
    ArcadeProfile.recordSession({
        gameId: 'word_quest',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(1),
        skillBreakdown: { ela_grammar: { correct: 7, total: 10 } }
    });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('ela_grammar').status, 'developing');

    // Weak (< 70%): 13/20 = 65.0%
    ArcadeProfile.recordSession({
        gameId: 'logic_patterns',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(0),
        skillBreakdown: { math_logic_patterns: { correct: 6, total: 10 } }
    });
    ArcadeProfile.recordSession({
        gameId: 'logic_patterns',
        grade: '4',
        completed: true,
        attempts: 10,
        now: isoAt(1),
        skillBreakdown: { math_logic_patterns: { correct: 7, total: 10 } }
    });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_logic_patterns').status, 'weak');

    // FIFO-20 cap & rolling-10 window: 25 sessions (first 15 weak 0/5, newest 10 strong 5/5)
    for (let i = 0; i < 25; i++) {
        ArcadeProfile.recordSession({
            gameId: 'plane',
            grade: null,
            completed: true,
            attempts: 5,
            now: isoAt(i),
            skillBreakdown: { ela_typing_spelling: { correct: i < 15 ? 0 : 5, total: 5 } }
        });
    }
    const stored = ArcadeProfile.loadProfile().skillStats.ela_typing_spelling;
    assert.strictEqual(stored.history.length, 20);
    assert.strictEqual(stored.sessions, 25);
    const perf = ArcadeProfile.getSkillPerformance('ela_typing_spelling');
    assert.strictEqual(perf.sessions, 10);
    assert.strictEqual(perf.accuracy, 100);
    assert.strictEqual(perf.status, 'strong');
});

test('Performance Trend math: +/-8pp deadband, min 4 sessions, min 5 questions per half', () => {
    const { ArcadeProfile } = createHarness();
    ArcadeProfile.switchUser('TrendKid');

    // Only 3 sessions -> trend null
    for (let i = 0; i < 3; i++) {
        ArcadeProfile.recordSession({
            gameId: 'astro_math',
            grade: '3',
            attempts: 5,
            now: isoAt(i),
            skillBreakdown: { math_add_sub: { correct: 5, total: 5 } }
        });
    }
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_add_sub').trend, null);

    // 4 sessions with < 5 questions in prior half -> trend null
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 2, now: isoAt(0), skillBreakdown: { math_division: { correct: 0, total: 2 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 2, now: isoAt(1), skillBreakdown: { math_division: { correct: 0, total: 2 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 5, now: isoAt(2), skillBreakdown: { math_division: { correct: 5, total: 5 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 5, now: isoAt(3), skillBreakdown: { math_division: { correct: 5, total: 5 } } });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_division').trend, null);

    // Improving (+8pp exact: prior 50%, recent 58% over 50q halves)
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 25, now: isoAt(0), skillBreakdown: { math_order_of_ops: { correct: 12, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 25, now: isoAt(1), skillBreakdown: { math_order_of_ops: { correct: 13, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 25, now: isoAt(2), skillBreakdown: { math_order_of_ops: { correct: 14, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 25, now: isoAt(3), skillBreakdown: { math_order_of_ops: { correct: 15, total: 25 } } });
    const imp = ArcadeProfile.getSkillPerformance('math_order_of_ops');
    assert.strictEqual(imp.trend, 'improving');
    assert.strictEqual(imp.delta, 8);

    // Steady (+6pp inside deadband: prior 60%, recent 66%)
    ArcadeProfile.recordSession({ gameId: 'star_market', grade: '4', attempts: 25, now: isoAt(0), skillBreakdown: { math_place_value: { correct: 15, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'star_market', grade: '4', attempts: 25, now: isoAt(1), skillBreakdown: { math_place_value: { correct: 15, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'star_market', grade: '4', attempts: 25, now: isoAt(2), skillBreakdown: { math_place_value: { correct: 16, total: 25 } } });
    ArcadeProfile.recordSession({ gameId: 'star_market', grade: '4', attempts: 25, now: isoAt(3), skillBreakdown: { math_place_value: { correct: 17, total: 25 } } });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_place_value').trend, 'steady');

    // Declining (-20pp: prior 90%, recent 70%)
    ArcadeProfile.recordSession({ gameId: 'life_math', grade: '4', attempts: 10, now: isoAt(0), skillBreakdown: { math_time_money: { correct: 9, total: 10 } } });
    ArcadeProfile.recordSession({ gameId: 'life_math', grade: '4', attempts: 10, now: isoAt(1), skillBreakdown: { math_time_money: { correct: 9, total: 10 } } });
    ArcadeProfile.recordSession({ gameId: 'life_math', grade: '4', attempts: 10, now: isoAt(2), skillBreakdown: { math_time_money: { correct: 7, total: 10 } } });
    ArcadeProfile.recordSession({ gameId: 'life_math', grade: '4', attempts: 10, now: isoAt(3), skillBreakdown: { math_time_money: { correct: 7, total: 10 } } });
    const dec = ArcadeProfile.getSkillPerformance('math_time_money');
    assert.strictEqual(dec.trend, 'declining');
    assert.strictEqual(dec.delta, -20);
});

test('getSkillWeights enforces uniform when disabled and 65% weak cap / 35% non-weak floor when enabled', () => {
    const { ArcadeProfile } = createHarness();
    ArcadeProfile.switchUser('WeightKid');

    const ids = ['math_add_sub', 'math_multiplication', 'math_division', 'math_order_of_ops'];
    // Make first 3 weak (total raw = 9) and 4th strong (raw = 1) -> uncapped weak share would be 90%
    const recordTwice = (skillId, correct) => {
        ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 10, now: isoAt(0), skillBreakdown: { [skillId]: { correct, total: 10 } } });
        ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '3', attempts: 10, now: isoAt(1), skillBreakdown: { [skillId]: { correct, total: 10 } } });
    };
    recordTwice('math_add_sub', 5);
    recordTwice('math_multiplication', 5);
    recordTwice('math_division', 5);
    recordTwice('math_order_of_ops', 10);

    // Disabled -> uniform 0.25 each
    const offWeights = ArcadeProfile.getSkillWeights(ids);
    ids.forEach((id) => assert.ok(Math.abs(offWeights[id] - 0.25) < 1e-9));

    // Enabled -> weak group capped at 0.65, non-weak floor 0.35
    const prof = ArcadeProfile.loadProfile();
    prof.settings.weaknessFocus = true;
    ArcadeProfile.saveProfile(prof);

    const onWeights = ArcadeProfile.getSkillWeights(ids);
    const weakShare = onWeights.math_add_sub + onWeights.math_multiplication + onWeights.math_division;
    assert.ok(Math.abs(weakShare - 0.65) < 1e-9, `Expected weakShare 0.65, got ${weakShare}`);
    assert.ok(Math.abs(onWeights.math_order_of_ops - 0.35) < 1e-9);

    // Deterministic pickWeightedSkill respects boundaries
    assert.strictEqual(ArcadeProfile.pickWeightedSkill(ids, { rng: () => 0.0 }), 'math_add_sub');
    assert.strictEqual(ArcadeProfile.pickWeightedSkill(ids, { rng: () => 0.99 }), 'math_order_of_ops');
});

test('isFastTrackActive enforces 85% entry, <75% step-down hysteresis, and grade isolation', () => {
    const { ArcadeProfile } = createHarness();
    ArcadeProfile.switchUser('FastKid');

    const prof = ArcadeProfile.loadProfile();
    prof.settings.fastTrack = true;
    ArcadeProfile.saveProfile(prof);

    // 1. Enter at >= 85% in grade 3 (18/20 = 90%)
    ArcadeProfile.recordSession({ gameId: 'fraction_dash', grade: '3', attempts: 10, now: isoAt(0), skillBreakdown: { math_fractions: { correct: 9, total: 10 } } });
    ArcadeProfile.recordSession({ gameId: 'fraction_dash', grade: '3', attempts: 10, now: isoAt(1), skillBreakdown: { math_fractions: { correct: 9, total: 10 } } });
    assert.strictEqual(ArcadeProfile.isFastTrackActive('math_fractions', '3'), true);
    // Grade 4 has no data -> false
    assert.strictEqual(ArcadeProfile.isFastTrackActive('math_fractions', '4'), false);
    // Non-grade -> false
    assert.strictEqual(ArcadeProfile.isFastTrackActive('math_fractions', null), false);

    // 2. Drop to 80% (24/30) -> stays active due to hysteresis (exit < 75%)
    ArcadeProfile.recordSession({ gameId: 'fraction_dash', grade: '3', attempts: 10, now: isoAt(2), skillBreakdown: { math_fractions: { correct: 6, total: 10 } } });
    assert.strictEqual(ArcadeProfile.getSkillPerformance('math_fractions', { grade: '3' }).accuracy, 80);
    assert.strictEqual(ArcadeProfile.isFastTrackActive('math_fractions', '3'), true);

    // 3. Drop below 75% (29/40 = 72.5%) -> steps down
    ArcadeProfile.recordSession({ gameId: 'fraction_dash', grade: '3', attempts: 10, now: isoAt(3), skillBreakdown: { math_fractions: { correct: 5, total: 10 } } });
    assert.strictEqual(ArcadeProfile.isFastTrackActive('math_fractions', '3'), false);
});

test('mergeProfiles dedupes skill history, trims FIFO-20, takes max counters, and is idempotent', () => {
    const { ArcadeProfile } = createHarness();
    const sharedSnap = { ts: isoAt(5), gameId: 'astro_math', grade: '4', correct: 8, total: 10 };
    const localHistory = [];
    const remoteHistory = [];
    for (let i = 0; i < 15; i++) {
        localHistory.push({ ts: isoAt(i), gameId: 'astro_math', grade: '4', correct: 7, total: 10 });
    }
    localHistory.push(sharedSnap);
    for (let i = 10; i < 25; i++) {
        remoteHistory.push({ ts: isoAt(i), gameId: 'astro_math', grade: '4', correct: 9, total: 10 });
    }
    remoteHistory.push(sharedSnap);

    const local = {
        updatedAt: isoAt(20),
        skillStats: {
            math_add_sub: { correct: 100, total: 150, sessions: 16, lastPlayedAt: isoAt(15), history: localHistory }
        }
    };
    const remote = {
        updatedAt: isoAt(25),
        skillStats: {
            math_add_sub: { correct: 140, total: 180, sessions: 17, lastPlayedAt: isoAt(24), history: remoteHistory }
        }
    };

    const merged1 = ArcadeProfile.mergeProfiles(local, remote);
    const s1 = merged1.skillStats.math_add_sub;
    assert.strictEqual(s1.history.length, 20);
    assert.strictEqual(s1.correct, 140);
    assert.strictEqual(s1.total, 180);
    assert.strictEqual(s1.sessions, 17);
    assert.strictEqual(s1.lastPlayedAt, isoAt(24));

    // Idempotent: merging merged1 with remote again produces identical skillStats
    const merged2 = ArcadeProfile.mergeProfiles(merged1, remote);
    assert.deepStrictEqual(merged2.skillStats, merged1.skillStats);
});

test('math_tanks registered in profile: SMART_REVIEW_GAMES, BADGE_CATALOG, all_rounder (16), and recordSession', () => {
    const { ArcadeProfile } = createHarness();
    assert.ok(Array.isArray(ArcadeProfile.SMART_REVIEW_GAMES), 'SMART_REVIEW_GAMES must be an array');
    assert.ok(ArcadeProfile.SMART_REVIEW_GAMES.includes('math_tanks'), 'SMART_REVIEW_GAMES must include math_tanks');
    assert.strictEqual(ArcadeProfile.SMART_REVIEW_GAMES.length, 16, 'SMART_REVIEW_GAMES must have 16 games');

    const tankBadge = ArcadeProfile.BADGE_CATALOG.find((b) => b.id === 'math_tanks');
    assert.ok(tankBadge, 'BADGE_CATALOG must include math_tanks');
    assert.strictEqual(tankBadge.name, 'Tank Commander');

    const allRounder = ArcadeProfile.BADGE_CATALOG.find((b) => b.id === 'all_rounder');
    assert.ok(allRounder && /16/.test(allRounder.desc), 'all_rounder desc must reference 16 games');

    const res = ArcadeProfile.recordSession({
        gameId: 'math_tanks',
        grade: '4',
        accuracy: 92,
        score: 1200,
        completed: true,
        attempts: 12,
        badgeId: 'math_tanks',
        bossDefeated: true,
        missedItems: [{ item: 'SOLVE: ? × 6 = 42 — 7', key: 'mt:4:g4_factors:1', answer: '7', prompt: 'SOLVE: ? × 6 = 42' }],
        skillBreakdown: { math_geometry: { correct: 5, total: 6 }, math_multiplication: { correct: 6, total: 6 } },
        now: isoAt(0)
    });
    assert.ok(res.newlyUnlocked.includes('math_tanks'), 'Valid math_tanks run must unlock Tank Commander badge');
    assert.ok(res.profile.games.math_tanks && res.profile.games.math_tanks.plays === 1, 'recordSession must record math_tanks stats');
    assert.ok(res.profile.missedLog.some((m) => m.game === 'math_tanks'), 'missedLog must support math_tanks');
});

test('spark_dash prefactor: profile registry, 20 canonical skills coverage, and comma-separated applyHubFilters', () => {
    const { ArcadeProfile, ArcadeSkills } = createHarness();
    assert.ok(ArcadeProfile.SMART_REVIEW_GAMES.includes('spark_dash'), 'SMART_REVIEW_GAMES must include spark_dash');
    assert.strictEqual(ArcadeProfile.hasEntitlement('spark_dash'), true, 'spark_dash must be in CORE_FREE_FEATURES via ALL_GAME_IDS');
    assert.strictEqual(ArcadeSkills.SKILLS.length, 20, 'Canonical skill count must remain 20');

    const covered = [
        'math_add_sub', 'math_multiplication', 'math_division', 'math_order_of_ops',
        'math_fractions', 'math_place_value', 'math_area_perimeter', 'math_logic_patterns', 'math_geometry',
        'ela_vocabulary', 'ela_grammar', 'ela_typing_spelling',
        'science_earth_space', 'science_life', 'science_physical',
        'social_history_civics', 'social_geography'
    ];
    for (const id of covered) {
        assert.ok(ArcadeSkills.getSkill(id).games.includes('spark_dash'), `Skill ${id} must include spark_dash`);
    }
    const excluded = ['math_word_problems', 'math_time_money', 'ela_reading'];
    for (const id of excluded) {
        assert.ok(!ArcadeSkills.getSkill(id).games.includes('spark_dash'), `Skill ${id} must not include spark_dash`);
    }

    assert.ok(ArcadeProfile.BADGE_CATALOG.some((b) => b.id === 'spark_dash'), 'spark_dash badge must be registered (FEN-183)');
    assert.strictEqual(ArcadeProfile.SHOP_ITEMS.filter((i) => i.category === 'spark_dash').length, 2, 'spark_dash shop trails must be registered (FEN-183)');

    const rootDir = path.join(__dirname, '..');
    const profileSrc = fs.readFileSync(path.join(rootDir, 'shared', 'profile.js'), 'utf8');
    assert.ok(/DAILY_QUEST_POOLS[\s\S]*targetGame:\s*'spark_dash'/.test(profileSrc), 'DAILY_QUEST_POOLS must include spark_dash');

    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8') + '\n' + fs.readFileSync(path.join(rootDir, 'shared', 'hub.js'), 'utf8');
    const fnMatch = indexHtml.match(/function applyHubFilters\(\)\s*\{[\s\S]*?\n        \}/);
    assert.ok(fnMatch, 'index.html must define applyHubFilters()');
    assert.ok(/\.split\(','\)/.test(fnMatch[0]), 'applyHubFilters() must split dataset.subject on comma');
    assert.ok(/data-game-id="spark_dash"/.test(indexHtml), 'Spark Dash Hub card must be present (FEN-173)');
    assert.ok(/data-game-id="spark_dash"[^>]*data-subject="ela,math,stem"/.test(indexHtml), 'Spark Dash Hub card must use data-subject="ela,math,stem"');
});

let passed = 0;
for (const t of tests) {
    try {
        t.fn();
        passed++;
    } catch (err) {
        console.error(`FAIL [${t.name}]:`, err.message);
        process.exitCode = 1;
    }
}

if (!process.exitCode) {
    console.log(`test-skills-profile OK: ${passed}/${tests.length} tests passed.`);
}
