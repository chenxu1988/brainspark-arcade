'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const profileSource = fs.readFileSync(path.join(rootDir, 'shared', 'profile.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(rootDir, 'shared', 'game-shell.js'), 'utf8');

function createMockElement(id = '') {
    const classes = new Set();
    const attrs = new Map();
    const listeners = {};
    return {
        id,
        value: '',
        innerText: '',
        textContent: '',
        innerHTML: '',
        checked: false,
        disabled: false,
        style: {},
        dataset: {},
        clientWidth: 800,
        clientHeight: 600,
        children: [],
        parentNode: null,
        classList: {
            add(...names) { names.forEach(n => classes.add(n)); },
            remove(...names) { names.forEach(n => classes.delete(n)); },
            toggle(name, force) {
                if (force === undefined) {
                    if (classes.has(name)) { classes.delete(name); return false; }
                    classes.add(name); return true;
                }
                if (force) classes.add(name); else classes.delete(name);
                return Boolean(force);
            },
            contains(name) { return classes.has(name); }
        },
        appendChild(child) {
            if (child) {
                child.parentNode = this;
                this.children.push(child);
            }
            return child;
        },
        insertBefore(child) {
            if (child) {
                child.parentNode = this;
                this.children.unshift(child);
            }
            return child;
        },
        remove() {},
        blur() {},
        focus() {},
        getBoundingClientRect() { return { left: 0, top: 0, width: 800, height: 600 }; },
        querySelector() { return createMockElement(); },
        querySelectorAll() { return []; },
        setAttribute(k, v) { attrs.set(k, String(v)); },
        getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
        addEventListener(evt, fn) { listeners[evt] = fn; }
    };
}

