'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const rootDir = path.join(__dirname, '..');

function loadContext() {
    const sandbox = {
        window: {},
        Math,
        Date,
        Set,
        Map,
        Array,
        Object,
        Number,
        String,
        Boolean,
        JSON,
        Error,
        console
    };
    sandbox.global = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.window = sandbox;

    const files = [
        path.join(rootDir, 'db', 'fossil-miner-bank.js'),
        path.join(rootDir, 'db', 'science-bank.js'),
        path.join(rootDir, 'games', 'fossil-miner', 'logic.js')
    ];
    for (const file of files) {
        const code = fs.readFileSync(file, 'utf8');
        vm.runInNewContext(code, sandbox, { filename: file });
    }
    return sandbox;
}

let passed = 0;
function test(name, fn) {
    fn();
    passed++;
}

const ctx = loadContext();
const L = ctx.window.FossilMinerLogic;
const bank = ctx.window.ArcadeDB.FOSSIL_MINER_BANK;

assert.ok(L, 'window.FossilMinerLogic must be exported');

// 1. Grade isolation & Smart Review prioritization
test('pickExpeditionMissions enforces strict grade isolation (G3/G4/G5)', () => {
    for (const g of [3, 4, 5]) {
        const missions = L.pickExpeditionMissions(bank, g, []);
        assert.strictEqual(missions.length, 5, `Grade ${g} must pick 5 missions`);
        const ids = new Set(missions.map((m) => m.id));
        assert.strictEqual(ids.size, 5, `Grade ${g} missions must be unique`);
        missions.forEach((m) => assert.strictEqual(m.grade, g, `No cross-grade leak in G${g}`));
    }
});

test('pickExpeditionMissions prioritizes missions with missed items in Smart Review', () => {
    const g4Missions = bank.filter((m) => m.grade === 4);
    const targetMission = g4Missions[g4Missions.length - 1];
    const missedLog = [{ game: 'fossil_miner', key: `${targetMission.id}:${targetMission.decoys[0].key}` }];
    const picked = L.pickExpeditionMissions(bank, 4, missedLog, true);
    assert.strictEqual(picked[0].id, targetMission.id, 'Missed-item mission should be prioritized first');
});

// 2. Cumulative quotas & Research Streak math
test('STAGE_QUOTAS and Research Streak multiplier match spec', () => {
    assert.deepStrictEqual(Array.from(L.STAGE_QUOTAS), [500, 1200, 2100, 3200, 4500]);
    assert.strictEqual(L.getStreakMultiplier(0), 1);
    assert.strictEqual(L.getStreakMultiplier(1), 1);
    assert.strictEqual(L.getStreakMultiplier(2), 1.25);
    assert.strictEqual(L.getStreakMultiplier(3), 1.5);
    assert.strictEqual(L.getStreakMultiplier(4), 2);
    assert.strictEqual(L.getStreakMultiplier(8), 2);
});

test('computeSpecimenCash applies streak, Specimen Polish, and Geologist Handbook', () => {
    const amberTarget = { kind: 'target', archetype: 'amber', baseValue: 240 };
    assert.strictEqual(L.computeSpecimenCash(amberTarget, 0, {}), 240);
    assert.strictEqual(L.computeSpecimenCash(amberTarget, 4, {}), 480);
    assert.strictEqual(L.computeSpecimenCash(amberTarget, 0, { specimen_polish: true }), 360);

    const boulder = { kind: 'boulder', archetype: 'boulder', baseValue: 25 };
    assert.strictEqual(L.computeSpecimenCash(boulder, 4, {}), 25, 'Boulders do not get streak multiplier');
    assert.strictEqual(L.computeSpecimenCash(boulder, 0, { geologist_book: true }), 125, 'Geologist Handbook boosts boulders 5x');
});

// 3. Gear Shop stock & cumulative cash deduction
test('generateShopStock returns 4 distinct tools from the 6-tool pool', () => {
    const stock = L.generateShopStock(2);
    assert.strictEqual(stock.length, 4);
    const ids = new Set(stock.map((t) => t.id));
    assert.strictEqual(ids.size, 4);
    stock.forEach((t) => assert.ok(t.price > 0 && t.name && t.desc));
});

