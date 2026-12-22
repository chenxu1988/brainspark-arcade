'use strict';

const assert = require('assert');
const path = require('path');

const logicPath = path.join(__dirname, '..', 'games', 'math-tanks', 'logic.js');

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('ARENA_CONSTANTS, TILE enum, ARMORY_DOOR_COLS, WAVE_ROSTERS, and 4 symmetrical 15x11 stages match Loop B spec', () => {
    const MathTanksLogic = require(logicPath);
    const C = MathTanksLogic.ARENA_CONSTANTS;
    assert.strictEqual(C.cols, 15);
    assert.strictEqual(C.rows, 11);
    assert.strictEqual(C.tilePx, 48);
    assert.strictEqual(C.tankHitboxPx, 38);
    assert.strictEqual(C.cornerSnapPx, 14);
    assert.strictEqual(C.playerSpeedPx, 170);
    assert.deepStrictEqual(C.enemySpeedByGrade, { 3: 56, 4: 66, 5: 76 });
    assert.strictEqual(C.scoutSpeedMultiplier, 1.35);
    assert.strictEqual(C.heavySpeedMultiplier, 0.78);
    assert.strictEqual(C.bulletSpeedPx, 420);
    assert.strictEqual(C.fireCooldownSec, 0.22);
    assert.strictEqual(C.turboCooldownSec, 0.12);
    assert.strictEqual(C.enemyPelletSpeedPx, 190);
    assert.strictEqual(C.spawnTelegraphSec, 0.8);
    assert.strictEqual(C.doorLockSec, 0.25);
    assert.strictEqual(C.waveAdvanceDelayMs, 650);
    assert.strictEqual(C.coachStripMs, 2400);
    assert.strictEqual(C.totalStages, 4);
    assert.strictEqual(C.wavesPerStage, 2);
    assert.strictEqual(C.totalWaves, 8);

    const TILE = MathTanksLogic.TILE;
    assert.strictEqual(TILE.EMPTY, 0);
    assert.strictEqual(TILE.BRICK_DAMAGED, 1);
    assert.strictEqual(TILE.BRICK, 2);
    assert.strictEqual(TILE.WATER, 3);
    assert.strictEqual(TILE.BUSH, 4);
    assert.strictEqual(TILE.BASE, 5);
    assert.strictEqual(TILE.STEEL, 9);

    assert.ok(Array.isArray(MathTanksLogic.ARMORY_DOOR_COLS) && MathTanksLogic.ARMORY_DOOR_COLS.length === 4, 'Must define 4 top-wall Armory Blast Door columns');
    assert.ok(Array.isArray(MathTanksLogic.WAVE_ROSTERS) && MathTanksLogic.WAVE_ROSTERS.length === 8, 'Must define 8 wave rosters (4 stages x 2 waves)');

    assert.strictEqual(MathTanksLogic.STAGES.length, 4);
    const expectedNames = ['Brick Courtyard', 'Twin Canals', 'Steel Bastion', 'Star Fortress'];
    MathTanksLogic.STAGES.forEach((stage, idx) => {
        assert.strictEqual(stage.name, expectedNames[idx]);
        assert.strictEqual(stage.grid.length, 11);
        stage.grid.forEach((row, r) => {
            assert.strictEqual(row.length, 15, `Stage ${idx} row ${r} must have 15 cols`);
            for (let c = 0; c < 7; c++) {
                assert.strictEqual(row[c], row[14 - c], `Stage ${idx} row ${r} col ${c} must be symmetrical`);
            }
        });
        // All 4 Armory Blast Door bays on row 0 must have a clear approach tile on row 1
        MathTanksLogic.ARMORY_DOOR_COLS.forEach((col) => {
            assert.strictEqual(stage.grid[0][col], TILE.EMPTY, `Stage ${idx} door col ${col} row 0 must be EMPTY`);
            assert.strictEqual(stage.grid[1][col], TILE.EMPTY, `Stage ${idx} door col ${col} row 1 must be EMPTY`);
        });
        // Star Base at (7, 10) wrapped in 5-tile U-shaped brick fortress
        assert.strictEqual(stage.grid[10][7], TILE.BASE);
        assert.strictEqual(stage.grid[10][6], TILE.BRICK);
        assert.strictEqual(stage.grid[9][6], TILE.BRICK);
        assert.strictEqual(stage.grid[9][7], TILE.BRICK);
        assert.strictEqual(stage.grid[9][8], TILE.BRICK);
        assert.strictEqual(stage.grid[10][8], TILE.BRICK);
    });
});

test('Player movement, tile blocking (BRICK/WATER/STEEL/BUSH), and 14px auto-corner-snap', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE, ARENA_CONSTANTS: C } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade' });

    // Player starts at col 5, row 10 (center 264, 504)
    assert.strictEqual(game.player.x, 5 * 48 + 24);
    assert.strictEqual(game.player.y, 10 * 48 + 24);

    // Move left along open bottom lane for 0.2s (two 0.1s steps) -> 170 * 0.2 = 34px
    const startX = game.player.x;
    MathTanksLogic.step(game, 0.1, { left: true });
    MathTanksLogic.step(game, 0.1, { left: true });
    assert.strictEqual(game.player.dir, 'left');
    assert.ok(Math.abs(game.player.x - (startX - 34)) < 0.01);

    // Moving right into brick at (6, 10) is blocked
    game.player.x = 5 * 48 + 24;
    game.player.y = 10 * 48 + 24;
    for (let i = 0; i < 20; i++) {
        MathTanksLogic.step(game, 0.05, { right: true });
    }
    assert.ok(game.player.x <= 6 * 48 - C.tankHitboxPx / 2 + 0.01, 'Brick must block player');

    // WATER blocks tanks, BUSH allows pass-through
    game.grid[8][5] = TILE.WATER;
    game.grid[9][5] = TILE.BUSH;
    game.player.x = 5 * 48 + 24;
    game.player.y = 10 * 48 + 24;
    for (let i = 0; i < 20; i++) {
        MathTanksLogic.step(game, 0.05, { up: true });
    }
    // Passed through BUSH at row 9, stopped before WATER at row 8
    assert.ok(game.player.y >= 9 * 48 + C.tankHitboxPx / 2 - 0.01, 'Water must block tank after passing bush');
    assert.ok(game.player.y < 10 * 48, 'Bush must allow tank pass-through');

    // 14px auto-corner-snap: tank slightly offset (10px) from open lane col 5 while moving up past brick at (6, 9)
    game.grid[8][5] = TILE.EMPTY;
    game.grid[9][5] = TILE.EMPTY;
    game.grid[9][6] = TILE.BRICK;
    const laneCenterX = 5 * 48 + 24; // 264
    game.player.x = laneCenterX + 10; // 10px <= 14px cornerSnapPx
    game.player.y = 10 * 48 + 24;
    for (let i = 0; i < 10; i++) {
        MathTanksLogic.step(game, 0.02, { up: true });
    }
    assert.ok(game.player.x < laneCenterX + 10, 'Corner-snap should nudge tank toward open lane');
    assert.ok(game.player.y < 10 * 48 + 24, 'Corner-snap should allow tank to advance past corner');
});

test('Ballistics: 420 px/s bullet, 0.22s cooldown, 2-hit brick, steel indestructible, water pass-through, pellet cancel', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade' });

    // Clear column 5 up to row 2, place BRICK at (5, 4), WATER at (5, 6), STEEL at (5, 2)
    for (let r = 0; r <= 10; r++) game.grid[r][5] = TILE.EMPTY;
    game.grid[6][5] = TILE.WATER;
    game.grid[4][5] = TILE.BRICK;
    game.grid[2][5] = TILE.STEEL;

    game.player.x = 5 * 48 + 24;
    game.player.y = 8 * 48 + 24;
    game.player.dir = 'up';

    // Fire 1st bullet
    const ev1 = MathTanksLogic.step(game, 0.016, { fire: true });
    assert.ok(ev1.some((e) => e.type === 'tank_fire'), 'Should emit tank_fire');
    assert.strictEqual(game.bullets.length, 1);

    // Immediate 2nd fire within 0.22s cooldown & max 1 bullet is ignored
    MathTanksLogic.step(game, 0.05, { fire: true });
    assert.strictEqual(game.bullets.length, 1);

    // Advance until bullet passes WATER (row 6) and hits BRICK (row 4) -> becomes BRICK_DAMAGED (1)
    let sawBrick = false;
    for (let i = 0; i < 30; i++) {
        const ev = MathTanksLogic.step(game, 0.02, {});
        if (ev.some((e) => e.type === 'tank_brick')) sawBrick = true;
    }
    assert.ok(sawBrick, 'Bullet should pass over WATER and hit BRICK');
    assert.strictEqual(game.grid[6][5], TILE.WATER);
    assert.strictEqual(game.grid[4][5], TILE.BRICK_DAMAGED);
    assert.strictEqual(game.bullets.length, 0);

    // Fire 2nd bullet -> destroys BRICK_DAMAGED (1 -> 0)
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 30; i++) {
        MathTanksLogic.step(game, 0.02, {});
    }
    assert.strictEqual(game.grid[4][5], TILE.EMPTY);

    // Fire 3rd bullet -> hits STEEL at (5, 2), remains STEEL
    let sawSteel = false;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 40; i++) {
        const ev = MathTanksLogic.step(game, 0.02, {});
        if (ev.some((e) => e.type === 'tank_steel')) sawSteel = true;
    }
    assert.ok(sawSteel, 'Bullet should emit tank_steel on STEEL');
    assert.strictEqual(game.grid[2][5], TILE.STEEL);

    // Player bullet cancels enemy pellet
    game.pellets.push({ x: 5 * 48 + 24, y: 6 * 48 + 24, dir: 'down', speed: 190 });
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 20; i++) {
        MathTanksLogic.step(game, 0.02, {});
    }
    assert.strictEqual(game.pellets.length, 0, 'Player bullet should cancel enemy pellet');
    assert.strictEqual(game.bullets.length, 0, 'Player bullet should be consumed on pellet cancel');
});

