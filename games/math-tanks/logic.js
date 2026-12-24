(function (global) {
    'use strict';

    const ARENA_CONSTANTS = Object.freeze({
        cols: 15,
        rows: 11,
        tilePx: 48,
        tankHitboxPx: 38,
        cornerSnapPx: 14,
        playerSpeedPx: 170,
        enemySpeedByGrade: Object.freeze({ 3: 56, 4: 66, 5: 76 }),
        scoutSpeedMultiplier: 1.35,
        heavySpeedMultiplier: 0.78,
        bulletSpeedPx: 420,
        turboBulletSpeedMultiplier: 1.25,
        fireCooldownSec: 0.22,
        turboCooldownSec: 0.12,
        enemyPelletSpeedPx: 190,
        spawnTelegraphSec: 0.8,
        doorLockSec: 0.25,
        waveAdvanceDelayMs: 650,
        coachStripMs: 2400,
        totalStages: 4,
        wavesPerStage: 2,
        totalWaves: 8,
        crateDurationSec: 10,
        freezeDurationSec: 6,
        shieldDurationSec: 7,
        fortressDurationSec: 12,
        turboDurationSec: 10,
        hitInvulnSec: 1.5,
        relaxedSpeedMultiplier: 0.75
    });

    const ARMORY_DOOR_COLS = Object.freeze([2, 6, 8, 12]);

    const ENEMY_TYPES = Object.freeze({
        standard: Object.freeze({ type: 'standard', hp: 1, speedMultiplier: 1.0 }),
        scout: Object.freeze({ type: 'scout', hp: 1, speedMultiplier: ARENA_CONSTANTS.scoutSpeedMultiplier }),
        heavy: Object.freeze({ type: 'heavy', hp: 2, speedMultiplier: ARENA_CONSTANTS.heavySpeedMultiplier }),
        boss: Object.freeze({ type: 'boss', hp: 2, speedMultiplier: 1.0, enragedSpeedMultiplier: 1.15 })
    });

    const WAVE_ROSTERS = Object.freeze([
        Object.freeze(['standard', 'standard', 'standard', 'standard']),
        Object.freeze(['standard', 'standard', 'standard', 'standard', 'standard']),
        Object.freeze(['standard', 'scout', 'standard', 'scout', 'standard']),
        Object.freeze(['standard', 'scout', 'standard', 'scout', 'standard']),
        Object.freeze(['standard', 'scout', 'heavy', 'standard', 'standard']),
        Object.freeze(['heavy', 'standard', 'scout', 'standard', 'heavy', 'standard']),
        Object.freeze(['heavy', 'scout', 'standard', 'standard', 'scout', 'heavy']),
        Object.freeze(['boss', 'scout', 'scout'])
    ]);

    const BOSS_PHASE2_ROSTER = Object.freeze(['boss', 'standard', 'standard']);

    const ARMORY_POWERUPS = Object.freeze(['dual_shot', 'turbo', 'shield', 'freeze']);

    const TILE = Object.freeze({
        EMPTY: 0,
        BRICK_DAMAGED: 1,
        BRICK: 2,
        WATER: 3,
        BUSH: 4,
        BASE: 5,
        STEEL: 9
    });

    const BASE_FORTRESS_TILES = Object.freeze([
        Object.freeze({ col: 6, row: 10 }),
        Object.freeze({ col: 6, row: 9 }),
        Object.freeze({ col: 7, row: 9 }),
        Object.freeze({ col: 8, row: 9 }),
        Object.freeze({ col: 8, row: 10 })
    ]);

    const STAGES = Object.freeze([
        Object.freeze({
            id: 'brick_courtyard',
            name: 'Brick Courtyard',
            grid: Object.freeze([
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 2, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 2, 0],
                [0, 2, 0, 2, 0, 4, 0, 2, 0, 4, 0, 2, 0, 2, 0],
                [0, 0, 0, 0, 0, 4, 0, 2, 0, 4, 0, 0, 0, 0, 0],
                [0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 0],
                [0, 4, 0, 0, 2, 2, 0, 9, 0, 2, 2, 0, 0, 4, 0],
                [0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0],
                [0, 2, 0, 2, 0, 2, 0, 0, 0, 2, 0, 2, 0, 2, 0],
                [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 2, 5, 2, 0, 0, 0, 0, 0, 0]
            ].map((row) => Object.freeze(row)))
        }),
        Object.freeze({
            id: 'twin_canals',
            name: 'Twin Canals',
            grid: Object.freeze([
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 2, 0],
                [0, 2, 0, 4, 0, 2, 0, 2, 0, 2, 0, 4, 0, 2, 0],
                [0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0],
                [3, 3, 0, 3, 3, 3, 0, 0, 0, 3, 3, 3, 0, 3, 3],
                [0, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0],
                [0, 4, 0, 2, 2, 0, 0, 0, 0, 0, 2, 2, 0, 4, 0],
                [0, 4, 0, 2, 0, 0, 2, 0, 2, 0, 0, 2, 0, 4, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 2, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 2, 0],
                [0, 0, 0, 0, 0, 0, 2, 5, 2, 0, 0, 0, 0, 0, 0]
            ].map((row) => Object.freeze(row)))
        }),
        Object.freeze({
            id: 'steel_bastion',
            name: 'Steel Bastion',
            grid: Object.freeze([
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 9, 0, 0, 0, 0, 0, 0, 0, 9, 0, 0, 0],
                [0, 2, 0, 9, 0, 2, 0, 4, 0, 2, 0, 9, 0, 2, 0],
                [0, 2, 0, 0, 0, 2, 0, 4, 0, 2, 0, 0, 0, 2, 0],
                [0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0],
                [0, 9, 0, 2, 0, 9, 0, 2, 0, 9, 0, 2, 0, 9, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 2, 2, 0, 4, 0, 2, 0, 2, 0, 4, 0, 2, 2, 0],
                [0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0],
                [0, 0, 2, 0, 0, 0, 2, 2, 2, 0, 0, 0, 2, 0, 0],
                [0, 0, 0, 0, 0, 0, 2, 5, 2, 0, 0, 0, 0, 0, 0]
            ].map((row) => Object.freeze(row)))
        }),
        Object.freeze({
            id: 'star_fortress',
            name: 'Star Fortress',
            grid: Object.freeze([
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 2, 0, 9, 0, 0, 0, 0, 0, 0, 0, 9, 0, 2, 0],
                [0, 2, 0, 2, 0, 4, 0, 9, 0, 4, 0, 2, 0, 2, 0],
                [0, 0, 0, 0, 0, 4, 0, 0, 0, 4, 0, 0, 0, 0, 0],
                [0, 3, 3, 0, 2, 2, 0, 0, 0, 2, 2, 0, 3, 3, 0],
                [0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
                [0, 9, 0, 2, 0, 4, 0, 0, 0, 4, 0, 2, 0, 9, 0],
                [0, 0, 0, 2, 0, 4, 0, 2, 0, 4, 0, 2, 0, 0, 0],
                [0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0],
                [0, 2, 0, 9, 0, 0, 2, 2, 2, 0, 0, 9, 0, 2, 0],
                [0, 0, 0, 0, 0, 0, 2, 5, 2, 0, 0, 0, 0, 0, 0]
            ].map((row) => Object.freeze(row)))
        })
    ]);

    function cloneGrid(stageIndex) {
        const idx = Math.max(0, Math.min(STAGES.length - 1, Number(stageIndex) || 0));
        return STAGES[idx].grid.map((row) => row.slice());
    }

    function isTileSolidForTank(tile) {
        return tile === TILE.BRICK_DAMAGED ||
            tile === TILE.BRICK ||
            tile === TILE.WATER ||
            tile === TILE.BASE ||
            tile === TILE.STEEL;
    }

    function rectCollidesGrid(grid, cx, cy, half) {
        const t = ARENA_CONSTANTS.tilePx;
        const eps = 0.01;
        const leftCol = Math.floor((cx - half + eps) / t);
        const rightCol = Math.floor((cx + half - eps) / t);
        const topRow = Math.floor((cy - half + eps) / t);
        const bottomRow = Math.floor((cy + half - eps) / t);

        if (leftCol < 0 || rightCol >= ARENA_CONSTANTS.cols || topRow < 0 || bottomRow >= ARENA_CONSTANTS.rows) {
            return true;
        }
        for (let r = topRow; r <= bottomRow; r++) {
            for (let c = leftCol; c <= rightCol; c++) {
                if (isTileSolidForTank(grid[r][c])) {
                    return true;
                }
            }
        }
        return false;
    }

    function moveEntityWithSnap(entity, dir, dist, grid, allowSnap) {
        const half = entity.size / 2;
        const t = ARENA_CONSTANTS.tilePx;
        const maxW = ARENA_CONSTANTS.cols * t;
        const maxH = ARENA_CONSTANTS.rows * t;
        const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
        const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;

        const nx = Math.max(half, Math.min(maxW - half, entity.x + dx * dist));
        const ny = Math.max(half, Math.min(maxH - half, entity.y + dy * dist));

        if (!rectCollidesGrid(grid, nx, ny, half)) {
            entity.x = nx;
            entity.y = ny;
            return true;
        }

        if (allowSnap) {
            const snap = ARENA_CONSTANTS.cornerSnapPx;
            const perpPos = (dx === 0) ? entity.x : entity.y;
            const baseCell = Math.floor(perpPos / t);
            let bestCenter = null;
            let bestDist = Infinity;

            for (let offset = -1; offset <= 1; offset++) {
                const cell = baseCell + offset;
                if (cell < 0 || cell >= (dx === 0 ? ARENA_CONSTANTS.cols : ARENA_CONSTANTS.rows)) continue;
                const center = cell * t + t / 2;
                const diff = Math.abs(perpPos - center);
                if (diff > 0.01 && diff <= snap && diff < bestDist) {
                    const testX = dx === 0 ? center : nx;
                    const testY = dy === 0 ? center : ny;
                    if (!rectCollidesGrid(grid, testX, testY, half)) {
                        bestCenter = center;
                        bestDist = diff;
                    }
                }
            }

            if (bestCenter !== null) {
                const nudge = Math.min(bestDist, dist);
                const sign = bestCenter > perpPos ? 1 : -1;
                if (dx === 0) {
                    entity.x += sign * nudge;
                } else {
                    entity.y += sign * nudge;
                }
                const afterX = Math.max(half, Math.min(maxW - half, entity.x + dx * dist));
                const afterY = Math.max(half, Math.min(maxH - half, entity.y + dy * dist));
                if (!rectCollidesGrid(grid, afterX, afterY, half)) {
                    entity.x = afterX;
                    entity.y = afterY;
                }
                return true;
            }
        }

        // Slide up to contact boundary if partial step fits
        let lo = 0;
        let hi = dist;
        for (let i = 0; i < 6; i++) {
            const mid = (lo + hi) / 2;
            const tx = Math.max(half, Math.min(maxW - half, entity.x + dx * mid));
            const ty = Math.max(half, Math.min(maxH - half, entity.y + dy * mid));
            if (!rectCollidesGrid(grid, tx, ty, half)) {
                lo = mid;
            } else {
                hi = mid;
            }
        }
        if (lo > 0.01) {
            entity.x = Math.max(half, Math.min(maxW - half, entity.x + dx * lo));
            entity.y = Math.max(half, Math.min(maxH - half, entity.y + dy * lo));
        }
        return false;
    }

    function createGame(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = (opts.grade === 3 || opts.grade === 4 || opts.grade === 5) ? opts.grade : 4;
        const mode = opts.mode === 'relaxed' ? 'relaxed' : 'arcade';
        const stageIndex = Math.max(0, Math.min(STAGES.length - 1, Number(opts.stageIndex) || 0));
        const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
        const t = ARENA_CONSTANTS.tilePx;

        return {
            grade,
            mode,
            stageIndex,
            waveInStage: 0,
            waveIndex: stageIndex * ARENA_CONSTANTS.wavesPerStage,
            rng,
            grid: cloneGrid(stageIndex),
            status: 'playing', // 'playing' | 'wave_clear' | 'victory' | 'defeat'
            phase: 'combat',   // 'combat' | 'boss_phase_1' | 'armory_doors' | 'boss_phase_2' | 'wave_transition'
            player: {
                x: 5 * t + t / 2,
                y: 10 * t + t / 2,
                dir: 'up',
                size: ARENA_CONSTANTS.tankHitboxPx,
                hearts: 3,
                maxHearts: 3,
                invulnTimer: 0,
                fireCooldown: 0
            },
            baseShields: 3,
            maxBaseShields: 3,
            baseSteelActive: false,
            pendingBaseSteel: false,
            activePowerUp: null,
            pendingPowerUp: null,
            enemies: [],
            armoryDoors: [],
            bullets: [],
            pellets: [],
            crate: null,
            timers: {
                spawnTelegraph: 0,
                waveAdvanceMs: 0,
                coachStripMs: 0,
                freeze: 0,
                fortress: 0,
                turbo: 0
            },
            waveState: null,
            stats: {
                attempts: 0,
                correctShots: 0,
                streak: 0,
                maxStreak: 0,
                wrongInWave: 0,
                bossDefeated: false,
                missedItems: [],
                skillBreakdown: {},
                standardBreakdown: {},
                scheduleUpdates: []
            },
            coachMessage: null,
            events: []
        };
    }

    const CRATE_POWERUP_TYPES = ['freeze', 'shield', 'fortress', 'turbo'];

    function getSpawnCols(count, isBossFormation) {
        if (isBossFormation) return [7, 3, 11];
        if (count === 4) return [1, 5, 9, 13];
        if (count === 5) return [1, 4, 7, 10, 13];
        if (count === 6) return [0, 3, 6, 8, 11, 14];
        const cols = [];
        for (let i = 0; i < count; i++) {
            cols.push(Math.min(ARENA_CONSTANTS.cols - 1, Math.floor(((i + 0.5) * ARENA_CONSTANTS.cols) / Math.max(1, count))));
        }
        return cols;
    }

    function recordSkillStat(map, key, isCorrect) {
        if (!key) return;
        if (!map[key]) map[key] = { correct: 0, total: 0 };
        map[key].total += 1;
        if (isCorrect) map[key].correct += 1;
    }

    function findOpenCrateSpot(game) {
        const t = ARENA_CONSTANTS.tilePx;
        const candidates = [];
        for (let r = 2; r <= 8; r++) {
            for (let c = 1; c <= 13; c++) {
                if (game.grid[r][c] === TILE.EMPTY) {
                    const cx = c * t + t / 2;
                    const cy = r * t + t / 2;
                    const distToPlayer = Math.hypot(cx - game.player.x, cy - game.player.y);
                    if (distToPlayer >= t * 1.5) {
                        candidates.push({ x: cx, y: cy, col: c, row: r });
                    }
                }
            }
        }
        if (candidates.length === 0) return { x: 7 * t + t / 2, y: 6 * t + t / 2 };
        return candidates[Math.floor(game.rng() * candidates.length)];
    }

    function spawnPowerUpCrate(game) {
        const spot = findOpenCrateSpot(game);
        const type = CRATE_POWERUP_TYPES[Math.floor(game.rng() * CRATE_POWERUP_TYPES.length)];
        game.crate = {
            x: spot.x,
            y: spot.y,
            type,
            timer: ARENA_CONSTANTS.crateDurationSec
        };
        game.events.push({ type: 'crate_spawn', powerUp: type, x: spot.x, y: spot.y });
    }

    function applyFortressTiles(game, tileType) {
        for (let i = 0; i < BASE_FORTRESS_TILES.length; i++) {
            const pos = BASE_FORTRESS_TILES[i];
            game.grid[pos.row][pos.col] = tileType;
        }
    }

    function spawnWaveEnemies(game, roster, opts) {
        const t = ARENA_CONSTANTS.tilePx;
        const options = opts && typeof opts === 'object' ? opts : {};
        const isBossFormation = Boolean(options.isBossFormation);
        const enraged = Boolean(options.enraged);
        const cols = getSpawnCols(roster.length, isBossFormation);
        const baseSpeed = ARENA_CONSTANTS.enemySpeedByGrade[game.grade] || 66;
        const modeMult = game.mode === 'relaxed' ? ARENA_CONSTANTS.relaxedSpeedMultiplier : 1;

        return roster.map((enemyType, idx) => {
            const spec = ENEMY_TYPES[enemyType] || ENEMY_TYPES.standard;
            const typeMult = (enemyType === 'boss' && enraged)
                ? spec.enragedSpeedMultiplier
                : spec.speedMultiplier;
            const col = cols[idx % cols.length];
            return {
                id: idx,
                type: enemyType,
                x: col * t + t / 2,
                y: 0 * t + t / 2,
                dir: 'down',
                size: ARENA_CONSTANTS.tankHitboxPx,
                speed: baseSpeed * modeMult * typeMult,
                hp: spec.hp,
                maxHp: spec.hp,
                alive: true,
                isBoss: enemyType === 'boss',
                enraged: enemyType === 'boss' && enraged,
                moveTimer: 0.8 + idx * 0.3,
                fireTimer: 1.6 + idx * 0.45
            };
        });
    }

    function openArmoryDoors(game, isMidBoss) {
        const t = ARENA_CONSTANTS.tilePx;
        const ws = game.waveState;
        const specs = ws && Array.isArray(ws.doorSpecs) ? ws.doorSpecs : [];
        game.phase = 'armory_doors';
        game.bullets = [];
        game.pellets = [];
        game.armoryDoors = specs.slice(0, 4).map((spec, idx) => {
            const col = ARMORY_DOOR_COLS[idx % ARMORY_DOOR_COLS.length];
            return {
                id: idx,
                col,
                row: 0,
                x: col * t + t / 2,
                y: 0 * t + t / 2,
                label: spec.label,
                glyph: spec.glyph || null,
                correct: Boolean(spec.correct),
                explain: spec.explain || '',
                state: 'open', // 'open' | 'claimed' | 'shuttered'
                lockProgress: 0
            };
        });
        game.events.push({ type: 'tank_door_open' });
        game.events.push({
            type: 'armory_doors_open',
            waveIndex: game.waveIndex,
            prompt: ws ? ws.prompt : '',
            isMidBoss: Boolean(isMidBoss)
        });
    }

    function startBossPhase2(game) {
        const ws = game.waveState;
        if (!ws) return;
        ws.bossPhase = 2;
        ws.bossHp = ENEMY_TYPES.boss.hp;
        ws.bossRetreated = false;
        game.armoryDoors = [];
        game.bullets = [];
        game.pellets = [];
        game.phase = 'boss_phase_2';
        game.timers.spawnTelegraph = ARENA_CONSTANTS.spawnTelegraphSec;
        game.enemies = spawnWaveEnemies(game, BOSS_PHASE2_ROSTER, {
            isBossFormation: true,
            enraged: true
        });
        game.events.push({ type: 'boss_phase_2', powerUp: game.activePowerUp });
    }

    function loadWave(game, waveData, opts) {
        const options = opts && typeof opts === 'object' ? opts : {};
        const wave = waveData || {};
        const tanks = Array.isArray(wave.tanks) ? wave.tanks : [];
        const practiceDrill = Boolean(options.practiceDrill);
        const skipCombat = practiceDrill || Boolean(options.skipCombat);
        const isBossWave = !skipCombat && Boolean(options.isBossWave);
        const prevBaseSteel = game.baseSteelActive;

        if (typeof options.stageIndex === 'number' && options.stageIndex !== game.stageIndex) {
            game.stageIndex = Math.max(0, Math.min(STAGES.length - 1, options.stageIndex));
            game.grid = cloneGrid(game.stageIndex);
        }

        // Apply or expire Base Steel for this wave
        game.baseSteelActive = false;
        if (!practiceDrill && game.pendingBaseSteel) {
            game.baseSteelActive = true;
            game.pendingBaseSteel = false;
            applyFortressTiles(game, TILE.STEEL);
        } else if (game.timers.fortress > 0) {
            applyFortressTiles(game, TILE.STEEL);
        } else if (prevBaseSteel) {
            applyFortressTiles(game, TILE.BRICK);
        }

        // Apply pending 1-wave Armory Power-Up
        game.activePowerUp = null;
        if (!practiceDrill && game.pendingPowerUp) {
            const pw = game.pendingPowerUp;
            game.pendingPowerUp = null;
            game.activePowerUp = pw;
            if (pw === 'shield') {
                if (game.player.hearts < game.player.maxHearts) {
                    game.player.hearts += 1;
                } else {
                    game.player.invulnTimer = Math.max(game.player.invulnTimer, ARENA_CONSTANTS.shieldDurationSec);
                }
            } else if (pw === 'freeze') {
                game.timers.freeze = ARENA_CONSTANTS.freezeDurationSec;
            }
        }

        game.status = 'playing';
        game.bullets = [];
        game.pellets = [];
        game.armoryDoors = [];
        game.stats.wrongInWave = 0;
        game.timers.waveAdvanceMs = 0;

        game.waveState = {
            key: wave.key || '',
            grade: wave.grade || game.grade,
            topic: wave.topic || 'number',
            standard: wave.standard || '',
            skillId: wave.skillId || '',
            waveType: wave.waveType || 'hunt',
            prompt: wave.prompt || '',
            speechText: wave.speechText || wave.prompt || '',
            targetsNeeded: wave.targetsNeeded || (wave.waveType === 'sweep' ? 2 : 1),
            targetsLeft: wave.targetsNeeded || (wave.waveType === 'sweep' ? 2 : 1),
            reconstructMeta: wave.reconstructMeta || null,
            doorSpecs: tanks.slice(0, 4),
            isBossWave,
            bossPhase: isBossWave ? 1 : 0,
            bossHp: isBossWave ? ENEMY_TYPES.boss.hp : 0,
            bossRetreated: false,
            practiceDrill
        };

        if (skipCombat) {
            game.enemies = [];
            game.timers.spawnTelegraph = 0;
            openArmoryDoors(game, false);
            return;
        }

        game.timers.spawnTelegraph = ARENA_CONSTANTS.spawnTelegraphSec;
        if (isBossWave) {
            game.phase = 'boss_phase_1';
            game.enemies = spawnWaveEnemies(game, WAVE_ROSTERS[7], { isBossFormation: true });
        } else {
            game.phase = 'combat';
            const rosterIdx = Math.max(0, Math.min(WAVE_ROSTERS.length - 2, game.waveIndex));
            game.enemies = spawnWaveEnemies(game, WAVE_ROSTERS[rosterIdx], { isBossFormation: false });
        }
    }

    function handleEnemyHit(game, enemy) {
        const ws = game.waveState;
        if (!ws || !enemy.alive) return;

        enemy.hp = Math.max(0, enemy.hp - 1);
        if (enemy.isBoss) {
            ws.bossHp = enemy.hp;
        }

        if (enemy.hp > 0) {
            game.events.push({
                type: 'tank_armor_hit',
                x: enemy.x,
                y: enemy.y,
                enemyType: enemy.type,
                hp: enemy.hp,
                maxHp: enemy.maxHp,
                isBoss: enemy.isBoss
            });
            return;
        }

        enemy.alive = false;
        game.events.push({
            type: 'tank_pop',
            x: enemy.x,
            y: enemy.y,
            enemyType: enemy.type,
            isBoss: enemy.isBoss
        });

        // Boss Phase 2: destroying Commander Tank ends the run in Victory
        if (game.phase === 'boss_phase_2' && enemy.isBoss) {
            ws.bossHp = 0;
            game.stats.bossDefeated = true;
            for (let i = 0; i < game.enemies.length; i++) {
                game.enemies[i].alive = false;
            }
            game.bullets = [];
            game.pellets = [];
            game.phase = 'wave_transition';
            game.status = 'wave_clear';
            game.timers.waveAdvanceMs = ARENA_CONSTANTS.waveAdvanceDelayMs;
            game.events.push({ type: 'boss_defeated', x: enemy.x, y: enemy.y });
            game.events.push({ type: 'wave_clear', waveIndex: game.waveIndex });
            return;
        }

        // Standard combat or Boss Phase 1: clearing all active enemies opens Armory Blast Doors
        const anyAlive = game.enemies.some((e) => e.alive);
        if (!anyAlive) {
            if (game.phase === 'boss_phase_1') {
                ws.bossRetreated = true;
                openArmoryDoors(game, true);
            } else if (game.phase === 'combat') {
                openArmoryDoors(game, false);
            }
        }
    }

    function resolveArmoryDoor(game, door) {
        const ws = game.waveState;
        if (!ws || door.state !== 'open') return;

        game.stats.attempts += 1;

        if (door.correct) {
            door.state = 'claimed';
            door.lockProgress = 1;
            game.stats.correctShots += 1;
            game.stats.streak += 1;
            if (game.stats.streak > game.stats.maxStreak) {
                game.stats.maxStreak = game.stats.streak;
            }
            recordSkillStat(game.stats.skillBreakdown, ws.skillId, true);
            recordSkillStat(game.stats.standardBreakdown, ws.standard, true);
            if (ws.key) {
                game.stats.scheduleUpdates.push({
                    key: `math_tanks:g${game.grade}:${ws.key}`,
                    gameId: 'math_tanks',
                    grade: Number(game.grade) || 3,
                    standard: ws.standard || '',
                    skillId: ws.skillId || '',
                    correct: true
                });
            }

            if (game.stats.streak > 0 && game.stats.streak % 3 === 0) {
                spawnPowerUpCrate(game);
            }

            ws.targetsLeft = Math.max(0, ws.targetsLeft - 1);
            game.coachMessage = {
                kind: 'good',
                text: door.explain || 'Armory door unlocked!'
            };
            game.timers.coachStripMs = ARENA_CONSTANTS.coachStripMs;
            game.events.push({
                type: 'armory_door_correct',
                doorId: door.id,
                x: door.x,
                y: door.y,
                targetsLeft: ws.targetsLeft
            });

            if (ws.targetsLeft === 0) {
                // Mid-Boss Armory Gate -> Armor-Piercing Overcharge + Base Steel + Boss Phase 2
                if (ws.isBossWave && ws.bossPhase === 1) {
                    game.baseSteelActive = true;
                    applyFortressTiles(game, TILE.STEEL);
                    if (game.baseShields < game.maxBaseShields) {
                        game.baseShields += 1;
                    }
                    game.activePowerUp = 'overcharge';
                    game.events.push({
                        type: 'armory_reward',
                        powerUp: 'overcharge',
                        baseSteel: true,
                        isMidBoss: true
                    });
                    game.events.push({ type: 'tank_powerup', powerUp: 'overcharge' });
                    startBossPhase2(game);
                    return;
                }

                // Standard wave Armory reward (skipped for uncredited Practice Drill)
                if (!ws.practiceDrill) {
                    const chosen = ARMORY_POWERUPS[Math.floor(game.rng() * ARMORY_POWERUPS.length)];
                    game.pendingBaseSteel = true;
                    game.pendingPowerUp = chosen;
                    applyFortressTiles(game, TILE.STEEL);
                    if (game.baseShields < game.maxBaseShields) {
                        game.baseShields += 1;
                    }
                    game.events.push({
                        type: 'armory_reward',
                        powerUp: chosen,
                        baseSteel: true,
                        isMidBoss: false
                    });
                    game.events.push({ type: 'tank_powerup', powerUp: chosen });
                }

                game.bullets = [];
                game.pellets = [];
                game.phase = 'wave_transition';
                game.status = 'wave_clear';
                game.timers.waveAdvanceMs = ARENA_CONSTANTS.waveAdvanceDelayMs;
                game.events.push({ type: 'wave_clear', waveIndex: game.waveIndex });
            }
            return;
        }

        // Wrong Armory Blast Door
        door.state = 'shuttered';
        door.lockProgress = 0;
        game.stats.wrongInWave += 1;
        game.stats.streak = 0;
        recordSkillStat(game.stats.skillBreakdown, ws.skillId, false);
        recordSkillStat(game.stats.standardBreakdown, ws.standard, false);
        if (ws.key) {
            game.stats.scheduleUpdates.push({
                key: `math_tanks:g${game.grade}:${ws.key}`,
                gameId: 'math_tanks',
                grade: Number(game.grade) || 3,
                standard: ws.standard || '',
                skillId: ws.skillId || '',
                correct: false
            });
        }

        const correctLabels = game.armoryDoors.filter((d) => d.correct).map((d) => d.label).join(' / ');
        game.stats.missedItems.push({
            item: `${ws.prompt} — ${correctLabels}`,
            key: ws.key,
            answer: correctLabels,
            chosen: door.label,
            prompt: ws.prompt,
            explain: door.explain,
            standard: ws.standard,
            skillId: ws.skillId,
            meta: ws.reconstructMeta
        });

        game.coachMessage = {
            kind: 'warn',
            text: door.explain || `${door.label} is not the right Armory door.`
        };
        game.timers.coachStripMs = ARENA_CONSTANTS.coachStripMs;
        game.events.push({
            type: 'armory_door_wrong',
            doorId: door.id,
            x: door.x,
            y: door.y,
            wrongInWave: game.stats.wrongInWave
        });
        game.events.push({
            type: 'tank_ricochet',
            x: door.x,
            y: door.y,
            wrongInWave: game.stats.wrongInWave
        });

        if (game.stats.wrongInWave >= 2 && game.mode !== 'relaxed') {
            game.player.hearts = Math.max(0, game.player.hearts - 1);
            game.player.invulnTimer = ARENA_CONSTANTS.hitInvulnSec;
            game.events.push({ type: 'player_hit', hearts: game.player.hearts, reason: 'wrong_door' });
            if (game.player.hearts <= 0) {
                game.status = 'defeat';
                game.events.push({ type: 'defeat', reason: 'player_hearts' });
            }
        }
    }

    function stepArmoryDoors(game, dt) {
        if (game.phase !== 'armory_doors' || game.status !== 'playing') {
            return;
        }
        const t = ARENA_CONSTANTS.tilePx;
        let occupiedDoor = null;

        for (let i = 0; i < game.armoryDoors.length; i++) {
            const d = game.armoryDoors[i];
            if (d.state !== 'open') continue;
            if (Math.abs(game.player.x - d.x) <= t * 0.55 && Math.abs(game.player.y - d.y) <= t * 0.65) {
                occupiedDoor = d;
                break;
            }
        }

        for (let i = 0; i < game.armoryDoors.length; i++) {
            const d = game.armoryDoors[i];
            if (d.state !== 'open') continue;
            if (d === occupiedDoor) {
                d.lockProgress = Math.min(1, d.lockProgress + dt / ARENA_CONSTANTS.doorLockSec);
                if (d.lockProgress >= 1) {
                    resolveArmoryDoor(game, d);
                    return;
                }
            } else {
                d.lockProgress = 0;
            }
        }
    }

    function dirVector(dir) {
        if (dir === 'left') return { dx: -1, dy: 0 };
        if (dir === 'right') return { dx: 1, dy: 0 };
        if (dir === 'down') return { dx: 0, dy: 1 };
        return { dx: 0, dy: -1 };
    }

    function advanceProjectile(proj, dt) {
        const t = ARENA_CONSTANTS.tilePx;
        const maxW = ARENA_CONSTANTS.cols * t;
        const maxH = ARENA_CONSTANTS.rows * t;
        const v = dirVector(proj.dir);
        proj.x += v.dx * proj.speed * dt;
        proj.y += v.dy * proj.speed * dt;
        return proj.x >= 0 && proj.x < maxW && proj.y >= 0 && proj.y < maxH;
    }

    function resolveProjectileTile(game, proj, emitEvents) {
        const t = ARENA_CONSTANTS.tilePx;
        const col = Math.floor(proj.x / t);
        const row = Math.floor(proj.y / t);
        const tile = game.grid[row] && game.grid[row][col];

        if (tile === TILE.BRICK) {
            game.grid[row][col] = TILE.BRICK_DAMAGED;
            if (emitEvents) game.events.push({ type: 'tank_brick', col, row, destroyed: false });
            return TILE.BRICK;
        }
        if (tile === TILE.BRICK_DAMAGED) {
            game.grid[row][col] = TILE.EMPTY;
            if (emitEvents) game.events.push({ type: 'tank_brick', col, row, destroyed: true });
            return TILE.BRICK_DAMAGED;
        }
        if (tile === TILE.STEEL) {
            if (emitEvents) game.events.push({ type: 'tank_steel', col, row });
            return TILE.STEEL;
        }
        if (tile === TILE.BASE) {
            return TILE.BASE;
        }
        return TILE.EMPTY;
    }

    function isCombatPhase(phase) {
        return phase === 'combat' || phase === 'boss_phase_1' || phase === 'boss_phase_2';
    }

    function stepBullets(game, dt) {
        const remainingBullets = [];

        for (let i = 0; i < game.bullets.length; i++) {
            const b = game.bullets[i];
            if (!advanceProjectile(b, dt)) {
                continue;
            }

            // Bullet vs Enemy Pellet cancellation
            let cancelled = false;
            for (let p = game.pellets.length - 1; p >= 0; p--) {
                const pel = game.pellets[p];
                if (Math.abs(b.x - pel.x) < 14 && Math.abs(b.y - pel.y) < 14) {
                    game.pellets.splice(p, 1);
                    game.events.push({ type: 'pellet_cancel', x: b.x, y: b.y });
                    cancelled = true;
                    break;
                }
            }
            if (cancelled) continue;

            // Bullet vs Tile (WATER and BUSH pass through)
            if (resolveProjectileTile(game, b, true) !== TILE.EMPTY) {
                continue;
            }

            // Bullet vs Enemy Tank (only during combat phases after spawn telegraph)
            if (isCombatPhase(game.phase) && game.timers.spawnTelegraph <= 0 && game.status === 'playing') {
                let hitEnemy = null;
                for (let eIdx = 0; eIdx < game.enemies.length; eIdx++) {
                    const enemy = game.enemies[eIdx];
                    if (!enemy.alive) continue;
                    const half = enemy.size / 2;
                    if (Math.abs(b.x - enemy.x) <= half && Math.abs(b.y - enemy.y) <= half) {
                        hitEnemy = enemy;
                        break;
                    }
                }
                if (hitEnemy) {
                    handleEnemyHit(game, hitEnemy);
                    continue;
                }
            }

            remainingBullets.push(b);
        }

        game.bullets = remainingBullets;
    }

    const DIRS = ['down', 'left', 'right', 'up'];

    function stepEnemies(game, dt) {
        if (!isCombatPhase(game.phase) || game.timers.spawnTelegraph > 0 || game.timers.freeze > 0 || game.status !== 'playing') {
            return;
        }
        for (let i = 0; i < game.enemies.length; i++) {
            const e = game.enemies[i];
            if (!e.alive) continue;

            e.moveTimer -= dt;
            const moved = moveEntityWithSnap(e, e.dir, e.speed * dt, game.grid, false);
            if (!moved || e.moveTimer <= 0) {
                // Bias slightly toward moving down toward Star Base
                const r = game.rng();
                if (r < 0.4) e.dir = 'down';
                else e.dir = DIRS[Math.floor(game.rng() * DIRS.length)];
                e.moveTimer = 0.7 + game.rng() * 1.1;
            }

            // Stage 2+ enemy pellets in Arcade Mission mode
            if (game.mode !== 'relaxed' && game.stageIndex >= 1) {
                e.fireTimer -= dt;
                if (e.fireTimer <= 0) {
                    const v = dirVector(e.dir);
                    const offset = e.size / 2 + 4;
                    game.pellets.push({
                        x: e.x + v.dx * offset,
                        y: e.y + v.dy * offset,
                        dir: e.dir,
                        speed: ARENA_CONSTANTS.enemyPelletSpeedPx
                    });
                    e.fireTimer = 1.8 + game.rng() * 1.6;
                }
            }
        }
    }

    function stepPellets(game, dt) {
        if (!isCombatPhase(game.phase) || game.timers.freeze > 0 || game.status !== 'playing') {
            return;
        }
        const remaining = [];

        for (let i = 0; i < game.pellets.length; i++) {
            const p = game.pellets[i];
            if (!advanceProjectile(p, dt)) {
                continue;
            }

            // Pellet vs Player
            const pHalf = game.player.size / 2;
            if (Math.abs(p.x - game.player.x) <= pHalf && Math.abs(p.y - game.player.y) <= pHalf) {
                if (game.player.invulnTimer <= 0) {
                    game.player.hearts = Math.max(0, game.player.hearts - 1);
                    game.player.invulnTimer = ARENA_CONSTANTS.hitInvulnSec;
                    game.events.push({ type: 'player_hit', hearts: game.player.hearts, reason: 'enemy_pellet' });
                    if (game.player.hearts <= 0) {
                        game.status = 'defeat';
                        game.events.push({ type: 'defeat', reason: 'player_hearts' });
                    }
                }
                continue;
            }

            // Pellet vs Tile
            const hitTile = resolveProjectileTile(game, p, false);
            if (hitTile === TILE.BASE) {
                game.baseShields = Math.max(0, game.baseShields - 1);
                game.events.push({ type: 'base_hit', baseShields: game.baseShields });
                if (game.baseShields <= 0) {
                    game.status = 'defeat';
                    game.events.push({ type: 'defeat', reason: 'base_shields' });
                }
                continue;
            }
            if (hitTile !== TILE.EMPTY) {
                continue;
            }

            remaining.push(p);
        }

        game.pellets = remaining;
    }

    function applyPowerUp(game, type) {
        if (type === 'freeze') {
            game.timers.freeze = ARENA_CONSTANTS.freezeDurationSec;
        } else if (type === 'shield') {
            if (game.player.hearts < game.player.maxHearts) {
                game.player.hearts += 1;
            } else {
                game.player.invulnTimer = Math.max(game.player.invulnTimer, ARENA_CONSTANTS.shieldDurationSec);
            }
        } else if (type === 'fortress') {
            game.timers.fortress = ARENA_CONSTANTS.fortressDurationSec;
            applyFortressTiles(game, TILE.STEEL);
            if (game.baseShields < game.maxBaseShields) {
                game.baseShields += 1;
            }
        } else if (type === 'turbo') {
            game.timers.turbo = ARENA_CONSTANTS.turboDurationSec;
        }
        game.events.push({ type: 'tank_powerup', powerUp: type });
    }

    function stepCrate(game, dt) {
        if (!game.crate) return;
        game.crate.timer -= dt;
        const dist = Math.hypot(game.crate.x - game.player.x, game.crate.y - game.player.y);
        if (dist <= game.player.size * 0.8) {
            const type = game.crate.type;
            game.crate = null;
            applyPowerUp(game, type);
            return;
        }
        if (game.crate.timer <= 0) {
            game.crate = null;
        }
    }

    function step(game, dtSec, input) {
        const dt = Math.max(0, Math.min(0.1, Number(dtSec) || 0));
        const inp = input && typeof input === 'object' ? input : {};
        game.events = [];

        if (game.status === 'victory' || game.status === 'defeat') {
            return game.events;
        }

        if (game.player.invulnTimer > 0) {
            game.player.invulnTimer = Math.max(0, game.player.invulnTimer - dt);
        }
        if (game.player.fireCooldown > 0) {
            game.player.fireCooldown = Math.max(0, game.player.fireCooldown - dt);
        }
        if (game.timers.spawnTelegraph > 0) {
            game.timers.spawnTelegraph = Math.max(0, game.timers.spawnTelegraph - dt);
        } else if (game.timers.freeze > 0) {
            game.timers.freeze = Math.max(0, game.timers.freeze - dt);
        }
        if (game.timers.turbo > 0) {
            game.timers.turbo = Math.max(0, game.timers.turbo - dt);
        }
        if (game.timers.fortress > 0) {
            game.timers.fortress = Math.max(0, game.timers.fortress - dt);
            if (game.timers.fortress === 0) {
                if (!game.baseSteelActive) {
                    applyFortressTiles(game, TILE.BRICK);
                }
                game.events.push({ type: 'fortress_expired' });
            }
        }
        if (game.timers.coachStripMs > 0) {
            game.timers.coachStripMs = Math.max(0, game.timers.coachStripMs - dt * 1000);
            if (game.timers.coachStripMs === 0) {
                game.coachMessage = null;
            }
        }

        if (game.status === 'wave_clear') {
            if (game.timers.waveAdvanceMs > 0) {
                game.timers.waveAdvanceMs = Math.max(0, game.timers.waveAdvanceMs - dt * 1000);
                if (game.timers.waveAdvanceMs === 0) {
                    if (game.waveIndex + 1 >= ARENA_CONSTANTS.totalWaves) {
                        game.status = 'victory';
                        game.events.push({ type: 'victory' });
                    } else {
                        game.events.push({ type: 'ready_next_wave' });
                    }
                }
            }
            return game.events;
        }

        let moveDir = null;
        if (inp.up) moveDir = 'up';
        else if (inp.down) moveDir = 'down';
        else if (inp.left) moveDir = 'left';
        else if (inp.right) moveDir = 'right';

        if (moveDir) {
            game.player.dir = moveDir;
            moveEntityWithSnap(game.player, moveDir, ARENA_CONSTANTS.playerSpeedPx * dt, game.grid, true);
        }

        const hasDual = game.activePowerUp === 'dual_shot' || game.activePowerUp === 'overcharge';
        const hasTurbo = game.activePowerUp === 'turbo' || game.activePowerUp === 'overcharge' || game.timers.turbo > 0;
        const maxBullets = (hasDual && hasTurbo) ? 4 : (hasDual || hasTurbo) ? 2 : 1;
        const cooldown = hasTurbo ? ARENA_CONSTANTS.turboCooldownSec : ARENA_CONSTANTS.fireCooldownSec;
        const bulletSpeed = hasTurbo
            ? ARENA_CONSTANTS.bulletSpeedPx * ARENA_CONSTANTS.turboBulletSpeedMultiplier
            : ARENA_CONSTANTS.bulletSpeedPx;

        if (inp.fire && game.player.fireCooldown <= 0 && game.bullets.length < maxBullets) {
            const v = dirVector(game.player.dir);
            const offset = game.player.size / 2 + 4;
            if (hasDual && game.bullets.length + 2 <= maxBullets) {
                const px = v.dy !== 0 ? 10 : 0;
                const py = v.dx !== 0 ? 10 : 0;
                game.bullets.push({
                    x: game.player.x + v.dx * offset - px,
                    y: game.player.y + v.dy * offset - py,
                    dir: game.player.dir,
                    speed: bulletSpeed
                });
                game.bullets.push({
                    x: game.player.x + v.dx * offset + px,
                    y: game.player.y + v.dy * offset + py,
                    dir: game.player.dir,
                    speed: bulletSpeed
                });
            } else {
                game.bullets.push({
                    x: game.player.x + v.dx * offset,
                    y: game.player.y + v.dy * offset,
                    dir: game.player.dir,
                    speed: bulletSpeed
                });
            }
            game.player.fireCooldown = cooldown;
            game.events.push({ type: 'tank_fire' });
        }

        stepBullets(game, dt);
        stepEnemies(game, dt);
        stepPellets(game, dt);
        stepCrate(game, dt);
        stepArmoryDoors(game, dt);

        return game.events;
    }

    function getRunSummary(game) {
        const attempts = game.stats.attempts;
        const correctShots = game.stats.correctShots;
        const completed = game.status === 'victory';
        const accuracy = attempts > 0 ? Math.round((correctShots / attempts) * 100) : 0;
        const valid = completed && attempts >= 4;
        const stars = !valid ? 0 : (accuracy >= 95 ? 3 : accuracy >= 80 ? 2 : 1);
        const coins = !valid ? 0 : (stars === 3 ? 60 : stars === 2 ? 40 : 25);

        return {
            completed,
            victory: completed,
            attempts,
            correctShots,
            accuracy,
            stars,
            coins,
            sharpShooter: valid && accuracy >= 95,
            bossDefeated: Boolean(game.stats.bossDefeated),
            maxStreak: game.stats.maxStreak,
            missedItems: game.stats.missedItems.slice(),
            skillBreakdown: game.stats.skillBreakdown,
            standardBreakdown: game.stats.standardBreakdown,
            scheduleUpdates: game.stats.scheduleUpdates.slice()
        };
    }

    const MathTanksLogic = {
        ARENA_CONSTANTS,
        TILE,
        BASE_FORTRESS_TILES,
        ARMORY_DOOR_COLS,
        ENEMY_TYPES,
        WAVE_ROSTERS,
        BOSS_PHASE2_ROSTER,
        ARMORY_POWERUPS,
        STAGES,
        createGame,
        loadWave,
        step,
        getRunSummary
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = MathTanksLogic;
    }
    if (global) {
        global.MathTanksLogic = MathTanksLogic;
    }
})(typeof window !== 'undefined' ? window : globalThis);