test('buyShopTool deducts cumulative cash, stacks dynamite, and rejects unaffordable buys', () => {
    const state = { cash: 350, dynamite: 1, nextStageTools: {} };
    const r1 = L.buyShopTool(state, { id: 'dynamite', price: 140 });
    assert.strictEqual(r1.ok, true);
    assert.strictEqual(state.cash, 210);
    assert.strictEqual(state.dynamite, 2);

    const r2 = L.buyShopTool(state, { id: 'turbo_winch', price: 250 });
    assert.strictEqual(r2.ok, false, 'Cannot buy unaffordable tool');
    assert.strictEqual(state.cash, 210);

    const r3 = L.buyShopTool(state, { id: 'field_scanner', price: 150 });
    assert.strictEqual(r3.ok, true);
    assert.strictEqual(state.cash, 60);
    assert.strictEqual(state.nextStageTools.field_scanner, true);
});

// 4. Mid-reel Dynamite abort & wrong-Decoy Lab Note rules
test('abortHookWithDynamite destroys hooked decoy with zero penalty and preserves streak', () => {
    const state = { cash: 600, streak: 3, dynamite: 2 };
    const hooked = { id: 'd1', kind: 'decoy', label: 'Coal' };
    const res = L.abortHookWithDynamite(state, hooked);
    assert.strictEqual(res.ok, true);
    assert.strictEqual(state.dynamite, 1);
    assert.strictEqual(state.streak, 3, 'Streak preserved on Dynamite abort');
    assert.strictEqual(state.cash, 600, 'Cash preserved on Dynamite abort');

    state.dynamite = 0;
    const resNoDyn = L.abortHookWithDynamite(state, hooked);
    assert.strictEqual(resNoDyn.ok, false);
});

test('resolveSurfacedItem on wrong Decoy awards $0, resets streak, and opens Lab Note', () => {
    const state = { cash: 600, streak: 3, correct: 4, attempts: 4, activeTools: {} };
    const decoy = {
        kind: 'decoy',
        key: 'coal',
        label: 'Coal',
        category: 'Nonrenewable',
        explain: 'Coal is a fossil fuel.'
    };
    const out = L.resolveSurfacedItem(state, decoy);
    assert.strictEqual(out.earned, 0, 'Wrong Decoy awards $0 (never negative)');
    assert.strictEqual(out.showLabNote, true);
    assert.strictEqual(state.cash, 600, 'Cash must never drop below previous amount');
    assert.strictEqual(state.streak, 0, 'Streak resets on wrong Decoy');
    assert.strictEqual(state.attempts, 5);
    assert.strictEqual(state.correct, 4);
});

// 5. TNT blast radius & Bonus Vein anti-soft-lock
test('detonateTnt destroys nearby items within blast radius and preserves distant items', () => {
    const tnt = { id: 't1', kind: 'tnt', x: 300, y: 300, r: 24 };
    const items = [
        tnt,
        { id: 'near', kind: 'boulder', x: 340, y: 310, r: 28 },
        { id: 'far', kind: 'target', x: 650, y: 400, r: 24 }
    ];
    const { remaining, destroyed } = L.detonateTnt(items, tnt, 120);
    assert.strictEqual(destroyed.some((i) => i.id === 'near'), true);
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(remaining[0].id, 'far');
});

test('detonateTnt triggers chained TNT explosions across adjacent barrels', () => {
    const t1 = { id: 't1', kind: 'tnt', x: 200, y: 300, r: 24 };
    const t2 = { id: 't2', kind: 'tnt', x: 300, y: 300, r: 24 };
    const chainTarget = { id: 'c1', kind: 'boulder', x: 390, y: 300, r: 24 };
    const safeTarget = { id: 'safe', kind: 'target', x: 750, y: 300, r: 24 };
    const { remaining, destroyed } = L.detonateTnt([t1, t2, chainTarget, safeTarget], t1, 100);
    assert.strictEqual(destroyed.some((i) => i.id === 't2'), true, 'Second TNT in radius explodes');
    assert.strictEqual(destroyed.some((i) => i.id === 'c1'), true, 'Item in chained TNT radius is destroyed');
    assert.strictEqual(remaining.length, 1);
    assert.strictEqual(remaining[0].id, 'safe');
});

test('needsBonusVein detects unwinnable pit after TNT and spawns extra targets', () => {
    const lowItems = [{ kind: 'boulder', archetype: 'boulder', baseValue: 25 }];
    assert.strictEqual(L.needsBonusVein(200, 500, lowItems, {}), true);

    const richItems = [
        { kind: 'target', archetype: 'slab', baseValue: 320 },
        { kind: 'target', archetype: 'amber', baseValue: 240 }
    ];
    assert.strictEqual(L.needsBonusVein(200, 500, richItems, {}), false);

    const mission = bank.find((m) => m.grade === 4);
    const vein = L.createBonusVein(mission, 800, 480, lowItems, 100);
    assert.ok(vein.length >= 2 && vein.length <= 3, 'Bonus vein spawns 2-3 targets');
    vein.forEach((v) => assert.strictEqual(v.kind, 'target'));
});