test('Loop B Pure Combat: 3 enemy types (Standard 1-hit, Scout 1.35x, Heavy 2-hit 0.78x) and combat -> armory_doors transition', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE, ARENA_CONSTANTS: C } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade', stageIndex: 2 });
    game.waveIndex = 4; // Stage 3 Wave 5: 3 Standard + 1 Scout + 1 Heavy

    const wave = {
        key: 'mt:4:g4_factors:1',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'sweep',
        prompt: 'SHOOT: FACTORS OF 24',
        targetsNeeded: 2,
        tanks: [
            { label: '6', glyph: null, correct: true, explain: '6 divides 24.' },
            { label: '5', glyph: null, correct: false, explain: '5 does not divide 24.' },
            { label: '8', glyph: null, correct: true, explain: '8 divides 24.' },
            { label: '9', glyph: null, correct: false, explain: '9 does not divide 24.' }
        ],
        reconstructMeta: { grade: 4, generator: 'g4_factors', seed: 1 }
    };

    MathTanksLogic.loadWave(game, wave, { stageIndex: 2 });
    assert.strictEqual(game.phase, 'combat');
    assert.strictEqual(game.enemies.length, 5, 'Wave 5 must spawn 5 enemies (3 Standard, 1 Scout, 1 Heavy)');
    assert.strictEqual(game.armoryDoors.length, 0, 'Armory doors remain closed during combat');
    assert.ok(Math.abs(game.timers.spawnTelegraph - 0.8) < 0.001);

    const standards = game.enemies.filter((e) => e.type === 'standard');
    const scouts = game.enemies.filter((e) => e.type === 'scout');
    const heavies = game.enemies.filter((e) => e.type === 'heavy');
    assert.strictEqual(standards.length, 3);
    assert.strictEqual(scouts.length, 1);
    assert.strictEqual(heavies.length, 1);

    const baseSpeed = C.enemySpeedByGrade[4];
    assert.strictEqual(standards[0].hp, 1);
    assert.ok(Math.abs(standards[0].speed - baseSpeed) < 0.01);
    assert.strictEqual(scouts[0].hp, 1);
    assert.ok(Math.abs(scouts[0].speed - baseSpeed * C.scoutSpeedMultiplier) < 0.01);
    assert.strictEqual(heavies[0].hp, 2);
    assert.ok(Math.abs(heavies[0].speed - baseSpeed * C.heavySpeedMultiplier) < 0.01);

    // Enemies carry no answer text
    assert.ok(game.enemies.every((e) => !e.label && !e.glyph), 'Combat enemies must be 100% text-free');

    // During 0.8s telegraph, bullets cannot damage enemies
    for (let r = 0; r <= 4; r++) for (let c = 0; c < 15; c++) game.grid[r][c] = TILE.EMPTY;
    const target0 = standards[0];
    target0.x = 5 * 48 + 24;
    target0.y = 2 * 48 + 24;
    game.player.x = target0.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 12; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(target0.alive, true, 'Enemy should not be shootable during 0.8s telegraph');

    // Finish telegraph
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.08, {});
    assert.strictEqual(game.timers.spawnTelegraph, 0);

    // Heavy tank requires 2 hits (1st hit damages armor, 2nd hit destroys)
    const heavy = heavies[0];
    heavy.x = 7 * 48 + 24;
    heavy.y = 2 * 48 + 24;
    heavy.dir = 'down';
    heavy.moveTimer = 5;
    game.player.x = heavy.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;

    let sawArmorHit = false;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) {
        const ev = MathTanksLogic.step(game, 0.02, {});
        if (ev.some((e) => e.type === 'tank_armor_hit')) sawArmorHit = true;
    }
    assert.ok(sawArmorHit, '1st hit on Heavy Tank must emit tank_armor_hit');
    assert.strictEqual(heavy.alive, true, 'Heavy Tank survives 1st hit');
    assert.strictEqual(heavy.hp, 1);

    // 2nd hit destroys Heavy Tank
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(heavy.alive, false, '2nd hit destroys Heavy Tank');

    // Add an active enemy pellet, then destroy remaining 4 enemies -> opens armory_doors and clears pellets
    game.pellets.push({ x: 3 * 48 + 24, y: 6 * 48 + 24, dir: 'down', speed: 190 });
    const remaining = game.enemies.filter((e) => e.alive);
    let sawDoorOpen = false;
    remaining.forEach((en) => {
        en.x = 5 * 48 + 24;
        en.y = 2 * 48 + 24;
        en.dir = 'down';
        en.moveTimer = 5;
        game.player.x = en.x;
        game.player.y = 4 * 48 + 24;
        game.player.dir = 'up';
        game.bullets = [];
        game.player.fireCooldown = 0;
        MathTanksLogic.step(game, 0.016, { fire: true });
        for (let i = 0; i < 15; i++) {
            const ev = MathTanksLogic.step(game, 0.02, {});
            if (ev.some((e) => e.type === 'armory_doors_open')) sawDoorOpen = true;
        }
    });

    assert.ok(sawDoorOpen, 'Destroying all combat tanks must open Armory Blast Doors');
    assert.strictEqual(game.phase, 'armory_doors');
    assert.strictEqual(game.pellets.length, 0, 'Enemy pellets must clear when entering armory_doors');
    assert.strictEqual(game.armoryDoors.length, 4, 'Must open 4 Armory Blast Doors along row 0');
    assert.strictEqual(game.stats.attempts, 0, 'Pure combat kills do not count as math attempts');
});

test('Armory Blast Doors: 0.25s lock-in, zero bullet false misses, hunt/sweep flow, 1st/2nd wrong-door penalties', () => {
    const MathTanksLogic = require(logicPath);
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade', rng: () => 0 });

    const sweepWave = {
        key: 'mt:4:g4_factors:1',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'sweep',
        prompt: 'SHOOT: FACTORS OF 24',
        targetsNeeded: 2,
        tanks: [
            { label: '6', glyph: null, correct: true, explain: '6 divides 24.' },
            { label: '5', glyph: null, correct: false, explain: '5 does not divide 24.' },
            { label: '8', glyph: null, correct: true, explain: '8 divides 24.' },
            { label: '9', glyph: null, correct: false, explain: '9 does not divide 24.' }
        ],
        reconstructMeta: { grade: 4, generator: 'g4_factors', seed: 1 }
    };

    MathTanksLogic.loadWave(game, sweepWave, { skipCombat: true });
    assert.strictEqual(game.phase, 'armory_doors');
    assert.strictEqual(game.armoryDoors.length, 4);
    assert.strictEqual(game.waveState.targetsLeft, 2);

    // Shooting at a wrong door MUST NOT trigger a miss (zero stray-bullet false misses)
    const wrongDoor1 = game.armoryDoors[1];
    game.player.x = wrongDoor1.x;
    game.player.y = 2 * 48 + 24;
    game.player.dir = 'up';
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 20; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(wrongDoor1.state, 'open', 'Stray bullets must never trigger Armory Blast Doors');
    assert.strictEqual(game.stats.attempts, 0);
    assert.strictEqual(game.stats.missedItems.length, 0);

    // Partial drive-in (< 0.25s) and backing out resets lockProgress
    game.player.x = wrongDoor1.x;
    game.player.y = wrongDoor1.y;
    MathTanksLogic.step(game, 0.1, {});
    assert.ok(wrongDoor1.lockProgress > 0 && wrongDoor1.lockProgress < 1);
    game.player.y = 3 * 48 + 24;
    MathTanksLogic.step(game, 0.05, {});
    assert.strictEqual(wrongDoor1.lockProgress, 0, 'Leaving door before 0.25s must reset lockProgress');

    // 1st wrong door lock-in (0.25s): shuttered, 0 Hearts, streak=0, Missed Item, Coach Strip 2.4s
    game.player.x = wrongDoor1.x;
    game.player.y = wrongDoor1.y;
    let sawWrong1 = false;
    for (let i = 0; i < 6; i++) {
        const ev = MathTanksLogic.step(game, 0.05, {});
        if (ev.some((e) => e.type === 'armory_door_wrong')) sawWrong1 = true;
    }
    assert.ok(sawWrong1, '1st wrong door must emit armory_door_wrong');
    assert.strictEqual(wrongDoor1.state, 'shuttered');
    assert.strictEqual(game.player.hearts, 3, '1st wrong door costs 0 Hearts');
    assert.strictEqual(game.stats.streak, 0);
    assert.strictEqual(game.stats.missedItems.length, 1);
    assert.ok(game.timers.coachStripMs > 2000, 'Coach Strip activates for 2.4s');

    // 2nd wrong door in same wave: costs -1 Player Heart + 1.5s invulnerability
    const wrongDoor2 = game.armoryDoors[3];
    game.player.x = wrongDoor2.x;
    game.player.y = wrongDoor2.y;
    for (let i = 0; i < 6; i++) MathTanksLogic.step(game, 0.05, {});
    assert.strictEqual(wrongDoor2.state, 'shuttered');
    assert.strictEqual(game.player.hearts, 2, '2nd wrong door in same wave costs 1 Heart');
    assert.ok(game.player.invulnTimer > 1.0, '2nd wrong door grants 1.5s invulnerability');

    // Sweep 1st correct door -> locks green (claimed), increments streak, wave stays in armory_doors
    const correct1 = game.armoryDoors[0];
    game.player.x = correct1.x;
    game.player.y = correct1.y;
    for (let i = 0; i < 6; i++) MathTanksLogic.step(game, 0.05, {});
    assert.strictEqual(correct1.state, 'claimed');
    assert.strictEqual(game.stats.streak, 1);
    assert.strictEqual(game.waveState.targetsLeft, 1);
    assert.strictEqual(game.phase, 'armory_doors');

    // Sweep 2nd correct door -> unlocks Armory reward and enters wave_transition (650ms)
    const correct2 = game.armoryDoors[2];
    game.player.x = correct2.x;
    game.player.y = correct2.y;
    let sawReward = false;
    for (let i = 0; i < 6; i++) {
        const ev = MathTanksLogic.step(game, 0.05, {});
        if (ev.some((e) => e.type === 'armory_reward')) sawReward = true;
    }
    assert.ok(sawReward, 'Completing sweep doors must emit armory_reward');
    assert.strictEqual(correct2.state, 'claimed');
    assert.strictEqual(game.waveState.targetsLeft, 0);
    assert.strictEqual(game.phase, 'wave_transition');
    assert.strictEqual(game.status, 'wave_clear');

    // After 650ms -> emits ready_next_wave
    let sawReadyNext = false;
    for (let i = 0; i < 10; i++) {
        const ev = MathTanksLogic.step(game, 0.08, {});
        if (ev.some((e) => e.type === 'ready_next_wave')) sawReadyNext = true;
    }
    assert.ok(sawReadyNext, 'Should emit ready_next_wave after 650ms waveAdvanceDelayMs');
});

