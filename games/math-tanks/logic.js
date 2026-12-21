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
        bulletSpeedPx: 420,
        fireCooldownSec: 0.22,
        enemyPelletSpeedPx: 190,
        spawnTelegraphSec: 0.8,
        waveAdvanceDelayMs: 650,
        coachStripMs: 2400,
        wavesPerStage: 3,
        totalStages: 4,
        totalWaves: 12,
        crateDurationSec: 10,
        freezeDurationSec: 6,
        shieldDurationSec: 7,
        fortressDurationSec: 12,
        turboDurationSec: 10,
        turboCooldownSec: 0.12,
        hitInvulnSec: 1.5,
        relaxedSpeedMultiplier: 0.75
    });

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
            enemies: [],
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
                standardBreakdown: {}
            },
            coachMessage: null,
            events: []
        };
    }

    const SPAWN_COLS = [1, 5, 9, 13];
    const POWERUP_TYPES = ['freeze', 'shield', 'fortress', 'turbo'];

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
        const type = POWERUP_TYPES[Math.floor(game.rng() * POWERUP_TYPES.length)];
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

    function loadWave(game, waveData, opts) {
        const options = opts && typeof opts === 'object' ? opts : {};
        const t = ARENA_CONSTANTS.tilePx;
        const wave = waveData || {};
        const tanks = Array.isArray(wave.tanks) ? wave.tanks : [];
        const isBossWave = Boolean(options.isBossWave);
        const bossPhase2Wave = options.bossPhase2Wave || null;

        if (typeof options.stageIndex === 'number' && options.stageIndex !== game.stageIndex) {
            game.stageIndex = Math.max(0, Math.min(STAGES.length - 1, options.stageIndex));
            game.grid = cloneGrid(game.stageIndex);
            if (game.timers.fortress > 0) {
                applyFortressTiles(game, TILE.STEEL);
            }
        }

        game.status = 'playing';
        game.bullets = [];
        game.pellets = [];
        game.stats.wrongInWave = 0;
        game.timers.spawnTelegraph = ARENA_CONSTANTS.spawnTelegraphSec;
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
            isBossWave,
            bossHp: isBossWave ? 2 : 0,
            bossPhase2Wave
        };

        const baseSpeed = ARENA_CONSTANTS.enemySpeedByGrade[game.grade] || 66;
        const enemySpeed = game.mode === 'relaxed'
            ? baseSpeed * ARENA_CONSTANTS.relaxedSpeedMultiplier
            : baseSpeed;

        game.enemies = tanks.slice(0, 4).map((tankSpec, idx) => {
            const col = SPAWN_COLS[idx % SPAWN_COLS.length];
            const isBossTank = isBossWave && Boolean(tankSpec.correct);
            return {
                id: idx,
                x: col * t + t / 2,
                y: 0 * t + t / 2,
                dir: 'down',
                size: ARENA_CONSTANTS.tankHitboxPx,
                speed: enemySpeed,
                label: tankSpec.label,
                glyph: tankSpec.glyph || null,
                correct: Boolean(tankSpec.correct),
                explain: tankSpec.explain || '',
                alive: true,
                wrongMarked: false,
                isBoss: isBossTank,
                moveTimer: 0.8 + idx * 0.35,
                fireTimer: 1.6 + idx * 0.55
            };
        });
    }

    function applyBossPhase2(game) {
        const next = game.waveState && game.waveState.bossPhase2Wave;
        if (!next) return;
        game.waveState.key = next.key || game.waveState.key;
        game.waveState.standard = next.standard || game.waveState.standard;
        game.waveState.skillId = next.skillId || game.waveState.skillId;
        game.waveState.prompt = next.prompt || game.waveState.prompt;
        game.waveState.speechText = next.speechText || next.prompt || '';
        game.waveState.reconstructMeta = next.reconstructMeta || game.waveState.reconstructMeta;
        game.waveState.targetsLeft = next.targetsNeeded || 1;
        game.stats.wrongInWave = 0;

        const nextTanks = Array.isArray(next.tanks) ? next.tanks : [];
        for (let i = 0; i < game.enemies.length && i < nextTanks.length; i++) {
            const spec = nextTanks[i];
            game.enemies[i].label = spec.label;
            game.enemies[i].glyph = spec.glyph || null;
            game.enemies[i].correct = Boolean(spec.correct);
            game.enemies[i].explain = spec.explain || '';
            game.enemies[i].alive = true;
            game.enemies[i].wrongMarked = false;
            game.enemies[i].isBoss = Boolean(spec.correct);
        }
        game.events.push({ type: 'boss_phase_2', prompt: game.waveState.prompt });
    }

    function handleEnemyHit(game, enemy) {
        const ws = game.waveState;
        if (!ws) return;

        // Already marked wrong -> harmless ricochet
        if (enemy.wrongMarked) {
            game.events.push({ type: 'tank_ricochet', x: enemy.x, y: enemy.y, repeat: true });
            return;
        }

        game.stats.attempts += 1;

        if (enemy.correct) {
            game.stats.correctShots += 1;
            game.stats.streak += 1;
            if (game.stats.streak > game.stats.maxStreak) {
                game.stats.maxStreak = game.stats.streak;
            }
            recordSkillStat(game.stats.skillBreakdown, ws.skillId, true);
            recordSkillStat(game.stats.standardBreakdown, ws.standard, true);

            if (game.stats.streak > 0 && game.stats.streak % 3 === 0) {
                spawnPowerUpCrate(game);
            }

            // Boss wave 2-hit handling
            if (ws.isBossWave && ws.bossHp > 1) {
                ws.bossHp -= 1;
                game.coachMessage = {
                    kind: 'good',
                    text: enemy.explain || 'Direct hit on Commander Tank! Finish Phase 2!'
                };
                game.timers.coachStripMs = ARENA_CONSTANTS.coachStripMs;
                game.events.push({ type: 'tank_pop', x: enemy.x, y: enemy.y, bossHit: 1 });
                applyBossPhase2(game);
                return;
            }

            enemy.alive = false;
            ws.targetsLeft = Math.max(0, ws.targetsLeft - 1);
            game.coachMessage = {
                kind: 'good',
                text: enemy.explain || 'Direct hit!'
            };
            game.timers.coachStripMs = ARENA_CONSTANTS.coachStripMs;
            game.events.push({ type: 'tank_pop', x: enemy.x, y: enemy.y });

            if (ws.targetsLeft === 0) {
                if (ws.isBossWave) {
                    ws.bossHp = 0;
                    game.stats.bossDefeated = true;
                }
                for (let i = 0; i < game.enemies.length; i++) {
                    game.enemies[i].alive = false;
                }
                game.bullets = [];
                game.pellets = [];
                game.status = 'wave_clear';
                game.timers.waveAdvanceMs = ARENA_CONSTANTS.waveAdvanceDelayMs;
                game.events.push({ type: 'wave_clear', waveIndex: game.waveIndex });
            }
            return;
        }

        // Wrong shot handling
        enemy.wrongMarked = true;
        game.stats.wrongInWave += 1;
        game.stats.streak = 0;
        recordSkillStat(game.stats.skillBreakdown, ws.skillId, false);
        recordSkillStat(game.stats.standardBreakdown, ws.standard, false);

        const correctLabels = game.enemies.filter((e) => e.correct).map((e) => e.label).join(' / ');
        game.stats.missedItems.push({
            item: `${ws.prompt} — ${correctLabels}`,
            key: ws.key,
            answer: correctLabels,
            chosen: enemy.label,
            prompt: ws.prompt,
            explain: enemy.explain,
            standard: ws.standard,
            skillId: ws.skillId,
            meta: ws.reconstructMeta
        });

        game.coachMessage = {
            kind: 'warn',
            text: enemy.explain || `${enemy.label} is not the target.`
        };
        game.timers.coachStripMs = ARENA_CONSTANTS.coachStripMs;
        game.events.push({ type: 'tank_ricochet', x: enemy.x, y: enemy.y, wrongInWave: game.stats.wrongInWave });

        if (game.stats.wrongInWave >= 2 && game.mode !== 'relaxed') {
            game.player.hearts = Math.max(0, game.player.hearts - 1);
            game.player.invulnTimer = ARENA_CONSTANTS.hitInvulnSec;
            game.events.push({ type: 'player_hit', hearts: game.player.hearts, reason: 'wrong_shot' });
            if (game.player.hearts <= 0) {
                game.status = 'defeat';
                game.events.push({ type: 'defeat', reason: 'player_hearts' });
            }
        }
    }

    function dirVector(dir) {
        if (dir === 'left') return { dx: -1, dy: 0 };
        if (dir === 'right') return { dx: 1, dy: 0 };
        if (dir === 'down') return { dx: 0, dy: 1 };
        return { dx: 0, dy: -1 };
    }

    function stepBullets(game, dt) {
        const t = ARENA_CONSTANTS.tilePx;
        const maxW = ARENA_CONSTANTS.cols * t;
        const maxH = ARENA_CONSTANTS.rows * t;
        const remainingBullets = [];

        for (let i = 0; i < game.bullets.length; i++) {
            const b = game.bullets[i];
            const v = dirVector(b.dir);
            b.x += v.dx * b.speed * dt;
            b.y += v.dy * b.speed * dt;

            if (b.x < 0 || b.x >= maxW || b.y < 0 || b.y >= maxH) {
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
            const col = Math.floor(b.x / t);
            const row = Math.floor(b.y / t);
            const tile = game.grid[row] && game.grid[row][col];

            if (tile === TILE.BRICK) {
                game.grid[row][col] = TILE.BRICK_DAMAGED;
                game.events.push({ type: 'tank_brick', col, row, destroyed: false });
                continue;
            }
            if (tile === TILE.BRICK_DAMAGED) {
                game.grid[row][col] = TILE.EMPTY;
                game.events.push({ type: 'tank_brick', col, row, destroyed: true });
                continue;
            }
            if (tile === TILE.STEEL) {
                game.events.push({ type: 'tank_steel', col, row });
                continue;
            }
            if (tile === TILE.BASE) {
                continue;
            }

            // Bullet vs Enemy Tank (only when spawn telegraph has finished)
            if (game.timers.spawnTelegraph <= 0 && game.status === 'playing') {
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
        if (game.timers.spawnTelegraph > 0 || game.timers.freeze > 0 || game.status !== 'playing') {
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
        if (game.timers.freeze > 0 || game.status !== 'playing') {
            return;
        }
        const t = ARENA_CONSTANTS.tilePx;
        const maxW = ARENA_CONSTANTS.cols * t;
        const maxH = ARENA_CONSTANTS.rows * t;
        const remaining = [];

        for (let i = 0; i < game.pellets.length; i++) {
            const p = game.pellets[i];
            const v = dirVector(p.dir);
            p.x += v.dx * p.speed * dt;
            p.y += v.dy * p.speed * dt;

            if (p.x < 0 || p.x >= maxW || p.y < 0 || p.y >= maxH) {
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
            const col = Math.floor(p.x / t);
            const row = Math.floor(p.y / t);
            const tile = game.grid[row] && game.grid[row][col];

            if (tile === TILE.BRICK) {
                game.grid[row][col] = TILE.BRICK_DAMAGED;
                continue;
            }
            if (tile === TILE.BRICK_DAMAGED) {
                game.grid[row][col] = TILE.EMPTY;
                continue;
            }
            if (tile === TILE.STEEL) {
                continue;
            }
            if (tile === TILE.BASE) {
                game.baseShields = Math.max(0, game.baseShields - 1);
                game.events.push({ type: 'base_hit', baseShields: game.baseShields });
                if (game.baseShields <= 0) {
                    game.status = 'defeat';
                    game.events.push({ type: 'defeat', reason: 'base_shields' });
                }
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
        }
        if (game.timers.freeze > 0) {
            game.timers.freeze = Math.max(0, game.timers.freeze - dt);
        }
        if (game.timers.turbo > 0) {
            game.timers.turbo = Math.max(0, game.timers.turbo - dt);
        }
        if (game.timers.fortress > 0) {
            game.timers.fortress = Math.max(0, game.timers.fortress - dt);
            if (game.timers.fortress === 0) {
                applyFortressTiles(game, TILE.BRICK);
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

        const maxBullets = game.timers.turbo > 0 ? 2 : 1;
        const cooldown = game.timers.turbo > 0 ? ARENA_CONSTANTS.turboCooldownSec : ARENA_CONSTANTS.fireCooldownSec;
        if (inp.fire && game.player.fireCooldown <= 0 && game.bullets.length < maxBullets) {
            const v = dirVector(game.player.dir);
            const offset = game.player.size / 2 + 4;
            game.bullets.push({
                x: game.player.x + v.dx * offset,
                y: game.player.y + v.dy * offset,
                dir: game.player.dir,
                speed: ARENA_CONSTANTS.bulletSpeedPx
            });
            game.player.fireCooldown = cooldown;
            game.events.push({ type: 'tank_fire' });
        }

        stepBullets(game, dt);
        stepEnemies(game, dt);
        stepPellets(game, dt);
        stepCrate(game, dt);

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
            standardBreakdown: game.stats.standardBreakdown
        };
    }

    const MathTanksLogic = {
        ARENA_CONSTANTS,
        TILE,
        BASE_FORTRESS_TILES,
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