function loadGameHarness(relGameJs, options = {}) {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };
    const elements = new Map();
    const document = {
        getElementById(id) {
            if (!elements.has(id)) elements.set(id, createMockElement(id));
            return elements.get(id);
        },
        createElement(tag) { return createMockElement(tag); },
        createElementNS(_ns, tag) { return createMockElement(tag); },
        querySelector() { return createMockElement(); },
        querySelectorAll() { return []; },
        addEventListener() {},
        body: createMockElement('body')
    };

    class MockBaseSoundManager {
        constructor() {
            this.soundEnabled = true;
            this.bgmEnabled = false;
            this.voiceEnabled = false;
            this.bgmController = { start() {}, stop() {} };
        }
        init() {}
        saveAudioPrefs() {}
        stopSpeech() {}
        speak() {}
        playClick() {}
        playSuccess() {}
        playError() {}
        playVictory() {}
        playDefeat() {}
        playStreak() {}
        playBossAlert() {}
        playFanfare() {}
        playAction() {}
        playGameStart() {}
        armAutoStart() {}
        disarmAutoStart() {}
    }

    const sandbox = {
        localStorage,
        document,
        location: { search: options.search || '?practice=missed', protocol: 'https:' },
        URLSearchParams,
        performance: { now: () => 0 },
        requestAnimationFrame: () => 1,
        cancelAnimationFrame: () => {},
        setTimeout: () => 1,
        clearTimeout: () => {},
        setInterval: () => 1,
        clearInterval: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        ArcadeAudio: { BaseSoundManager: MockBaseSoundManager },
        ArcadeDB: options.arcadeDB || {},
        Promise, Date, Math, Number, String, Boolean, Array, Object, Map, Set, JSON, Error, TypeError, RegExp, parseInt, parseFloat, isNaN, console
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(profileSource, sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(shellSource, sandbox, { filename: 'shared/game-shell.js' });

    if (Array.isArray(options.preloadScripts)) {
        for (const rel of options.preloadScripts) {
            const src = fs.readFileSync(path.join(rootDir, rel), 'utf8');
            vm.runInContext(src, sandbox, { filename: rel });
        }
    }

    const gameSource = fs.readFileSync(path.join(rootDir, relGameJs), 'utf8');
    vm.runInContext(gameSource, sandbox, { filename: relGameJs });

    return {
        sandbox,
        ArcadeProfile: sandbox.ArcadeProfile,
        SmartReview: sandbox.ArcadeSmartReview || {},
        document
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('astro_math: HTML banner, structured serialize, meta + legacy parse, and clearMissedItem', () => {
    const html = fs.readFileSync(path.join(rootDir, 'games', 'astro-math', 'index.html'), 'utf8');
    assert.ok(html.includes('id="practice-missed-banner"'), 'astro-math/index.html missing #practice-missed-banner');

    const { ArcadeProfile, SmartReview } = loadGameHarness('games/astro-math/game.js');
    assert.ok(SmartReview.astro_math, 'window.ArcadeSmartReview.astro_math should be exposed');
    const api = SmartReview.astro_math;

    // Structured serialization
    const serialized = api.serializeMissedItem({
        text: '7 × 8 = ?',
        answer: 56,
        rows: 7,
        cols: 8,
        hint: 'Hint: 7 rows of 8 dots'
    });
    assert.strictEqual(serialized.item, '7 × 8 — 56');
    assert.strictEqual(serialized.key, '7 × 8');
    assert.strictEqual(serialized.answer, '56');
    assert.strictEqual(serialized.meta.rows, 7);
    assert.strictEqual(serialized.meta.cols, 8);

    // Log both structured and legacy string entries into ArcadeProfile
    ArcadeProfile.switchUser('AstroKid');
    ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: '3',
        accuracy: 70,
        score: 100,
        completed: true,
        attempts: 5,
        missedItems: [
            serialized,
            '6 × ? = 42 — 7',
            '4 packs × 6 each — 24',
            '(3 + 5) × 2 — 16'
        ]
    });

    const entries = ArcadeProfile.getMissedItems('astro_math');
    assert.strictEqual(entries.length, 4);

    const queue = api.buildMissedQueue(entries);
    assert.strictEqual(queue.length, 4);
    assert.ok(queue.every(q => q.isMissedReplay === true));

    const byAnswer = new Map(queue.map(q => [q.answer, q]));
    assert.strictEqual(byAnswer.get(56).text, '7 × 8 = ?');
    assert.strictEqual(byAnswer.get(56).rows, 7);
    assert.strictEqual(byAnswer.get(56).cols, 8);
    assert.strictEqual(byAnswer.get(7).text, '6 × ? = 42');
    assert.strictEqual(byAnswer.get(24).text, '4 packs × 6 each = ?');
    assert.strictEqual(byAnswer.get(16).text, '(3 + 5) × 2 = ?');

    // Clearing matched meteor removes it from profile missedLog
    api.clearMissedMatch(byAnswer.get(56));
    api.clearMissedMatch(byAnswer.get(7));
    const remaining = ArcadeProfile.getMissedItems('astro_math');
    assert.strictEqual(remaining.length, 2);
});

test('dino: HTML banner, structured serialize, legacy Spell: parse, 16-word cap, and per-word clearing', () => {
    const html = fs.readFileSync(path.join(rootDir, 'games', 'dino-game', 'index.html'), 'utf8');
    assert.ok(html.includes('id="practice-missed-banner"'), 'dino-game/index.html missing #practice-missed-banner');

    const { ArcadeProfile, SmartReview } = loadGameHarness('games/dino-game/game.js', {
        preloadScripts: ['db/dino-sentences.js']
    });
    assert.ok(SmartReview.dino, 'window.ArcadeSmartReview.dino should be exposed');
    const api = SmartReview.dino;

    const serialized = api.serializeMissedItem('Dinosaur');
    assert.strictEqual(serialized.key, 'dinosaur');
    assert.strictEqual(serialized.meta.word, 'dinosaur');

    // Log 18 missed words including legacy "Spell: friend" and "raptor — swift dino"
    ArcadeProfile.switchUser('DinoKid');
    const twentyItems = [
        serialized,
        'Spell: friend',
        'raptor — swift dino'
    ];
    const extraWords = [
        'alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot', 'golf', 'hotel',
        'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa'
    ];
    for (const w of extraWords) {
        twentyItems.push(`Spell: ${w}`);
    }
    ArcadeProfile.recordSession({
        gameId: 'dino',
        grade: 'grade3',
        accuracy: 70,
        score: 200,
        wpm: 20,
        completed: true,
        attempts: 50,
        missedItems: twentyItems
    });

    const entries = ArcadeProfile.getMissedItems('dino');
    const dinoEntry = entries.find(e => e.key.toLowerCase() === 'dinosaur');
    assert.ok(dinoEntry, 'dinosaur entry should be stored');
    assert.strictEqual(dinoEntry.item, 'Spell: dinosaur', 'word without definition must not duplicate "— word"');

    const queue = api.buildMissedQueue(entries);
    assert.strictEqual(queue.words.length, 16, 'dino Smart Review should cap at 16 words');
    assert.strictEqual(queue.sentences.length, 4, '16 words chunked by 4 = 4 lines');
    assert.ok(queue.words.includes('dinosaur'));
    assert.ok(queue.words.includes('friend'));
    assert.ok(queue.words.includes('raptor'));

    // Per-word clearing: typo on 'raptor' keeps 'raptor', clears 'dinosaur' and legacy 'Spell: friend'
    api.clearMissedMatch('dinosaur friend raptor', new Set(['raptor']));
    const remainingKeys = ArcadeProfile.getMissedItems('dino').map(e => e.key.toLowerCase());
    assert.ok(!remainingKeys.includes('dinosaur'), 'dinosaur should be cleared');
    assert.ok(!remainingKeys.includes('spell: friend'), 'legacy Spell: friend should be cleared');
    assert.ok(!remainingKeys.includes('friend'), 'friend should be cleared');
    assert.ok(remainingKeys.includes('raptor'), 'raptor had a typo so must stay missed');
});

test('fraction_dash: HTML banner, no Build key collision, meta + legacy parse, 10-order cap, dual-key clear', () => {
    const html = fs.readFileSync(path.join(rootDir, 'games', 'fraction-dash', 'index.html'), 'utf8');
    assert.ok(html.includes('id="practice-missed-banner"'), 'fraction-dash/index.html missing #practice-missed-banner');

    const { ArcadeProfile, SmartReview } = loadGameHarness('games/fraction-dash/game.js', {
        preloadScripts: ['db/fraction-bank.js']
    });
    assert.ok(SmartReview.fraction_dash, 'window.ArcadeSmartReview.fraction_dash should be exposed');
    const api = SmartReview.fraction_dash;

    const build1 = api.serializeMissedItem({ type: 'build', num: 3, denom: 4 });
    const build2 = api.serializeMissedItem({ type: 'build', num: 2, denom: 5 });
    assert.notStrictEqual(build1.key, build2.key, 'distinct build orders must have distinct keys');

    ArcadeProfile.switchUser('PizzaKid');
    const items = [
        build1,
        build2,
        'Build — 4/5',
        '2/3 = ?/6 — 4/6',
        '1 1/2 ? 5/4 — 1 1/2 > 5/4'
    ];
    for (let d = 2; d <= 8; d++) {
        items.push(api.serializeMissedItem({ type: 'build', num: 1, denom: d }));
    }
    ArcadeProfile.recordSession({
        gameId: 'fraction_dash',
        grade: '4',
        accuracy: 60,
        score: 300,
        completed: true,
        attempts: 10,
        missedItems: items
    });

    const entries = ArcadeProfile.getMissedItems('fraction_dash');
    assert.ok(entries.length >= 11, 'structured build orders should not collide');

    const queue = api.buildMissedQueue(entries);
    assert.strictEqual(queue.length, 10, 'fraction_dash Smart Review should cap at 10 orders');
    assert.ok(queue.every(o => o.isMissedReplay === true));

    // Verify legacy parsing for Build, Equiv, Compare
    const legacyQueue = api.buildMissedQueue([
        { item: 'Build — 4/5', key: 'Build', answer: '4/5' },
        { item: '2/3 = ?/6 — 4/6', key: '2/3 = ?/6', answer: '4/6' },
        { item: '1 1/2 ? 5/4 — 1 1/2 > 5/4', key: '1 1/2 ? 5/4', answer: '1 1/2 > 5/4' }
    ]);
    assert.strictEqual(legacyQueue.length, 3);
    assert.deepStrictEqual([legacyQueue[0].type, legacyQueue[0].num, legacyQueue[0].denom], ['build', 4, 5]);
    assert.deepStrictEqual([legacyQueue[1].type, legacyQueue[1].num, legacyQueue[1].denom, legacyQueue[1].targetDenom], ['equiv', 2, 3, 6]);
    assert.deepStrictEqual([legacyQueue[2].type, Array.from(legacyQueue[2].a), Array.from(legacyQueue[2].b), legacyQueue[2].op], ['compare', [3, 2], [5, 4], '>']);

    // Dual-key clear removes both structured build1 and legacy "Build" key
    api.clearMissedMatch({ type: 'build', num: 3, denom: 4, missedKey: build1.key });
    api.clearMissedMatch(legacyQueue[0]);
    const remainingKeys = ArcadeProfile.getMissedItems('fraction_dash').map(e => e.key.toLowerCase());
    assert.ok(!remainingKeys.includes(build1.key.toLowerCase()), 'structured build key should be cleared');
    assert.ok(!remainingKeys.includes('build'), 'legacy Build key should be cleared');
});

test('life_math: HTML banner, no Clock/Coins/Area key collisions, meta + legacy parse, 10-round cap, dual-key clear', () => {
    const html = fs.readFileSync(path.join(rootDir, 'games', 'life-math', 'index.html'), 'utf8');
    assert.ok(html.includes('id="practice-missed-banner"'), 'life-math/index.html missing #practice-missed-banner');

    const { ArcadeProfile, SmartReview } = loadGameHarness('games/life-math/game.js');
    assert.ok(SmartReview.life_math, 'window.ArcadeSmartReview.life_math should be exposed');
    const api = SmartReview.life_math;

    const c1 = api.serializeMissedItem({ type: 'time', hour: 3, minute: 45, answer: '3:45' });
    const c2 = api.serializeMissedItem({ type: 'time', hour: 7, minute: 15, answer: '7:15' });
    const m1 = api.serializeMissedItem({ type: 'money', targetCents: 75, isChange: false });
    const m2 = api.serializeMissedItem({ type: 'money', targetCents: 125, isChange: false });
    const a1 = api.serializeMissedItem({ type: 'area_build', targetArea: 12 });
    const a2 = api.serializeMissedItem({ type: 'area_build', targetArea: 16 });
    assert.notStrictEqual(c1.key, c2.key, 'distinct clock items must have distinct keys');
    assert.notStrictEqual(m1.key, m2.key, 'distinct coin items must have distinct keys');
    assert.notStrictEqual(a1.key, a2.key, 'distinct area items must have distinct keys');

    ArcadeProfile.switchUser('LifeKid');
    const items = [
        c1, c2, m1, m2, a1, a2,
        'Clock — 5:30',
        'Coins — 85¢',
        'Change $1 - 35¢ — 65¢',
        'Area — 9 sq units',
        'Perimeter 4×3 — 14 units'
    ];
    ArcadeProfile.recordSession({
        gameId: 'life_math',
        grade: '4',
        accuracy: 60,
        score: 300,
        completed: true,
        attempts: 10,
        missedItems: items
    });

    const entries = ArcadeProfile.getMissedItems('life_math');
    assert.strictEqual(entries.length, 11, 'all 11 structured + legacy items should be distinct');

    const queue = api.buildMissedQueue(entries);
    assert.strictEqual(queue.length, 10, 'life_math Smart Review should cap at 10 rounds');
    assert.ok(queue.every(q => q.isMissedReplay === true));

    // Verify all 5 legacy string formats parse cleanly
    const legacyQueue = api.buildMissedQueue([
        { item: 'Clock — 5:30', key: 'Clock', answer: '5:30' },
        { item: 'Coins — $1.35', key: 'Coins', answer: '$1.35' },
        { item: 'Change $1 - 35¢ — 65¢', key: 'Change $1 - 35¢', answer: '65¢' },
        { item: 'Area — 9 sq units', key: 'Area', answer: '9 sq units' },
        { item: 'Perimeter 4×3 — 14 units', key: 'Perimeter 4×3', answer: '14 units' }
    ]);
    assert.strictEqual(legacyQueue.length, 5);
    assert.deepStrictEqual([legacyQueue[0].type, legacyQueue[0].hour, legacyQueue[0].minute, legacyQueue[0].answer], ['time', 5, 30, '5:30']);
    assert.strictEqual(legacyQueue[0].choices.length, 4);
    assert.deepStrictEqual([legacyQueue[1].type, legacyQueue[1].targetCents], ['money', 135]);
    assert.deepStrictEqual([legacyQueue[2].type, legacyQueue[2].targetCents, legacyQueue[2].isChange], ['money', 65, true]);
    assert.deepStrictEqual([legacyQueue[3].type, legacyQueue[3].targetArea], ['area_build', 9]);
    assert.deepStrictEqual([legacyQueue[4].type, legacyQueue[4].w, legacyQueue[4].h, legacyQueue[4].answer], ['perim_calc', 4, 3, '14']);
    assert.strictEqual(legacyQueue[4].choices.length, 4);

    // Dual-key clear removes both structured c1 and legacy "Clock"
    api.clearMissedMatch({ type: 'time', hour: 3, minute: 45, answer: '3:45', missedKey: c1.key });
    api.clearMissedMatch(legacyQueue[0]);
    const remainingKeys = ArcadeProfile.getMissedItems('life_math').map(e => e.key.toLowerCase());
    assert.ok(!remainingKeys.includes(c1.key.toLowerCase()), 'structured clock key should be cleared');
    assert.ok(!remainingKeys.includes('clock'), 'legacy Clock key should be cleared');
});

test('hub & profile parity: SMART_REVIEW_GAMES covers all games including math_tanks and matches index.html PRACTICE_GAME_MAP & QUEST_GAME_META', () => {
    const { ArcadeProfile } = loadGameHarness('games/astro-math/game.js');
    const allGames = ['plane', 'dino', 'astro_math', 'word_quest', 'fraction_dash', 'science_explorer', 'life_math', 'castle_siege', 'logic_patterns', 'math_tanks'];
    const supported = Array.from(ArcadeProfile.SMART_REVIEW_GAMES || []);
    for (const id of allGames) {
        assert.ok(supported.includes(id), `SMART_REVIEW_GAMES missing ${id}`);
    }

    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8') + '\n' + fs.readFileSync(path.join(rootDir, 'shared', 'hub.js'), 'utf8');
    const mapMatch = indexHtml.match(/const\s+PRACTICE_GAME_MAP\s*=\s*\{([\s\S]*?)\};/);
    assert.ok(mapMatch, 'index.html missing PRACTICE_GAME_MAP');
    for (const id of allGames) {
        const entryRe = new RegExp(`\\b${id}\\s*:\\s*\\{[^}]*\\?practice=missed`);
        assert.ok(entryRe.test(mapMatch[1]), `index.html PRACTICE_GAME_MAP missing ?practice=missed entry for ${id}`);
    }
    const questMatch = indexHtml.match(/const\s+QUEST_GAME_META\s*=\s*\{([\s\S]*?)\};/);
    assert.ok(questMatch && /\bmath_tanks\s*:/.test(questMatch[1]), 'index.html QUEST_GAME_META missing math_tanks');
    assert.ok(/data-game-id="math_tanks"/.test(indexHtml), 'index.html missing Math Tanks hub card');
    assert.ok(/assets\/math-tanks-hero\.png/.test(indexHtml), 'index.html missing assets/math-tanks-hero.png on Math Tanks hub card');
});

let passed = 0;
let failed = 0;
for (const t of tests) {
    try {
        t.fn();
        console.log(`PASS: ${t.name}`);
        passed++;
    } catch (err) {
        console.error(`FAIL: ${t.name}\n  ${err && err.stack ? err.stack : err}`);
        failed++;
    }
}

console.log(`\ntest-smart-review summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