test('Stage 4 Wave 8 2-Phase Commander Tank Boss, Mid-Boss Armory Gate, Overcharge & 3-Streak Crates', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE, ARENA_CONSTANTS: C } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 5, mode: 'arcade', stageIndex: 3, rng: () => 0 });

    const bossWave = {
        key: 'mt:5:g5_expressions:1',
        grade: 5,
        topic: 'number',
        standard: '5.OA.2',
        skillId: 'math_order_of_ops',
        waveType: 'hunt',
        prompt: 'DOUBLE 6, THEN + 3',
        targetsNeeded: 1,
        tanks: [
            { label: '15', glyph: null, correct: true, explain: '2 × 6 + 3 = 15.' },
            { label: '18', glyph: null, correct: false, explain: 'Not 18.' },
            { label: '12', glyph: null, correct: false, explain: 'Not 12.' },
            { label: '9', glyph: null, correct: false, explain: 'Not 9.' }
        ]
    };

    game.waveIndex = 7; // Stage 4 Wave 8 (final wave)
    game.baseShields = 2; // Verify Mid-Boss Armory restores +1 Base Shield
    game.stats.streak = 2; // Clearing Mid-Boss door triggers 3-streak crate
    MathTanksLogic.loadWave(game, bossWave, { stageIndex: 3, isBossWave: true });

    assert.strictEqual(game.phase, 'boss_phase_1');
    assert.strictEqual(game.waveState.isBossWave, true);
    assert.strictEqual(game.waveState.bossPhase, 1);
    assert.strictEqual(game.waveState.bossHp, 2);
    assert.strictEqual(game.enemies.length, 3, 'Boss Phase 1 spawns Commander Tank + 2 Scouts');
    assert.strictEqual(game.enemies.filter((e) => e.isBoss).length, 1);
    assert.strictEqual(game.enemies.filter((e) => e.type === 'scout').length, 2);

    // Finish telegraph & clear path
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.09, {});
    for (let r = 1; r <= 4; r++) for (let c = 0; c < 15; c++) game.grid[r][c] = TILE.EMPTY;

    // Destroy Phase 1 Commander Tank (2 hits) + 2 Scouts -> opens Mid-Boss Armory Gate
    const boss1 = game.enemies.find((e) => e.isBoss);
    boss1.x = 7 * 48 + 24;
    boss1.y = 2 * 48 + 24;
    boss1.dir = 'down';
    boss1.moveTimer = 5;
    game.player.x = boss1.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';

    // Hit 1 cracks armor
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(boss1.hp, 1);
    assert.strictEqual(boss1.alive, true);

    // Hit 2 defeats Phase 1 Commander Tank
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(boss1.alive, false);
    assert.strictEqual(game.phase, 'boss_phase_1', 'Must also clear 2 Scout escorts before Mid-Boss Armory Gate opens');

    // Destroy 2 Scout escorts -> Mid-Boss Armory Doors open
    let sawMidBossDoors = false;
    game.enemies.filter((e) => e.alive).forEach((sc) => {
        sc.x = 5 * 48 + 24;
        sc.y = 2 * 48 + 24;
        sc.dir = 'down';
        sc.moveTimer = 5;
        game.player.x = sc.x;
        game.player.y = 4 * 48 + 24;
        game.player.dir = 'up';
        game.bullets = [];
        game.player.fireCooldown = 0;
        MathTanksLogic.step(game, 0.016, { fire: true });
        for (let i = 0; i < 15; i++) {
            const ev = MathTanksLogic.step(game, 0.02, {});
            if (ev.some((e) => e.type === 'armory_doors_open' && e.isMidBoss)) sawMidBossDoors = true;
        }
    });
    assert.ok(sawMidBossDoors, 'Clearing Boss Phase 1 + escorts must open Mid-Boss Armory Doors');
    assert.strictEqual(game.phase, 'armory_doors');
    assert.strictEqual(game.waveState.bossRetreated, true);
    assert.strictEqual(game.pellets.length, 0);

    // Drive into correct Armory Door -> Armor-Piercing Overcharge + Base Steel + +1 Base Shield + 3-streak Crate + Boss Phase 2
    const correctDoor = game.armoryDoors.find((d) => d.correct);
    game.player.x = correctDoor.x;
    game.player.y = correctDoor.y;
    let sawPhase2 = false;
    for (let i = 0; i < 6; i++) {
        const ev = MathTanksLogic.step(game, 0.05, {});
        if (ev.some((e) => e.type === 'boss_phase_2')) sawPhase2 = true;
    }
    assert.ok(sawPhase2, 'Clearing Mid-Boss Armory Door must launch Boss Phase 2');
    assert.strictEqual(game.phase, 'boss_phase_2');
    assert.strictEqual(game.activePowerUp, 'overcharge', 'Must grant Armor-Piercing Overcharge');
    assert.strictEqual(game.baseSteelActive, true, 'Must grant Base Steel');
    assert.strictEqual(game.grid[9][7], TILE.STEEL);
    assert.strictEqual(game.baseShields, 3, 'Must restore +1 Base Shield if < 3');
    assert.ok(game.crate !== null, '3-answer streak must spawn Power-Up Crate');
    assert.ok(Math.abs(game.crate.timer - 10) < 0.5);
    assert.strictEqual(game.enemies.length, 3, 'Boss Phase 2 spawns Enraged Commander Tank + 2 Standards');
    assert.strictEqual(game.enemies.filter((e) => e.isBoss && e.enraged).length, 1);
    assert.strictEqual(game.enemies.filter((e) => e.type === 'standard').length, 2);

    // Verify Armor-Piercing Overcharge fires 2 parallel faster bullets with 0.12s cooldown
    game.player.x = 7 * 48 + 24;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    assert.strictEqual(game.bullets.length, 2, 'Overcharge must fire 2 parallel bullets');
    assert.ok(game.bullets[0].speed > C.bulletSpeedPx, 'Overcharge bullets must be faster (Turbo Bolt)');
    assert.ok(Math.abs(game.player.fireCooldown - C.turboCooldownSec) < 0.02, 'Overcharge uses 0.12s turbo cooldown');

    // Finish Phase 2 telegraph and destroy Enraged Commander Tank (2 hits) -> Victory + bossDefeated
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.09, {});
    const boss2 = game.enemies.find((e) => e.isBoss);
    boss2.x = 7 * 48 + 24;
    boss2.y = 2 * 48 + 24;
    boss2.dir = 'down';
    boss2.moveTimer = 5;
    game.player.x = boss2.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;
    // With Overcharge dual bullets, 1 volley of 2 parallel bullets deals 2 hits!
    let bossDefeatedEv = null;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) {
        const evs = MathTanksLogic.step(game, 0.02, {});
        const found = evs.find((e) => e.type === 'boss_defeated');
        if (found) bossDefeatedEv = found;
    }
    assert.strictEqual(boss2.alive, false, 'Enraged Commander Tank destroyed');
    assert.ok(bossDefeatedEv && Number.isFinite(bossDefeatedEv.x) && Number.isFinite(bossDefeatedEv.y), 'boss_defeated event must include numeric x/y coordinates');
    assert.strictEqual(bossDefeatedEv.x, boss2.x);
    assert.strictEqual(bossDefeatedEv.y, boss2.y);
    assert.strictEqual(game.stats.bossDefeated, true);
    assert.strictEqual(game.phase, 'wave_transition');
    assert.strictEqual(game.status, 'wave_clear');

    // Advance 650ms -> victory
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.08, {});
    assert.strictEqual(game.status, 'victory');
});

