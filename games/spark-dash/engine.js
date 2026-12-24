(function (global) {
    'use strict';

    const ENGINE_CONSTANTS = Object.freeze({
        canvasWidth: 1280,
        canvasHeight: 600,
        promptBandHeight: 96,
        tierSpacingPx: 110,
        fixedDt: 1 / 60,
        maxFrameDt: 0.05,
        homingDashSec: 0.14,
        invulnSec: 1.5,
        maxRingScatter: 10,
        goldenAuraRings: 25,
        clankbotBounceVy: -340,
        clankbotScore: 100,
        clankbotHitRadius: 36,
        ringScore: 10,
        hitSpeedDip: 185,
        stumbleSec: 0.35,
        ringScatterLife: 1.4,
        ringScatterGravity: 980,
        timedDashSec: 150,
        detourBannerSec: 4.0,
        actCruiseMultipliers: Object.freeze([1.0, 1.15, 1.30]),
        actForkCounts: Object.freeze([3, 4, 3]),
        bossMaxHp: 3,
        bossHitFlashSec: 0.45,
        groundY: 540,
        boltHalfHeight: 28,
        baseSpeed: 390,
        focusCruiseSpeed: 88,
        machBoostSpeed: 760,
        machBoostSec: 0.85,
        gravity: 1550,
        jumpVy: -610,
        coyoteTimeSec: 0.10,
        jumpBufferSec: 0.10,
        jumpCutMultiplier: 0.45,
        springVy: -820,
        springRadius: 30,
        uphillDragFactor: 140,
        downhillBoostFactor: 260,
        minPlatformSpeed: 185,
        maxSlopeSpeed: 640,
        loopMinSpeed: 480,
        loopRadius: 110,
        speedPadWidth: 72,
        flatSegmentLength: 620,
        hillSegmentLength: 1400,
        hillAmplitude: 68,
        loopSegmentLength: 1100,
        machBoostLoopClearancePx: 180,
        machBoostForkClearancePx: 240,
        forkSegmentLength: 520,
        detourSegmentLength: 420
    });

    function getSegmentsArray(stateOrSegments) {
        if (Array.isArray(stateOrSegments)) return stateOrSegments;
        if (stateOrSegments && Array.isArray(stateOrSegments.segments)) return stateOrSegments.segments;
        return [];
    }

    function getSegmentAt(stateOrSegments, x) {
        const segs = getSegmentsArray(stateOrSegments);
        for (let i = 0; i < segs.length; i++) {
            const s = segs[i];
            if (x >= s.startX && x <= s.endX) return s;
        }
        return null;
    }

    function groundY(stateOrSegments, x) {
        const seg = getSegmentAt(stateOrSegments, x);
        if (seg && seg.type === 'hill' && seg.length > 0) {
            const u = (x - seg.startX) / seg.length;
            const amp = Number(seg.amplitude) || ENGINE_CONSTANTS.hillAmplitude;
            return ENGINE_CONSTANTS.groundY - amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * u));
        }
        return ENGINE_CONSTANTS.groundY;
    }

    function groundSlope(stateOrSegments, x) {
        const seg = getSegmentAt(stateOrSegments, x);
        if (seg && seg.type === 'hill' && seg.length > 0) {
            const u = (x - seg.startX) / seg.length;
            const amp = Number(seg.amplitude) || ENGINE_CONSTANTS.hillAmplitude;
            // d/dx of [groundY - amp * (0.5 - 0.5 * cos(2*pi*u))]
            // = -amp * (pi / length) * sin(2*pi*u)
            // Negative slope = uphill in Canvas Y-down coords; positive = downhill.
            return -(amp * Math.PI / seg.length) * Math.sin(2 * Math.PI * u);
        }
        return 0;
    }

    function getTierLayout(choiceCount) {
        const count = (choiceCount === 3 || choiceCount === 4) ? choiceCount : 4;
        const topBound = ENGINE_CONSTANTS.promptBandHeight;
        const bottomBound = ENGINE_CONSTANTS.canvasHeight - 16;
        const avail = bottomBound - topBound;
        const slotHeight = Math.min(ENGINE_CONSTANTS.tierSpacingPx, Math.floor(avail / count));
        const totalHeight = slotHeight * count;
        const startY = topBound + Math.floor((avail - totalHeight) / 2);

        const tiers = [];
        for (let i = 0; i < count; i++) {
            const top = startY + i * slotHeight;
            const bottom = top + slotHeight - 8;
            tiers.push({
                index: i,
                top,
                bottom,
                centerY: Math.round((top + bottom) / 2),
                height: bottom - top
            });
        }
        return tiers;
    }

    function getActForFork(forkIndex) {
        const counts = ENGINE_CONSTANTS.actForkCounts;
        const act1End = counts[0];
        const act2End = counts[0] + counts[1];
        if (forkIndex < act1End) return 1;
        if (forkIndex < act2End) return 2;
        return 3;
    }

    function getActCruiseMultiplier(act) {
        const mults = ENGINE_CONSTANTS.actCruiseMultipliers;
        const idx = Math.max(0, Math.min(mults.length - 1, act - 1));
        return mults[idx];
    }

    function appendSegmentPair(segments, rings, clankbots, promptItem, forkIndex, startX, botSeqRef) {
        let x = startX;
        const act = getActForFork(forkIndex);
        const isLoop = (forkIndex % 2) === 1;
        const droppedByBoss = act === 3;

        if (isLoop) {
            const loopStart = x;
            const loopLen = ENGINE_CONSTANTS.loopSegmentLength;
            const radius = ENGINE_CONSTANTS.loopRadius;
            const centerDx = 280;
            const loopSeg = {
                type: 'loop',
                forkIndex,
                act,
                startX: loopStart,
                length: loopLen,
                endX: loopStart + loopLen,
                speedPad: {
                    dx: 90,
                    width: ENGINE_CONSTANTS.speedPadWidth
                },
                loopCenter: {
                    dx: centerDx,
                    radius
                },
                loopCompleted: false,
                springs: []
            };
            segments.push(loopSeg);
            const cx = loopStart + centerDx;
            const cy = ENGINE_CONSTANTS.groundY - radius;
            for (let r = 0; r < 6; r++) {
                const theta = (Math.PI * 2 * (r + 1)) / 7;
                rings.push({
                    x: cx + (radius - 32) * Math.sin(theta),
                    y: cy + (radius - 32) * Math.cos(theta),
                    collected: false
                });
            }
            const buzzX = loopStart + 440;
            clankbots.push({
                id: `cb_${++botSeqRef.val}`,
                type: 'buzz',
                segIndex: segments.length - 1,
                baseX: buzzX,
                baseY: ENGINE_CONSTANTS.groundY - 128,
                x: buzzX,
                y: ENGINE_CONSTANTS.groundY - 128,
                minX: loopStart + 405,
                maxX: loopStart + 485,
                vx: 50,
                hoverAmp: 16,
                hoverPhase: forkIndex * 1.1,
                droppedByBoss,
                defeated: false
            });
            x += loopLen;
        } else {
            const hillStart = x;
            const hillLen = ENGINE_CONSTANTS.hillSegmentLength;
            const hillSeg = {
                type: 'hill',
                forkIndex,
                act,
                startX: hillStart,
                length: hillLen,
                endX: hillStart + hillLen,
                amplitude: ENGINE_CONSTANTS.hillAmplitude,
                springs: [
                    { dx: 660, bounceTimer: 0 }
                ]
            };
            segments.push(hillSeg);
            for (let r = 0; r < 4; r++) {
                const rx = hillStart + 180 + r * 110;
                const ry = groundY([hillSeg], rx) - 46;
                rings.push({
                    x: rx,
                    y: ry,
                    collected: false
                });
            }
            const rollerX = hillStart + 390;
            const rollerY = groundY([hillSeg], rollerX) - 22;
            clankbots.push({
                id: `cb_${++botSeqRef.val}`,
                type: 'roller',
                segIndex: segments.length - 1,
                baseX: rollerX,
                baseY: rollerY,
                x: rollerX,
                y: rollerY,
                minX: hillStart + 320,
                maxX: hillStart + 460,
                vx: 65,
                hoverAmp: 0,
                hoverPhase: 0,
                droppedByBoss,
                defeated: false
            });
            const buzzX = hillStart + 250;
            const buzzBaseY = groundY([hillSeg], buzzX) - 124;
            clankbots.push({
                id: `cb_${++botSeqRef.val}`,
                type: 'buzz',
                segIndex: segments.length - 1,
                baseX: buzzX,
                baseY: buzzBaseY,
                x: buzzX,
                y: buzzBaseY,
                minX: hillStart + 190,
                maxX: hillStart + 310,
                vx: 55,
                hoverAmp: 18,
                hoverPhase: forkIndex * 0.9,
                droppedByBoss,
                defeated: false
            });
            // Act 2+ adds an extra patrolling Clankbot for heightened intensity
            if (act >= 2) {
                const extraX = hillStart + 560;
                const extraY = groundY([hillSeg], extraX) - 22;
                clankbots.push({
                    id: `cb_${++botSeqRef.val}`,
                    type: 'roller',
                    segIndex: segments.length - 1,
                    baseX: extraX,
                    baseY: extraY,
                    x: extraX,
                    y: extraY,
                    minX: hillStart + 500,
                    maxX: hillStart + 620,
                    vx: -72,
                    hoverAmp: 0,
                    hoverPhase: 0,
                    droppedByBoss,
                    defeated: false
                });
            }
            x += hillLen;
        }

        const forkStart = x;
        const forkLen = ENGINE_CONSTANTS.forkSegmentLength;
        segments.push({
            type: 'fork',
            forkIndex,
            act,
            startX: forkStart,
            length: forkLen,
            focusStartX: forkStart,
            gateX: forkStart + forkLen - 60,
            endX: forkStart + forkLen,
            promptItem,
            tiers: getTierLayout(promptItem.choices.length)
        });
        x += forkLen;

        return x;
    }

    function buildSegments(prompts, isPracticeDrill) {
        const segments = [];
        const rings = [];
        const clankbots = [];
        let x = 0;
        const botSeqRef = { val: 0 };

        if (isPracticeDrill) {
            const forkLen = ENGINE_CONSTANTS.forkSegmentLength;
            for (let i = 0; i < prompts.length; i++) {
                const startX = x;
                segments.push({
                    type: 'fork',
                    forkIndex: i,
                    act: 1,
                    startX,
                    length: forkLen,
                    focusStartX: startX,
                    gateX: startX + forkLen - 60,
                    endX: startX + forkLen,
                    promptItem: prompts[i],
                    tiers: getTierLayout(prompts[i].choices.length)
                });
                x += forkLen;
            }
            return { segments, rings, clankbots, totalLength: x, botSeq: 0 };
        }

        for (let i = 0; i < prompts.length; i++) {
            x = appendSegmentPair(segments, rings, clankbots, prompts[i], i, x, botSeqRef);
        }

        return { segments, rings, clankbots, totalLength: x, botSeq: botSeqRef.val };
    }

    function createRun(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const prompts = Array.isArray(opts.prompts) ? opts.prompts.slice() : [];
        const isPracticeDrill = Boolean(opts.isPracticeDrill);
        const reserveQueue = isPracticeDrill ? [] : (Array.isArray(opts.reservePrompts) ? opts.reservePrompts.slice() : []);
        const mode = isPracticeDrill ? 'relaxed' : (opts.mode === 'relaxed' ? 'relaxed' : 'timed');
        const grade = (Number(opts.grade) === 3 || Number(opts.grade) === 4 || Number(opts.grade) === 5)
            ? Number(opts.grade)
            : 4;
        const zone = opts.zone || 'emerald_circuit';

        const promptByKey = {};
        for (let i = 0; i < prompts.length; i++) {
            if (prompts[i] && prompts[i].key) promptByKey[prompts[i].key] = prompts[i];
        }

        const built = buildSegments(prompts, isPracticeDrill);
        const startTierLayout = prompts.length > 0 ? getTierLayout(prompts[0].choices.length) : getTierLayout(4);
        const startX = isPracticeDrill ? 0 : 120;
        const initialY = groundY(built.segments, startX) - ENGINE_CONSTANTS.boltHalfHeight;
        const initialAct = isPracticeDrill ? 1 : getActForFork(0);
        const initialMult = isPracticeDrill ? 1.0 : getActCruiseMultiplier(initialAct);

        return {
            phase: prompts.length > 0 ? 'running' : 'ended',
            mode,
            isPracticeDrill,
            grade,
            zone,
            prompts,
            reserveQueue,
            promptByKey,
            recycleCursor: 0,
            splicedBossForks: 0,
            botSeq: built.botSeq,
            segments: built.segments,
            ringsList: built.rings,
            clankbots: built.clankbots,
            ringScatter: [],
            burstEvents: [],
            eventSeq: 0,
            clankbotsDefeated: 0,
            totalLength: built.totalLength,
            currentForkIndex: 0,
            act: initialAct,
            actCruiseMultiplier: initialMult,
            bossActive: false,
            bossHp: isPracticeDrill ? 0 : ENGINE_CONSTANTS.bossMaxHp,
            bossMaxHp: isPracticeDrill ? 0 : ENGINE_CONSTANTS.bossMaxHp,
            bossDefeated: false,
            bossHitFlashTimer: 0,
            victory: false,
            defeat: false,
            endReason: prompts.length === 0 ? (isPracticeDrill ? 'practice_drill' : 'completed') : null,
            activePrompt: prompts[0] || null,
            activeTiers: startTierLayout,
            player: {
                x: startX,
                y: initialY,
                vy: 0,
                onGround: true,
                coyoteTimer: 0,
                jumpBufferTimer: 0,
                spinning: false,
                invulnTimer: 0,
                stumbleTimer: 0,
                tilt: Math.atan(groundSlope(built.segments, startX)),
                startY: initialY,
                targetY: initialY,
                speed: ENGINE_CONSTANTS.baseSpeed * initialMult,
                speedPadBoostTimer: 0,
                tierIndex: -1,
                selectedTier: -1,
                pendingCommitTier: null,
                homingTimer: 0,
                runCycle: 0
            },
            loop: null,
            loopsCompleted: 0,
            cameraX: 0,
            accumulator: 0,
            elapsedSec: 0,
            timeRemainingSec: mode === 'timed' ? ENGINE_CONSTANTS.timedDashSec : null,
            detourTimer: 0,
            machBoostTimer: 0,
            detour: null,
            score: 0,
            rings: 0,
            goldenAura: false,
            correct: 0,
            attempts: 0,
            streak: 0,
            maxStreak: 0,
            missedItems: [],
            skillBreakdown: {},
            standardBreakdown: {},
            scheduleUpdates: [],
            completed: prompts.length === 0
        };
    }

    function jump(state) {
        if (!state || state.phase !== 'running' || state.loop) return false;
        if (state.player.onGround || state.player.coyoteTimer > 0) {
            state.player.vy = ENGINE_CONSTANTS.jumpVy;
            state.player.onGround = false;
            state.player.coyoteTimer = 0;
            state.player.jumpBufferTimer = 0;
            state.player.tilt = 0;
            return true;
        }
        state.player.jumpBufferTimer = ENGINE_CONSTANTS.jumpBufferSec;
        return false;
    }

    function releaseJump(state) {
        if (!state || state.phase !== 'running' || state.loop || !state.player) return false;
        if (state.player.vy < 0) {
            state.player.vy *= ENGINE_CONSTANTS.jumpCutMultiplier;
            return true;
        }
        return false;
    }

    function getForkSegment(state, index) {
        for (let i = 0; i < state.segments.length; i++) {
            const seg = state.segments[i];
            if (seg.type === 'fork' && seg.forkIndex === index) return seg;
        }
        return null;
    }

    // Furthest x Mach-Boost may carry Bolt, so it always hands control back to
    // `running` before the next loop's entry or the next fork's focus start.
    function getMachBoostLimitX(state) {
        const curFork = getForkSegment(state, state.currentForkIndex);
        if (!curFork) return Infinity;
        const segs = getSegmentsArray(state);
        let limit = Infinity;
        for (let i = 0; i < segs.length; i++) {
            const seg = segs[i];
            if (seg.startX < curFork.endX) continue;
            if (seg.type === 'loop' && seg.loopCenter && !seg.loopCompleted) {
                const entryX = seg.startX + seg.loopCenter.dx - ENGINE_CONSTANTS.machBoostLoopClearancePx;
                limit = Math.min(limit, entryX);
            } else if (seg.type === 'fork' && typeof seg.focusStartX === 'number') {
                const focusX = seg.focusStartX - ENGINE_CONSTANTS.machBoostForkClearancePx;
                limit = Math.min(limit, focusX);
            }
        }
        return limit;
    }

    function recordBreakdown(map, key, isCorrect) {
        if (!key) return;
        if (!map[key]) map[key] = { correct: 0, total: 0 };
        map[key].total += 1;
        if (isCorrect) map[key].correct += 1;
    }

    function spliceBossPursuitFork(state) {
        let nextPrompt = null;
        if (state.reserveQueue && state.reserveQueue.length > 0) {
            nextPrompt = state.reserveQueue.shift();
        } else if (state.missedItems && state.missedItems.length > 0) {
            const missed = state.missedItems[state.recycleCursor % state.missedItems.length];
            state.recycleCursor += 1;
            if (missed && missed.key && state.promptByKey && state.promptByKey[missed.key]) {
                nextPrompt = Object.assign({}, state.promptByKey[missed.key]);
            }
        }
        if (!nextPrompt && state.prompts.length > 0) {
            nextPrompt = Object.assign({}, state.prompts[state.recycleCursor % state.prompts.length]);
            state.recycleCursor += 1;
        }
        if (!nextPrompt) return null;

        const newForkIndex = state.prompts.length;
        state.prompts.push(nextPrompt);
        if (nextPrompt.key && state.promptByKey) state.promptByKey[nextPrompt.key] = nextPrompt;

        const botSeqRef = { val: state.botSeq || 0 };
        state.totalLength = appendSegmentPair(
            state.segments,
            state.ringsList,
            state.clankbots,
            nextPrompt,
            newForkIndex,
            state.totalLength,
            botSeqRef
        );
        state.botSeq = botSeqRef.val;
        state.splicedBossForks += 1;
        return nextPrompt;
    }

    function triggerTimeoutDefeat(state) {
        state.phase = 'ended';
        state.timeRemainingSec = 0;
        state.completed = false;
        state.bossDefeated = false;
        state.bossActive = false;
        state.victory = false;
        state.defeat = true;
        state.endReason = 'timeout';
        state.activePrompt = null;
        state.detour = null;
        state.detourTimer = 0;
        state.player.speed = 0;
        state.player.vy = 0;
        state.player.pendingCommitTier = null;
        state.player.homingTimer = 0;
        state.loop = null;
    }

    function advanceAfterFork(state) {
        if (state.bossDefeated) {
            state.phase = 'ended';
            state.completed = true;
            state.bossDefeated = true;
            state.victory = true;
            state.defeat = false;
            state.endReason = 'victory';
            state.bossActive = false;
            state.activePrompt = null;
            state.detour = null;
            state.detourTimer = 0;
            state.player.speed = 0;
            return;
        }
        const nextIdx = state.currentForkIndex + 1;
        if (nextIdx >= state.prompts.length) {
            state.phase = 'ended';
            state.completed = true;
            state.defeat = false;
            if (state.isPracticeDrill) {
                state.bossDefeated = false;
                state.bossActive = false;
                state.victory = false;
                state.endReason = 'practice_drill';
            } else {
                state.endReason = state.victory ? 'victory' : 'completed';
            }
            state.activePrompt = null;
            state.detour = null;
            state.detourTimer = 0;
            state.player.speed = 0;
            return;
        }
        state.currentForkIndex = nextIdx;
        state.act = state.isPracticeDrill ? 1 : getActForFork(nextIdx);
        state.actCruiseMultiplier = state.isPracticeDrill ? 1.0 : getActCruiseMultiplier(state.act);
        if (!state.isPracticeDrill && state.act === 3 && !state.bossDefeated) {
            state.bossActive = true;
        }
        state.activePrompt = state.prompts[nextIdx];
        state.activeTiers = getTierLayout(state.activePrompt.choices.length);
        state.detour = null;
        state.detourTimer = 0;
        state.player.tierIndex = -1;
        state.player.selectedTier = -1;
        state.player.pendingCommitTier = null;
        state.player.targetY = ENGINE_CONSTANTS.groundY - ENGINE_CONSTANTS.boltHalfHeight;
        state.player.y = groundY(state, state.player.x) - ENGINE_CONSTANTS.boltHalfHeight;
        state.player.vy = 0;
        state.player.onGround = true;
        state.player.tilt = Math.atan(groundSlope(state, state.player.x));
        state.player.speed = ENGINE_CONSTANTS.baseSpeed * state.actCruiseMultiplier;
        state.loop = null;
        state.phase = 'running';
    }

    function tickSprings(state, dt) {
        const seg = getSegmentAt(state, state.player.x);
        if (!seg || !Array.isArray(seg.springs)) return;
        for (let i = 0; i < seg.springs.length; i++) {
            const sp = seg.springs[i];
            if (sp.bounceTimer > 0) sp.bounceTimer = Math.max(0, sp.bounceTimer - dt);
            const wx = seg.startX + sp.dx;
            const wy = groundY(state, wx);
            if (
                Math.abs(state.player.x - wx) <= ENGINE_CONSTANTS.springRadius &&
                state.player.y >= wy - ENGINE_CONSTANTS.boltHalfHeight - 24 &&
                state.player.y <= wy + 12 &&
                state.player.vy >= -40
            ) {
                state.player.vy = ENGINE_CONSTANTS.springVy;
                state.player.onGround = false;
                state.player.tilt = 0;
                state.player.speed = Math.max(state.player.speed, ENGINE_CONSTANTS.minPlatformSpeed);
                sp.bounceTimer = 0.25;
            }
        }
    }

    function setSpinning(state, active) {
        if (!state || !state.player) return false;
        state.player.spinning = Boolean(active);
        return state.player.spinning;
    }

    function emitBurst(state, payload) {
        state.eventSeq = (state.eventSeq || 0) + 1;
        state.burstEvents.push(Object.assign({
            id: state.eventSeq,
            time: state.elapsedSec
        }, payload));
        if (state.burstEvents.length > 64) {
            state.burstEvents.shift();
        }
    }

    function isSpinOrBoostAttacking(state) {
        return (
            !state.player.onGround ||
            Boolean(state.player.spinning) ||
            state.phase === 'mach_boost' ||
            state.player.homingTimer > 0
        );
    }

    function spawnRingScatter(state, count) {
        for (let i = 0; i < count; i++) {
            const spread = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
            const angle = -Math.PI / 2 + spread * 1.15;
            const speed = 200 + (i % 3) * 65;
            state.ringScatter.push({
                x: state.player.x,
                y: state.player.y - 10,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 90,
                age: 0,
                life: ENGINE_CONSTANTS.ringScatterLife,
                collectible: false
            });
        }
    }

    function tickRingScatter(state, dt) {
        if (!Array.isArray(state.ringScatter) || state.ringScatter.length === 0) return;
        for (let i = state.ringScatter.length - 1; i >= 0; i--) {
            const r = state.ringScatter[i];
            r.age += dt;
            if (r.age >= r.life) {
                state.ringScatter.splice(i, 1);
                continue;
            }
            r.vy += ENGINE_CONSTANTS.ringScatterGravity * dt;
            r.x += r.vx * dt;
            r.y += r.vy * dt;
            const gy = groundY(state, r.x) - 10;
            if (r.y > gy && r.vy > 0) {
                r.y = gy;
                r.vy = -r.vy * 0.55;
            }
        }
    }

    function tickClankbots(state, dt) {
        if (!Array.isArray(state.clankbots) || state.clankbots.length === 0) return;
        const canCollide = !state.loop && (state.phase === 'running' || state.phase === 'mach_boost' || state.player.homingTimer > 0);
        const hitR = ENGINE_CONSTANTS.clankbotHitRadius;

        for (let i = 0; i < state.clankbots.length; i++) {
            const bot = state.clankbots[i];
            if (bot.defeated) continue;

            // Patrol movement
            if (bot.vx !== 0) {
                bot.x += bot.vx * dt;
                if (bot.x <= bot.minX) {
                    bot.x = bot.minX;
                    bot.vx = Math.abs(bot.vx);
                } else if (bot.x >= bot.maxX) {
                    bot.x = bot.maxX;
                    bot.vx = -Math.abs(bot.vx);
                }
            }
            if (bot.type === 'roller') {
                bot.y = groundY(state, bot.x) - 22;
            } else {
                bot.hoverPhase += dt * 3.2;
                bot.y = bot.baseY + Math.sin(bot.hoverPhase) * bot.hoverAmp;
            }

            if (!canCollide) continue;
            const dx = state.player.x - bot.x;
            const dy = state.player.y - bot.y;
            if (Math.abs(dx) > hitR || Math.abs(dy) > hitR) continue;

            if (isSpinOrBoostAttacking(state)) {
                bot.defeated = true;
                state.clankbotsDefeated += 1;
                state.score += ENGINE_CONSTANTS.clankbotScore;
                state.player.vy = ENGINE_CONSTANTS.clankbotBounceVy;
                state.player.onGround = false;
                emitBurst(state, {
                    type: 'clankbot_defeat',
                    botType: bot.type,
                    x: bot.x,
                    y: bot.y,
                    score: ENGINE_CONSTANTS.clankbotScore
                });
            } else if (state.player.invulnTimer <= 0) {
                state.player.invulnTimer = ENGINE_CONSTANTS.invulnSec;
                state.player.speed = Math.min(state.player.speed, ENGINE_CONSTANTS.hitSpeedDip);
                if (state.rings >= 1) {
                    const lost = Math.min(state.rings, ENGINE_CONSTANTS.maxRingScatter);
                    state.rings -= lost;
                    state.goldenAura = state.rings >= ENGINE_CONSTANTS.goldenAuraRings;
                    spawnRingScatter(state, lost);
                    emitBurst(state, {
                        type: 'ring_scatter',
                        botType: bot.type,
                        x: state.player.x,
                        y: state.player.y,
                        count: lost
                    });
                } else {
                    state.player.stumbleTimer = ENGINE_CONSTANTS.stumbleSec;
                    emitBurst(state, {
                        type: 'stumble',
                        botType: bot.type,
                        x: state.player.x,
                        y: state.player.y
                    });
                }
            }
        }
    }

    function tickFixed(state, dt) {
        if (state.phase === 'ended') return;
        state.elapsedSec += dt;

        // Timed Dash countdown ticks during active play and pauses during Detour
        if (
            state.mode === 'timed' &&
            (state.phase === 'running' || state.phase === 'focus_cruise' || state.phase === 'mach_boost')
        ) {
            state.timeRemainingSec = Math.max(0, state.timeRemainingSec - dt);
            if (state.timeRemainingSec <= 0) {
                triggerTimeoutDefeat(state);
                return;
            }
        }

        if (state.player.invulnTimer > 0) {
            state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);
        }
        if (state.player.stumbleTimer > 0) {
            state.player.stumbleTimer = Math.max(0, state.player.stumbleTimer - dt);
        }
        if (state.bossHitFlashTimer > 0) {
            state.bossHitFlashTimer = Math.max(0, state.bossHitFlashTimer - dt);
        }

        // Smooth eased arc homing snap toward selected tier or ground
        if (state.player.homingTimer > 0) {
            state.player.homingTimer = Math.max(0, state.player.homingTimer - dt);
            const rawT = 1 - (state.player.homingTimer / ENGINE_CONSTANTS.homingDashSec);
            const easedT = 1 - Math.pow(1 - rawT, 3);
            const arcLift = Math.sin(rawT * Math.PI) * 18;
            state.player.y = state.player.startY + (state.player.targetY - state.player.startY) * easedT - arcLift;
            if (state.player.homingTimer <= 0) {
                state.player.y = state.player.targetY;
                if (state.player.pendingCommitTier !== null && state.player.pendingCommitTier !== undefined) {
                    const pendingIdx = state.player.pendingCommitTier;
                    state.player.pendingCommitTier = null;
                    commitTier(state, pendingIdx, { skipHomingReset: true });
                }
            }
        } else if (state.phase !== 'running') {
            state.player.y += (state.player.targetY - state.player.y) * Math.min(1, dt * 10);
        }

        const forkSeg = getForkSegment(state, state.currentForkIndex);

        if (state.phase === 'running') {
            if (state.player.speedPadBoostTimer > 0) {
                state.player.speedPadBoostTimer = Math.max(0, state.player.speedPadBoostTimer - dt);
            }
            if (state.player.jumpBufferTimer > 0) {
                state.player.jumpBufferTimer = Math.max(0, state.player.jumpBufferTimer - dt);
            }

            if (state.loop) {
                const lp = state.loop;
                const dTheta = (lp.speed / lp.radius) * dt;
                lp.theta += dTheta;
                state.player.speed = lp.speed;
                state.player.runCycle += dt * 20;

                if (lp.theta >= Math.PI * 2) {
                    lp.seg.loopCompleted = true;
                    state.loopsCompleted += 1;
                    state.player.x = lp.centerX + 2;
                    state.player.y = ENGINE_CONSTANTS.groundY - ENGINE_CONSTANTS.boltHalfHeight;
                    state.player.vy = 0;
                    state.player.onGround = true;
                    state.player.coyoteTimer = ENGINE_CONSTANTS.coyoteTimeSec;
                    state.player.tilt = 0;
                    state.player.speed = Math.max(lp.speed, ENGINE_CONSTANTS.baseSpeed);
                    state.loop = null;
                } else {
                    const orbitR = lp.radius - ENGINE_CONSTANTS.boltHalfHeight;
                    state.player.x = lp.centerX + orbitR * Math.sin(lp.theta);
                    state.player.y = lp.centerY + orbitR * Math.cos(lp.theta);
                    state.player.tilt = -lp.theta;
                }
            } else {
                const prevX = state.player.x;
                const curSeg = getSegmentAt(state, state.player.x);

                // Check Speed Pad before loop segments (guarantees loopMinSpeed entry)
                if (curSeg && curSeg.type === 'loop' && curSeg.speedPad && !curSeg.loopCompleted) {
                    const padCenter = curSeg.startX + curSeg.speedPad.dx;
                    const halfW = curSeg.speedPad.width * 0.5;
                    if (state.player.x >= padCenter - halfW && state.player.x <= padCenter + halfW) {
                        state.player.speed = Math.max(state.player.speed, ENGINE_CONSTANTS.loopMinSpeed);
                        state.player.speedPadBoostTimer = 0.6;
                    }
                }

                if (state.player.onGround) {
                    state.player.coyoteTimer = ENGINE_CONSTANTS.coyoteTimeSec;
                    const slope = groundSlope(state, state.player.x);
                    const angle = Math.atan(slope);
                    state.player.tilt = angle;
                    if (Math.abs(slope) > 0.001) {
                        const factor = slope > 0
                            ? ENGINE_CONSTANTS.downhillBoostFactor
                            : ENGINE_CONSTANTS.uphillDragFactor;
                        state.player.speed += Math.sin(angle) * factor * dt;
                    } else if (state.player.speedPadBoostTimer <= 0) {
                        // Gently settle speed back toward Act-scaled baseSpeed on flat ground
                        const actBaseSpeed = ENGINE_CONSTANTS.baseSpeed * (state.actCruiseMultiplier || 1.0);
                        state.player.speed += (actBaseSpeed - state.player.speed) * Math.min(1, dt * 3);
                    }
                    state.player.speed = Math.max(
                        ENGINE_CONSTANTS.minPlatformSpeed,
                        Math.min(ENGINE_CONSTANTS.maxSlopeSpeed * (state.actCruiseMultiplier || 1.0), state.player.speed)
                    );
                    state.player.x += state.player.speed * dt;
                    state.player.y = groundY(state, state.player.x) - ENGINE_CONSTANTS.boltHalfHeight;
                } else {
                    if (state.player.coyoteTimer > 0) {
                        state.player.coyoteTimer = Math.max(0, state.player.coyoteTimer - dt);
                    }
                    state.player.vy += ENGINE_CONSTANTS.gravity * dt;
                    state.player.x += state.player.speed * dt;
                    state.player.y += state.player.vy * dt;
                    state.player.tilt = 0;

                    const gy = groundY(state, state.player.x) - ENGINE_CONSTANTS.boltHalfHeight;
                    if (state.player.y >= gy && state.player.vy >= 0) {
                        state.player.y = gy;
                        if (state.player.jumpBufferTimer > 0) {
                            state.player.vy = ENGINE_CONSTANTS.jumpVy;
                            state.player.onGround = false;
                            state.player.coyoteTimer = 0;
                            state.player.jumpBufferTimer = 0;
                            state.player.tilt = 0;
                        } else {
                            state.player.vy = 0;
                            state.player.onGround = true;
                            state.player.coyoteTimer = ENGINE_CONSTANTS.coyoteTimeSec;
                            state.player.tilt = Math.atan(groundSlope(state, state.player.x));
                        }
                    }
                }

                state.player.runCycle += dt * (8 + state.player.speed / 80);

                // Check springs at segment-local dx offsets
                tickSprings(state, dt);

                // Enter parametric 0 -> 2pi loop-de-loop without backwards snap
                const postSeg = getSegmentAt(state, state.player.x);
                if (postSeg && postSeg.type === 'loop' && postSeg.loopCenter && !postSeg.loopCompleted) {
                    const loopCenterX = postSeg.startX + postSeg.loopCenter.dx;
                    if (state.player.x >= loopCenterX && prevX <= loopCenterX + 40) {
                        const entrySpeed = Math.max(state.player.speed, ENGINE_CONSTANTS.loopMinSpeed);
                        const radius = postSeg.loopCenter.radius;
                        const orbitR = radius - ENGINE_CONSTANTS.boltHalfHeight;
                        const overshoot = Math.max(0, state.player.x - loopCenterX);
                        const startTheta = Math.min(0.4, overshoot / Math.max(1, orbitR));
                        state.player.onGround = true;
                        state.player.coyoteTimer = 0;
                        state.player.jumpBufferTimer = 0;
                        state.player.vy = 0;
                        state.loop = {
                            seg: postSeg,
                            centerX: loopCenterX,
                            centerY: ENGINE_CONSTANTS.groundY - radius,
                            radius,
                            theta: startTheta,
                            speed: entrySpeed
                        };
                        state.player.x = loopCenterX + orbitR * Math.sin(startTheta);
                        state.player.y = (ENGINE_CONSTANTS.groundY - radius) + orbitR * Math.cos(startTheta);
                        state.player.tilt = -startTheta;
                    }
                }

                if (!state.loop && forkSeg && state.player.x >= forkSeg.focusStartX) {
                    state.phase = 'focus_cruise';
                    state.activePrompt = forkSeg.promptItem;
                    state.activeTiers = forkSeg.tiers;
                    const defaultTier = Math.max(0, forkSeg.tiers.length - 1);
                    state.player.selectedTier = defaultTier;
                    state.player.tierIndex = defaultTier;
                    state.player.pendingCommitTier = null;
                    state.player.speed = ENGINE_CONSTANTS.focusCruiseSpeed;
                    state.player.vy = 0;
                    state.player.onGround = true;
                    state.player.coyoteTimer = 0;
                    state.player.jumpBufferTimer = 0;
                    state.player.tilt = 0;
                    state.player.targetY = forkSeg.tiers[defaultTier]
                        ? forkSeg.tiers[defaultTier].centerY
                        : ENGINE_CONSTANTS.groundY - ENGINE_CONSTANTS.boltHalfHeight;
                }
            }
        } else if (state.phase === 'focus_cruise') {
            state.player.tilt = 0;
            if (forkSeg && state.player.pendingCommitTier === null) {
                if (state.mode === 'timed') {
                    // Timed Dash cruises steadily to the Decision Gate and auto-commits selectedTier
                    state.player.speed = ENGINE_CONSTANTS.focusCruiseSpeed;
                    state.player.x = Math.min(forkSeg.gateX, state.player.x + state.player.speed * dt);
                    state.player.runCycle += dt * 5;
                    if (state.player.x >= forkSeg.gateX) {
                        const autoIdx = state.player.selectedTier >= 0
                            ? state.player.selectedTier
                            : Math.max(0, state.activeTiers.length - 1);
                        commitTier(state, autoIdx);
                    }
                } else {
                    const hoverX = forkSeg.gateX - 110;
                    if (state.player.x < hoverX) {
                        state.player.speed = ENGINE_CONSTANTS.focusCruiseSpeed;
                        state.player.x = Math.min(hoverX, state.player.x + state.player.speed * dt);
                        state.player.runCycle += dt * 5;
                    } else if (state.player.x >= forkSeg.gateX) {
                        const autoIdx = state.player.selectedTier >= 0
                            ? state.player.selectedTier
                            : Math.max(0, state.activeTiers.length - 1);
                        commitTier(state, autoIdx);
                    } else {
                        // Relaxed mode hovers cleanly before the Decision Gate awaiting input
                        state.player.speed = 0;
                        state.player.runCycle += dt * 2.5;
                    }
                }
            }
        } else if (state.phase === 'mach_boost') {
            state.player.tilt = 0;
            state.player.vy = 0;
            state.player.speed = ENGINE_CONSTANTS.machBoostSpeed;
            const boostStepX = state.player.speed * dt;
            const boostLimitX = getMachBoostLimitX(state);
            if (state.player.x + boostStepX >= boostLimitX) {
                // Stop short of the next loop/fork and resume running so the loop is entered normally
                state.player.x = Math.max(state.player.x, boostLimitX);
                state.machBoostTimer = 0;
            } else {
                state.player.x += boostStepX;
                state.machBoostTimer -= dt;
            }
            state.player.runCycle += dt * 20;
            if (state.machBoostTimer <= 0) {
                advanceAfterFork(state);
            }
        } else if (state.phase === 'detour') {
            // Gentle slow hover while explanation banner is readable
            state.player.tilt = 0;
            state.player.speed = 0;
            state.player.runCycle += dt * 1.5;
            if (state.mode === 'timed') {
                state.detourTimer = Math.max(0, state.detourTimer - dt);
                if (state.detourTimer <= 0) {
                    advanceAfterFork(state);
                }
            }
        }

        // Clankbot patrol & collision (after motion so bounce vy=-340 is preserved)
        tickClankbots(state, dt);
        tickRingScatter(state, dt);

        // Collect decorative rings passed by Bolt (scattered rings live in ringScatter and are non-collectible)
        for (let i = 0; i < state.ringsList.length; i++) {
            const ring = state.ringsList[i];
            if (!ring.collected && Math.abs(state.player.x - ring.x) < 38 && Math.abs(state.player.y - ring.y) < 70) {
                ring.collected = true;
                state.rings += 1;
                state.score += ENGINE_CONSTANTS.ringScore;
            }
        }

        state.goldenAura = state.rings >= ENGINE_CONSTANTS.goldenAuraRings;
        const targetCamX = Math.max(0, state.loop ? state.loop.centerX - 320 : state.player.x - 240);
        if (state.loop) {
            state.cameraX = targetCamX;
        } else {
            state.cameraX += (targetCamX - state.cameraX) * Math.min(1, dt * 8);
        }
    }

    function step(state, rawDt) {
        if (!state || state.phase === 'ended') return state;
        const clamped = Math.max(0, Math.min(ENGINE_CONSTANTS.maxFrameDt, Number(rawDt) || 0));
        state.accumulator += clamped;
        const fixed = ENGINE_CONSTANTS.fixedDt;
        while (state.accumulator >= fixed) {
            tickFixed(state, fixed);
            state.accumulator -= fixed;
        }
        return state;
    }

    function moveTierUp(state) {
        if (!state || state.phase !== 'focus_cruise' || !state.activeTiers || state.activeTiers.length === 0) {
            return false;
        }
        if (state.player.pendingCommitTier !== null) return false;
        const cur = state.player.selectedTier >= 0 ? state.player.selectedTier : state.activeTiers.length - 1;
        if (cur <= 0) return false;
        const next = cur - 1;
        state.player.selectedTier = next;
        state.player.tierIndex = next;
        state.player.targetY = state.activeTiers[next].centerY;
        return true;
    }

    function moveTierDown(state) {
        if (!state || state.phase !== 'focus_cruise' || !state.activeTiers || state.activeTiers.length === 0) {
            return false;
        }
        if (state.player.pendingCommitTier !== null) return false;
        const maxIdx = state.activeTiers.length - 1;
        const cur = state.player.selectedTier >= 0 ? state.player.selectedTier : maxIdx;
        if (cur >= maxIdx) return false;
        const next = cur + 1;
        state.player.selectedTier = next;
        state.player.tierIndex = next;
        state.player.targetY = state.activeTiers[next].centerY;
        return true;
    }

    function startHomingDash(state, tierIndex) {
        if (!state || state.phase !== 'focus_cruise' || !state.activePrompt) return false;
        const idx = Number(tierIndex);
        const choices = state.activePrompt.choices;
        if (!Number.isInteger(idx) || idx < 0 || idx >= choices.length) return false;
        const tier = state.activeTiers[idx];
        state.player.selectedTier = idx;
        state.player.tierIndex = idx;
        state.player.startY = state.player.y;
        state.player.targetY = tier ? tier.centerY : ENGINE_CONSTANTS.groundY - ENGINE_CONSTANTS.boltHalfHeight;
        state.player.homingTimer = ENGINE_CONSTANTS.homingDashSec;
        state.player.pendingCommitTier = idx;
        return true;
    }

    function commitCurrentTier(state) {
        if (!state || state.phase !== 'focus_cruise' || !state.activePrompt) return false;
        const idx = state.player.selectedTier >= 0
            ? state.player.selectedTier
            : Math.max(0, state.activeTiers.length - 1);
        return commitTier(state, idx);
    }

    function commitTier(state, tierIndex, options) {
        if (!state || state.phase !== 'focus_cruise' || !state.activePrompt) return false;
        const idx = Number(tierIndex);
        const choices = state.activePrompt.choices;
        if (!Number.isInteger(idx) || idx < 0 || idx >= choices.length) return false;

        const item = state.activePrompt;
        const isCorrect = idx === item.answerIndex;
        const tier = state.activeTiers[idx];
        const skipHomingReset = Boolean(options && options.skipHomingReset);

        state.attempts += 1;
        state.player.selectedTier = idx;
        state.player.tierIndex = idx;
        state.player.pendingCommitTier = null;
        if (!skipHomingReset) {
            state.player.startY = state.player.y;
            state.player.targetY = tier ? tier.centerY : ENGINE_CONSTANTS.groundY - 28;
            state.player.homingTimer = ENGINE_CONSTANTS.homingDashSec;
        } else if (tier) {
            state.player.y = tier.centerY;
            state.player.targetY = tier.centerY;
        }

        recordBreakdown(state.skillBreakdown, item.skillId, isCorrect);
        recordBreakdown(state.standardBreakdown, item.standard, isCorrect);
        state.scheduleUpdates.push({
            key: item.key,
            grade: item.grade,
            correct: isCorrect,
            skillId: item.skillId,
            standard: item.standard
        });

        if (isCorrect) {
            state.correct += 1;
            state.streak += 1;
            if (state.streak > state.maxStreak) state.maxStreak = state.streak;
            state.rings += 5;
            state.goldenAura = state.rings >= ENGINE_CONSTANTS.goldenAuraRings;
            state.score += 150 + state.streak * 25;
            state.machBoostTimer = ENGINE_CONSTANTS.machBoostSec;
            state.phase = 'mach_boost';

            if (state.bossActive && !state.bossDefeated) {
                state.bossHp = Math.max(0, state.bossHp - 1);
                state.bossHitFlashTimer = ENGINE_CONSTANTS.bossHitFlashSec;
                emitBurst(state, {
                    type: 'boss_hit',
                    bossHp: state.bossHp,
                    x: state.player.x + 300,
                    y: state.player.y
                });
                if (state.bossHp === 0) {
                    state.bossDefeated = true;
                    state.bossActive = false;
                    state.victory = true;
                    emitBurst(state, {
                        type: 'boss_defeat',
                        x: state.player.x + 300,
                        y: state.player.y
                    });
                }
            }
        } else {
            state.streak = 0;
            const correctChoice = item.choices[item.answerIndex];
            const chosenChoice = item.choices[idx];
            state.missedItems.push({
                id: item.id,
                key: item.key,
                prompt: item.prompt,
                chosenChoice,
                correctChoice,
                explain: item.explain,
                skillId: item.skillId,
                standard: item.standard,
                grade: item.grade,
                subject: item.subject,
                sourceBank: item.sourceBank,
                meta: item.meta
            });
            state.detour = {
                prompt: item.prompt,
                chosenChoice,
                correctChoice,
                explain: item.explain,
                tierIndex: idx,
                answerIndex: item.answerIndex
            };
            state.segments.push({
                type: 'detour',
                forkIndex: state.currentForkIndex,
                startX: state.player.x,
                length: ENGINE_CONSTANTS.detourSegmentLength,
                endX: state.player.x + ENGINE_CONSTANTS.detourSegmentLength
            });
            if (state.bossActive && !state.bossDefeated) {
                spliceBossPursuitFork(state);
            }
            state.detourTimer = state.mode === 'timed' ? ENGINE_CONSTANTS.detourBannerSec : 0;
            state.phase = 'detour';
        }
        return true;
    }

    function dismissDetour(state) {
        if (!state || state.phase !== 'detour') return false;
        advanceAfterFork(state);
        return true;
    }

    function getState(state) {
        const accuracy = state.attempts > 0 ? Math.round((state.correct / state.attempts) * 100) : 0;
        return {
            phase: state.phase,
            mode: state.mode,
            isPracticeDrill: Boolean(state.isPracticeDrill),
            grade: state.grade,
            zone: state.zone,
            currentForkIndex: state.currentForkIndex,
            totalForks: state.prompts.length,
            act: state.act,
            actCruiseMultiplier: state.actCruiseMultiplier,
            bossActive: Boolean(state.bossActive),
            bossHp: state.bossHp,
            bossMaxHp: state.bossMaxHp,
            bossDefeated: Boolean(state.bossDefeated),
            bossHitFlashTimer: state.bossHitFlashTimer || 0,
            victory: Boolean(state.victory),
            defeat: Boolean(state.defeat),
            endReason: state.endReason || null,
            splicedBossForks: state.splicedBossForks || 0,
            score: state.score,
            rings: state.rings,
            goldenAura: state.rings >= ENGINE_CONSTANTS.goldenAuraRings,
            clankbotsDefeated: state.clankbotsDefeated || 0,
            ringScatterCount: Array.isArray(state.ringScatter) ? state.ringScatter.length : 0,
            invulnTimer: state.player.invulnTimer || 0,
            stumbleTimer: state.player.stumbleTimer || 0,
            spinning: Boolean(state.player.spinning),
            selectedTier: state.player.selectedTier,
            activeTier: state.player.selectedTier,
            homingActive: state.player.homingTimer > 0,
            burstEvents: Array.isArray(state.burstEvents) ? state.burstEvents.slice() : [],
            correct: state.correct,
            attempts: state.attempts,
            accuracy,
            streak: state.streak,
            maxStreak: state.maxStreak,
            completed: state.completed,
            timeRemainingSec: state.mode === 'timed' ? state.timeRemainingSec : null,
            timerPaused: state.mode === 'timed' && state.phase === 'detour',
            detourTimer: state.mode === 'timed' && state.phase === 'detour' ? state.detourTimer : 0,
            missedItems: state.missedItems.slice(),
            skillBreakdown: Object.assign({}, state.skillBreakdown),
            standardBreakdown: Object.assign({}, state.standardBreakdown),
            scheduleUpdates: state.scheduleUpdates.slice(),
            detour: state.detour ? Object.assign({}, state.detour) : null,
            activePrompt: state.activePrompt,
            elapsedSec: state.elapsedSec
        };
    }

    global.SparkDashEngine = Object.freeze({
        ENGINE_CONSTANTS,
        getTierLayout,
        getSegmentAt,
        groundY,
        groundSlope,
        createRun,
        step,
        jump,
        releaseJump,
        setSpinning,
        moveTierUp,
        moveTierDown,
        startHomingDash,
        commitCurrentTier,
        commitTier,
        dismissDetour,
        getState
    });
})(typeof window !== 'undefined' ? window : globalThis);