// 6. PLAT-7 Victory / Defeat stage evaluation
test('evaluateStageEnd enforces PLAT-7 Victory/Defeat integrity', () => {
    assert.strictEqual(L.evaluateStageEnd(1, 500, 500), 'STAGE_CLEAR');
    assert.strictEqual(L.evaluateStageEnd(1, 499, 500), 'DEFEAT');
    assert.strictEqual(L.evaluateStageEnd(5, 4500, 4500), 'VICTORY');
    assert.strictEqual(L.evaluateStageEnd(5, 4499, 4500), 'DEFEAT');
});

// 7. Pit generator creates 10-14 items with Stage 3+ TNT & Moles
test('buildStagePit scales hazards from Stage 1 to Stage 3+', () => {
    const mission = bank.find((m) => m.grade === 3);
    const pit1 = L.buildStagePit(mission, 1, 900, 460);
    assert.ok(pit1.length >= 10 && pit1.length <= 14, `Stage 1 pit size ${pit1.length}`);
    assert.strictEqual(pit1.filter((i) => i.kind === 'tnt').length, 0, 'No TNT on Stage 1');
    assert.strictEqual(pit1.filter((i) => i.kind === 'mole').length, 0, 'No Moles on Stage 1');

    const pit3 = L.buildStagePit(mission, 3, 900, 460);
    assert.ok(pit3.filter((i) => i.kind === 'tnt').length >= 1, 'TNT present on Stage 3+');
    assert.ok(pit3.filter((i) => i.kind === 'mole').length >= 1, 'Moles present on Stage 3+');
});

// 8. Boot smoke test for games/fossil-miner/game.js (catches runtime init crashes)
test('games/fossil-miner/game.js boots cleanly with shared modules and draws initial pit', () => {
    const noop = () => {};
    let drawCalls = 0;
    const mkEl = (id) => ({
        id, style: {}, dataset: {}, textContent: '', innerText: '', innerHTML: '',
        classList: { toggle: noop, add: noop, remove: noop, contains: () => false },
        addEventListener: noop, removeEventListener: noop, closest: () => mkEl('closest'),
        querySelectorAll: () => [], querySelector: () => mkEl('q'), appendChild: noop,
        getContext: () => new Proxy({}, {
            get: (_, prop) => {
                if (prop === 'fillRect' || prop === 'stroke') {
                    return () => { drawCalls++; };
                }
                if (prop === 'measureText') return () => ({ width: 50 });
                return noop;
            }
        })
    });
    const doc = {
        getElementById: (id) => mkEl(id),
        querySelectorAll: () => [],
        querySelector: () => mkEl('q'),
        addEventListener: noop,
        createElement: (t) => mkEl(t)
    };
    const win = {
        document: doc, location: { search: '?grade=4' }, addEventListener: noop,
        URLSearchParams, Image: function () {}, performance: { now: () => 0 },
        requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
        localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
        setTimeout, clearTimeout, setInterval, clearInterval, console, Math, Date, Set, Map, Array, Object, Number, String, Boolean, JSON, Error
    };
    win.window = win; win.global = win; win.globalThis = win;
    for (const rel of [
        'shared/skills.js', 'shared/profile.js', 'shared/audio.js', 'shared/game-shell.js',
        'db/fossil-miner-bank.js', 'db/science-bank.js', 'games/fossil-miner/logic.js', 'games/fossil-miner/game.js'
    ]) {
        const full = path.join(rootDir, rel);
        vm.runInNewContext(fs.readFileSync(full, 'utf8'), win, { filename: rel });
    }
    assert.ok(drawCalls > 0, 'Initial renderPit() must draw to canvas on boot');

    // Verify every sounds.<method>() call in game.js exists on BaseSoundManager.prototype
    const gameSrc = fs.readFileSync(path.join(rootDir, 'games', 'fossil-miner', 'game.js'), 'utf8');
    const proto = win.ArcadeAudio.BaseSoundManager.prototype;
    let m;
    const re = /\bsounds\.([a-zA-Z0-9_]+)\s*\(/g;
    while ((m = re.exec(gameSrc)) !== null) {
        assert.strictEqual(typeof proto[m[1]], 'function', `BaseSoundManager missing method sounds.${m[1]}()`);
    }
});

console.log(`FOSSIL MINER TESTS OK: ${passed} passed`);
