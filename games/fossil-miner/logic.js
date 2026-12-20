(function (global) {
    'use strict';

    const STAGE_QUOTAS = Object.freeze([500, 1200, 2100, 3200, 4500]);
    const TOTAL_STAGES = 5;
    const STAGE_TIME_SEC = 60;
    const RELAXED_STAGE_HOOKS = Object.freeze([12, 13, 14, 14, 15]);

    const ARCHETYPES = Object.freeze({
        amber: { weight: 1.0, baseValue: 240, radius: 22, sprite: 'amber' },
        fossil: { weight: 2.1, baseValue: 180, radius: 28, sprite: 'fossil' },
        slab: { weight: 3.6, baseValue: 320, radius: 36, sprite: 'slab' },
        boulder: { weight: 4.2, baseValue: 25, radius: 32, sprite: 'boulder' },
        bag: { weight: 1.6, baseValue: 250, radius: 24, sprite: 'bag' },
        tnt: { weight: 1.0, baseValue: 0, radius: 25, sprite: 'tnt' },
        mole: { weight: 1.2, baseValue: 280, radius: 22, sprite: 'mole' }
    });

    const SHOP_CATALOG = Object.freeze([
        {
            id: 'dynamite',
            name: 'Dynamite',
            icon: '🧨',
            basePrice: 120,
            stepPrice: 25,
            stackable: true,
            desc: 'Press Up or D mid-reel to blast a Boulder or abort a wrong Decoy safely.'
        },
        {
            id: 'turbo_winch',
            name: 'Turbo Winch',
            icon: '⚡',
            basePrice: 180,
            stepPrice: 30,
            stackable: false,
            desc: 'Reels heavy fossil slabs and boulders 2x faster next stage.'
        },
        {
            id: 'specimen_polish',
            name: 'Specimen Polish',
            icon: '✨',
            basePrice: 160,
            stepPrice: 25,
            stackable: false,
            desc: 'Amber gems and large fossil slabs pay +50% cash next stage.'
        },
        {
            id: 'geologist_book',
            name: "Geologist's Handbook",
            icon: '📘',
            basePrice: 100,
            stepPrice: 20,
            stackable: false,
            desc: 'Turns heavy Boulders into sellable Geodes worth 5x ($125) next stage.'
        },
        {
            id: 'lucky_clover',
            name: 'Lucky Clover',
            icon: '🍀',
            basePrice: 140,
            stepPrice: 20,
            stackable: false,
            desc: 'Mystery Bag quizzes pay 2x cash + 1 free Dynamite on correct answer.'
        },
        {
            id: 'field_scanner',
            name: 'Field Scanner',
            icon: '📡',
            basePrice: 120,
            stepPrice: 20,
            stackable: false,
            desc: 'Faintly pulses 2 matching Target Specimens at the start of next stage.'
        }
    ]);

    function shuffleCopy(arr, rng) {
        const out = (arr || []).slice();
        const rand = typeof rng === 'function' ? rng : Math.random;
        for (let i = out.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            const tmp = out[i];
            out[i] = out[j];
            out[j] = tmp;
        }
        return out;
    }

    function getStreakMultiplier(streak) {
        const s = Number(streak) || 0;
        if (s >= 4) return 2;
        if (s === 3) return 1.5;
        if (s === 2) return 1.25;
        return 1;
    }

    function computeSpecimenCash(item, streak, activeTools) {
        if (!item) return 0;
        const tools = activeTools || {};
        if (item.kind === 'boulder') {
            return tools.geologist_book ? item.baseValue * 5 : item.baseValue;
        }
        if (item.kind === 'mole') {
            return item.hasGem ? item.baseValue : 20;
        }
        if (item.kind !== 'target') return 0;

        let val = Number(item.baseValue) || 0;
        if (tools.specimen_polish && (item.archetype === 'amber' || item.archetype === 'slab')) {
            val = Math.round(val * 1.5);
        }
        val = Math.round(val * getStreakMultiplier(streak));
        return val;
    }

    function pickExpeditionMissions(bank, grade, missedLog, smartReview, rng) {
        const g = Number(grade) || 3;
        const pool = (bank || []).filter((m) => m && m.grade === g);
        if (pool.length === 0) return [];

        const missedMissionIds = new Set();
        if (Array.isArray(missedLog)) {
            missedLog.forEach((entry) => {
                if (entry && entry.game === 'fossil_miner' && typeof entry.key === 'string') {
                    const missionId = entry.key.split(':')[0];
                    if (missionId) missedMissionIds.add(missionId);
                }
            });
        }

        const prioritized = [];
        const rest = [];
        pool.forEach((m) => {
            if (smartReview && missedMissionIds.has(m.id)) {
                prioritized.push(m);
            } else {
                rest.push(m);
            }
        });

        const ordered = shuffleCopy(prioritized, rng).concat(shuffleCopy(rest, rng));
        return ordered.slice(0, Math.min(TOTAL_STAGES, ordered.length));
    }

    function generateShopStock(stage, rng) {
        const st = Math.max(1, Number(stage) || 1);
        const picks = shuffleCopy(SHOP_CATALOG, rng).slice(0, 4);
        return picks.map((tool) => ({
            id: tool.id,
            name: tool.name,
            icon: tool.icon,
            stackable: tool.stackable,
            desc: tool.desc,
            price: tool.basePrice + (st - 1) * tool.stepPrice
        }));
    }

    function buyShopTool(state, tool) {
        if (!state || !tool) return { ok: false, reason: 'invalid' };
        const price = Number(tool.price) || 0;
        if ((state.cash || 0) < price) {
            return { ok: false, reason: 'insufficient_funds' };
        }
        if (!tool.stackable && state.nextStageTools && state.nextStageTools[tool.id]) {
            return { ok: false, reason: 'already_owned' };
        }
        state.cash -= price;
        if (tool.id === 'dynamite' || tool.stackable) {
            state.dynamite = (state.dynamite || 0) + 1;
        } else {
            state.nextStageTools = state.nextStageTools || {};
            state.nextStageTools[tool.id] = true;
        }
        return { ok: true };
    }

    function abortHookWithDynamite(state, hookedItem) {
        if (!state || !hookedItem || (state.dynamite || 0) <= 0) {
            return { ok: false };
        }
        state.dynamite -= 1;
        return { ok: true, destroyed: hookedItem };
    }

    function resolveSurfacedItem(state, item) {
        if (!state || !item) return { earned: 0, showLabNote: false, showMysteryQuiz: false };
        if (item.kind === 'bag') {
            return { earned: 0, showLabNote: false, showMysteryQuiz: true };
        }
        if (item.kind === 'boulder' || item.kind === 'mole') {
            const earned = computeSpecimenCash(item, state.streak, state.activeTools);
            state.cash = (state.cash || 0) + earned;
            return { earned, showLabNote: false, showMysteryQuiz: false };
        }
        if (item.kind === 'target') {
            state.attempts = (state.attempts || 0) + 1;
            state.correct = (state.correct || 0) + 1;
            state.streak = (state.streak || 0) + 1;
            const earned = computeSpecimenCash(item, state.streak, state.activeTools);
            state.cash = (state.cash || 0) + earned;
            return { earned, showLabNote: false, showMysteryQuiz: false, isCorrect: true };
        }
        if (item.kind === 'decoy') {
            state.attempts = (state.attempts || 0) + 1;
            state.streak = 0;
            return {
                earned: 0,
                showLabNote: true,
                showMysteryQuiz: false,
                isCorrect: false,
                labNote: {
                    key: item.key,
                    label: item.label,
                    category: item.category,
                    explain: item.explain
                }
            };
        }
        return { earned: 0, showLabNote: false, showMysteryQuiz: false };
    }

    function detonateTnt(items, tntItem, blastRadius) {
        const radius = Number(blastRadius) || 125;
        const destroyedSet = new Set();
        const queue = [tntItem];
        if (tntItem) destroyedSet.add(tntItem);

        while (queue.length > 0) {
            const cur = queue.shift();
            (items || []).forEach((it) => {
                if (destroyedSet.has(it)) return;
                if (cur && it.id === cur.id) {
                    destroyedSet.add(it);
                    return;
                }
                const dist = Math.hypot(it.x - cur.x, it.y - cur.y);
                if (dist <= radius + (it.r || 20)) {
                    destroyedSet.add(it);
                    if (it.kind === 'tnt') {
                        queue.push(it);
                    }
                }
            });
        }

        const remaining = [];
        const destroyed = [];
        (items || []).forEach((it) => {
            if (destroyedSet.has(it)) destroyed.push(it);
            else remaining.push(it);
        });
        return { remaining, destroyed };
    }

    function getMysteryReward(activeTools) {
        return (activeTools && activeTools.lucky_clover) ? 500 : 250;
    }

    function estimateMaxRemainingCash(items, activeTools) {
        let total = 0;
        (items || []).forEach((it) => {
            if (it.kind === 'target') {
                total += computeSpecimenCash(it, 2, activeTools);
            } else if (it.kind === 'boulder') {
                total += computeSpecimenCash(it, 0, activeTools);
            } else if (it.kind === 'bag') {
                total += getMysteryReward(activeTools);
            } else if (it.kind === 'mole') {
                total += it.hasGem ? (it.baseValue || 280) : 20;
            }
        });
        return total;
    }

    function needsBonusVein(cash, quota, remainingItems, activeTools) {
        if ((cash || 0) >= (quota || 0)) return false;
        const maxExtra = estimateMaxRemainingCash(remainingItems, activeTools);
        return (cash || 0) + maxExtra < (quota || 0);
    }

    function findNonOverlappingPos(existing, width, height, minY, maxY, r, rng) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        const padX = Math.max(58, r + 24);
        for (let attempt = 0; attempt < 90; attempt++) {
            const x = padX + rand() * Math.max(10, width - padX * 2);
            const y = minY + rand() * Math.max(10, maxY - minY);
            let ok = true;
            for (let i = 0; i < existing.length; i++) {
                const other = existing[i];
                const minDist = r + (other.r || 24) + 34;
                if (Math.hypot(x - other.x, y - other.y) < minDist) {
                    ok = false;
                    break;
                }
            }
            if (ok) return { x: Math.round(x), y: Math.round(y) };
        }
        return {
            x: Math.round(padX + rand() * Math.max(10, width - padX * 2)),
            y: Math.round(minY + rand() * Math.max(10, maxY - minY))
        };
    }

    function createBonusVein(mission, width, height, existingItems, topOffset, rng) {
        if (!mission || !Array.isArray(mission.targets) || mission.targets.length === 0) return [];
        const picks = shuffleCopy(mission.targets, rng).slice(0, 3);
        const existing = (existingItems || []).slice();
        const spawned = [];
        const minY = (topOffset || 110) + 40;
        const maxY = Math.max(minY + 60, height - 48);

        picks.forEach((spec, idx) => {
            const archKey = idx === 0 ? 'amber' : 'slab';
            const arch = ARCHETYPES[archKey];
            const pos = findNonOverlappingPos(existing, width, height, minY, maxY, arch.radius, rng);
            const item = {
                id: `bonus_${Date.now()}_${idx}_${spec.key}`,
                kind: 'target',
                archetype: archKey,
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: arch.baseValue,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                key: spec.key,
                label: spec.label,
                category: spec.category,
                explain: spec.explain,
                isBonusVein: true
            };
            existing.push(item);
            spawned.push(item);
        });
        return spawned;
    }

    function buildStagePit(mission, stage, width, height, rng) {
        const st = Math.max(1, Number(stage) || 1);
        const rand = typeof rng === 'function' ? rng : Math.random;
        const items = [];
        const topY = 128;
        const midY = Math.round(topY + (height - topY) * 0.48);
        const botY = Math.max(midY + 40, height - 46);

        const targetCount = st >= 4 ? 6 : 5;
        const decoyCount = st >= 3 ? 4 : 3;
        const boulderCount = st >= 4 ? 2 : 1;
        const bagCount = st >= 2 ? 2 : 1;
        const tntCount = st >= 3 ? (st >= 5 ? 2 : 1) : 0;
        const moleCount = st >= 3 ? (st >= 5 ? 2 : 1) : 0;

        const targetPool = shuffleCopy(mission.targets || [], rand).slice(0, targetCount);
        const decoyPool = shuffleCopy(mission.decoys || [], rand).slice(0, decoyCount);
        const specArchetypes = ['amber', 'fossil', 'slab'];

        // Spawn targets (deeper strata hold higher-value amber & slabs)
        targetPool.forEach((spec, i) => {
            const archKey = specArchetypes[i % specArchetypes.length];
            const arch = ARCHETYPES[archKey];
            const minY = archKey === 'amber' || archKey === 'slab' ? midY : topY + 12;
            const pos = findNonOverlappingPos(items, width, height, minY, botY, arch.radius, rand);
            items.push({
                id: `t_${st}_${i}_${spec.key}`,
                kind: 'target',
                archetype: archKey,
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: arch.baseValue,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                key: spec.key,
                label: spec.label,
                category: spec.category,
                explain: spec.explain
            });
        });

        // Spawn decoys with identical neutral archetypes so color/shape never spoils answer
        decoyPool.forEach((spec, i) => {
            const archKey = specArchetypes[(i + 1) % specArchetypes.length];
            const arch = ARCHETYPES[archKey];
            const pos = findNonOverlappingPos(items, width, height, topY + 14, botY, arch.radius, rand);
            items.push({
                id: `d_${st}_${i}_${spec.key}`,
                kind: 'decoy',
                archetype: archKey,
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: 0,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                key: spec.key,
                label: spec.label,
                category: spec.category,
                explain: spec.explain
            });
        });

        // Neutral Boulders (upper/mid shielding)
        for (let i = 0; i < boulderCount; i++) {
            const arch = ARCHETYPES.boulder;
            const pos = findNonOverlappingPos(items, width, height, topY + 8, midY + 45, arch.radius, rand);
            items.push({
                id: `b_${st}_${i}`,
                kind: 'boulder',
                archetype: 'boulder',
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: arch.baseValue,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                label: 'Boulder'
            });
        }

        // Mystery Bags
        for (let i = 0; i < bagCount; i++) {
            const arch = ARCHETYPES.bag;
            const pos = findNonOverlappingPos(items, width, height, topY + 25, botY - 12, arch.radius, rand);
            items.push({
                id: `bag_${st}_${i}`,
                kind: 'bag',
                archetype: 'bag',
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: arch.baseValue,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                label: 'Mystery Bag'
            });
        }

        // Stage 3+: TNT Barrels
        for (let i = 0; i < tntCount; i++) {
            const arch = ARCHETYPES.tnt;
            const pos = findNonOverlappingPos(items, width, height, topY + 35, botY - 25, arch.radius, rand);
            items.push({
                id: `tnt_${st}_${i}`,
                kind: 'tnt',
                archetype: 'tnt',
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: 0,
                r: arch.radius,
                x: pos.x,
                y: pos.y,
                label: 'TNT'
            });
        }

        // Stage 3+: Patrolling Burrowing Moles
        for (let i = 0; i < moleCount; i++) {
            const arch = ARCHETYPES.mole;
            const laneY = Math.round(topY + 55 + i * 115);
            const hasGem = i === 0;
            items.push({
                id: `mole_${st}_${i}`,
                kind: 'mole',
                archetype: 'mole',
                sprite: arch.sprite,
                weight: arch.weight,
                baseValue: hasGem ? 280 : 20,
                hasGem,
                r: arch.radius,
                x: Math.round(120 + rand() * Math.max(100, width - 240)),
                y: Math.min(botY - 18, laneY),
                vx: (i % 2 === 0 ? 1 : -1) * (62 + st * 12),
                minX: 54,
                maxX: Math.max(180, width - 54),
                label: hasGem ? 'Gem Mole' : 'Mole'
            });
        }

        return items;
    }

    function evaluateStageEnd(stage, cash, quota) {
        const st = Number(stage) || 1;
        if ((cash || 0) < (quota || 0)) return 'DEFEAT';
        return st >= TOTAL_STAGES ? 'VICTORY' : 'STAGE_CLEAR';
    }

    global.FossilMinerLogic = Object.freeze({
        STAGE_QUOTAS,
        TOTAL_STAGES,
        STAGE_TIME_SEC,
        RELAXED_STAGE_HOOKS,
        ARCHETYPES,
        SHOP_CATALOG,
        shuffleCopy,
        getStreakMultiplier,
        getMysteryReward,
        computeSpecimenCash,
        pickExpeditionMissions,
        generateShopStock,
        buyShopTool,
        abortHookWithDynamite,
        resolveSurfacedItem,
        detonateTnt,
        estimateMaxRemainingCash,
        needsBonusVein,
        createBonusVein,
        buildStagePit,
        evaluateStageEnd
    });
})(typeof window !== 'undefined' ? window : globalThis);
