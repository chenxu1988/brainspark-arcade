'use strict';

const assert = require('assert');
const path = require('path');

const logicPath = path.join(__dirname, '..', 'games', 'math-tanks', 'logic.js');

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('ARENA_CONSTANTS, TILE enum, and 4 symmetrical 15x11 stages match Variant B spec', () => {
    const MathTanksLogic = require(logicPath);
    const C = MathTanksLogic.ARENA_CONSTANTS;
    assert.strictEqual(C.cols, 15);
    assert.strictEqual(C.rows, 11);
    assert.strictEqual(C.tilePx, 48);
    assert.strictEqual(C.tankHitboxPx, 38);
    assert.strictEqual(C.cornerSnapPx, 14);
    assert.strictEqual(C.playerSpeedPx, 170);
    assert.deepStrictEqual(C.enemySpeedByGrade, { 3: 56, 4: 66, 5: 76 });
    assert.strictEqual(C.bulletSpeedPx, 420);
    assert.strictEqual(C.fireCooldownSec, 0.22);
    assert.strictEqual(C.enemyPelletSpeedPx, 190);
    assert.strictEqual(C.spawnTelegraphSec, 0.8);
    assert.strictEqual(C.waveAdvanceDelayMs, 650);
    assert.strictEqual(C.coachStripMs, 2400);

    const TILE = MathTanksLogic.TILE;
    assert.strictEqual(TILE.EMPTY, 0);
    assert.strictEqual(TILE.BRICK_DAMAGED, 1);
    assert.strictEqual(TILE.BRICK, 2);
    assert.strictEqual(TILE.WATER, 3);
    assert.strictEqual(TILE.BUSH, 4);
    assert.strictEqual(TILE.BASE, 5);
    assert.strictEqual(TILE.STEEL, 9);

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

test('Field-as-Answer Hunt/Sweep, 0.8s telegraph, 1st-wrong ricochet vs 2nd-wrong Heart loss', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 4, mode: 'arcade' });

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

    MathTanksLogic.loadWave(game, sweepWave);
    assert.strictEqual(game.enemies.length, 4);
    assert.ok(Math.abs(game.timers.spawnTelegraph - 0.8) < 0.001);
    assert.strictEqual(game.waveState.targetsLeft, 2);

    // Clear column of enemy 0 so bullet can reach it, test telegraph blocks shot
    const e0 = game.enemies[0];
    const col0 = Math.floor(e0.x / 48);
    for (let r = 0; r <= 10; r++) game.grid[r][col0] = TILE.EMPTY;
    game.player.x = e0.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';

    // During telegraph, tanks are not shootable (bullet passes or doesn't pop)
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(e0.alive, true, 'Enemy should not be shootable during 0.8s telegraph');

    // Finish telegraph
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.08, {});
    assert.strictEqual(game.timers.spawnTelegraph, 0);

    // Clear rows 1..3 so test positions are open
    for (let r = 1; r <= 3; r++) {
        for (let c = 0; c < 15; c++) game.grid[r][c] = TILE.EMPTY;
    }

    // Shoot wrong tank #1 (index 1, label '5') -> 1st wrong shot: ricochet, 0 Heart loss, wrongMarked, missedItem
    const wrong1 = game.enemies[1];
    wrong1.x = 3 * 48 + 24;
    wrong1.y = 2 * 48 + 24;
    wrong1.dir = 'down';
    wrong1.moveTimer = 5;
    game.player.x = wrong1.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;

    let sawRicochet = false;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) {
        const ev = MathTanksLogic.step(game, 0.02, {});
        if (ev.some((e) => e.type === 'tank_ricochet')) sawRicochet = true;
    }
    assert.ok(sawRicochet, '1st wrong shot should emit tank_ricochet');
    assert.strictEqual(wrong1.wrongMarked, true, 'Wrong tank should be marked X');
    assert.strictEqual(game.player.hearts, 3, '1st wrong shot costs 0 Hearts');
    assert.strictEqual(game.stats.streak, 0);
    assert.strictEqual(game.stats.missedItems.length, 1);
    assert.ok(game.timers.coachStripMs > 0, 'Coach Strip timer should activate');

    // Shoot wrong tank #2 (index 3, label '9') -> 2nd wrong shot in wave: costs 1 Heart, 1.5s invuln
    const wrong2 = game.enemies[3];
    wrong2.x = 11 * 48 + 24;
    wrong2.y = 2 * 48 + 24;
    wrong2.dir = 'down';
    wrong2.moveTimer = 5;
    game.grid[3][11] = TILE.EMPTY;
    game.player.x = wrong2.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;

    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) {
        MathTanksLogic.step(game, 0.02, {});
    }
    assert.strictEqual(game.player.hearts, 2, '2nd wrong shot in same wave costs 1 Heart');
    assert.ok(game.player.invulnTimer > 1.0, '2nd wrong shot grants 1.5s invulnerability');

    // Shoot both correct targets (index 0 and index 2) -> Sweep wave clears after 650ms
    const c1 = game.enemies[0];
    c1.x = 5 * 48 + 24;
    c1.y = 2 * 48 + 24;
    c1.dir = 'down';
    c1.moveTimer = 5;
    game.player.x = c1.x;
    game.player.y = 4 * 48 + 24;
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(c1.alive, false);
    assert.strictEqual(game.waveState.targetsLeft, 1);
    assert.strictEqual(game.status, 'playing');

    const c2 = game.enemies[2];
    c2.x = 9 * 48 + 24;
    c2.y = 2 * 48 + 24;
    c2.dir = 'down';
    c2.moveTimer = 5;
    game.grid[3][9] = TILE.EMPTY;
    game.player.x = c2.x;
    game.player.y = 4 * 48 + 24;
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(c2.alive, false);
    assert.strictEqual(game.waveState.targetsLeft, 0);
    assert.strictEqual(game.status, 'wave_clear');
    assert.ok(game.enemies.every((e) => !e.alive), 'Remaining distractors dissolve on wave clear');
});