test('Relaxed Patrol, Direct Door-Only Practice Drill, Defeat on 0 Base Shields, and PLAT-7 scoring invariants', () => {
    const MathTanksLogic = require(logicPath);
    const { ARENA_CONSTANTS: C } = MathTanksLogic;

    // Relaxed Patrol: 25% slower enemies, 0 pellets in Stage 2+, 0 wrong-door Heart loss
    const relaxed = MathTanksLogic.createGame({ grade: 4, mode: 'relaxed', stageIndex: 1 });
    const wave = {
        key: 'mt:4:g4_primes:1',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'hunt',
        prompt: 'SHOOT: PRIME',
        targetsNeeded: 1,
        tanks: [
            { label: '7', correct: true, explain: '7 is prime.' },
            { label: '4', correct: false, explain: '4 is composite.' },
            { label: '6', correct: false, explain: '6 is composite.' },
            { label: '9', correct: false, explain: '9 is composite.' }
        ]
    };
    MathTanksLogic.loadWave(relaxed, wave, { stageIndex: 1 });
    const stdEnemy = relaxed.enemies.find((e) => e.type === 'standard');
    assert.strictEqual(stdEnemy.speed, C.enemySpeedByGrade[4] * 0.75);

    // Finish telegraph & run 3s: zero enemy pellets in Relaxed Patrol
    for (let i = 0; i < 40; i++) MathTanksLogic.step(relaxed, 0.1, {});
    assert.strictEqual(relaxed.pellets.length, 0, 'Relaxed Patrol must not fire enemy pellets');

    // 2 wrong Armory Doors in Relaxed Patrol cost 0 Hearts
    MathTanksLogic.loadWave(relaxed, wave, { skipCombat: true });
    for (let wIdx = 1; wIdx <= 2; wIdx++) {
        const wd = relaxed.armoryDoors[wIdx];
        relaxed.player.x = wd.x;
        relaxed.player.y = wd.y;
        for (let i = 0; i < 6; i++) MathTanksLogic.step(relaxed, 0.05, {});
    }
    assert.strictEqual(relaxed.player.hearts, 3, 'Relaxed Patrol never costs Hearts on wrong doors');

    // Direct Door-Only Practice Drill: skips combat, opens 4 doors immediately, no Armory reward
    const drill = MathTanksLogic.createGame({ grade: 4, mode: 'arcade' });
    MathTanksLogic.loadWave(drill, wave, { practiceDrill: true });
    assert.strictEqual(drill.phase, 'armory_doors');
    assert.strictEqual(drill.enemies.length, 0);
    assert.strictEqual(drill.armoryDoors.length, 4);
    assert.strictEqual(drill.timers.spawnTelegraph, 0);
    const drillCorrect = drill.armoryDoors.find((d) => d.correct);
    drill.player.x = drillCorrect.x;
    drill.player.y = drillCorrect.y;
    let drillSawReward = false;
    for (let i = 0; i < 6; i++) {
        const ev = MathTanksLogic.step(drill, 0.05, {});
        if (ev.some((e) => e.type === 'armory_reward')) drillSawReward = true;
    }
    assert.strictEqual(drillSawReward, false, 'Practice Drill must not emit armory_reward');
    assert.strictEqual(drill.phase, 'wave_transition');

    // PLAT-7 Victory scoring invariants
    relaxed.status = 'victory';
    relaxed.stats.attempts = 8;
    relaxed.stats.correctShots = 8;
    const winSummary = MathTanksLogic.getRunSummary(relaxed);
    assert.strictEqual(winSummary.completed, true);
    assert.strictEqual(winSummary.stars, 3);
    assert.strictEqual(winSummary.coins, 60);
    assert.strictEqual(winSummary.sharpShooter, true);

    // Attempts < 4 yields 0 Stars even if status is victory
    relaxed.stats.attempts = 3;
    relaxed.stats.correctShots = 3;
    assert.strictEqual(MathTanksLogic.getRunSummary(relaxed).stars, 0);

    // Defeat on 0 Base Shields -> completed: false, 0 Stars
    const arcade = MathTanksLogic.createGame({ grade: 4, mode: 'arcade', stageIndex: 1 });
    arcade.baseShields = 1;
    arcade.pellets.push({ x: 7 * 48 + 24, y: 10 * 48 + 10, dir: 'down', speed: 190 });
    MathTanksLogic.step(arcade, 0.05, {});
    assert.strictEqual(arcade.baseShields, 0);
    assert.strictEqual(arcade.status, 'defeat');
    const lossSummary = MathTanksLogic.getRunSummary(arcade);
    assert.strictEqual(lossSummary.completed, false);
    assert.strictEqual(lossSummary.stars, 0);
    assert.strictEqual(lossSummary.coins, 0);
});

test('Armory Rewards (Base Steel + 1-Wave Power-Ups: Dual Shot, Turbo, Shield, Freeze) & Crate Power-Ups', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE } = MathTanksLogic;

    // 1. Armory reward grants Base Steel + 1-wave Dual Shot (rng=0 -> 'dual_shot')
    const g = MathTanksLogic.createGame({ grade: 4, mode: 'arcade', rng: () => 0 });
    g.baseShields = 2;
    const huntWave = {
        key: 'mt:4:hunt:1',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'hunt',
        prompt: 'SOLVE: 6 × 4 = ?',
        targetsNeeded: 1,
        tanks: [
            { label: '24', correct: true, explain: '6 × 4 = 24.' },
            { label: '20', correct: false, explain: 'No.' },
            { label: '28', correct: false, explain: 'No.' },
            { label: '18', correct: false, explain: 'No.' }
        ]
    };
    MathTanksLogic.loadWave(g, huntWave, { skipCombat: true });
    const d0 = g.armoryDoors[0];
    g.player.x = d0.x;
    g.player.y = d0.y;
    for (let i = 0; i < 6; i++) MathTanksLogic.step(g, 0.05, {});
    assert.strictEqual(g.baseShields, 3, 'Armory reward restores +1 Base Shield');
    assert.strictEqual(g.pendingBaseSteel, true);
    assert.strictEqual(g.pendingPowerUp, 'dual_shot');

    // Load next wave -> Base Steel active + Dual Shot fires 2 parallel bullets
    g.waveIndex = 1;
    MathTanksLogic.loadWave(g, huntWave);
    assert.strictEqual(g.baseSteelActive, true);
    assert.strictEqual(g.grid[9][7], TILE.STEEL);
    assert.strictEqual(g.activePowerUp, 'dual_shot');
    g.player.x = 7 * 48 + 24;
    g.player.y = 8 * 48 + 24;
    g.player.dir = 'up';
    MathTanksLogic.step(g, 0.016, { fire: true });
    assert.strictEqual(g.bullets.length, 2, 'Dual Shot 1-wave Power-Up fires 2 parallel bullets');

    // Verify wave-start Freeze Clock (6s after telegraph) & Star Shield 1-wave Power-Ups
    g.pendingPowerUp = 'freeze';
    MathTanksLogic.loadWave(g, huntWave);
    assert.strictEqual(g.activePowerUp, 'freeze');
    assert.strictEqual(g.timers.freeze, 6);
    // Telegraph does not consume wave-start Freeze Clock
    for (let i = 0; i < 8; i++) MathTanksLogic.step(g, 0.1, {});
    assert.ok(g.timers.spawnTelegraph < 0.001);
    assert.strictEqual(g.timers.freeze, 6, 'Wave-start Freeze Clock preserves full 6s during spawn telegraph');

    g.player.hearts = 2;
    g.pendingPowerUp = 'shield';
    MathTanksLogic.loadWave(g, huntWave);
    assert.strictEqual(g.player.hearts, 3, 'Star Shield 1-wave Power-Up restores +1 Heart if < 3');

    // 2. Crate Power-Ups: Star Shield, Base Fortress (12s steel + revert), Turbo Bolt, Freeze Clock
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade' });

    // Star Shield: +1 Heart when < 3, 7s invuln when === 3
    game.player.hearts = 2;
    game.crate = { x: game.player.x, y: game.player.y, type: 'shield', timer: 10 };
    MathTanksLogic.step(game, 0.016, {});
    assert.strictEqual(game.player.hearts, 3);

    game.crate = { x: game.player.x, y: game.player.y, type: 'shield', timer: 10 };
    MathTanksLogic.step(game, 0.016, {});
    assert.ok(game.player.invulnTimer > 6.5);

    // Base Fortress: upgrades 5 fortress tiles to STEEL, restores +1 Base Shield, reverts to BRICK after 12s
    game.baseShields = 2;
    game.crate = { x: game.player.x, y: game.player.y, type: 'fortress', timer: 10 };
    MathTanksLogic.step(game, 0.016, {});
    assert.strictEqual(game.baseShields, 3);
    assert.strictEqual(game.grid[9][7], TILE.STEEL);
    assert.strictEqual(game.grid[10][6], TILE.STEEL);
    for (let i = 0; i < 130; i++) MathTanksLogic.step(game, 0.1, {});
    assert.strictEqual(game.timers.fortress, 0);
    assert.strictEqual(game.grid[9][7], TILE.BRICK);
    assert.strictEqual(game.grid[10][6], TILE.BRICK);

    // Turbo Bolt: allows 2 simultaneous bullets in flight
    game.crate = { x: game.player.x, y: game.player.y, type: 'turbo', timer: 10 };
    MathTanksLogic.step(game, 0.016, {});
    assert.ok(game.timers.turbo > 9.5);
    MathTanksLogic.step(game, 0.016, { fire: true });
    MathTanksLogic.step(game, 0.1, {});
    MathTanksLogic.step(game, 0.05, { fire: true });
    assert.strictEqual(game.bullets.length, 2, 'Turbo Bolt should allow 2 simultaneous bullets');
});

