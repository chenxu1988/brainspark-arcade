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
        timedDashSec: 150,
        detourBannerSec: 4.0,
        actCruiseMultipliers: Object.freeze([1.0, 1.15, 1.30]),
        actForkCounts: Object.freeze([3, 4, 3]),
        bossMaxHp: 3,
        groundY: 540,
        baseSpeed: 390,
        focusCruiseSpeed: 88,
        machBoostSpeed: 760,
        machBoostSec: 0.85,
        flatSegmentLength: 620,
        forkSegmentLength: 520,
        detourSegmentLength: 420
    });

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

    function buildSegments(prompts) {
        const segments = [];
        const rings = [];
        let x = 0;

        for (let i = 0; i < prompts.length; i++) {
            const flatStart = x;
            const flatLen = ENGINE_CONSTANTS.flatSegmentLength;
            segments.push({
                type: 'flat',
                forkIndex: i,
                startX: flatStart,
                length: flatLen,
                endX: flatStart + flatLen
            });
            // Place decorative collectible rings along each flat run-in
            for (let r = 0; r < 4; r++) {
                rings.push({
                    x: flatStart + 160 + r * 95,
                    y: ENGINE_CONSTANTS.groundY - 46,
                    collected: false
                });
            }
            x += flatLen;

            const forkStart = x;
            const forkLen = ENGINE_CONSTANTS.forkSegmentLength;
            const promptItem = prompts[i];
            segments.push({
                type: 'fork',
                forkIndex: i,
                startX: forkStart,
                length: forkLen,
                focusStartX: forkStart,
                gateX: forkStart + forkLen - 60,
                endX: forkStart + forkLen,
                promptItem,
                tiers: getTierLayout(promptItem.choices.length)
            });
            x += forkLen;
        }

        return { segments, rings, totalLength: x };
    }

    function createRun(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const prompts = Array.isArray(opts.prompts) ? opts.prompts.slice() : [];
        const mode = opts.mode === 'timed' ? 'timed' : 'relaxed';
        const grade = (Number(opts.grade) === 3 || Number(opts.grade) === 4 || Number(opts.grade) === 5)
            ? Number(opts.grade)
            : 4;
        const zone = opts.zone || 'emerald_circuit';

        const built = buildSegments(prompts);
        const startTierLayout = prompts.length > 0 ? getTierLayout(prompts[0].choices.length) : getTierLayout(4);
        const initialY = ENGINE_CONSTANTS.groundY - 28;

        return {
            phase: prompts.length > 0 ? 'running' : 'ended',
            mode,
            grade,
            zone,
            prompts,
            segments: built.segments,
            ringsList: built.rings,
            totalLength: built.totalLength,
            currentForkIndex: 0,
            activePrompt: prompts[0] || null,
            activeTiers: startTierLayout,
            player: {
                x: 120,
                y: initialY,
                startY: initialY,
                targetY: initialY,
                speed: ENGINE_CONSTANTS.baseSpeed,
                tierIndex: -1,
                homingTimer: 0,
                runCycle: 0
            },
            cameraX: 0,
            accumulator: 0,
            elapsedSec: 0,
            machBoostTimer: 0,
            detour: null,
            score: 0,
            rings: 0,
            correct: 0,
            attempts: 0,
            streak: 0,
            maxStreak: 0,
            missedItems: [],
            skillBreakdown: {},
            standardBreakdown: {},
            scheduleUpdates: [],
            completed: prompts.length === 0,
            bossDefeated: false
        };
    }

    function getForkSegment(state, index) {
        for (let i = 0; i < state.segments.length; i++) {
            const seg = state.segments[i];
            if (seg.type === 'fork' && seg.forkIndex === index) return seg;
        }
        return null;
    }

    function recordBreakdown(map, key, isCorrect) {
        if (!key) return;
        if (!map[key]) map[key] = { correct: 0, total: 0 };
        map[key].total += 1;
        if (isCorrect) map[key].correct += 1;
    }

    function advanceAfterFork(state) {
        const nextIdx = state.currentForkIndex + 1;
        if (nextIdx >= state.prompts.length) {
            state.phase = 'ended';
            state.completed = true;
            state.activePrompt = null;
            state.detour = null;
            state.player.speed = 0;
            return;
        }
        state.currentForkIndex = nextIdx;
        state.activePrompt = state.prompts[nextIdx];
        state.activeTiers = getTierLayout(state.activePrompt.choices.length);
        state.detour = null;
        state.player.tierIndex = -1;
        state.player.targetY = ENGINE_CONSTANTS.groundY - 28;
        state.phase = 'running';
    }

    function tickFixed(state, dt) {
        if (state.phase === 'ended') return;
        state.elapsedSec += dt;

        // Smooth vertical homing snap toward selected tier or ground
        if (state.player.homingTimer > 0) {
            state.player.homingTimer = Math.max(0, state.player.homingTimer - dt);
            const t = 1 - (state.player.homingTimer / ENGINE_CONSTANTS.homingDashSec);
            state.player.y = state.player.startY + (state.player.targetY - state.player.startY) * t;
        } else {
            state.player.y += (state.player.targetY - state.player.y) * Math.min(1, dt * 10);
        }

        const forkSeg = getForkSegment(state, state.currentForkIndex);

        if (state.phase === 'running') {
            state.player.speed = ENGINE_CONSTANTS.baseSpeed;
            state.player.x += state.player.speed * dt;
            state.player.runCycle += dt * 12;

            if (forkSeg && state.player.x >= forkSeg.focusStartX) {
                state.phase = 'focus_cruise';
                state.activePrompt = forkSeg.promptItem;
                state.activeTiers = forkSeg.tiers;
                state.player.speed = ENGINE_CONSTANTS.focusCruiseSpeed;
            }
        } else if (state.phase === 'focus_cruise') {
            if (forkSeg) {
                const hoverX = forkSeg.gateX - 110;
                if (state.player.x < hoverX) {
                    state.player.speed = ENGINE_CONSTANTS.focusCruiseSpeed;
                    state.player.x = Math.min(hoverX, state.player.x + state.player.speed * dt);
                    state.player.runCycle += dt * 5;
                } else {
                    // Relaxed mode hovers cleanly before the Decision Gate awaiting input
                    state.player.speed = 0;
                    state.player.runCycle += dt * 2.5;
                }
            }
        } else if (state.phase === 'mach_boost') {
            state.player.speed = ENGINE_CONSTANTS.machBoostSpeed;
            state.player.x += state.player.speed * dt;
            state.player.runCycle += dt * 20;
            state.machBoostTimer -= dt;
            if (state.machBoostTimer <= 0) {
                advanceAfterFork(state);
            }
        } else if (state.phase === 'detour') {
            // Gentle slow hover while explanation banner is readable
            state.player.speed = 0;
            state.player.runCycle += dt * 1.5;
        }

        // Collect decorative rings passed by Bolt
        for (let i = 0; i < state.ringsList.length; i++) {
            const ring = state.ringsList[i];
            if (!ring.collected && Math.abs(state.player.x - ring.x) < 38 && Math.abs(state.player.y - ring.y) < 70) {
                ring.collected = true;
                state.rings += 1;
                state.score += 10;
            }
        }

        state.cameraX = Math.max(0, state.player.x - 240);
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

    function commitTier(state, tierIndex) {
        if (!state || state.phase !== 'focus_cruise' || !state.activePrompt) return false;
        const idx = Number(tierIndex);
        const choices = state.activePrompt.choices;
        if (!Number.isInteger(idx) || idx < 0 || idx >= choices.length) return false;

        const item = state.activePrompt;
        const isCorrect = idx === item.answerIndex;
        const tier = state.activeTiers[idx];

        state.attempts += 1;
        state.player.tierIndex = idx;
        state.player.startY = state.player.y;
        state.player.targetY = tier ? tier.centerY : ENGINE_CONSTANTS.groundY - 28;
        state.player.homingTimer = ENGINE_CONSTANTS.homingDashSec;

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
            state.score += 150 + state.streak * 25;
            state.machBoostTimer = ENGINE_CONSTANTS.machBoostSec;
            state.phase = 'mach_boost';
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
            grade: state.grade,
            zone: state.zone,
            currentForkIndex: state.currentForkIndex,
            totalForks: state.prompts.length,
            score: state.score,
            rings: state.rings,
            correct: state.correct,
            attempts: state.attempts,
            accuracy,
            streak: state.streak,
            maxStreak: state.maxStreak,
            completed: state.completed,
            bossDefeated: state.bossDefeated,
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
        createRun,
        step,
        commitTier,
        dismissDetour,
        getState
    });
})(typeof window !== 'undefined' ? window : globalThis);