test('3-streak Power-Up Crates (Freeze, Shield, Fortress, Turbo) and 2-hit Commander Tank Boss Wave', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE } = MathTanksLogic;
    const game = MathTanksLogic.createGame({ grade: 5, mode: 'arcade', stageIndex: 3, rng: () => 0 });

    const bossPhase1 = {
        key: 'mt:5:g5_expressions:1',
        grade: 5,
        topic: 'number',
        standard: '5.OA.2',
        skillId: 'math_order_of_ops',
        waveType: 'hunt',
        prompt: 'BOSS HIT 1: DOUBLE 6, THEN + 3',
        targetsNeeded: 1,
        tanks: [
            { label: '15', glyph: null, correct: true, explain: '2 × 6 + 3 = 15.' },
            { label: '18', glyph: null, correct: false, explain: 'Not 18.' },
            { label: '12', glyph: null, correct: false, explain: 'Not 12.' },
            { label: '9', glyph: null, correct: false, explain: 'Not 9.' }
        ]
    };
    const bossPhase2 = {
        key: 'mt:5:g5_volume:2',
        grade: 5,
        topic: 'number',
        standard: '5.MD.5',
        skillId: 'math_area_perimeter',
        waveType: 'hunt',
        prompt: 'BOSS HIT 2: VOL 2 × 3 × 4',
        targetsNeeded: 1,
        tanks: [
            { label: '24', glyph: null, correct: true, explain: '2 × 3 × 4 = 24.' },
            { label: '18', glyph: null, correct: false, explain: 'Not 18.' },
            { label: '12', glyph: null, correct: false, explain: 'Not 12.' },
            { label: '9', glyph: null, correct: false, explain: 'Not 9.' }
        ]
    };

    game.waveIndex = 11; // Stage 4 final wave
    game.stats.streak = 2; // Next correct shot triggers 3-streak crate
    MathTanksLogic.loadWave(game, bossPhase1, { isBossWave: true, bossPhase2Wave: bossPhase2 });
    assert.strictEqual(game.waveState.isBossWave, true);
    assert.strictEqual(game.waveState.bossHp, 2);

    // Finish telegraph & clear path
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.09, {});
    for (let r = 1; r <= 3; r++) for (let c = 0; c < 15; c++) game.grid[r][c] = TILE.EMPTY;

    // Hit 1 on Commander Tank -> bossHp 2 -> 1, prompt shifts, 3-streak spawns crate
    const boss1 = game.enemies.find((e) => e.correct);
    boss1.x = 1 * 48 + 24;
    boss1.y = 2 * 48 + 24;
    boss1.dir = 'down';
    boss1.moveTimer = 5;
    game.player.x = boss1.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;

    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(game.waveState.bossHp, 1);
    assert.strictEqual(game.waveState.prompt, 'BOSS HIT 2: VOL 2 × 3 × 4');
    assert.ok(game.crate !== null, '3-answer streak should spawn Power-Up Crate');
    assert.ok(Math.abs(game.crate.timer - 10) < 0.5);

    // Collect crate (rng=0 -> 'freeze' -> 6s freeze)
    game.player.x = game.crate.x;
    game.player.y = game.crate.y;
    MathTanksLogic.step(game, 0.016, {});
    assert.strictEqual(game.crate, null);
    assert.ok(game.timers.freeze > 5.5, 'Freeze Clock should last 6s');

    // Hit 2 on Commander Tank -> bossDefeated, wave_clear -> victory after 650ms
    const boss2 = game.enemies.find((e) => e.correct);
    boss2.x = 1 * 48 + 24;
    boss2.y = 2 * 48 + 24;
    game.player.x = boss2.x;
    game.player.y = 4 * 48 + 24;
    game.player.dir = 'up';
    game.bullets = [];
    game.player.fireCooldown = 0;
    MathTanksLogic.step(game, 0.016, { fire: true });
    for (let i = 0; i < 15; i++) MathTanksLogic.step(game, 0.02, {});
    assert.strictEqual(game.waveState.bossHp, 0);
    assert.strictEqual(game.stats.bossDefeated, true);
    assert.strictEqual(game.status, 'wave_clear');

    // Advance 650ms -> victory
    for (let i = 0; i < 10; i++) MathTanksLogic.step(game, 0.08, {});
    assert.strictEqual(game.status, 'victory');
});