test('UI & Audio contract: index.html, style.css, and game.js glyph/shell/teardown integration', () => {
    const fs = require('fs');
    const vm = require('vm');
    const rootDir = path.join(__dirname, '..');
    const htmlPath = path.join(rootDir, 'games', 'math-tanks', 'index.html');
    const cssPath = path.join(rootDir, 'games', 'math-tanks', 'style.css');
    const jsPath = path.join(rootDir, 'games', 'math-tanks', 'game.js');

    assert.ok(fs.existsSync(htmlPath), 'games/math-tanks/index.html must exist');
    assert.ok(fs.existsSync(cssPath), 'games/math-tanks/style.css must exist');
    assert.ok(fs.existsSync(jsPath), 'games/math-tanks/game.js must exist');

    const html = fs.readFileSync(htmlPath, 'utf8');
    assert.ok(/width=["']720["'][^>]*height=["']528["']/.test(html), 'Canvas must be 720x528');
    assert.ok(/id=["']auto-read-toggle["']/.test(html), 'Must include Auto-Read toggle');
    assert.ok(/id=["']fast-track-hud-badge["']/.test(html), 'Must include #fast-track-hud-badge');
    assert.ok(/id=["']speak-btn["']/.test(html), 'Must include on-demand speak button');
    assert.ok(/id=["']coach-strip["']/.test(html), 'Must include inline Coach Strip');
    assert.ok(/value=["']arcade["']/.test(html) && /value=["']relaxed["']/.test(html), 'Must include Arcade Mission & Relaxed Patrol modes');
    assert.ok(/value=["']mixed["']/.test(html) && /value=["']number["']/.test(html) && /value=["']geometry["']/.test(html), 'Must include Mixed/Number/Geometry topics');
    assert.ok(/id=["']practice-drill-btn["']/.test(html), 'Must include Practice Drill button hook');

    const jsCode = fs.readFileSync(jsPath, 'utf8');
    const cssCode = fs.readFileSync(cssPath, 'utf8');
    assert.ok(/bgm-castle\.mp3/.test(jsCode), 'Must configure bgm-castle.mp3');
    assert.ok(/bgm-boss\.mp3/.test(jsCode), 'Must configure bgm-boss.mp3');
    assert.ok(/bpm:\s*136/.test(jsCode) && /drums:\s*true/.test(jsCode), 'Must configure ChiptuneSequencer fallback with bpm: 136, drums: true');
    assert.ok(/modalMode:\s*['"]hidden['"]/.test(jsCode), 'Must configure ArcadeShell.create with modalMode: hidden');
    assert.ok(/\.arcade-modal:not\(\.hidden\)\s*\{[^}]*opacity:\s*1[^}]*pointer-events:\s*all/s.test(cssCode), 'Must reveal hidden-mode .arcade-modal when .hidden is absent');

    // Verify all 33 bank glyphs render cleanly via the game's vector glyph helper if exposed or via canvas ctx
    const bankCode = fs.readFileSync(path.join(rootDir, 'db', 'math-tanks-bank.js'), 'utf8');
    const glyphNames = [...new Set([...bankCode.matchAll(/glyph:\s*'([^']+)'/g)].map((m) => m[1]))];
    assert.strictEqual(glyphNames.length, 33, 'Expected 33 unique glyph names in MATH_TANKS_BANK');

    // Smoke-load game.js in a lightweight mocked browser environment to verify init + teardown
    const elements = new Map();
    const makeClassList = () => {
        const set = new Set();
        return {
            add: (...c) => c.forEach((x) => set.add(x)),
            remove: (...c) => c.forEach((x) => set.delete(x)),
            toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c))),
            contains: (c) => set.has(c)
        };
    };
    const drawOps = [];
    const mockCtx = {
        clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
        moveTo() { drawOps.push('moveTo'); }, lineTo() { drawOps.push('lineTo'); },
        arc() { drawOps.push('arc'); }, quadraticCurveTo() {}, bezierCurveTo() {},
        fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
        drawImage() {}, fillText() {}, strokeText() {}, roundRect() {}, setLineDash() {},
        measureText: () => ({ width: 20 })
    };
    const makeEl = (id) => ({
        id,
        value: id === 'grade-select' ? '4' : (id === 'topic-select' ? 'mixed' : (id === 'mode-select' ? 'arcade' : '')),
        checked: false,
        disabled: false,
        textContent: '',
        innerText: '',
        innerHTML: '',
        style: {},
        className: '',
        width: 720,
        height: 528,
        classList: makeClassList(),
        dataset: {},
        addEventListener() {},
        removeEventListener() {},
        appendChild() {},
        querySelectorAll: () => [],
        querySelector: () => null,
        getContext: () => mockCtx
    });

    let shellConfig = null;
    let rafCancelled = 0;
    let bgmStopped = 0;
    let speechStopped = 0;

    const sandbox = {
        window: null,
        document: {
            getElementById(id) {
                if (!elements.has(id)) elements.set(id, makeEl(id));
                return elements.get(id);
            },
            querySelector: () => makeEl('qs'),
            querySelectorAll: () => [],
            addEventListener() {},
            removeEventListener() {},
            createElement: (tag) => makeEl(tag)
        },
        Image: class { set src(v) {} },
        requestAnimationFrame: () => 42,
        cancelAnimationFrame: () => { rafCancelled++; },
        setTimeout, clearTimeout, setInterval, clearInterval,
        Math, Date, Object, Array, String, Number, Boolean, Set, Map, JSON,
        MathTanksLogic: require(logicPath),
        ArcadeDB: {},
        ArcadeAudio: {
            BaseSoundManager: class {
                constructor(tracks, def) {
                    this.tracks = tracks;
                    this.bgmController = {
                        setTrack() {}, start() {}, stop() { bgmStopped++; }, setDucking() {}
                    };
                    this.soundEnabled = true;
                    this.bgmEnabled = true;
                    this.voiceEnabled = false;
                }
                init() {}
                armAutoStart() {}
                playClick() {}
                playAction() {}
                playGameStart() {}
                playBossAlert() {}
                playVictory() {}
                playDefeat() {}
                playStreak() {}
                speak() {}
                stopSpeech() { speechStopped++; }
            },
            stopSpeech() { speechStopped++; }
        },
        ArcadeProfile: {
            getGradeParam: () => null,
            getPracticeParam: () => false,
            getProfile: () => ({ settings: { soundEnabled: true, bgmEnabled: true, weaknessFocus: false }, games: {} }),
            getSkillWeights: () => ({}),
            isFastTrackActive: () => false,
            recordSession: () => ({ starsEarned: 1 })
        },
        ArcadeShell: {
            create(cfg) {
                shellConfig = cfg;
                return {
                    getInitialGrade: () => '4',
                    getState: () => 'MENU',
                    start() {}, pause() {}, resume() {}, end() {}, returnToMenu() {},
                    setTimeout, clearTimer: clearTimeout,
                    requestAnimationFrame: () => 42,
                    renderFarmRewardBar() {},
                    updatePracticeBanner() {}
                };
            },
            updateFastTrackHud() {}
        }
    };
    sandbox.window = sandbox;
    vm.runInNewContext(bankCode, sandbox, { filename: 'db/math-tanks-bank.js' });
    vm.runInNewContext(jsCode, sandbox, { filename: 'games/math-tanks/game.js' });

    assert.ok(shellConfig && shellConfig.gameId === 'math_tanks', 'ArcadeShell.create must be called with gameId: math_tanks');
    assert.strictEqual(typeof sandbox.MathTanksRenderGlyph, 'function', 'Expose MathTanksRenderGlyph for deterministic glyph verification');
    glyphNames.forEach((g) => {
        const before = drawOps.length;
        sandbox.MathTanksRenderGlyph(mockCtx, g, 100, 100, 28);
        assert.ok(drawOps.length > before, `Glyph ${g} must issue vector draw operations`);
    });

    // Verify teardown on pause, restart, returnToMenu
    shellConfig.onStart('4');
    shellConfig.onPause();
    assert.ok(bgmStopped >= 1 && speechStopped >= 1, 'onPause must stop BGM and speech');
    shellConfig.onReturnToMenu();
    assert.ok(rafCancelled >= 1, 'onReturnToMenu must cancel animation frame');
});

test('Adaptive flows: Smart Review buildPacedQueue, Weakness Focus, Fast Track, and Practice Drill', () => {
    const fs = require('fs');
    const vm = require('vm');
    const rootDir = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'index.html'), 'utf8');
    const jsCode = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'game.js'), 'utf8');
    const bankCode = fs.readFileSync(path.join(rootDir, 'db', 'math-tanks-bank.js'), 'utf8');

    const elStore = {};
    const makeEl = (id) => {
        if (!elStore[id]) {
            elStore[id] = {
                id,
                value: id === 'grade-select' ? '4' : (id === 'topic-select' ? 'mixed' : 'arcade'),
                textContent: '',
                innerHTML: '',
                listeners: {},
                classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
                setAttribute() {},
                appendChild() {},
                addEventListener(ev, fn) { this.listeners[ev] = fn; },
                getContext() {
                    return {
                        save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, closePath() {},
                        moveTo() {}, lineTo() {}, arc() {}, bezierCurveTo() {}, rect() {}, roundRect() {},
                        fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, fillText() {}, drawImage() {}
                    };
                },
                width: 720,
                height: 528
            };
        }
        return elStore[id];
    };

    let pacedQueueCall = null;
    let fastTrackHudArg = null;
    let skillWeightsCalled = 0;
    let shellConfig = null;
    let clearedKeys = [];

    const sandbox = {
        console,
        Math,
        Date,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Set,
        Map,
        Image: function () { return { _ready: false }; },
        requestAnimationFrame: () => 1,
        cancelAnimationFrame: () => {},
        setTimeout,
        clearTimeout,
        document: {
            getElementById: (id) => makeEl(id),
            createElement: () => makeEl('dyn_' + Math.random()),
            addEventListener() {}
        },
        MathTanksLogic,
        ArcadeAudio: {
            BaseSoundManager: class {
                constructor(tracks) {
                    this.tracks = tracks;
                    this.bgmController = { setTrack() {}, start() {}, stop() {}, setDucking() {} };
                    this.soundEnabled = true;
                    this.bgmEnabled = true;
                    this.voiceEnabled = false;
                }
                init() {}
                armAutoStart() {}
                playClick() {}
                playAction() {}
                playGameStart() {}
                playBossAlert() {}
                playVictory() {}
                playDefeat() {}
                playStreak() {}
                speak() {}
                stopSpeech() {}
            },
            stopSpeech() {}
        },
        ArcadeProfile: {
            getGradeParam: () => '4',
            getPracticeParam: () => true,
            getProfile: () => ({ settings: { soundEnabled: true, bgmEnabled: true, weaknessFocus: true }, games: {} }),
            getMissedItems: () => [
                { key: 'mt:4:g4_factors:1042', item: 'SHOOT: FACTORS OF 24 — 6 / 8', meta: { grade: 4, generator: 'g4_factors', seed: 1042 } }
            ],
            clearMissedItem: (gameId, key) => { clearedKeys.push([gameId, key]); },
            getSkillWeights: () => { skillWeightsCalled++; return { math_multiplication: 3, math_geometry: 1 }; },
            isFastTrackActive: (skillId) => skillId === 'math_multiplication',
            recordSession: () => ({ starsEarned: 1 })
        },
        ArcadeShell: {
            create(cfg) {
                shellConfig = cfg;
                return {
                    getInitialGrade: () => '4',
                    getState: () => 'PLAYING',
                    start() {}, pause() {}, resume() {}, end() {}, returnToMenu() {},
                    setTimeout, clearTimer: clearTimeout,
                    requestAnimationFrame: () => 1,
                    renderFarmRewardBar() {},
                    updatePracticeBanner() {}
                };
            },
            buildPacedQueue(opts) {
                pacedQueueCall = opts;
                return (opts.missedItems || []).concat(opts.freshItems || []).slice(0, opts.count);
            },
            updateFastTrackHud(show) {
                fastTrackHudArg = show;
            }
        }
    };
    sandbox.window = sandbox;
    vm.runInNewContext(bankCode, sandbox, { filename: 'db/math-tanks-bank.js' });
    vm.runInNewContext(jsCode, sandbox, { filename: 'games/math-tanks/game.js' });

    assert.ok(html.includes('id="fast-track-hud-badge"'), 'index.html must include #fast-track-hud-badge');
    assert.ok(html.includes('id="practice-drill-btn"'), 'index.html must include #practice-drill-btn');

    shellConfig.onStart('4');
    assert.ok(skillWeightsCalled >= 1, 'Weakness Focus must call ArcadeProfile.getSkillWeights()');
    assert.ok(pacedQueueCall && pacedQueueCall.practiceMode === true, 'Smart Review must invoke ArcadeShell.buildPacedQueue with practiceMode: true');
    assert.strictEqual(pacedQueueCall.count, MathTanksLogic.ARENA_CONSTANTS.totalWaves, 'Smart Review must build full 8-wave Loop B queue');
    assert.ok(Array.isArray(pacedQueueCall.missedItems) && pacedQueueCall.missedItems.length === 1 && pacedQueueCall.missedItems[0].key === 'mt:4:g4_factors:1042', 'Smart Review must reconstruct missed wave via MATH_TANKS_BANK.reconstruct(meta)');
    assert.strictEqual(fastTrackHudArg, true, 'Fast Track active skill on current wave must show #fast-track-hud-badge');
});

test('FEN-140: Direct door-only Practice Drill, Relaxed Patrol wiring, and full teardown invariants', () => {
    const fs = require('fs');
    const vm = require('vm');
    const rootDir = path.join(__dirname, '..');
    const jsCode = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'game.js'), 'utf8');
    const bankCode = fs.readFileSync(path.join(rootDir, 'db', 'math-tanks-bank.js'), 'utf8');
    const realLogic = require(logicPath);

    function createGameHarness(opts) {
        const cfg = opts || {};
        const elStore = {};
        const docListeners = {};
        const makeClassList = () => {
            const set = new Set();
            return {
                add: (...c) => c.forEach((x) => set.add(x)),
                remove: (...c) => c.forEach((x) => set.delete(x)),
                toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c))),
                contains: (c) => set.has(c)
            };
        };
        const makeEl = (id) => {
            if (!elStore[id]) {
                elStore[id] = {
                    id,
                    value: id === 'grade-select' ? '4' : (id === 'topic-select' ? 'mixed' : (id === 'mode-select' ? (cfg.mode || 'arcade') : '')),
                    textContent: '',
                    innerHTML: '',
                    children: [],
                    listeners: {},
                    classList: makeClassList(),
                    setAttribute() {},
                    appendChild(child) { this.children.push(child); },
                    addEventListener(ev, fn) { this.listeners[ev] = fn; },
                    getContext() {
                        return {
                            save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, closePath() {},
                            moveTo() {}, lineTo() {}, arc() {}, bezierCurveTo() {}, rect() {}, roundRect() {},
                            fill() {}, stroke() {}, fillRect() {}, strokeRect() {}, fillText() {}, drawImage() {},
                            setLineDash() {}
                        };
                    },
                    width: 720,
                    height: 528
                };
            }
            return elStore[id];
        };

        const spy = {
            createGameCalls: [],
            loadWaveCalls: [],
            recordSessionCalls: [],
            clearMissedCalls: [],
            fastTrackUpdates: [],
            playGameStartCount: 0,
            sfxLog: [],
            rafCallbacks: [],
            rafCancelled: 0,
            clearedTimers: [],
            bgmStopped: 0,
            speechStopped: 0,
            togglePauseCalls: 0,
            shellState: 'MENU',
            shellConfig: null,
            activeGame: null
        };

        let nextTimerId = 100;
        const wrappedLogic = Object.assign({}, realLogic, {
            createGame(options) {
                spy.createGameCalls.push(options);
                const g = realLogic.createGame(options);
                spy.activeGame = g;
                return g;
            },
            loadWave(game, waveData, loadOpts) {
                spy.loadWaveCalls.push({ waveData, opts: loadOpts });
                return realLogic.loadWave(game, waveData, loadOpts);
            }
        });

        const sandbox = {
            console, Math, Date, Number, String, Boolean, Array, Object, Set, Map, JSON,
            Image: function () { return { _ready: false }; },
            requestAnimationFrame: (cb) => {
                spy.rafCallbacks.push(cb);
                return spy.rafCallbacks.length;
            },
            cancelAnimationFrame: () => { spy.rafCancelled++; },
            setTimeout, clearTimeout,
            document: {
                getElementById: (id) => makeEl(id),
                createElement: () => makeEl('dyn_' + Math.random()),
                addEventListener(ev, fn) { docListeners[ev] = fn; }
            },
            MathTanksLogic: wrappedLogic,
            ArcadeAudio: {
                BaseSoundManager: class {
                    constructor(tracks) {
                        this.tracks = tracks;
                        this.bgmController = { setTrack() {}, start() {}, stop() { spy.bgmStopped++; }, setDucking() {} };
                        this.soundEnabled = true;
                        this.bgmEnabled = true;
                        this.voiceEnabled = false;
                    }
                    init() {}
                    armAutoStart() {}
                    playClick() {}
                    playAction(k) { spy.sfxLog.push(k); }
                    playGameStart() { spy.playGameStartCount++; }
                    playBossAlert() {}
                    playVictory() {}
                    playDefeat() {}
                    playStreak() {}
                    speak() {}
                    stopSpeech() { spy.speechStopped++; }
                },
                stopSpeech() { spy.speechStopped++; }
            },
            ArcadeProfile: {
                getGradeParam: () => '4',
                getPracticeParam: () => Boolean(cfg.practiceMode),
                getProfile: () => ({ settings: { soundEnabled: true, bgmEnabled: true, weaknessFocus: false }, games: {} }),
                getMissedItems: () => cfg.missedItems || [],
                clearMissedItem: (gameId, key) => { spy.clearMissedCalls.push([gameId, key]); },
                getSkillWeights: () => ({}),
                isFastTrackActive: () => Boolean(cfg.fastTrack),
                recordSession: (payload) => {
                    spy.recordSessionCalls.push(payload);
                    return { starsEarned: payload.completed && payload.attempts >= 4 ? 3 : 0 };
                }
            },
            ArcadeShell: {
                create(shellCfg) {
                    spy.shellConfig = shellCfg;
                    return {
                        getInitialGrade: () => '4',
                        getState: () => spy.shellState,
                        start() {
                            spy.shellState = 'PLAYING';
                            if (shellCfg.onStart) shellCfg.onStart('4');
                        },
                        restart() {
                            spy.shellState = 'PLAYING';
                            if (shellCfg.onRestart) shellCfg.onRestart('4');
                        },
                        pause() {
                            spy.shellState = 'PAUSED';
                            if (shellCfg.onPause) shellCfg.onPause();
                        },
                        resume() {
                            spy.shellState = 'PLAYING';
                            if (shellCfg.onResume) shellCfg.onResume();
                        },
                        togglePause() {
                            spy.togglePauseCalls++;
                            if (spy.shellState === 'PLAYING') {
                                spy.shellState = 'PAUSED';
                                if (shellCfg.onPause) shellCfg.onPause();
                            } else if (spy.shellState === 'PAUSED') {
                                spy.shellState = 'PLAYING';
                                if (shellCfg.onResume) shellCfg.onResume();
                            }
                        },
                        end() { spy.shellState = 'ENDED'; },
                        returnToMenu() {
                            spy.shellState = 'MENU';
                            if (shellCfg.onReturnToMenu) shellCfg.onReturnToMenu();
                        },
                        setTimeout() { return ++nextTimerId; },
                        clearTimer(id) { spy.clearedTimers.push(id); },
                        requestAnimationFrame: () => 1,
                        renderFarmRewardBar() {},
                        updatePracticeBanner() {}
                    };
                },
                buildPacedQueue(qOpts) {
                    return (qOpts.missedItems || []).concat(qOpts.freshItems || []).slice(0, qOpts.count);
                },
                updateFastTrackHud(show) {
                    spy.fastTrackUpdates.push(show);
                }
            }
        };
        sandbox.window = sandbox;
        vm.runInNewContext(bankCode, sandbox, { filename: 'db/math-tanks-bank.js' });
        vm.runInNewContext(jsCode, sandbox, { filename: 'games/math-tanks/game.js' });

        return { elStore, docListeners, spy };
    }

    // 1. Direct Door-Only Practice Drill: skips combat, single start, zero duplicate rewards/profile mutations
    {
        const { elStore, spy } = createGameHarness({ practiceMode: true, fastTrack: true });
        spy.shellState = 'PLAYING';
        spy.shellConfig.onStart('4');
        const g = spy.activeGame;
        // Simulate a run that ends with 1 missed item
        g.stats.attempts = 4;
        g.stats.correctShots = 3;
        g.stats.missedItems.push({
            item: 'SHOOT: FACTORS OF 24 — 6 / 8',
            key: 'mt:4:g4_factors:1042',
            answer: '6 / 8',
            prompt: 'SHOOT: FACTORS OF 24',
            meta: { grade: 4, generator: 'g4_factors', seed: 1042 }
        });
        g.status = 'wave_clear';
        g.waveIndex = 7;
        g.timers.waveAdvanceMs = 10;
        // Step one frame to trigger victory -> end screen with Practice Drill button
        spy.rafCallbacks[spy.rafCallbacks.length - 1](16);
        assert.strictEqual(spy.recordSessionCalls.length, 1, 'Normal run completion records 1 session');
        assert.strictEqual(elStore['practice-drill-btn'].classList.contains('hidden'), false, 'Practice Drill button visible when missedItems > 0');
        assert.ok(elStore['end-missed-list'].children.length === 1, 'End screen must render missed item row');
        assert.ok(elStore['end-missed-list'].children[0].textContent.includes('ENTER: FACTORS OF 24'), 'End screen missed item must map SHOOT: -> ENTER:');
        assert.ok(!/SHOOT:/i.test(elStore['end-missed-list'].children[0].textContent), 'End screen missed item must not show raw SHOOT:');

        // Click Practice Drill button
        const startsBefore = spy.playGameStartCount;
        const loadCountBefore = spy.loadWaveCalls.length;
        spy.sfxLog.length = 0;
        elStore['practice-drill-btn'].listeners.click();
        assert.strictEqual(spy.playGameStartCount, startsBefore + 1, 'Practice Drill must start mission exactly once (no double start)');
        assert.strictEqual(spy.loadWaveCalls.length, loadCountBefore + 1, 'Practice Drill must load first drill wave once');
        assert.ok(spy.sfxLog.includes('tank_door_open'), 'Practice Drill wave load must immediately flush tank_door_open SFX');
        const drillLoad = spy.loadWaveCalls[spy.loadWaveCalls.length - 1];
        assert.strictEqual(drillLoad.opts.practiceDrill, true, 'Practice Drill must pass { practiceDrill: true } to MathTanksLogic.loadWave');
        assert.strictEqual(spy.activeGame.phase, 'armory_doors', 'Practice Drill must skip combat directly into armory_doors');
        assert.strictEqual(spy.activeGame.enemies.length, 0, 'Practice Drill must spawn 0 combat enemies');
        assert.strictEqual(spy.activeGame.armoryDoors.length, 4, 'Practice Drill must open 4 Armory Blast Doors immediately');
        assert.strictEqual(spy.fastTrackUpdates[spy.fastTrackUpdates.length - 1], false, 'Practice Drill must hide Fast Track HUD badge');

        // Complete the single drill wave -> Practice Drill summary with ZERO duplicate rewards or clearMissedItem calls
        const drillGame = spy.activeGame;
        drillGame.status = 'wave_clear';
        drillGame.timers.waveAdvanceMs = 10;
        const clearCallsBefore = spy.clearMissedCalls.length;
        spy.rafCallbacks[spy.rafCallbacks.length - 1](32);
        assert.strictEqual(spy.recordSessionCalls.length, 1, 'Practice Drill completion must NOT call recordSession (zero duplicate Stars/Coins/XP)');
        assert.strictEqual(spy.clearMissedCalls.length, clearCallsBefore, 'Uncredited Practice Drill must NOT mutate missedLog');
        assert.strictEqual(elStore['end-stars'].textContent, '+0 ⭐ (Drill)');
    }

    // 2. Relaxed Patrol mode wiring & victory credit
    {
        const { elStore, spy } = createGameHarness({ mode: 'relaxed' });
        spy.shellState = 'PLAYING';
        spy.shellConfig.onStart('4');
        assert.strictEqual(spy.createGameCalls[0].mode, 'relaxed', 'Relaxed Patrol must pass mode: relaxed to createGame');
        const g = spy.activeGame;
        // Advance to Wave 8 (waveIndex 7) via ready_next_wave: must NOT be boss wave in relaxed mode
        g.waveIndex = 6;
        g.status = 'wave_clear';
        g.timers.waveAdvanceMs = 10;
        spy.rafCallbacks[spy.rafCallbacks.length - 1](16);
        const w8Load = spy.loadWaveCalls[spy.loadWaveCalls.length - 1];
        assert.strictEqual(w8Load.opts.isBossWave, false, 'Relaxed Patrol Wave 8 must not activate Commander Tank boss');
        assert.strictEqual(w8Load.opts.stageIndex, 3, 'Wave 8 must map to Stage 4 (stageIndex 3)');

        // Complete Wave 8 with valid attempts -> full credit & Relaxed Patrol subtitle
        g.stats.attempts = 8;
        g.stats.correctShots = 8;
        g.status = 'wave_clear';
        g.timers.waveAdvanceMs = 10;
        spy.rafCallbacks[spy.rafCallbacks.length - 1](32);
        assert.strictEqual(spy.recordSessionCalls.length, 1);
        assert.strictEqual(spy.recordSessionCalls[0].completed, true);
        assert.strictEqual(spy.recordSessionCalls[0].badgeId, 'math_tanks');
        assert.ok(/Relaxed Patrol/i.test(elStore['end-subtitle'].textContent), 'Relaxed Patrol victory subtitle should reflect Relaxed Patrol');
    }

    // 3. Lifecycle & Teardown Invariants (onPause, onRestart, onReturnToMenu, P key)
    {
        const { docListeners, spy } = createGameHarness({ mode: 'arcade' });
        spy.shellState = 'PLAYING';
        spy.shellConfig.onStart('4');

        // Trigger a Coach Strip timer via a real wrong-door lock-in event
        const triggerCoach = (tsBase) => {
            const g = spy.activeGame;
            realLogic.loadWave(g, {
                key: 'mt:4:coach_test:1',
                grade: 4,
                topic: 'number',
                standard: '4.OA.4',
                skillId: 'math_multiplication',
                waveType: 'hunt',
                prompt: 'SOLVE: 3 x 4',
                targetsNeeded: 1,
                tanks: [
                    { label: '12', correct: true, explain: '3 x 4 = 12.' },
                    { label: '9', correct: false, explain: 'Not 9.' },
                    { label: '15', correct: false, explain: 'Not 15.' },
                    { label: '8', correct: false, explain: 'Not 8.' }
                ]
            }, { skipCombat: true });
            const wrongDoor = g.armoryDoors.find((d) => !d.correct);
            g.player.x = wrongDoor.x;
            g.player.y = wrongDoor.y;
            for (let i = 1; i <= 8; i++) {
                spy.rafCallbacks[spy.rafCallbacks.length - 1](tsBase + i * 45);
            }
        };

        triggerCoach(100);

        const clearedBeforePause = spy.clearedTimers.length;
        const rafCancelledBeforePause = spy.rafCancelled;
        const bgmStoppedBeforePause = spy.bgmStopped;
        const speechStoppedBeforePause = spy.speechStopped;

        // Press 'P' while PLAYING -> triggers pause + teardown
        docListeners.keydown({ key: 'p', preventDefault() {} });
        assert.strictEqual(spy.togglePauseCalls, 1, 'P key must toggle pause during PLAYING');
        assert.ok(spy.rafCancelled > rafCancelledBeforePause, 'onPause must cancel rAF');
        assert.ok(spy.clearedTimers.length > clearedBeforePause, 'onPause must clear Coach Strip timer');
        assert.ok(spy.bgmStopped > bgmStoppedBeforePause, 'onPause must stop BGM');
        assert.ok(spy.speechStopped > speechStoppedBeforePause, 'onPause must call stopSpeech()');

        // Resume, trigger Coach Strip again, then onRestart -> clears timers & stops speech
        spy.shellConfig.onResume();
        triggerCoach(1000);
        const clearedBeforeRestart = spy.clearedTimers.length;
        const speechBeforeRestart = spy.speechStopped;
        spy.shellConfig.onRestart();
        assert.ok(spy.clearedTimers.length > clearedBeforeRestart, 'onRestart must clear Coach Strip timer');
        assert.ok(spy.speechStopped > speechBeforeRestart, 'onRestart must call stopSpeech()');

        // onReturnToMenu -> clears rAF, timers, BGM, speech
        triggerCoach(2000);
        const clearedBeforeMenu = spy.clearedTimers.length;
        const rafBeforeMenu = spy.rafCancelled;
        spy.shellConfig.onReturnToMenu();
        assert.ok(spy.clearedTimers.length > clearedBeforeMenu, 'onReturnToMenu must clear Coach Strip timer');
        assert.ok(spy.rafCancelled > rafBeforeMenu, 'onReturnToMenu must cancel rAF');
    }
});

test('Loop B Renderer, HUD Phase Swap, Prompt Mapping & Event Wiring (FEN-139)', () => {
    const fs = require('fs');
    const vm = require('vm');
    const rootDir = path.join(__dirname, '..');
    const html = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'index.html'), 'utf8');
    const cssCode = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'style.css'), 'utf8');
    const jsCode = fs.readFileSync(path.join(rootDir, 'games', 'math-tanks', 'game.js'), 'utf8');
    const bankCode = fs.readFileSync(path.join(rootDir, 'db', 'math-tanks-bank.js'), 'utf8');

    // HTML & CSS contract for Loop B
    assert.ok(/id=["']hud-wave["'][^>]*>1\/8</.test(html), 'Initial HUD wave counter should show 1/8');
    assert.ok(/id=["']end-waves["'][^>]*>0\/8</.test(html), 'Initial End screen waves should show 0/8');
    assert.ok(/Armory Blast Doors/i.test(html), 'Start menu copy must describe Armory Blast Doors');
    assert.ok(/\.phase-combat/.test(cssCode) && /\.phase-armory/.test(cssCode), 'style.css must define .phase-combat and .phase-armory banner states');

    const elStore = new Map();
    const makeClassList = () => {
        const set = new Set();
        return {
            add: (...c) => c.forEach((x) => set.add(x)),
            remove: (...c) => c.forEach((x) => set.delete(x)),
            toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c))),
            contains: (c) => set.has(c)
        };
    };

    const drawLog = { texts: [], arcs: 0, arcCoords: [], rects: 0 };
    const mockCtx = {
        clearRect() {}, fillRect() { drawLog.rects++; }, strokeRect() { drawLog.rects++; },
        beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
        arc(x, y) { drawLog.arcs++; drawLog.arcCoords.push([x, y]); }, quadraticCurveTo() {}, bezierCurveTo() {},
        fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
        drawImage() {},
        fillText(txt) { drawLog.texts.push(String(txt)); },
        strokeText(txt) { drawLog.texts.push(String(txt)); },
        roundRect() {}, setLineDash() {},
        measureText: () => ({ width: 20 })
    };

    const makeEl = (id) => ({
        id,
        value: id === 'grade-select' ? '4' : (id === 'topic-select' ? 'mixed' : 'arcade'),
        textContent: '',
        innerHTML: '',
        style: {},
        width: 720,
        height: 528,
        classList: makeClassList(),
        listeners: {},
        setAttribute() {},
        appendChild() {},
        addEventListener(ev, fn) { this.listeners[ev] = fn; },
        getContext: () => mockCtx
    });

    const getEl = (id) => {
        if (!elStore.has(id)) elStore.set(id, makeEl(id));
        return elStore.get(id);
    };

    let shellConfig = null;
    let rafCb = null;
    let activeGame = null;
    const sfxLog = [];
    const speechLog = [];
    let bossAlerts = 0;

    const wrappedLogic = Object.assign({}, MathTanksLogic, {
        createGame(options) {
            activeGame = MathTanksLogic.createGame(options);
            return activeGame;
        }
    });

    const sandbox = {
        console, Math, Date, Number, String, Boolean, Array, Object, Set, Map, JSON,
        Image: class { set src(v) {} },
        requestAnimationFrame: (cb) => { rafCb = cb; return 99; },
        cancelAnimationFrame: () => {},
        setTimeout, clearTimeout,
        document: {
            getElementById: getEl,
            createElement: (tag) => makeEl('dyn_' + tag),
            addEventListener() {}
        },
        MathTanksLogic: wrappedLogic,
        ArcadeDB: {},
        ArcadeAudio: {
            BaseSoundManager: class {
                constructor(tracks) {
                    this.tracks = tracks;
                    this.bgmController = { setTrack() {}, start() {}, stop() {}, setDucking() {} };
                    this.soundEnabled = true;
                    this.bgmEnabled = true;
                    this.voiceEnabled = true;
                }
                init() {}
                armAutoStart() {}
                playClick() {}
                playAction(k) { sfxLog.push(k); }
                playGameStart() {}
                playBossAlert() { bossAlerts++; }
                playVictory() {}
                playDefeat() {}
                playStreak() {}
                speak(text) { speechLog.push(text); }
                stopSpeech() {}
            },
            stopSpeech() {}
        },
        ArcadeProfile: {
            getGradeParam: () => '4',
            getPracticeParam: () => false,
            getProfile: () => ({ settings: { soundEnabled: true, bgmEnabled: true }, games: {} }),
            getSkillWeights: () => null,
            isFastTrackActive: () => false,
            recordSession: () => ({ starsEarned: 2 })
        },
        ArcadeShell: {
            create(cfg) {
                shellConfig = cfg;
                return {
                    getInitialGrade: () => '4',
                    getState: () => 'PLAYING',
                    start() {}, pause() {}, resume() {}, end() {}, returnToMenu() {},
                    setTimeout, clearTimer: clearTimeout,
                    requestAnimationFrame: (cb) => { rafCb = cb; return 99; },
                    renderFarmRewardBar() {},
                    updatePracticeBanner() {}
                };
            },
            updateFastTrackHud() {}
        }
    };
    sandbox.window = sandbox;
    vm.runInNewContext(bankCode, sandbox, { filename: 'db/math-tanks-bank.js' });
    vm.runInNewContext(jsCode, sandbox, { filename: 'games/math-tanks/game.js' });

    // 1. Prompt & Speech runtime mapping helpers & encapsulation check
    assert.strictEqual(sandbox.MathTanksDebugState, undefined, 'Must not leak MathTanksDebugState onto window');
    assert.strictEqual(typeof sandbox.MathTanksFormatPrompt, 'function', 'Expose MathTanksFormatPrompt');
    assert.strictEqual(typeof sandbox.MathTanksFormatSpeech, 'function', 'Expose MathTanksFormatSpeech');
    assert.strictEqual(sandbox.MathTanksFormatPrompt('SHOOT: EVEN NUMBERS'), 'ENTER: EVEN NUMBERS');
    assert.strictEqual(sandbox.MathTanksFormatPrompt('SOLVE: ? × 6 = 42'), 'SOLVE: ? × 6 = 42');
    assert.strictEqual(sandbox.MathTanksFormatSpeech('Shoot all prime numbers!'), 'Drive into all prime numbers!');
    assert.strictEqual(sandbox.MathTanksFormatSpeech('SHOOT: PRIME NUMBERS'), 'Enter PRIME NUMBERS');
    assert.strictEqual(sandbox.MathTanksFormatSpeech('Solve 6 times 4.'), 'Solve 6 times 4.');

    // 2. Start mission -> Combat phase HUD & text-free enemies
    drawLog.texts.length = 0;
    shellConfig.onStart('4');
    const banner = getEl('mission-banner');
    const promptEl = getEl('mission-prompt');
    assert.ok(banner.classList.contains('phase-combat'), 'Mission banner must have .phase-combat during combat');
    assert.ok(/^COMBAT:\s*\d+\s+TANKS LEFT$/i.test(promptEl.textContent), `Expected COMBAT: N TANKS LEFT, got "${promptEl.textContent}"`);
    assert.strictEqual(drawLog.texts.length, 0, `Combat phase must render 100% text-free enemy tanks, drew: ${drawLog.texts.join(', ')}`);

    // 3. Test Armory Doors rendering + HUD phase swap + SFX without MathTanksDebugState
    const g = activeGame;
    assert.ok(g, 'Wrapped createGame must capture active game instance');
    // Open Armory Doors with a sweep wave
    const sweepWave = {
        key: 'mt:4:g4_primes:77',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'sweep',
        prompt: 'SHOOT: PRIME NUMBERS',
        speechText: 'Shoot all prime numbers!',
        targetsNeeded: 2,
        tanks: [
            { label: '7', glyph: null, correct: true, explain: '7 is prime.' },
            { label: '11', glyph: null, correct: true, explain: '11 is prime.' },
            { label: '9', glyph: null, correct: false, explain: '9 = 3 × 3.' },
            { label: '15', glyph: null, correct: false, explain: '15 = 3 × 5.' }
        ]
    };
    MathTanksLogic.loadWave(g, sweepWave, { stageIndex: 0 });
    // Kill all enemies except one, then shoot that one to emit tank_door_open + armory_doors_open
    g.timers.spawnTelegraph = 0;
    for (let i = 1; i < g.enemies.length; i++) g.enemies[i].alive = false;
    g.enemies[0].x = g.player.x;
    g.enemies[0].y = g.player.y - 40;
    g.enemies[0].dir = 'down';
    g.enemies[0].moveTimer = 5;
    g.player.dir = 'up';
    g.bullets.push({ x: g.enemies[0].x, y: g.enemies[0].y, dir: 'up', speed: 420 });

    drawLog.texts.length = 0;
    drawLog.arcs = 0;
    sfxLog.length = 0;
    speechLog.length = 0;
    // Toggle Auto-Read ON (default is OFF per REQ-7)
    getEl('auto-read-toggle').listeners.click();
    assert.strictEqual(typeof rafCb, 'function');
    rafCb(1000);

    assert.strictEqual(g.phase, 'armory_doors');
    assert.ok(sfxLog.includes('tank_door_open'), 'Opening Armory Doors must trigger tank_door_open SFX');
    assert.ok(banner.classList.contains('phase-armory'), 'Mission banner must swap to .phase-armory');
    assert.strictEqual(promptEl.textContent, 'ARMORY DOORS: ENTER: PRIME NUMBERS');
    assert.strictEqual(getEl('targets-left').textContent, 'Targets Left: 2/2');
    assert.strictEqual(getEl('targets-left').classList.contains('hidden'), false, 'Targets Left must be visible on sweep waves');
    assert.ok(speechLog.some((s) => s.includes('Drive into all prime numbers!')), 'Auto-Read must map Shoot all -> Drive into all');
    assert.ok(drawLog.texts.includes('7') && drawLog.texts.includes('11') && drawLog.texts.includes('9') && drawLog.texts.includes('15'), 'All 4 Armory Blast Door pills must render');

    // Verify on-demand speak button also maps Shoot all -> Drive into all
    speechLog.length = 0;
    getEl('speak-btn').listeners.click();
    assert.ok(speechLog.some((s) => s.includes('Drive into all prime numbers!')), 'Speak button must map Shoot all -> Drive into all');

    // Verify lock-in progress ring, claimed ✓, shuttered ✗, and HUD Power-Up + Base Steel badges
    g.armoryDoors[0].state = 'claimed';
    g.armoryDoors[1].lockProgress = 0.6;
    g.armoryDoors[2].state = 'shuttered';
    g.activePowerUp = 'overcharge';
    g.baseSteelActive = true;
    drawLog.texts.length = 0;
    drawLog.arcs = 0;
    rafCb(1016);
    assert.ok(drawLog.texts.includes('✓'), 'Claimed Armory Blast Door must render ✓');
    assert.ok(drawLog.texts.includes('✗'), 'Shuttered Armory Blast Door must render ✗');
    assert.ok(drawLog.arcs >= 1, 'Lock-in progress ring must draw arc when lockProgress > 0');
    assert.ok(getEl('hud-powerup').textContent.includes('Overcharge'), 'HUD must display Overcharge power-up badge');
    assert.ok(getEl('hud-powerup').textContent.includes('Steel'), 'HUD must display Base Steel indicator');

    // 4. Verify hunt wave hides #targets-left during armory_doors
    const huntWave = {
        key: 'mt:4:hunt:99',
        grade: 4,
        topic: 'number',
        standard: '4.OA.4',
        skillId: 'math_multiplication',
        waveType: 'hunt',
        prompt: 'SHOOT: 6 × 4',
        targetsNeeded: 1,
        tanks: [
            { label: '24', glyph: null, correct: true, explain: '6 × 4 = 24.' },
            { label: '20', glyph: null, correct: false, explain: 'No.' },
            { label: '28', glyph: null, correct: false, explain: 'No.' },
            { label: '18', glyph: null, correct: false, explain: 'No.' }
        ]
    };
    MathTanksLogic.loadWave(g, huntWave, { skipCombat: true });
    rafCb(1032);
    assert.strictEqual(getEl('targets-left').classList.contains('hidden'), true, 'Targets Left must be hidden on single-target hunt waves');

    // 5. Verify boss_defeated plays single tank_pop SFX and draws valid finite spark coordinates
    g.phase = 'boss_phase_2';
    g.status = 'playing';
    g.timers.spawnTelegraph = 0;
    g.waveState.isBossWave = true;
    g.waveState.bossPhase = 2;
    g.enemies = [{
        id: 0, type: 'boss', x: g.player.x, y: g.player.y - 40, dir: 'down',
        size: 38, speed: 60, hp: 1, maxHp: 2, alive: true, isBoss: true, enraged: true,
        moveTimer: 5, fireTimer: 5
    }];
    g.bullets = [{ x: g.player.x, y: g.player.y - 40, dir: 'up', speed: 420 }];
    sfxLog.length = 0;
    drawLog.arcCoords.length = 0;
    rafCb(1048);
    assert.strictEqual(sfxLog.filter((s) => s === 'tank_pop').length, 1, 'Defeating Boss Phase 2 must fire tank_pop exactly once (no duplicate)');
    assert.ok(drawLog.arcCoords.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), 'boss_defeated spark must render with finite x/y coordinates');
});

let passed = 0;
for (const t of tests) {
    try {
        t.fn();
        passed++;
        console.log(`PASS: ${t.name}`);
    } catch (err) {
        console.error(`FAIL: ${t.name}`);
        console.error(err.stack || err.message);
        process.exit(1);
    }
}
console.log(`\ntest-math-tanks: ${passed}/${tests.length} passed`);