test('Relaxed Patrol mode, Defeat on 0 Base Shields, and PLAT-7 Victory/Defeat scoring invariants', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE, ARENA_CONSTANTS: C } = MathTanksLogic;

    // Relaxed Patrol: 25% slower enemies, 0 pellets in Stage 2+, 0 wrong-shot Heart loss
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
    MathTanksLogic.loadWave(relaxed, wave);
    assert.strictEqual(relaxed.enemies[0].speed, C.enemySpeedByGrade[4] * 0.75);

    // Finish telegraph & run 3s: zero enemy pellets in Relaxed Patrol
    for (let i = 0; i < 40; i++) MathTanksLogic.step(relaxed, 0.1, {});
    assert.strictEqual(relaxed.pellets.length, 0, 'Relaxed Patrol must not fire enemy pellets');

    // 2 wrong shots in Relaxed Patrol cost 0 Hearts
    for (let r = 1; r <= 3; r++) for (let c = 0; c < 15; c++) relaxed.grid[r][c] = TILE.EMPTY;
    for (let wIdx = 1; wIdx <= 2; wIdx++) {
        const wt = relaxed.enemies[wIdx];
        wt.x = 3 * 48 + 24;
        wt.y = 2 * 48 + 24;
        wt.dir = 'down';
        wt.moveTimer = 5;
        relaxed.player.x = wt.x;
        relaxed.player.y = 4 * 48 + 24;
        relaxed.player.dir = 'up';
        relaxed.bullets = [];
        relaxed.player.fireCooldown = 0;
        MathTanksLogic.step(relaxed, 0.016, { fire: true });
        for (let i = 0; i < 15; i++) MathTanksLogic.step(relaxed, 0.02, {});
    }
    assert.strictEqual(relaxed.player.hearts, 3, 'Relaxed Patrol never costs Hearts on wrong shots');

    // PLAT-7 Victory scoring invariants
    relaxed.status = 'victory';
    relaxed.stats.attempts = 10;
    relaxed.stats.correctShots = 10;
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

test('Power-Ups: Star Shield, Base Fortress (12s steel + revert), and Turbo Bolt (2 bullets)', () => {
    const MathTanksLogic = require(logicPath);
    const { TILE } = MathTanksLogic;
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
    assert.ok(Array.isArray(pacedQueueCall.missedItems) && pacedQueueCall.missedItems.length === 1 && pacedQueueCall.missedItems[0].key === 'mt:4:g4_factors:1042', 'Smart Review must reconstruct missed wave via MATH_TANKS_BANK.reconstruct(meta)');
    assert.strictEqual(fastTrackHudArg, true, 'Fast Track active skill on current wave must show #fast-track-hud-badge');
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
