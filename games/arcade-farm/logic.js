(function (global) {
    'use strict';

    function getCatalog(catalog) {
        const cat = catalog || (global.ArcadeDB && global.ArcadeDB.FARM_CATALOG);
        if (!cat) {
            throw new Error('FarmLogic: window.ArcadeDB.FARM_CATALOG is required');
        }
        return cat;
    }

    function getLocalDateKey(nowMs) {
        const d = new Date(typeof nowMs === 'number' ? nowMs : Date.now());
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function createEmptyPlot(unlocked) {
        return {
            unlocked: Boolean(unlocked),
            soilTier: 0,
            soilState: 'untilled',
            cropId: null,
            startedAt: 0,
            readyAt: 0,
            durationMs: 0,
            watered: false,
            fertilized: false,
            harvestsLeft: 0,
            plotEvent: null
        };
    }

    function createEmptyAnimalPen() {
        return {
            unlocked: false,
            count: 0,
            startedAt: 0,
            readyAt: 0,
            durationMs: 0,
            fertilized: false,
            readyCount: 0,
            list: []
        };
    }

    function createEmptyWorkshop() {
        return {
            unlocked: false,
            slots: 2,
            queue: [],
            readyTray: [],
            fertilized: false
        };
    }

    function canDelegateToProfile(catalog, methodName) {
        const defaultCatalog = global.ArcadeDB && global.ArcadeDB.FARM_CATALOG;
        return (!catalog || catalog === defaultCatalog)
            && Boolean(global.ArcadeProfile && typeof global.ArcadeProfile[methodName] === 'function');
    }

    function createInitialFarm(nowMs = Date.now(), catalog = null) {
        if (canDelegateToProfile(catalog, 'createDefaultFarm')) {
            return global.ArcadeProfile.createDefaultFarm(nowMs);
        }
        const cat = getCatalog(catalog);
        const today = getLocalDateKey(nowMs);
        const plots = [];
        for (let i = 0; i < cat.PLOTS.length; i++) {
            plots.push(createEmptyPlot(i < cat.CONSTANTS.STARTER_PLOTS));
        }
        return {
            schemaVersion: cat.CONSTANTS.SCHEMA_VERSION,
            updatedAt: new Date(nowMs).toISOString(),
            starterGranted: true,
            coins: cat.CONSTANTS.STARTER_COINS,
            xp: 0,
            level: 1,
            fertilizer: 0,
            plots,
            animals: {
                chicken: createEmptyAnimalPen(),
                cow: createEmptyAnimalPen(),
                bee: createEmptyAnimalPen(),
                golden_duck: createEmptyAnimalPen()
            },
            ranchShift: { date: today, active: false },
            workshops: {
                feed_mill: createEmptyWorkshop(),
                dairy: createEmptyWorkshop(),
                bakery: createEmptyWorkshop(),
                juice_press: createEmptyWorkshop()
            },
            barn: { [cat.CONSTANTS.STARTER_SEED_CROP]: cat.CONSTANTS.STARTER_SEED_QTY },
            seeds: { [cat.CONSTANTS.STARTER_SEED_CROP]: cat.CONSTANTS.STARTER_OWNED_SEEDS_QTY || 6 },
            orders: {
                slots: [],
                dailySpecialDate: today,
                dailySpecialDone: false
            },
            unlocks: {
                crops: [],
                decor: []
            },
            tools: {
                sprinkler: false,
                harvester: false,
                ranchBell: false,
                cozyHammock: false
            },
            energy: {
                date: today,
                current: (cat.ENERGY_CONFIG && cat.ENERGY_CONFIG.BASE_MAX) || 30,
                tempCapBonus: 0,
                mealsUsed: 0,
                drinksUsed: 0
            },
            decor: {
                theme: 'valley',
                unlockedThemes: ['valley'],
                slots: Array(cat.CONSTANTS.DECOR_SLOTS).fill(null)
            },
            dailyCoinRuns: { date: today, count: 0 },
            plotEvents: { lastRollAt: 0 },
            neighbors: {
                date: today,
                done: {
                    rosa: [false, false, false],
                    leo: [false, false, false]
                }
            }
        };
    }

    function addMapQty(map, itemId, qty) {
        const amount = Math.floor(Number(qty) || 0);
        if (!itemId || amount === 0) return;
        const next = (Number(map[itemId]) || 0) + amount;
        if (next <= 0) {
            delete map[itemId];
        } else {
            map[itemId] = next;
        }
    }

    function addBarnItem(farm, itemId, qty) {
        if (!farm.barn || typeof farm.barn !== 'object') farm.barn = {};
        addMapQty(farm.barn, itemId, qty);
    }

    function addSeedItem(farm, cropId, qty) {
        if (!farm.seeds || typeof farm.seeds !== 'object') farm.seeds = {};
        addMapQty(farm.seeds, cropId, qty);
    }

    function countOwnedSeeds(farm) {
        if (!farm || !farm.seeds || typeof farm.seeds !== 'object') return 0;
        return Object.values(farm.seeds).reduce((s, n) => s + Math.max(0, Number(n) || 0), 0);
    }

    function buySeeds(farm, cropId, qty = 1, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const amount = Math.floor(Number(qty) || 0);
        if (amount <= 0) return { ok: false, reason: 'Invalid seed quantity' };
        const crop = cat.CROP_MAP[cropId];
        if (!crop) return { ok: false, reason: 'Unknown crop' };
        if ((Number(farm.level) || 1) < crop.unlockLv) {
            return { ok: false, reason: `Unlocks at Farm Lv ${crop.unlockLv}` };
        }
        if (crop.exotic) {
            const unlockedCrops = (farm.unlocks && Array.isArray(farm.unlocks.crops)) ? farm.unlocks.crops : [];
            if (!unlockedCrops.includes(cropId)) return { ok: false, reason: 'Unlock exotic crop first' };
        }
        const totalCost = crop.seedCost * amount;
        if ((Number(farm.coins) || 0) < totalCost) {
            return { ok: false, reason: 'Not enough Farm Coins', costCoins: totalCost };
        }
        farm.coins -= totalCost;
        addSeedItem(farm, crop.id, amount);
        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            cropId: crop.id,
            qty: amount,
            costCoins: totalCost,
            ownedQty: (farm.seeds && Number(farm.seeds[crop.id])) || 0
        };
    }

    function canClaimEmergencySeeds(farm, catalog = null) {
        const cat = getCatalog(catalog);
        if (!farm || typeof farm !== 'object') return false;
        if (countOwnedSeeds(farm) > 0) return false;
        const hasPlanted = Array.isArray(farm.plots) && farm.plots.some((p) => p && p.cropId);
        if (hasPlanted) return false;
        const hasSellable = Object.entries(farm.barn || {}).some(([id, qty]) => Number(qty) > 0 && Boolean(cat.ITEM_MAP && cat.ITEM_MAP[id]));
        if (hasSellable) return false;
        const cheapest = cat.CROPS.reduce((min, c) => Math.min(min, Number(c.seedCost) || Infinity), Infinity);
        return (Number(farm.coins) || 0) < cheapest;
    }

    function claimEmergencySeeds(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        if (!canClaimEmergencySeeds(farm, cat)) {
            return { ok: false, reason: 'Neighbor Seed Gift is only available when you have no seeds, crops, goods, or Farm Coins for seeds.' };
        }
        const cropId = cat.CONSTANTS.EMERGENCY_SEED_CROP || 'wheat';
        const qty = cat.CONSTANTS.EMERGENCY_SEED_QTY || 3;
        addSeedItem(farm, cropId, qty);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, cropId, qty, ownedQty: (farm.seeds && Number(farm.seeds[cropId])) || 0 };
    }

    function getLevelForXp(xp, catalog = null) {
        const cat = getCatalog(catalog);
        const val = Math.max(0, Number(xp) || 0);
        let lv = 1;
        for (let i = cat.LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
            if (val >= cat.LEVEL_THRESHOLDS[i]) {
                lv = i + 1;
                break;
            }
        }
        return lv;
    }

    function addFarmXp(farm, amount, catalog = null) {
        const cat = getCatalog(catalog);
        const gain = Math.max(0, Math.round(Number(amount) || 0));
        if (gain <= 0) return { leveledUp: false, newLevel: farm.level, bonusCoins: 0 };
        const prevLevel = Math.max(1, Number(farm.level) || 1);
        farm.xp = Math.max(0, Number(farm.xp) || 0) + gain;
        const computed = getLevelForXp(farm.xp, cat);
        const nextLevel = Math.max(prevLevel, computed);
        let bonusCoins = 0;
        if (nextLevel > prevLevel) {
            for (let lv = prevLevel + 1; lv <= nextLevel; lv++) {
                bonusCoins += cat.getLevelUpCoinBonus(lv);
            }
            farm.level = nextLevel;
            farm.coins = Math.max(0, Number(farm.coins) || 0) + bonusCoins;
            if (farm.energy && typeof farm.energy === 'object') {
                const perLv = (cat.ENERGY_CONFIG && cat.ENERGY_CONFIG.PER_LEVEL_MAX) || 2;
                const gainEnergy = (nextLevel - prevLevel) * perLv;
                const effMax = getMaxEnergy(farm, cat);
                farm.energy.current = Math.min(effMax, Math.max(0, Number(farm.energy.current) || 0) + gainEnergy);
            }
        }
        return { leveledUp: nextLevel > prevLevel, newLevel: farm.level, bonusCoins };
    }

    // ---- Farm Energy, Fullness Limit & Lunchbox (FARM-10) ----

    function getEnergyConfig(cat) {
        const cfg = cat && cat.ENERGY_CONFIG;
        return {
            BASE_MAX: (cfg && cfg.BASE_MAX) || 30,
            PER_LEVEL_MAX: (cfg && cfg.PER_LEVEL_MAX) || 2,
            HAMMOCK_BONUS: (cfg && cfg.HAMMOCK_BONUS) || 15,
            LEARNING_RUN_RECHARGE: (cfg && cfg.LEARNING_RUN_RECHARGE) || 15,
            DAILY_MEAL_LIMIT: (cfg && cfg.DAILY_MEAL_LIMIT) || 3,
            DAILY_DRINK_LIMIT: (cfg && cfg.DAILY_DRINK_LIMIT) || 2,
            COSTS: (cfg && cfg.COSTS) || { till: 1, plant: 1, water: 1, feed: 2, craft: 2, clearEvent: 1 }
        };
    }

    function getBaseMaxEnergy(farm, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getEnergyConfig(cat);
        const lv = Math.max(1, Math.min(25, Math.floor(Number(farm && farm.level) || 1)));
        const hammockBonus = hasTool(farm, 'cozyHammock') ? cfg.HAMMOCK_BONUS : 0;
        return cfg.BASE_MAX + (lv - 1) * cfg.PER_LEVEL_MAX + hammockBonus;
    }

    function getMaxEnergy(farm, catalog = null) {
        const base = getBaseMaxEnergy(farm, catalog);
        const tempCap = Math.max(0, Math.floor(Number(farm && farm.energy && farm.energy.tempCapBonus) || 0));
        return base + tempCap;
    }

    function ensureEnergyDay(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getEnergyConfig(cat);
        const today = getLocalDateKey(nowMs);
        const baseMax = getBaseMaxEnergy(farm, cat);
        if (!farm.energy || typeof farm.energy !== 'object' || String(farm.energy.date || '') !== today) {
            farm.energy = {
                date: today,
                current: baseMax,
                tempCapBonus: 0,
                mealsUsed: 0,
                drinksUsed: 0
            };
        } else {
            const tempCapBonus = Math.max(0, Math.floor(Number(farm.energy.tempCapBonus) || 0));
            const effMax = baseMax + tempCapBonus;
            farm.energy.tempCapBonus = tempCapBonus;
            farm.energy.current = Math.max(0, Math.min(effMax, Math.floor(Number(farm.energy.current) || 0)));
            farm.energy.mealsUsed = Math.max(0, Math.min(cfg.DAILY_MEAL_LIMIT, Math.floor(Number(farm.energy.mealsUsed) || 0)));
            farm.energy.drinksUsed = Math.max(0, Math.min(cfg.DAILY_DRINK_LIMIT, Math.floor(Number(farm.energy.drinksUsed) || 0)));
        }
        return farm.energy;
    }

    function spendEnergy(farm, cost, nowMs, cat) {
        const amount = Math.max(0, Math.floor(Number(cost) || 0));
        const state = ensureEnergyDay(farm, nowMs, cat);
        if (amount === 0) return { ok: true, spent: 0, current: state.current, max: getMaxEnergy(farm, cat) };
        if (state.current < amount) {
            return {
                ok: false,
                code: 'LOW_ENERGY',
                needed: amount,
                current: state.current,
                max: getMaxEnergy(farm, cat),
                reason: 'Out of energy! Eat a snack in your Lunchbox or play a learning game to recharge!'
            };
        }
        state.current -= amount;
        return { ok: true, spent: amount, current: state.current, max: getMaxEnergy(farm, cat) };
    }

    function getEdibleBarnItems(farm, catalog = null) {
        const cat = getCatalog(catalog);
        const edibles = cat.EDIBLE_ITEMS || {};
        const barn = (farm && farm.barn && typeof farm.barn === 'object') ? farm.barn : {};
        const list = [];
        Object.keys(edibles).forEach((itemId) => {
            const qty = Math.floor(Number(barn[itemId]) || 0);
            if (qty <= 0) return;
            const spec = edibles[itemId];
            const meta = (cat.ITEM_MAP && cat.ITEM_MAP[itemId]) || {};
            list.push({
                id: itemId,
                name: meta.name || itemId,
                sprite: meta.sprite || '',
                qty,
                category: spec.category,
                energyRestore: spec.energyRestore,
                tempCapBonus: spec.tempCapBonus || 0
            });
        });
        list.sort((a, b) => {
            if (a.category !== b.category) return a.category === 'meal' ? -1 : 1;
            return b.energyRestore - a.energyRestore;
        });
        return list;
    }

    function eatBarnItem(farm, itemId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getEnergyConfig(cat);
        const state = ensureEnergyDay(farm, nowMs, cat);
        const spec = cat.EDIBLE_ITEMS && cat.EDIBLE_ITEMS[itemId];
        if (!spec) return { ok: false, code: 'NOT_EDIBLE', reason: 'That item is not edible.' };
        const have = (farm && farm.barn && Number(farm.barn[itemId])) || 0;
        if (have < 1) return { ok: false, code: 'NO_ITEM', reason: 'You do not have any left in your Storage Barn.' };

        if (spec.category === 'meal' && state.mealsUsed >= cfg.DAILY_MEAL_LIMIT) {
            return {
                ok: false,
                code: 'FULL_MEALS',
                reason: "I'm full, I can't eat more today!"
            };
        }
        if (spec.category === 'drink' && state.drinksUsed >= cfg.DAILY_DRINK_LIMIT) {
            return {
                ok: false,
                code: 'FULL_DRINKS',
                reason: "Enough drinks for today — I'm all hydrated!"
            };
        }

        const beforeMax = getMaxEnergy(farm, cat);
        const capBonus = Math.max(0, Math.floor(Number(spec.tempCapBonus) || 0));
        if (state.current >= beforeMax && capBonus === 0) {
            return {
                ok: false,
                code: 'ENERGY_FULL',
                reason: 'Already full of energy!'
            };
        }

        addBarnItem(farm, itemId, -1);
        if (spec.category === 'meal') state.mealsUsed += 1;
        else state.drinksUsed += 1;

        if (capBonus > 0) {
            state.tempCapBonus += capBonus;
        }
        const afterMax = getMaxEnergy(farm, cat);
        const beforeCurrent = state.current;
        state.current = Math.min(afterMax, beforeCurrent + spec.energyRestore);
        const restored = state.current - beforeCurrent;
        farm.updatedAt = new Date(nowMs).toISOString();

        const meta = (cat.ITEM_MAP && cat.ITEM_MAP[itemId]) || {};
        return {
            ok: true,
            itemId,
            name: meta.name || itemId,
            category: spec.category,
            energyRestored: restored,
            tempCapAdded: capBonus,
            current: state.current,
            max: afterMax,
            mealsUsed: state.mealsUsed,
            drinksUsed: state.drinksUsed
        };
    }

    function clampTimerEntry(entry, nowMs) {
        if (!entry || !entry.durationMs || entry.durationMs <= 0 || !entry.readyAt) return false;
        if (entry.readyAt - nowMs > entry.durationMs) {
            entry.startedAt = nowMs;
            entry.readyAt = nowMs + entry.durationMs;
            return true;
        }
        return false;
    }

    function tickFarm(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        if (!farm || typeof farm !== 'object') return farm;

        ensureEnergyDay(farm, nowMs, cat);

        // 1. Clamp plots (zero withering on forward jumps)
        if (Array.isArray(farm.plots)) {
            for (let i = 0; i < farm.plots.length; i++) {
                const plot = farm.plots[i];
                if (plot && plot.cropId) {
                    clampTimerEntry(plot, nowMs);
                }
            }
        }

        // 2. Clamp & advance animal pens (individual livestock + bee hive)
        if (farm.animals && typeof farm.animals === 'object') {
            const today = getLocalDateKey(nowMs);
            Object.keys(farm.animals).forEach((penId) => {
                const pen = farm.animals[penId];
                if (!pen || !pen.unlocked) return;
                if (isLivestockPen(penId, cat) && Array.isArray(pen.list)) {
                    for (let i = 0; i < pen.list.length; i++) {
                        const a = pen.list[i];
                        if (!a) continue;
                        if (a.careDate !== today) {
                            a.careDate = today;
                            a.fedToday = false;
                            a.wateredToday = false;
                            a.pettedToday = false;
                        }
                        if (a.readyAt > 0 && a.durationMs > 0) {
                            clampTimerEntry(a, nowMs);
                            if (nowMs >= a.readyAt) {
                                a.readyQuality = getQualityForBond(a.bond, cat);
                                a.startedAt = 0;
                                a.readyAt = 0;
                                a.durationMs = 0;
                                a.fertilized = false;
                            }
                        }
                    }
                    pen.count = pen.list.length;
                }
                if (pen.readyAt > 0 && pen.durationMs > 0) {
                    clampTimerEntry(pen, nowMs);
                    if (nowMs >= pen.readyAt) {
                        const produced = Math.max(1, Number(pen.count) || 1);
                        pen.readyCount = (Number(pen.readyCount) || 0) + produced;
                        pen.startedAt = 0;
                        pen.readyAt = 0;
                        pen.durationMs = 0;
                        pen.fertilized = false;
                    }
                }
            });
        }

        // 3. Clamp & advance FIFO workshops deterministically into readyTray
        if (farm.workshops && typeof farm.workshops === 'object') {
            Object.keys(farm.workshops).forEach((wsId) => {
                const ws = farm.workshops[wsId];
                if (!ws || !ws.unlocked || !Array.isArray(ws.queue) || ws.queue.length === 0) return;
                if (!Array.isArray(ws.readyTray)) ws.readyTray = [];

                // Clamp front active item if clock jumped backward
                const head = ws.queue[0];
                if (head && clampTimerEntry(head, nowMs)) {
                    // Re-chain subsequent queued items cleanly after clamped head
                    for (let i = 1; i < ws.queue.length; i++) {
                        ws.queue[i].startedAt = ws.queue[i - 1].readyAt;
                        ws.queue[i].readyAt = ws.queue[i].startedAt + ws.queue[i].durationMs;
                    }
                }

                // Pop completed front items offline deterministically
                while (ws.queue.length > 0 && ws.queue[0].readyAt <= nowMs) {
                    const doneItem = ws.queue.shift();
                    ws.readyTray.push({
                        recipeId: doneItem.recipeId,
                        completedAt: doneItem.readyAt
                    });
                    ws.fertilized = false;
                    if (ws.queue.length > 0) {
                        const next = ws.queue[0];
                        next.startedAt = doneItem.readyAt;
                        next.readyAt = next.startedAt + next.durationMs;
                        for (let i = 1; i < ws.queue.length; i++) {
                            ws.queue[i].startedAt = ws.queue[i - 1].readyAt;
                            ws.queue[i].readyAt = ws.queue[i].startedAt + ws.queue[i].durationMs;
                        }
                    }
                }
            });
        }

        return farm;
    }

    function getStarInstantCost(remainingMs) {
        const rem = Number(remainingMs) || 0;
        if (rem <= 0) return 0;
        const MIN = 60 * 1000;
        if (rem <= 30 * MIN) return 1;
        if (rem <= 120 * MIN) return 2;
        return 3;
    }

    function tillPlot(farm, plotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.unlocked) return { ok: false, reason: 'Plot is locked' };
        if (plot.cropId) return { ok: false, reason: 'Plot already has a crop' };
        const fromState = plot.soilState === 'stubble' ? 'stubble' : (plot.soilState === 'tilled' ? 'tilled' : 'untilled');
        if (fromState === 'tilled') return { ok: false, reason: 'Soil is already tilled' };
        const energyRes = spendEnergy(farm, getEnergyConfig(cat).COSTS.till, nowMs, cat);
        if (!energyRes.ok) return energyRes;
        plot.soilState = 'tilled';
        plot.plotEvent = null;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, fromState, energySpent: energyRes.spent };
    }

    function plantCrop(farm, plotIdx, cropId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.unlocked) return { ok: false, reason: 'Plot is locked' };
        if (plot.cropId) return { ok: false, reason: 'Plot is already planted' };
        if (plot.soilState !== 'tilled') {
            return {
                ok: false,
                needsTool: 'hoe',
                reason: plot.soilState === 'stubble'
                    ? 'Clear the stubble with the Hoe first!'
                    : 'Till the soil with the Hoe first!'
            };
        }

        const crop = cat.CROP_MAP[cropId];
        if (!crop) return { ok: false, reason: 'Unknown crop' };
        if ((Number(farm.level) || 1) < crop.unlockLv) return { ok: false, reason: `Unlocks at Farm Lv ${crop.unlockLv}` };

        const tier = cat.SOIL_TIERS[plot.soilTier] || cat.SOIL_TIERS[0];
        if (crop.exotic) {
            const unlockedCrops = (farm.unlocks && Array.isArray(farm.unlocks.crops)) ? farm.unlocks.crops : [];
            if (!unlockedCrops.includes(cropId)) return { ok: false, reason: 'Exotic crop not unlocked' };
            if (!tier.allowsExotic) return { ok: false, reason: 'Exotic crops require Gold Soil' };
        }

        const ownedSeeds = (farm.seeds && Number(farm.seeds[crop.id])) || 0;
        if (ownedSeeds < 1) {
            return { ok: false, needsShop: true, reason: 'Buy seeds in the Farm Shop first!' };
        }

        const energyRes = spendEnergy(farm, getEnergyConfig(cat).COSTS.plant, nowMs, cat);
        if (!energyRes.ok) return energyRes;

        const durationMs = Math.max(1000, Math.round(crop.growthMs * tier.timeMult));
        addSeedItem(farm, crop.id, -1);
        plot.cropId = crop.id;
        plot.startedAt = nowMs;
        plot.durationMs = durationMs;
        plot.readyAt = nowMs + durationMs;
        plot.watered = false;
        plot.fertilized = false;
        plot.harvestsLeft = crop.harvests;
        plot.plotEvent = null;
        farm.updatedAt = new Date(nowMs).toISOString();

        return {
            ok: true,
            durationMs,
            costCoins: 0,
            seedConsumed: 1,
            remainingSeeds: (farm.seeds && Number(farm.seeds[crop.id])) || 0,
            energySpent: energyRes.spent
        };
    }

    function waterPlot(farm, plotIdx, nowMs = Date.now(), catalog = null, opts = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.cropId) return { ok: false, reason: 'Plot is empty' };
        if (plot.watered) return { ok: false, reason: 'Already watered this cycle' };
        const remaining = plot.readyAt - nowMs;
        if (remaining <= 0) return { ok: false, reason: 'Crop is already ready' };

        const freeEnergy = Boolean(opts && opts.freeEnergy);
        const energyRes = freeEnergy
            ? { ok: true, spent: 0 }
            : spendEnergy(farm, getEnergyConfig(cat).COSTS.water, nowMs, cat);
        if (!energyRes.ok) return energyRes;

        const reduction = Math.round(remaining * cat.CONSTANTS.WATER_REDUCTION_PCT);
        plot.readyAt = Math.max(nowMs, plot.readyAt - reduction);
        plot.watered = true;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, reducedMs: reduction, energySpent: energyRes.spent };
    }

    function consumeFertilizer(farm, cat) {
        if ((Number(farm.fertilizer) || 0) > 0) {
            farm.fertilizer -= 1;
            return { ok: true, usedFree: true, costCoins: 0 };
        }
        const cost = cat.CONSTANTS.FERTILIZER_COIN_COST;
        if ((Number(farm.coins) || 0) < cost) {
            return { ok: false, reason: 'Not enough Farm Coins' };
        }
        farm.coins -= cost;
        return { ok: true, usedFree: false, costCoins: cost };
    }

    function fertilizePlot(farm, plotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.cropId) return { ok: false, reason: 'Plot is empty' };
        if (plot.fertilized) return { ok: false, reason: 'Already fertilized this cycle' };
        if (plot.readyAt <= nowMs) return { ok: false, reason: 'Crop is already ready' };

        const pay = consumeFertilizer(farm, cat);
        if (!pay.ok) return pay;

        plot.readyAt = Math.max(nowMs, plot.readyAt - cat.CONSTANTS.FERTILIZER_REDUCTION_MS);
        plot.fertilized = true;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, usedFree: pay.usedFree, costCoins: pay.costCoins };
    }

    function instantFinishPlot(farm, plotIdx, nowMs = Date.now(), starBalance = 0, catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.cropId) return { ok: false, reason: 'Plot is empty' };
        const remaining = plot.readyAt - nowMs;
        if (remaining <= 0) return { ok: false, reason: 'Crop is already ready' };
        const starCost = getStarInstantCost(remaining);
        if ((Number(starBalance) || 0) < starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost };
        }
        plot.readyAt = nowMs;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost };
    }

    function harvestPlot(farm, plotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.cropId) return { ok: false, reason: 'Plot is empty' };
        if (plot.plotEvent && plot.plotEvent.type) {
            return { ok: false, blockedByEvent: plot.plotEvent.type, reason: 'Clear the Plot Event before harvesting!' };
        }
        if (nowMs < plot.readyAt) return { ok: false, reason: 'Crop is still growing' };

        const crop = cat.CROP_MAP[plot.cropId];
        if (!crop) return { ok: false, reason: 'Unknown crop' };
        const tier = cat.SOIL_TIERS[plot.soilTier] || cat.SOIL_TIERS[0];

        // Unified Barn stack + immediate Soil Tier Coin bonus on base harvest net profit
        addBarnItem(farm, crop.id, 1);
        const byproductId = cat.LIVESTOCK_CONFIG && cat.LIVESTOCK_CONFIG.HARVEST_BYPRODUCTS
            ? cat.LIVESTOCK_CONFIG.HARVEST_BYPRODUCTS[crop.id]
            : null;
        if (byproductId) {
            addBarnItem(farm, byproductId, 1);
        }
        let soilBonusCoins = 0;
        if (tier.tier > 0) {
            const baseNetPerHarvest = Math.max(0, crop.baseSell - (crop.seedCost / crop.harvests));
            soilBonusCoins = Math.max(tier.minBonus, Math.round(baseNetPerHarvest * tier.profitBonusPct));
            farm.coins = Math.max(0, Number(farm.coins) || 0) + soilBonusCoins;
        }

        const xpRes = addFarmXp(farm, crop.baseXp, cat);

        const nextHarvestsLeft = Math.max(0, (Number(plot.harvestsLeft) || 1) - 1);
        if (nextHarvestsLeft > 0) {
            const regrowMs = Math.max(1000, Math.round(crop.growthMs * 0.5 * tier.timeMult));
            plot.harvestsLeft = nextHarvestsLeft;
            plot.startedAt = nowMs;
            plot.durationMs = regrowMs;
            plot.readyAt = nowMs + regrowMs;
            plot.watered = false;
            plot.fertilized = false;
            plot.soilState = 'tilled';
        } else {
            plot.cropId = null;
            plot.startedAt = 0;
            plot.durationMs = 0;
            plot.readyAt = 0;
            plot.watered = false;
            plot.fertilized = false;
            plot.harvestsLeft = 0;
            plot.soilState = 'stubble';
        }
        farm.updatedAt = new Date(nowMs).toISOString();

        return {
            ok: true,
            cropId: crop.id,
            byproductId: byproductId || null,
            soilBonusCoins,
            xpEarned: crop.baseXp,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins,
            regrowing: nextHarvestsLeft > 0
        };
    }

    function unlockPlot(farm, plotIdx, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        const spec = cat.PLOTS[plotIdx];
        if (!plot || !spec) return { ok: false, reason: 'Invalid plot' };
        if (plot.unlocked) return { ok: false, reason: 'Plot already unlocked' };
        if ((Number(farm.level) || 1) < spec.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${spec.unlockLv}` };
        }
        if (spec.starCost > 0) {
            if ((Number(starBalance) || 0) < spec.starCost) {
                return { ok: false, reason: 'Not enough Stars', starCost: spec.starCost };
            }
            plot.unlocked = true;
            plot.soilState = 'untilled';
            farm.updatedAt = new Date(nowMs).toISOString();
            return { ok: true, starCost: spec.starCost, coinCost: 0 };
        }
        if ((Number(farm.coins) || 0) < spec.coinCost) {
            return { ok: false, reason: 'Not enough Farm Coins', coinCost: spec.coinCost };
        }
        farm.coins -= spec.coinCost;
        plot.unlocked = true;
        plot.soilState = 'untilled';
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost: 0, coinCost: spec.coinCost };
    }

    function upgradePlotSoil(farm, plotIdx, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.unlocked) return { ok: false, reason: 'Plot is locked' };
        const nextTierIdx = (Number(plot.soilTier) || 0) + 1;
        const nextTier = cat.SOIL_TIERS[nextTierIdx];
        if (!nextTier) return { ok: false, reason: 'Soil is already Gold Tier' };
        if ((Number(starBalance) || 0) < nextTier.starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost: nextTier.starCost };
        }
        plot.soilTier = nextTierIdx;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, soilTier: nextTierIdx, starCost: nextTier.starCost };
    }

    function unlockExoticCrop(farm, cropId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const crop = cat.CROP_MAP[cropId];
        if (!crop || !crop.exotic) return { ok: false, reason: 'Not an exotic crop' };
        if (!farm.unlocks) farm.unlocks = { crops: [], decor: [] };
        if (!Array.isArray(farm.unlocks.crops)) farm.unlocks.crops = [];
        if (farm.unlocks.crops.includes(cropId)) return { ok: false, reason: 'Already unlocked' };
        if ((Number(farm.level) || 1) < crop.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${crop.unlockLv}` };
        }
        if ((Number(starBalance) || 0) < crop.starUnlock) {
            return { ok: false, reason: 'Not enough Stars', starCost: crop.starUnlock };
        }
        farm.unlocks.crops.push(cropId);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost: crop.starUnlock };
    }

    // ---- Individual Livestock Care, Growth Stages & Quality ----

    function getLivestockCfg(cat) {
        return (cat && cat.LIVESTOCK_CONFIG) || {
            MAX_BOND: 100,
            POINTS_PER_HEART: 20,
            SILVER_THRESHOLD: 40,
            GOLD_THRESHOLD: 80,
            PET_BOND: 4,
            WATER_BOND: 2,
            RAW_FEED_BOND: 4,
            MILLED_FEED_BOND: 8,
            MILLED_TIME_MULT: 0.75,
            SPECIES: {}
        };
    }

    function isLivestockPen(penId, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getLivestockCfg(cat);
        return Boolean(cfg && cfg.SPECIES && cfg.SPECIES[penId]);
    }

    function getBondHearts(bond, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getLivestockCfg(cat);
        const pts = Math.max(0, Math.min(cfg.MAX_BOND, Number(bond) || 0));
        return Math.floor(pts / (cfg.POINTS_PER_HEART || 20));
    }

    function getQualityForBond(bond, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getLivestockCfg(cat);
        const pts = Math.max(0, Number(bond) || 0);
        if (pts >= (cfg.GOLD_THRESHOLD || 80)) return 'gold';
        if (pts >= (cfg.SILVER_THRESHOLD || 40)) return 'silver';
        return 'normal';
    }

    function getQualityProductId(baseProductId, quality) {
        if (quality === 'gold') return `${baseProductId}_gold`;
        if (quality === 'silver') return `${baseProductId}_silver`;
        return baseProductId;
    }

    function getAvailableQualityTotal(farm, itemId, catalog = null) {
        const cat = getCatalog(catalog);
        const barn = (farm && farm.barn) || {};
        const variants = (cat.QUALITY_VARIANTS && cat.QUALITY_VARIANTS[itemId]) || [itemId];
        return variants.reduce((sum, id) => sum + Math.max(0, Math.floor(Number(barn[id]) || 0)), 0);
    }

    function consumeLowestQualityFirst(farm, itemId, qty, catalog = null) {
        const cat = getCatalog(catalog);
        const variants = (cat.QUALITY_VARIANTS && cat.QUALITY_VARIANTS[itemId]) || [itemId];
        let remaining = Math.max(0, Math.floor(Number(qty) || 0));
        const consumed = [];
        for (let i = 0; i < variants.length && remaining > 0; i++) {
            const vid = variants[i];
            const have = Math.max(0, Math.floor((farm.barn && Number(farm.barn[vid])) || 0));
            if (have <= 0) continue;
            const take = Math.min(have, remaining);
            addBarnItem(farm, vid, -take);
            consumed.push({ id: vid, qty: take });
            remaining -= take;
        }
        return consumed;
    }

    function ensureLivestockList(farm, penId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!pen || !isLivestockPen(penId, cat)) return [];
        const cfg = getLivestockCfg(cat);
        const sp = cfg.SPECIES[penId];
        const today = getLocalDateKey(nowMs);
        if (!Array.isArray(pen.list)) pen.list = [];
        // Migrate legacy pen.count entries as adults with 0 bond
        while (pen.list.length < (Number(pen.count) || 0) && pen.list.length < cat.CONSTANTS.MAX_ANIMALS_PER_PEN) {
            const idx = pen.list.length;
            pen.list.push({
                id: `${penId}_${idx + 1}`,
                name: (sp.defaultNames && sp.defaultNames[idx]) || `Buddy ${idx + 1}`,
                stage: 'adult',
                growthDays: sp.growthDays,
                bond: 0,
                careDate: today,
                fedToday: false,
                wateredToday: false,
                pettedToday: false,
                startedAt: 0,
                readyAt: 0,
                durationMs: 0,
                fertilized: false,
                readyQuality: null
            });
        }
        pen.list.forEach((a) => {
            if (!a) return;
            if (a.careDate !== today) {
                a.careDate = today;
                a.fedToday = false;
                a.wateredToday = false;
                a.pettedToday = false;
            }
        });
        pen.count = pen.list.length;
        return pen.list;
    }

    function buyHay(farm, qty = 1, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const amount = Math.floor(Number(qty) || 0);
        if (amount <= 0) return { ok: false, reason: 'Invalid quantity' };
        const haySpec = cat.FORAGE_MAP && cat.FORAGE_MAP.hay;
        if (!haySpec) return { ok: false, reason: 'Hay is not available' };
        const costCoins = haySpec.shopCost * amount;
        if ((Number(farm.coins) || 0) < costCoins) {
            return { ok: false, reason: 'Not enough Farm Coins', costCoins };
        }
        farm.coins -= costCoins;
        addBarnItem(farm, 'hay', amount);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, qty: amount, costCoins };
    }

    function findAnimal(farm, penId, animalId, nowMs, cat) {
        const list = ensureLivestockList(farm, penId, nowMs, cat);
        const animal = list.find((a) => a && a.id === animalId) || null;
        return { list, animal };
    }

    function renameAnimal(farm, penId, animalId, newName, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        if (!isLivestockPen(penId, cat)) return { ok: false, reason: 'Not a livestock pen' };
        const { animal } = findAnimal(farm, penId, animalId, nowMs, cat);
        if (!animal) return { ok: false, reason: 'Animal not found' };
        const cleaned = String(newName || '').trim().slice(0, 18);
        if (!cleaned) return { ok: false, reason: 'Enter a name' };
        animal.name = cleaned;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, name: cleaned };
    }

    function getFeedTier(penId, itemId, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getLivestockCfg(cat);
        const sp = cfg.SPECIES && cfg.SPECIES[penId];
        if (!sp || !itemId) return null;
        if (itemId === sp.milledFeed) return 'milled';
        const favs = Array.isArray(sp.favoriteFeeds) ? sp.favoriteFeeds : (Array.isArray(sp.rawFeeds) ? sp.rawFeeds : []);
        if (favs.includes(itemId)) return 'favorite';
        if (cat.FORAGE_MAP && cat.FORAGE_MAP[itemId]) return 'other';
        if (cat.CROP_MAP && cat.CROP_MAP[itemId]) return 'other';
        return null;
    }

    function getFeedOptionsForSpecies(farm, penId, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getLivestockCfg(cat);
        const sp = cfg.SPECIES && cfg.SPECIES[penId];
        if (!sp) return [];
        const barn = (farm && farm.barn) || {};
        const favs = Array.isArray(sp.favoriteFeeds) ? sp.favoriteFeeds : (Array.isArray(sp.rawFeeds) ? sp.rawFeeds : []);
        const milledBond = cfg.MILLED_FEED_BOND || 8;
        const favBond = cfg.FAVORITE_FEED_BOND || 6;
        const otherBond = cfg.OTHER_FEED_BOND || 3;

        const seen = new Set();
        const milled = [];
        const favorites = [];
        const other = [];
        const rare = [];

        function pushOpt(id) {
            if (!id || seen.has(id)) return;
            seen.add(id);
            const meta = cat.ITEM_MAP[id] || { name: id };
            const crop = cat.CROP_MAP && cat.CROP_MAP[id];
            const isRare = Boolean(crop && crop.exotic);
            const qty = Math.floor(Number(barn[id]) || 0);
            const tier = getFeedTier(penId, id, cat);
            if (!tier) return;
            const entry = {
                id,
                name: meta.name,
                qty,
                tier,
                isMilled: tier === 'milled',
                isFavorite: tier === 'favorite',
                isRare,
                bondGain: tier === 'milled' ? milledBond : (tier === 'favorite' ? favBond : otherBond)
            };
            if (tier === 'milled') milled.push(entry);
            else if (tier === 'favorite') favorites.push(entry);
            else if (isRare) rare.push(entry);
            else other.push(entry);
        }

        pushOpt(sp.milledFeed);
        favs.forEach(pushOpt);
        (cat.FORAGE_ITEMS || []).forEach((f) => pushOpt(f.id));
        (cat.CROPS || []).forEach((c) => pushOpt(c.id));

        return [...milled, ...favorites, ...other, ...rare];
    }

    function pickBestFeedForSpecies(farm, penId, cat) {
        const opts = getFeedOptionsForSpecies(farm, penId, cat);
        const preferred = opts.find((o) => !o.isRare && o.qty > 0);
        return preferred ? preferred.id : null;
    }

    function isRanchShiftActive(farm, nowMs = Date.now()) {
        const today = getLocalDateKey(nowMs);
        return Boolean(farm && farm.ranchShift && farm.ranchShift.date === today && farm.ranchShift.active);
    }

    function addAnimalBond(animal, delta, cat) {
        const cfg = getLivestockCfg(cat);
        const prev = Math.max(0, Math.min(cfg.MAX_BOND, Number(animal.bond) || 0));
        animal.bond = Math.min(cfg.MAX_BOND, prev + Math.max(0, Math.round(Number(delta) || 0)));
        return animal.bond - prev;
    }

    function feedAnimal(farm, penId, animalId, feedId = null, nowMs = Date.now(), catalog = null, opts = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const spec = cat.ANIMAL_MAP[penId];
        const cfg = getLivestockCfg(cat);
        const sp = cfg.SPECIES && cfg.SPECIES[penId];
        if (!spec || !sp) return { ok: false, reason: 'Not a livestock pen' };
        const { animal } = findAnimal(farm, penId, animalId, nowMs, cat);
        if (!animal) return { ok: false, reason: 'Animal not found' };
        if (animal.stage === 'adult' && animal.readyQuality) {
            const reason = sp.collectMode === 'tool' && sp.ranchTool && sp.ranchTool.actionVerb
                ? `${sp.ranchTool.actionVerb} ${animal.name} first!`
                : `Pick up ${animal.name}'s ${spec.productName} first!`;
            return { ok: false, code: 'COLLECT_FIRST', reason };
        }
        if (animal.fedToday) return { ok: false, reason: `${animal.name} was already fed today!` };
        if (animal.readyAt > nowMs) return { ok: false, reason: `${animal.name} is still producing.` };

        const chosen = feedId || pickBestFeedForSpecies(farm, penId, cat);
        const feedTier = chosen ? getFeedTier(penId, chosen, cat) : null;
        if (!chosen || !feedTier) {
            return { ok: false, reason: 'Pick a crop, forage item, or milled feed from your Storage Barn.' };
        }
        if (((farm.barn && Number(farm.barn[chosen])) || 0) < 1) {
            const label = (cat.ITEM_MAP[chosen] && cat.ITEM_MAP[chosen].name) || chosen;
            return { ok: false, reason: `Need 1 ${label}` };
        }

        const freeEnergy = Boolean((opts && opts.freeEnergy) || isRanchShiftActive(farm, nowMs) || hasTool(farm, 'ranchBell'));
        const feedCost = getEnergyConfig(cat).COSTS.feedAnimal || 1;
        const energyRes = freeEnergy ? { ok: true, spent: 0 } : spendEnergy(farm, feedCost, nowMs, cat);
        if (!energyRes.ok) return energyRes;

        const isMilled = feedTier === 'milled';
        const bondDelta = isMilled
            ? (cfg.MILLED_FEED_BOND || 8)
            : (feedTier === 'favorite' ? (cfg.FAVORITE_FEED_BOND || 6) : (cfg.OTHER_FEED_BOND || 3));
        addBarnItem(farm, chosen, -1);
        animal.fedToday = true;
        const bondGain = addAnimalBond(animal, bondDelta, cat);

        let matured = false;
        if (animal.stage === 'baby') {
            animal.growthDays = (Number(animal.growthDays) || 0) + 1;
            if (animal.growthDays >= sp.growthDays) {
                animal.stage = 'adult';
                matured = true;
            }
        } else {
            const dur = Math.max(1000, Math.round(spec.cycleMs * (isMilled ? cfg.MILLED_TIME_MULT : 1)));
            animal.startedAt = nowMs;
            animal.durationMs = dur;
            animal.readyAt = nowMs + dur;
            animal.fertilized = false;
        }

        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            animalId: animal.id,
            feedId: chosen,
            feedTier,
            isMilled,
            isFavorite: feedTier === 'favorite',
            bondGain,
            matured,
            stage: animal.stage,
            growthDays: animal.growthDays,
            energySpent: energyRes.spent,
            readyAt: animal.readyAt
        };
    }

    function waterAnimal(farm, penId, animalId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        if (!isLivestockPen(penId, cat)) return { ok: false, reason: 'Not a livestock pen' };
        const { animal } = findAnimal(farm, penId, animalId, nowMs, cat);
        if (!animal) return { ok: false, reason: 'Animal not found' };
        if (animal.wateredToday) return { ok: false, reason: `${animal.name} already has fresh water!` };
        const cfg = getLivestockCfg(cat);
        animal.wateredToday = true;
        const bondGain = addAnimalBond(animal, cfg.WATER_BOND, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, animalId: animal.id, bondGain, bond: animal.bond };
    }

    function petAnimal(farm, penId, animalId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        if (!isLivestockPen(penId, cat)) return { ok: false, reason: 'Not a livestock pen' };
        const { animal } = findAnimal(farm, penId, animalId, nowMs, cat);
        if (!animal) return { ok: false, reason: 'Animal not found' };
        if (animal.pettedToday) {
            return { ok: true, cosmetic: true, animalId: animal.id, bondGain: 0, bond: animal.bond };
        }
        const cfg = getLivestockCfg(cat);
        animal.pettedToday = true;
        const bondGain = addAnimalBond(animal, cfg.PET_BOND, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, animalId: animal.id, bondGain, bond: animal.bond };
    }

    function collectAnimal(farm, penId, animalId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const spec = cat.ANIMAL_MAP[penId];
        if (!spec || !isLivestockPen(penId, cat)) return { ok: false, reason: 'Not a livestock pen' };
        const { animal } = findAnimal(farm, penId, animalId, nowMs, cat);
        if (!animal) return { ok: false, reason: 'Animal not found' };
        if (!animal.readyQuality) return { ok: false, reason: 'Nothing ready to collect' };
        const quality = animal.readyQuality;
        const productId = getQualityProductId(spec.productId, quality);
        addBarnItem(farm, productId, 1);
        animal.readyQuality = null;
        const xpEarned = Math.ceil(spec.baseXp * (quality === 'gold' ? 1.5 : (quality === 'silver' ? 1.25 : 1)));
        const xpRes = addFarmXp(farm, xpEarned, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            animalId: animal.id,
            productId,
            quality,
            qty: 1,
            xpEarned,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    function hireRanchLeoShift(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const today = getLocalDateKey(nowMs);
        const hasBell = hasTool(farm, 'ranchBell');
        const costCoins = hasBell ? 0 : (cat.CONSTANTS.RANCH_SHIFT_COST || 25);
        const alreadyActive = isRanchShiftActive(farm, nowMs);
        if (!alreadyActive) {
            if ((Number(farm.coins) || 0) < costCoins) {
                return { ok: false, reason: `Need ${costCoins} Farm Coins to hire Ranger Leo!`, costCoins };
            }
            farm.coins -= costCoins;
            farm.ranchShift = { date: today, active: true };
        }

        let fedCount = 0;
        let wateredCount = 0;
        let pettedCount = 0;
        let maturedCount = 0;
        const missingFeeds = [];
        const cfg = getLivestockCfg(cat);

        (cfg.LIVESTOCK_IDS || ['chicken', 'cow', 'golden_duck']).forEach((penId) => {
            const pen = farm.animals && farm.animals[penId];
            if (!pen || !pen.unlocked) return;
            const list = ensureLivestockList(farm, penId, nowMs, cat);
            list.forEach((a) => {
                if (!a.wateredToday) {
                    const wr = waterAnimal(farm, penId, a.id, nowMs, cat);
                    if (wr.ok) wateredCount += 1;
                }
                if (!a.pettedToday) {
                    const pr = petAnimal(farm, penId, a.id, nowMs, cat);
                    if (pr.ok) pettedCount += 1;
                }
                if (!a.fedToday && a.readyAt <= nowMs && !(a.stage === 'adult' && a.readyQuality)) {
                    const feedChoice = pickBestFeedForSpecies(farm, penId, cat);
                    if (feedChoice) {
                        const fr = feedAnimal(farm, penId, a.id, feedChoice, nowMs, cat, { freeEnergy: true });
                        if (fr.ok) {
                            fedCount += 1;
                            if (fr.matured) maturedCount += 1;
                        }
                    } else if (!missingFeeds.includes(penId)) {
                        missingFeeds.push(penId);
                    }
                }
            });
        });

        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            costCoins: alreadyActive ? 0 : costCoins,
            waivedByBell: hasBell,
            fedCount,
            wateredCount,
            pettedCount,
            maturedCount,
            missingFeeds
        };
    }

    // ---- Animal Pens ----

    function buyAnimalPen(farm, penId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const spec = cat.ANIMAL_MAP[penId];
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!spec || !pen) return { ok: false, reason: 'Unknown animal pen' };
        if (pen.unlocked) return { ok: false, reason: 'Pen already built' };
        if ((Number(farm.level) || 1) < spec.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${spec.unlockLv}` };
        }
        if (spec.starCost > 0) {
            if ((Number(starBalance) || 0) < spec.starCost) {
                return { ok: false, reason: 'Not enough Stars', starCost: spec.starCost };
            }
            pen.unlocked = true;
            pen.count = 0;
            farm.updatedAt = new Date(nowMs).toISOString();
            return { ok: true, starCost: spec.starCost, coinCost: 0 };
        }
        if ((Number(farm.coins) || 0) < spec.coinCost) {
            return { ok: false, reason: 'Not enough Farm Coins', coinCost: spec.coinCost };
        }
        farm.coins -= spec.coinCost;
        pen.unlocked = true;
        pen.count = 0;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost: 0, coinCost: spec.coinCost };
    }

    function buyAnimal(farm, penId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const spec = cat.ANIMAL_MAP[penId];
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!spec || !pen || !pen.unlocked) return { ok: false, reason: 'Pen not built' };
        if (isLivestockPen(penId, cat)) {
            const list = ensureLivestockList(farm, penId, nowMs, cat);
            if (list.length >= spec.maxCount) return { ok: false, reason: 'Pen is full' };
            if ((Number(farm.coins) || 0) < spec.extraAnimalCoinCost) {
                return { ok: false, reason: 'Not enough Farm Coins', coinCost: spec.extraAnimalCoinCost };
            }
            farm.coins -= spec.extraAnimalCoinCost;
            const cfg = getLivestockCfg(cat);
            const sp = cfg.SPECIES[penId];
            const idx = list.length;
            const newId = `${penId}_${Date.now().toString(36)}_${idx + 1}`;
            const today = getLocalDateKey(nowMs);
            list.push({
                id: newId,
                name: (sp.defaultNames && sp.defaultNames[idx]) || `Buddy ${idx + 1}`,
                stage: 'baby',
                growthDays: 0,
                bond: 0,
                careDate: today,
                fedToday: false,
                wateredToday: false,
                pettedToday: false,
                startedAt: 0,
                readyAt: 0,
                durationMs: 0,
                fertilized: false,
                readyQuality: null
            });
            pen.count = list.length;
            farm.updatedAt = new Date(nowMs).toISOString();
            return { ok: true, count: pen.count, animalId: newId, stage: 'baby', coinCost: spec.extraAnimalCoinCost };
        }
        if ((Number(pen.count) || 0) >= spec.maxCount) return { ok: false, reason: 'Pen is full' };
        if ((Number(farm.coins) || 0) < spec.extraAnimalCoinCost) {
            return { ok: false, reason: 'Not enough Farm Coins', coinCost: spec.extraAnimalCoinCost };
        }
        farm.coins -= spec.extraAnimalCoinCost;
        pen.count = (Number(pen.count) || 0) + 1;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, count: pen.count, coinCost: spec.extraAnimalCoinCost };
    }

    function feedAnimalPen(farm, penId, nowMs = Date.now(), catalog = null, opts = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const spec = cat.ANIMAL_MAP[penId];
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!spec || !pen || !pen.unlocked) return { ok: false, reason: 'Pen not built' };
        if (pen.count <= 0) return { ok: false, needsShop: true, reason: 'Buy an animal in the Farm Shop first!' };
        if (pen.readyAt > nowMs) return { ok: false, reason: 'Animals are already producing' };
        const needed = Math.max(1, Number(pen.count) || 1);
        const have = (farm.barn && Number(farm.barn[spec.feedId])) || 0;
        if (have < needed) return { ok: false, reason: `Need ${needed} ${spec.feedId}` };

        const freeEnergy = Boolean((opts && opts.freeEnergy) || hasTool(farm, 'ranchBell'));
        const energyRes = freeEnergy
            ? { ok: true, spent: 0 }
            : spendEnergy(farm, getEnergyConfig(cat).COSTS.feed, nowMs, cat);
        if (!energyRes.ok) return energyRes;

        addBarnItem(farm, spec.feedId, -needed);
        pen.startedAt = nowMs;
        pen.durationMs = spec.cycleMs;
        pen.readyAt = nowMs + spec.cycleMs;
        pen.fertilized = false;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, feedUsed: needed, readyAt: pen.readyAt, energySpent: energyRes.spent };
    }

    function fertilizeAnimalPen(farm, penId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!pen || !pen.unlocked || pen.readyAt <= nowMs) return { ok: false, reason: 'Pen is not active' };
        if (pen.fertilized) return { ok: false, reason: 'Already fertilized this cycle' };

        const pay = consumeFertilizer(farm, cat);
        if (!pay.ok) return pay;

        pen.readyAt = Math.max(nowMs, pen.readyAt - cat.CONSTANTS.FERTILIZER_REDUCTION_MS);
        pen.fertilized = true;
        tickFarm(farm, nowMs, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, usedFree: pay.usedFree, costCoins: pay.costCoins };
    }

    function instantFinishAnimalPen(farm, penId, nowMs = Date.now(), starBalance = 0, catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!pen || !pen.unlocked || pen.readyAt <= nowMs) return { ok: false, reason: 'Pen is not active' };
        const starCost = getStarInstantCost(pen.readyAt - nowMs);
        if ((Number(starBalance) || 0) < starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost };
        }
        pen.readyAt = nowMs;
        tickFarm(farm, nowMs, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost };
    }

    function collectAnimalPen(farm, penId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const spec = cat.ANIMAL_MAP[penId];
        const pen = farm && farm.animals ? farm.animals[penId] : null;
        if (!spec || !pen || !pen.unlocked) return { ok: false, reason: 'Pen not built' };
        const qty = Math.max(0, Number(pen.readyCount) || 0);
        if (qty <= 0) return { ok: false, reason: 'Nothing ready to collect' };

        addBarnItem(farm, spec.productId, qty);
        pen.readyCount = 0;
        const xpEarned = spec.baseXp * qty;
        const xpRes = addFarmXp(farm, xpEarned, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            productId: spec.productId,
            qty,
            xpEarned,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    // ---- Workshops (Non-Blocking FIFO) ----

    function buyWorkshop(farm, wsId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const spec = cat.WORKSHOP_MAP[wsId];
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        if (!spec || !ws) return { ok: false, reason: 'Unknown workshop' };
        if (ws.unlocked) return { ok: false, reason: 'Workshop already built' };
        if ((Number(farm.level) || 1) < spec.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${spec.unlockLv}` };
        }
        if ((Number(farm.coins) || 0) < spec.coinCost) {
            return { ok: false, reason: 'Not enough Farm Coins', coinCost: spec.coinCost };
        }
        farm.coins -= spec.coinCost;
        ws.unlocked = true;
        ws.slots = Math.max(cat.CONSTANTS.BASE_WORKSHOP_SLOTS, Number(ws.slots) || cat.CONSTANTS.BASE_WORKSHOP_SLOTS);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, coinCost: spec.coinCost };
    }

    function upgradeWorkshopSlot(farm, wsId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        if (!ws || !ws.unlocked) return { ok: false, reason: 'Workshop not built' };
        const curSlots = Math.max(cat.CONSTANTS.BASE_WORKSHOP_SLOTS, Number(ws.slots) || cat.CONSTANTS.BASE_WORKSHOP_SLOTS);
        if (curSlots >= cat.CONSTANTS.MAX_WORKSHOP_SLOTS) return { ok: false, reason: 'Max queue slots reached' };
        const upgradeIdx = curSlots - cat.CONSTANTS.BASE_WORKSHOP_SLOTS;
        const starCost = cat.WORKSHOP_SLOT_STAR_COSTS[upgradeIdx];
        if ((Number(starBalance) || 0) < starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost };
        }
        ws.slots = curSlots + 1;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, slots: ws.slots, starCost };
    }

    function queueCraft(farm, wsId, recipeId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        const recipe = cat.RECIPE_MAP[recipeId];
        if (!ws || !ws.unlocked) return { ok: false, reason: 'Workshop not built' };
        if (!recipe || recipe.workshopId !== wsId) return { ok: false, reason: 'Recipe does not belong to workshop' };
        if ((Number(farm.level) || 1) < recipe.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${recipe.unlockLv}` };
        }
        if (!Array.isArray(ws.queue)) ws.queue = [];
        const maxSlots = Math.max(cat.CONSTANTS.BASE_WORKSHOP_SLOTS, Number(ws.slots) || cat.CONSTANTS.BASE_WORKSHOP_SLOTS);
        if (ws.queue.length >= maxSlots) return { ok: false, reason: 'Workshop queue is full' };

        const inputKeys = Object.keys(recipe.inputs);
        for (let i = 0; i < inputKeys.length; i++) {
            const k = inputKeys[i];
            const need = recipe.inputs[k];
            const have = getAvailableQualityTotal(farm, k, cat);
            if (have < need) return { ok: false, reason: `Not enough ${k}` };
        }

        const energyRes = spendEnergy(farm, getEnergyConfig(cat).COSTS.craft, nowMs, cat);
        if (!energyRes.ok) return energyRes;

        inputKeys.forEach((k) => consumeLowestQualityFirst(farm, k, recipe.inputs[k], cat));

        const prev = ws.queue.length > 0 ? ws.queue[ws.queue.length - 1] : null;
        const startedAt = prev ? prev.readyAt : nowMs;
        const entry = {
            recipeId: recipe.id,
            startedAt,
            durationMs: recipe.craftMs,
            readyAt: startedAt + recipe.craftMs
        };
        ws.queue.push(entry);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, entry, energySpent: energyRes.spent };
    }

    function fertilizeWorkshop(farm, wsId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        if (!ws || !ws.unlocked || !Array.isArray(ws.queue) || ws.queue.length === 0) {
            return { ok: false, reason: 'Nothing crafting' };
        }
        if (ws.fertilized) return { ok: false, reason: 'Already fertilized current craft' };

        const pay = consumeFertilizer(farm, cat);
        if (!pay.ok) return pay;

        const head = ws.queue[0];
        head.readyAt = Math.max(nowMs, head.readyAt - cat.CONSTANTS.FERTILIZER_REDUCTION_MS);
        ws.fertilized = true;
        for (let i = 1; i < ws.queue.length; i++) {
            ws.queue[i].startedAt = ws.queue[i - 1].readyAt;
            ws.queue[i].readyAt = ws.queue[i].startedAt + ws.queue[i].durationMs;
        }
        tickFarm(farm, nowMs, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, usedFree: pay.usedFree, costCoins: pay.costCoins };
    }

    function instantFinishWorkshop(farm, wsId, nowMs = Date.now(), starBalance = 0, catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        if (!ws || !ws.unlocked || !Array.isArray(ws.queue) || ws.queue.length === 0) {
            return { ok: false, reason: 'Nothing crafting' };
        }
        const head = ws.queue[0];
        const remaining = head.readyAt - nowMs;
        if (remaining <= 0) return { ok: false, reason: 'Craft is already ready' };
        const starCost = getStarInstantCost(remaining);
        if ((Number(starBalance) || 0) < starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost };
        }
        head.readyAt = nowMs;
        tickFarm(farm, nowMs, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost };
    }

    function collectWorkshopTray(farm, wsId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        tickFarm(farm, nowMs, cat);
        const ws = farm && farm.workshops ? farm.workshops[wsId] : null;
        if (!ws || !ws.unlocked) return { ok: false, reason: 'Workshop not built' };
        if (!Array.isArray(ws.readyTray) || ws.readyTray.length === 0) {
            return { ok: false, reason: 'Tray is empty' };
        }
        let collectedCount = 0;
        let xpEarned = 0;
        const collectedItems = [];
        ws.readyTray.forEach((item) => {
            const recipe = item && cat.RECIPE_MAP[item.recipeId];
            if (!recipe) return;
            addBarnItem(farm, recipe.outputId, recipe.yieldQty);
            xpEarned += recipe.baseXp;
            collectedCount += 1;
            collectedItems.push({ outputId: recipe.outputId, qty: recipe.yieldQty });
        });
        ws.readyTray = [];
        const xpRes = addFarmXp(farm, xpEarned, cat);
        farm.updatedAt = new Date(nowMs).toISOString();
        return {
            ok: true,
            collectedCount,
            collectedItems,
            xpEarned,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    // ---- Barn Direct Sell ----

    function sellFromBarn(farm, itemId, qty = 1, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const amount = Math.floor(Number(qty) || 0);
        if (amount <= 0) return { ok: false, reason: 'Invalid quantity' };
        const meta = cat.ITEM_MAP[itemId];
        if (!meta) return { ok: false, reason: 'Unknown item' };
        const have = (farm.barn && Number(farm.barn[itemId])) || 0;
        if (have < amount) return { ok: false, reason: 'Not enough in Barn' };

        const coinsEarned = meta.baseSell * amount;
        addBarnItem(farm, itemId, -amount);
        farm.coins = Math.max(0, Number(farm.coins) || 0) + coinsEarned;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, coinsEarned, itemId, qty: amount };
    }

    // ---- Order Board (Unlocked-Only + Daily Special) ----

    function getOrderSlotCount(level) {
        const lv = Math.max(1, Number(level) || 1);
        if (lv >= 8) return 4;
        if (lv >= 4) return 3;
        return 2;
    }

    function hasGoldSoilPlot(farm) {
        return Array.isArray(farm && farm.plots) && farm.plots.some((p) => p && p.unlocked && Number(p.soilTier) >= 3);
    }

    function getUnlockedOrderPool(farm, catalog = null) {
        const cat = getCatalog(catalog);
        const lv = Math.max(1, Number(farm && farm.level) || 1);
        const unlockedExotics = new Set((farm && farm.unlocks && Array.isArray(farm.unlocks.crops)) ? farm.unlocks.crops : []);
        const hasGold = hasGoldSoilPlot(farm);
        const pool = [];

        cat.CROPS.forEach((c) => {
            if (lv < c.unlockLv) return;
            if (c.exotic && (!unlockedExotics.has(c.id) || !hasGold)) return;
            pool.push(c.id);
        });

        cat.ANIMALS.forEach((a) => {
            const pen = farm && farm.animals ? farm.animals[a.id] : null;
            if (pen && pen.unlocked) {
                pool.push(a.productId);
            }
        });

        const producible = new Set(pool);
        let changed = true;
        while (changed) {
            changed = false;
            cat.RECIPES.forEach((r) => {
                if (r.isFeed) return; // Animal feeds are intermediate, not Order Board deliverables
                if (lv < r.unlockLv) return;
                if (producible.has(r.outputId)) return;
                const ws = farm && farm.workshops ? farm.workshops[r.workshopId] : null;
                if (!ws || !ws.unlocked) return;
                const canProduceInputs = Object.keys(r.inputs).every((inId) => producible.has(inId));
                if (canProduceInputs) {
                    producible.add(r.outputId);
                    pool.push(r.outputId);
                    changed = true;
                }
            });
        }

        return pool;
    }

    function getOrderCustomerIds() {
        const dbIds = global.ArcadeDB && global.ArcadeDB.FARM_NPCS && global.ArcadeDB.FARM_NPCS.ORDER_CUSTOMER_IDS;
        if (Array.isArray(dbIds) && dbIds.length > 0) return dbIds;
        if (global.ArcadeProfile && Array.isArray(global.ArcadeProfile.ORDER_CUSTOMER_IDS)) {
            return global.ArcadeProfile.ORDER_CUSTOMER_IDS;
        }
        return ['rosa', 'leo', 'gus', 'mei'];
    }

    function resolveDeterministicCustomerId(rawCustomerId, orderId, slotIdx) {
        if (global.ArcadeProfile && typeof global.ArcadeProfile.resolveOrderCustomerId === 'function') {
            return global.ArcadeProfile.resolveOrderCustomerId(rawCustomerId, orderId, slotIdx);
        }
        const ids = getOrderCustomerIds();
        const candidate = String(rawCustomerId || '').trim();
        if (ids.includes(candidate)) return candidate;
        const seedStr = String(orderId || `slot_${slotIdx}`);
        let hash = 0;
        for (let i = 0; i < seedStr.length; i++) {
            hash = ((hash * 31) + seedStr.charCodeAt(i)) >>> 0;
        }
        return ids[hash % ids.length];
    }

    function pickOrderCustomerId(usedCustomerIds, rand) {
        const ids = getOrderCustomerIds();
        const unused = ids.filter((id) => !usedCustomerIds || !usedCustomerIds.has(id));
        const pool = unused.length > 0 ? unused : ids;
        return pool[Math.floor(rand() * pool.length) % pool.length];
    }

    function buildOrder(pool, isDailySpecial, nowMs, slotIdx, cat, rng, usedCustomerIds) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        const safePool = pool.length > 0 ? pool : ['wheat'];
        const maxLines = isDailySpecial ? Math.min(3, safePool.length) : Math.min(2, safePool.length);
        const lineCount = maxLines > 1 && rand() > 0.35 ? maxLines : 1;

        const chosen = [];
        const available = safePool.slice();
        for (let i = 0; i < lineCount && available.length > 0; i++) {
            const pickIdx = Math.floor(rand() * available.length) % available.length;
            const id = available.splice(pickIdx, 1)[0];
            const meta = cat.ITEM_MAP[id];
            const qty = (meta && meta.kind === 'crafted') ? 1 : (1 + (Math.floor(rand() * (isDailySpecial ? 3 : 2))));
            chosen.push({ id, qty });
        }

        let rawCoins = 0;
        let rawXp = 0;
        chosen.forEach((line) => {
            const meta = cat.ITEM_MAP[line.id] || { baseSell: 5, baseXp: 2 };
            rawCoins += meta.baseSell * line.qty;
            rawXp += meta.baseXp * line.qty;
        });

        const coinMult = isDailySpecial ? cat.CONSTANTS.ORDER_SPECIAL_COIN_MULT : cat.CONSTANTS.ORDER_REGULAR_COIN_MULT;
        const xpMult = isDailySpecial ? cat.CONSTANTS.ORDER_SPECIAL_XP_MULT : cat.CONSTANTS.ORDER_REGULAR_XP_MULT;
        const customerId = pickOrderCustomerId(usedCustomerIds, rand);

        return {
            id: `ord_${nowMs}_${slotIdx}_${Math.floor(rand() * 10000)}`,
            customerId,
            isDailySpecial: Boolean(isDailySpecial),
            items: chosen,
            rewardCoins: Math.max(1, Math.round(rawCoins * coinMult)),
            rewardXp: Math.max(1, Math.round(rawXp * xpMult)),
            refreshReadyAt: 0
        };
    }

    function refreshOrders(farm, nowMs = Date.now(), localDateKey = null, catalog = null, rng = null) {
        const cat = getCatalog(catalog);
        const today = localDateKey || getLocalDateKey(nowMs);
        if (!farm.orders || typeof farm.orders !== 'object') {
            farm.orders = { slots: [], dailySpecialDate: today, dailySpecialDone: false };
        }
        if (farm.orders.dailySpecialDate !== today) {
            farm.orders.dailySpecialDate = today;
            farm.orders.dailySpecialDone = false;
        }
        if (!Array.isArray(farm.orders.slots)) farm.orders.slots = [];

        const targetCount = getOrderSlotCount(farm.level);
        const pool = getUnlockedOrderPool(farm, cat);

        let hasActiveSpecial = farm.orders.slots.some((o) => o && o.isDailySpecial && Array.isArray(o.items) && o.items.length > 0);
        const needSpecial = !farm.orders.dailySpecialDone && !hasActiveSpecial;

        const validCustomerIds = getOrderCustomerIds();
        const usedCustomerIds = new Set();
        for (let i = 0; i < targetCount; i++) {
            const existing = farm.orders.slots[i];
            if (existing && Array.isArray(existing.items) && existing.items.length > 0) {
                if (!validCustomerIds.includes(existing.customerId)) {
                    existing.customerId = resolveDeterministicCustomerId(existing.customerId, existing.id, i);
                }
                usedCustomerIds.add(existing.customerId);
            }
        }

        for (let i = 0; i < targetCount; i++) {
            const slot = farm.orders.slots[i];
            const isCooling = slot && (!slot.items || slot.items.length === 0) && slot.refreshReadyAt > nowMs;
            if (isCooling) continue;
            const isEmpty = !slot || !Array.isArray(slot.items) || slot.items.length === 0;
            if (isEmpty) {
                const makeSpecial = needSpecial && !hasActiveSpecial;
                const nextOrder = buildOrder(pool, makeSpecial, nowMs, i, cat, rng, usedCustomerIds);
                farm.orders.slots[i] = nextOrder;
                usedCustomerIds.add(nextOrder.customerId);
                if (makeSpecial) hasActiveSpecial = true;
            }
        }
        if (farm.orders.slots.length > targetCount) {
            farm.orders.slots.length = targetCount;
        }
        return farm.orders;
    }

    function fulfillOrder(farm, slotIdx, nowMs = Date.now(), localDateKey = null, catalog = null, rng = null) {
        const cat = getCatalog(catalog);
        const today = localDateKey || getLocalDateKey(nowMs);
        const slot = farm && farm.orders && Array.isArray(farm.orders.slots) ? farm.orders.slots[slotIdx] : null;
        if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) {
            return { ok: false, reason: 'No active order in slot' };
        }
        for (let i = 0; i < slot.items.length; i++) {
            const req = slot.items[i];
            const have = getAvailableQualityTotal(farm, req.id, cat);
            if (have < req.qty) return { ok: false, reason: `Need ${req.qty} ${req.id}` };
        }

        let qualityBonusCoins = 0;
        slot.items.forEach((req) => {
            const consumed = consumeLowestQualityFirst(farm, req.id, req.qty, cat);
            const baseSell = (cat.ITEM_MAP[req.id] && cat.ITEM_MAP[req.id].baseSell) || 0;
            consumed.forEach((c) => {
                if (c.id !== req.id) {
                    const tierSell = (cat.ITEM_MAP[c.id] && cat.ITEM_MAP[c.id].baseSell) || baseSell;
                    qualityBonusCoins += Math.max(0, tierSell - baseSell) * c.qty;
                }
            });
        });
        const coinsEarned = Math.max(0, Number(slot.rewardCoins) || 0) + qualityBonusCoins;
        const xpEarned = Math.max(0, Number(slot.rewardXp) || 0);
        farm.coins = Math.max(0, Number(farm.coins) || 0) + coinsEarned;
        const xpRes = addFarmXp(farm, xpEarned, cat);

        if (slot.isDailySpecial) {
            farm.orders.dailySpecialDate = today;
            farm.orders.dailySpecialDone = true;
        }

        // Immediately replace with a fresh regular order
        farm.orders.slots[slotIdx] = null;
        refreshOrders(farm, nowMs, today, cat, rng);
        farm.updatedAt = new Date(nowMs).toISOString();

        return {
            ok: true,
            coinsEarned,
            xpEarned,
            wasDailySpecial: Boolean(slot.isDailySpecial),
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    function discardOrder(farm, slotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const slot = farm && farm.orders && Array.isArray(farm.orders.slots) ? farm.orders.slots[slotIdx] : null;
        if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) {
            return { ok: false, reason: 'No active order in slot' };
        }
        farm.orders.slots[slotIdx] = {
            id: '',
            customerId: '',
            isDailySpecial: false,
            items: [],
            rewardCoins: 0,
            rewardXp: 0,
            refreshReadyAt: nowMs + cat.CONSTANTS.ORDER_DISCARD_COOLDOWN_MS
        };
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, refreshReadyAt: farm.orders.slots[slotIdx].refreshReadyAt };
    }

    // ---- Neighbor Farms (Offline California NPCs, Zero Stealing) ----

    function ensureNeighborDay(farm, localDateKey) {
        if (!farm.neighbors || typeof farm.neighbors !== 'object' || farm.neighbors.date !== localDateKey) {
            farm.neighbors = {
                date: localDateKey,
                done: {
                    rosa: [false, false, false],
                    leo: [false, false, false]
                }
            };
        }
        if (!farm.neighbors.done || typeof farm.neighbors.done !== 'object') {
            farm.neighbors.done = { rosa: [false, false, false], leo: [false, false, false] };
        }
        ['rosa', 'leo'].forEach((id) => {
            if (!Array.isArray(farm.neighbors.done[id]) || farm.neighbors.done[id].length !== 3) {
                farm.neighbors.done[id] = [false, false, false];
            }
        });
        return farm.neighbors;
    }

    function getNeighborStatus(farm, localDateKey = null, catalog = null) {
        const cat = getCatalog(catalog);
        const today = localDateKey || getLocalDateKey(Date.now());
        const lv = Math.max(1, Number(farm && farm.level) || 1);
        const sameDay = Boolean(farm && farm.neighbors && farm.neighbors.date === today);
        const totalChores = cat.CONSTANTS.NEIGHBOR_CHORES_PER_DAY;
        let totalRemaining = 0;

        const neighbors = cat.NEIGHBORS.map((n) => {
            const unlocked = lv >= n.unlockLv;
            const rawDone = sameDay && farm.neighbors.done && Array.isArray(farm.neighbors.done[n.id])
                ? farm.neighbors.done[n.id]
                : [];
            const done = Array.from({ length: totalChores }, (_, idx) => Boolean(rawDone[idx]));
            const doneCount = done.filter(Boolean).length;
            const remainingChores = unlocked ? Math.max(0, totalChores - doneCount) : 0;
            totalRemaining += remainingChores;
            return {
                id: n.id,
                unlocked,
                done,
                doneCount,
                totalChores,
                remainingChores,
                allDone: unlocked && doneCount >= totalChores
            };
        });

        return { date: today, neighbors, totalRemaining };
    }

    function doNeighborChore(farm, neighborId, choreIdx, localDateKey = null, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const neighbor = cat.NEIGHBOR_MAP[neighborId];
        if (!neighbor) return { ok: false, reason: 'Unknown neighbor' };
        if ((Number(farm.level) || 1) < neighbor.unlockLv) {
            return { ok: false, reason: `Unlocks at Farm Lv ${neighbor.unlockLv}` };
        }
        const idx = Number(choreIdx);
        if (!Number.isInteger(idx) || idx < 0 || idx >= cat.CONSTANTS.NEIGHBOR_CHORES_PER_DAY) {
            return { ok: false, reason: 'Invalid chore index' };
        }
        const today = localDateKey || getLocalDateKey(nowMs);
        ensureNeighborDay(farm, today);
        if (farm.neighbors.done[neighborId][idx]) {
            return { ok: false, reason: 'Chore already done today' };
        }

        farm.neighbors.done[neighborId][idx] = true;
        const coinsEarned = cat.CONSTANTS.NEIGHBOR_CHORE_COINS;
        const xpEarned = cat.CONSTANTS.NEIGHBOR_CHORE_XP;
        farm.coins = Math.max(0, Number(farm.coins) || 0) + coinsEarned;
        const xpRes = addFarmXp(farm, xpEarned, cat);

        const allDone = farm.neighbors.done[neighborId].every(Boolean);
        let freeFertilizer = 0;
        if (allDone) {
            farm.fertilizer = Math.max(0, Number(farm.fertilizer) || 0) + 1;
            freeFertilizer = 1;
        }
        farm.updatedAt = new Date(nowMs).toISOString();

        return {
            ok: true,
            coinsEarned,
            xpEarned,
            freeFertilizer,
            allDone,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    // ---- Scenic Decor & Backdrop Themes ----

    function buyDecor(farm, decorId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const item = cat.DECOR_MAP[decorId];
        if (!item) return { ok: false, reason: 'Unknown decor item' };
        if ((Number(farm.level) || 1) < item.unlockLv) {
            return { ok: false, reason: `Requires Farm Lv ${item.unlockLv}` };
        }
        if (!farm.unlocks) farm.unlocks = { crops: [], decor: [] };
        if (!Array.isArray(farm.unlocks.decor)) farm.unlocks.decor = [];
        if (farm.unlocks.decor.includes(decorId)) return { ok: false, reason: 'Already owned' };

        if (item.starCost > 0) {
            if ((Number(starBalance) || 0) < item.starCost) {
                return { ok: false, reason: 'Not enough Stars', starCost: item.starCost };
            }
            farm.unlocks.decor.push(decorId);
            farm.updatedAt = new Date(nowMs).toISOString();
            return { ok: true, starCost: item.starCost, coinCost: 0 };
        }
        if ((Number(farm.coins) || 0) < item.coinCost) {
            return { ok: false, reason: 'Not enough Farm Coins', coinCost: item.coinCost };
        }
        farm.coins -= item.coinCost;
        farm.unlocks.decor.push(decorId);
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost: 0, coinCost: item.coinCost };
    }

    function placeDecor(farm, slotIdx, decorId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const idx = Number(slotIdx);
        if (!Number.isInteger(idx) || idx < 0 || idx >= cat.CONSTANTS.DECOR_SLOTS) {
            return { ok: false, reason: 'Invalid decor slot' };
        }
        const owned = (farm.unlocks && Array.isArray(farm.unlocks.decor)) ? farm.unlocks.decor : [];
        if (!owned.includes(decorId)) return { ok: false, reason: 'Decor not owned' };
        if (!farm.decor) farm.decor = { theme: 'valley', unlockedThemes: ['valley'], slots: Array(cat.CONSTANTS.DECOR_SLOTS).fill(null) };
        if (!Array.isArray(farm.decor.slots)) farm.decor.slots = Array(cat.CONSTANTS.DECOR_SLOTS).fill(null);
        for (let i = 0; i < farm.decor.slots.length; i++) {
            if (farm.decor.slots[i] === decorId) farm.decor.slots[i] = null;
        }
        farm.decor.slots[idx] = decorId;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true };
    }

    function removeDecor(farm, slotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const idx = Number(slotIdx);
        if (!Number.isInteger(idx) || idx < 0 || idx >= cat.CONSTANTS.DECOR_SLOTS) {
            return { ok: false, reason: 'Invalid decor slot' };
        }
        if (farm.decor && Array.isArray(farm.decor.slots)) {
            farm.decor.slots[idx] = null;
            farm.updatedAt = new Date(nowMs).toISOString();
        }
        return { ok: true };
    }

    function buyBackdropTheme(farm, themeId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const theme = cat.THEME_MAP[themeId];
        if (!theme) return { ok: false, reason: 'Unknown theme' };
        if (!farm.decor) farm.decor = { theme: 'valley', unlockedThemes: ['valley'], slots: Array(cat.CONSTANTS.DECOR_SLOTS).fill(null) };
        if (!Array.isArray(farm.decor.unlockedThemes)) farm.decor.unlockedThemes = ['valley'];
        if (farm.decor.unlockedThemes.includes(themeId)) {
            farm.decor.theme = themeId;
            farm.updatedAt = new Date(nowMs).toISOString();
            return { ok: true, starCost: 0 };
        }
        if ((Number(starBalance) || 0) < theme.starCost) {
            return { ok: false, reason: 'Not enough Stars', starCost: theme.starCost };
        }
        farm.decor.unlockedThemes.push(themeId);
        farm.decor.theme = themeId;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, starCost: theme.starCost };
    }

    function equipBackdropTheme(farm, themeId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        if (!cat.THEME_MAP[themeId]) return { ok: false, reason: 'Unknown theme' };
        const unlocked = (farm.decor && Array.isArray(farm.decor.unlockedThemes)) ? farm.decor.unlockedThemes : ['valley'];
        if (!unlocked.includes(themeId)) return { ok: false, reason: 'Theme locked' };
        farm.decor.theme = themeId;
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true };
    }

    // ---- Star-Unlocked Farm Tools (ADR 0008) ----

    function ensureTools(farm) {
        if (!farm.tools || typeof farm.tools !== 'object') {
            farm.tools = { sprinkler: false, harvester: false, ranchBell: false, cozyHammock: false };
        }
        return farm.tools;
    }

    function hasTool(farm, toolId) {
        if (!farm || !farm.tools || typeof farm.tools !== 'object') return false;
        return Boolean(farm.tools[toolId]);
    }

    function buyFarmTool(farm, toolId, starBalance = 0, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const tool = cat.FARM_TOOL_MAP && cat.FARM_TOOL_MAP[toolId];
        if (!tool) return { ok: false, reason: 'Unknown Farm Tool.' };
        const tools = ensureTools(farm);
        if (tools[toolId]) return { ok: false, reason: `${tool.name} is already unlocked.` };
        if (starBalance < tool.starCost) {
            return { ok: false, reason: `Need ${tool.starCost} ⭐ to unlock ${tool.name}.`, starCost: tool.starCost };
        }
        tools[toolId] = true;
        if (toolId === 'cozyHammock') {
            const state = ensureEnergyDay(farm, nowMs, cat);
            const bonus = getEnergyConfig(cat).HAMMOCK_BONUS;
            state.current = Math.min(getMaxEnergy(farm, cat), state.current + bonus);
        }
        farm.updatedAt = new Date(nowMs).toISOString();
        return { ok: true, toolId, name: tool.name, starCost: tool.starCost };
    }

    function waterAllPlots(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const tool = cat.FARM_TOOL_MAP && cat.FARM_TOOL_MAP.sprinkler;
        if (!hasTool(farm, 'sprinkler')) {
            return {
                ok: false,
                lockedTool: 'sprinkler',
                starCost: tool ? tool.starCost : 40,
                reason: `Unlock Irrigation Sprinkler (${tool ? tool.starCost : 40} ⭐) in Upgrades -> Farm Tools to use Water All.`
            };
        }
        tickFarm(farm, nowMs, cat);
        const wateredIndices = [];
        for (let i = 0; i < farm.plots.length; i++) {
            const p = farm.plots[i];
            if (p && p.unlocked && p.cropId && !p.watered && nowMs < p.readyAt) {
                const res = waterPlot(farm, i, nowMs, cat, { freeEnergy: true });
                if (res.ok) wateredIndices.push(i);
            }
        }
        if (wateredIndices.length === 0) {
            return { ok: false, wateredCount: 0, wateredIndices, reason: 'No unwatered growing plots right now.' };
        }
        return { ok: true, wateredCount: wateredIndices.length, wateredIndices };
    }

    function harvestAllPlots(farm, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const tool = cat.FARM_TOOL_MAP && cat.FARM_TOOL_MAP.harvester;
        if (!hasTool(farm, 'harvester')) {
            return {
                ok: false,
                lockedTool: 'harvester',
                starCost: tool ? tool.starCost : 60,
                reason: `Unlock Harvest Helper (${tool ? tool.starCost : 60} ⭐) in Upgrades -> Farm Tools to use Harvest All.`
            };
        }
        tickFarm(farm, nowMs, cat);
        const harvestedIndices = [];
        let skippedEventsCount = 0;
        let totalXp = 0;
        let totalBonusCoins = 0;
        let leveledUp = false;
        let newLevel = farm.level;
        let levelBonusCoins = 0;
        for (let i = 0; i < farm.plots.length; i++) {
            const p = farm.plots[i];
            if (p && p.unlocked && p.cropId && nowMs >= p.readyAt) {
                if (p.plotEvent && p.plotEvent.type) {
                    skippedEventsCount += 1;
                    continue;
                }
                const res = harvestPlot(farm, i, nowMs, cat);
                if (res.ok) {
                    if (!p.cropId) p.soilState = 'tilled';
                    harvestedIndices.push(i);
                    totalXp += res.xpEarned || 0;
                    totalBonusCoins += res.soilBonusCoins || 0;
                    if (res.leveledUp) {
                        leveledUp = true;
                        newLevel = res.newLevel;
                        levelBonusCoins += res.levelBonusCoins || 0;
                    }
                }
            }
        }
        if (harvestedIndices.length === 0) {
            return {
                ok: false,
                harvestedCount: 0,
                harvestedIndices,
                skippedEventsCount,
                reason: skippedEventsCount > 0
                    ? 'Clear active Plot Events before using Harvest All!'
                    : 'No ready crops to harvest right now.'
            };
        }
        return {
            ok: true,
            harvestedCount: harvestedIndices.length,
            harvestedIndices,
            skippedEventsCount,
            xpEarned: totalXp,
            soilBonusCoins: totalBonusCoins,
            leveledUp,
            newLevel,
            levelBonusCoins
        };
    }

    function collectExteriorReady(farm, kind, targetId, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const tool = cat.FARM_TOOL_MAP && cat.FARM_TOOL_MAP.ranchBell;
        if (!hasTool(farm, 'ranchBell')) {
            return {
                ok: false,
                lockedTool: 'ranchBell',
                starCost: tool ? tool.starCost : 80,
                reason: `Unlock Ranch Bell (${tool ? tool.starCost : 80} ⭐) for 1-tap exterior collection.`
            };
        }
        if (kind === 'animal') {
            if (isLivestockPen(targetId, cat)) {
                const list = ensureLivestockList(farm, targetId, nowMs, cat);
                let collectedCount = 0;
                let xpEarned = 0;
                list.forEach((a) => {
                    if (a.readyQuality) {
                        const r = collectAnimal(farm, targetId, a.id, nowMs, cat);
                        if (r.ok) {
                            collectedCount += 1;
                            xpEarned += r.xpEarned || 0;
                        }
                    }
                });
                if (collectedCount > 0) return { ok: true, collectedCount, xpEarned };
            }
            const res = collectAnimalPen(farm, targetId, nowMs, cat);
            return res.ok ? { ...res, collectedCount: res.qty || 0 } : res;
        }
        if (kind === 'workshop') {
            return collectWorkshopTray(farm, targetId, nowMs, cat);
        }
        return { ok: false, reason: 'Unsupported exterior collection target.' };
    }

    // ---- Farm Almanac & Non-Blocking Science Facts ----

    function getAlmanacEntries(category = 'all', catalog = null) {
        const cat = getCatalog(catalog);
        const list = Array.isArray(cat.ALMANAC_FACTS) ? cat.ALMANAC_FACTS : [];
        if (!category || category === 'all') return list.slice();
        return list.filter((entry) => entry.category === category);
    }

    function getItemFact(itemId, catalog = null) {
        const cat = getCatalog(catalog);
        if (!itemId) return null;
        const crop = cat.CROP_MAP && cat.CROP_MAP[itemId];
        if (crop && crop.fact) {
            return { id: `crop_${crop.id}`, category: 'Crops', title: crop.name, sprite: crop.sprite, text: crop.fact };
        }
        const animal = cat.ANIMAL_MAP && cat.ANIMAL_MAP[itemId];
        if (animal && animal.fact) {
            return { id: `animal_${animal.id}`, category: 'Animals', title: animal.name, sprite: animal.readySprite, text: animal.fact };
        }
        const item = cat.ITEM_MAP && cat.ITEM_MAP[itemId];
        if (item && item.fact) {
            const catLabel = item.kind === 'animal' ? 'Animals' : 'Crops';
            return { id: `item_${item.id}`, category: catLabel, title: item.name, sprite: item.sprite, text: item.fact };
        }
        const almanac = Array.isArray(cat.ALMANAC_FACTS)
            ? cat.ALMANAC_FACTS.find((e) => e.id === itemId)
            : null;
        return almanac ? { ...almanac } : null;
    }

    // ---- Plot Events & Active-Play Withering (FARM-11 / ADR 0013) ----

    function getPlotEventConfig(cat) {
        const cfg = cat && cat.PLOT_EVENT_CONFIG;
        return {
            UNLOCK_LV: (cfg && cfg.UNLOCK_LV) || 2,
            MAX_ACTIVE: (cfg && cfg.MAX_ACTIVE) || 2,
            ROLL_COOLDOWN_MS: (cfg && cfg.ROLL_COOLDOWN_MS) || (15 * 60 * 1000),
            DURATION_MS: (cfg && cfg.DURATION_MS) || (3 * 60 * 1000),
            CLEAR_XP: (cfg && cfg.CLEAR_XP) || 5,
            SPAWN_CHANCE: (cfg && typeof cfg.SPAWN_CHANCE === 'number') ? cfg.SPAWN_CHANCE : 0.45,
            TYPE_MAP: (cfg && cfg.TYPE_MAP) || {
                bugs: { id: 'bugs', name: 'Garden Bugs', actionLabel: 'Shoo Bugs', sprite: 'icon-garden-bug.png', targetsReady: false },
                weeds: { id: 'weeds', name: 'Wild Weeds', actionLabel: 'Pull Weeds', sprite: 'icon-wild-weed.png', targetsReady: false },
                crow: { id: 'crow', name: 'Curious Crow', actionLabel: 'Shoo Crow', sprite: 'icon-crow.png', targetsReady: true }
            }
        };
    }

    function getPlotEventSpec(type, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getPlotEventConfig(cat);
        return (cfg.TYPE_MAP && cfg.TYPE_MAP[type]) || null;
    }

    function hasScarecrowPlaced(farm) {
        const slots = farm && farm.decor && Array.isArray(farm.decor.slots) ? farm.decor.slots : [];
        return slots.includes('scarecrow');
    }

    function rollPlotEvents(farm, nowMs = Date.now(), rng = Math.random, catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getPlotEventConfig(cat);
        if (!farm || !Array.isArray(farm.plots)) return { ok: false, spawned: [] };
        if ((Number(farm.level) || 1) < cfg.UNLOCK_LV) return { ok: true, spawned: [], reason: 'Level locked' };
        if (!farm.plotEvents || typeof farm.plotEvents !== 'object') {
            farm.plotEvents = { lastRollAt: 0 };
        }
        const lastRoll = Number(farm.plotEvents.lastRollAt) || 0;
        if (lastRoll > 0 && nowMs - lastRoll < cfg.ROLL_COOLDOWN_MS) {
            return { ok: true, spawned: [], reason: 'Cooldown active' };
        }

        let activeCount = 0;
        const candidates = [];
        const crowBlocked = hasScarecrowPlaced(farm);
        const allTypes = (cat.PLOT_EVENT_CONFIG && Array.isArray(cat.PLOT_EVENT_CONFIG.TYPES))
            ? cat.PLOT_EVENT_CONFIG.TYPES
            : Object.values(cfg.TYPE_MAP);
        for (let i = 0; i < farm.plots.length; i++) {
            const p = farm.plots[i];
            if (!p || !p.unlocked || !p.cropId) continue;
            if (p.plotEvent && p.plotEvent.type) {
                activeCount += 1;
                continue;
            }
            const isReady = p.readyAt > 0 && nowMs >= p.readyAt;
            const allowedTypes = allTypes
                .filter((t) => (!isReady || t.targetsReady) && !(crowBlocked && t.id === 'crow'))
                .map((t) => t.id);
            if (allowedTypes.length > 0) {
                candidates.push({ index: i, allowedTypes });
            }
        }

        farm.plotEvents.lastRollAt = nowMs;
        if (activeCount >= cfg.MAX_ACTIVE || candidates.length === 0) {
            return { ok: true, spawned: [] };
        }

        const randFn = typeof rng === 'function' ? rng : Math.random;
        const spawned = [];
        let remainingSlots = cfg.MAX_ACTIVE - activeCount;

        // Deterministic Fisher-Yates shuffle copy of candidates
        const pool = candidates.slice();
        for (let i = pool.length - 1; i > 0; i--) {
            const j = Math.floor(Math.max(0, Math.min(0.999999, randFn())) * (i + 1));
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }

        for (let i = 0; i < pool.length && remainingSlots > 0; i++) {
            if (randFn() >= cfg.SPAWN_CHANCE) continue;
            const cand = pool[i];
            const typeIdx = Math.floor(Math.max(0, Math.min(0.999999, randFn())) * cand.allowedTypes.length);
            const type = cand.allowedTypes[typeIdx];
            farm.plots[cand.index].plotEvent = {
                type,
                remainingMs: cfg.DURATION_MS
            };
            spawned.push({ plotIndex: cand.index, type, remainingMs: cfg.DURATION_MS });
            remainingSlots -= 1;
        }

        if (spawned.length > 0) {
            farm.updatedAt = new Date(nowMs).toISOString();
        }
        return { ok: true, spawned };
    }

    function clearPlotEvent(farm, plotIdx, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const cfg = getPlotEventConfig(cat);
        const plot = farm && Array.isArray(farm.plots) ? farm.plots[plotIdx] : null;
        if (!plot || !plot.unlocked) return { ok: false, reason: 'Plot is locked' };
        if (!plot.plotEvent || !plot.plotEvent.type) return { ok: false, reason: 'No active Plot Event on this plot' };

        const eventType = plot.plotEvent.type;
        const energyCost = getEnergyConfig(cat).COSTS.clearEvent || 1;
        const energyState = ensureEnergyDay(farm, nowMs, cat);
        let energySpent = 0;
        let xpEarned = 0;
        let emergencyFree = false;
        let xpRes = { leveledUp: false, newLevel: farm.level, bonusCoins: 0 };

        if (energyState.current >= energyCost) {
            energyState.current -= energyCost;
            energySpent = energyCost;
            xpEarned = cfg.CLEAR_XP;
            xpRes = addFarmXp(farm, xpEarned, cat);
        } else {
            emergencyFree = true;
        }

        plot.plotEvent = null;
        farm.updatedAt = new Date(nowMs).toISOString();

        return {
            ok: true,
            plotIndex: plotIdx,
            eventType,
            energySpent,
            xpEarned,
            emergencyFree,
            leveledUp: xpRes.leveledUp,
            newLevel: xpRes.newLevel,
            levelBonusCoins: xpRes.bonusCoins
        };
    }

    function tickActivePlotEvents(farm, deltaMs, nowMs = Date.now(), catalog = null) {
        const cat = getCatalog(catalog);
        const clampedDelta = Math.max(0, Math.min(5000, Math.round(Number(deltaMs) || 0)));
        const withered = [];
        const degraded = [];
        const exoticBlocked = [];
        if (!farm || !Array.isArray(farm.plots) || clampedDelta <= 0) {
            return { ok: true, withered, degraded, exoticBlocked };
        }

        let mutated = false;
        for (let i = 0; i < farm.plots.length; i++) {
            const p = farm.plots[i];
            if (!p || !p.unlocked || !p.plotEvent || !p.plotEvent.type) continue;
            if (!p.cropId) {
                p.plotEvent = null;
                continue;
            }
            const crop = cat.CROP_MAP && cat.CROP_MAP[p.cropId];
            const evType = p.plotEvent.type;
            const prevRem = Math.max(0, Number(p.plotEvent.remainingMs) || 0);
            const nextRem = Math.max(0, prevRem - clampedDelta);
            p.plotEvent.remainingMs = nextRem;

            if (nextRem > 0) continue;

            if (crop && crop.exotic) {
                exoticBlocked.push({ plotIndex: i, cropId: p.cropId, type: evType });
                continue;
            }

            const harvestsLeft = Math.max(1, Number(p.harvestsLeft) || 1);
            if (harvestsLeft > 1 && crop) {
                const tier = cat.SOIL_TIERS[p.soilTier] || cat.SOIL_TIERS[0];
                const regrowMs = Math.max(1000, Math.round(crop.growthMs * 0.5 * tier.timeMult));
                p.harvestsLeft = harvestsLeft - 1;
                p.startedAt = nowMs;
                p.durationMs = regrowMs;
                p.readyAt = nowMs + regrowMs;
                p.watered = false;
                p.fertilized = false;
                p.soilState = 'tilled';
                p.plotEvent = null;
                degraded.push({ plotIndex: i, cropId: crop.id, type: evType, harvestsLeft: p.harvestsLeft });
                mutated = true;
            } else {
                const lostCropId = p.cropId;
                p.cropId = null;
                p.startedAt = 0;
                p.durationMs = 0;
                p.readyAt = 0;
                p.watered = false;
                p.fertilized = false;
                p.harvestsLeft = 0;
                p.soilState = 'stubble';
                p.plotEvent = null;
                withered.push({ plotIndex: i, cropId: lostCropId, type: evType });
                mutated = true;
            }
        }

        if (mutated) {
            farm.updatedAt = new Date(nowMs).toISOString();
        }
        return { ok: true, withered, degraded, exoticBlocked };
    }

    // ---- On-Demand Ready Summary (Read-Only, Zero Mutation) ----

    function getFarmReadySummary(farm, nowMs = Date.now(), localDateKey = null, catalog = null) {
        if (canDelegateToProfile(catalog, 'computeFarmReadySummary')) {
            return global.ArcadeProfile.computeFarmReadySummary(farm, nowMs, localDateKey);
        }
        const cat = getCatalog(catalog);
        const today = localDateKey || getLocalDateKey(nowMs);
        const choresPerDay = (cat.CONSTANTS && cat.CONSTANTS.NEIGHBOR_CHORES_PER_DAY) || 3;
        if (!farm || typeof farm !== 'object') {
            return { readyCrops: 0, readyAnimals: 0, readyWorkshops: 0, totalReady: 0, neighborChoresLeft: choresPerDay, unreadMailCount: 0, starterOnly: true };
        }

        let readyCrops = 0;
        let anyPlanted = false;
        if (Array.isArray(farm.plots)) {
            farm.plots.forEach((p) => {
                if (!p || !p.unlocked || !p.cropId) return;
                anyPlanted = true;
                if (p.readyAt > 0 && p.readyAt <= nowMs) readyCrops += 1;
            });
        }

        let readyAnimals = 0;
        if (farm.animals && typeof farm.animals === 'object') {
            Object.entries(farm.animals).forEach(([penId, pen]) => {
                if (!pen || !pen.unlocked) return;
                if (isLivestockPen(penId, cat) && Array.isArray(pen.list)) {
                    const hasReady = pen.list.some((a) => a && (a.readyQuality || (a.readyAt > 0 && a.readyAt <= nowMs)));
                    if (hasReady) readyAnimals += 1;
                    return;
                }
                const alreadyReady = Number(pen.readyCount) || 0;
                const finishedNow = (pen.readyAt > 0 && pen.readyAt <= nowMs) ? Math.max(1, Number(pen.count) || 1) : 0;
                if (alreadyReady + finishedNow > 0) readyAnimals += 1;
            });
        }

        let readyWorkshops = 0;
        if (farm.workshops && typeof farm.workshops === 'object') {
            Object.values(farm.workshops).forEach((ws) => {
                if (!ws || !ws.unlocked) return;
                let count = Array.isArray(ws.readyTray) ? ws.readyTray.length : 0;
                if (Array.isArray(ws.queue)) {
                    for (let i = 0; i < ws.queue.length; i++) {
                        if (ws.queue[i] && ws.queue[i].readyAt > 0 && ws.queue[i].readyAt <= nowMs) {
                            count += 1;
                        }
                    }
                }
                readyWorkshops += count;
            });
        }

        let neighborChoresLeft = 0;
        const lv = Math.max(1, Number(farm.level) || 1);
        const sameDay = farm.neighbors && farm.neighbors.date === today;
        cat.NEIGHBORS.forEach((n) => {
            if (lv < n.unlockLv) return;
            const doneArr = sameDay && farm.neighbors.done && Array.isArray(farm.neighbors.done[n.id])
                ? farm.neighbors.done[n.id]
                : Array(choresPerDay).fill(false);
            neighborChoresLeft += doneArr.filter((d) => !d).length;
        });

        const mailbox = (farm.npcs && farm.npcs.mailbox) || {};
        const unreadMailCount = (mailbox.friendLetter ? 1 : 0) + (mailbox.holidayCard ? 1 : 0);
        const totalReady = readyCrops + readyAnimals + readyWorkshops;
        const starterOnly = (Number(farm.xp) || 0) === 0 && !anyPlanted && totalReady === 0;

        return {
            readyCrops,
            readyAnimals,
            readyWorkshops,
            totalReady,
            neighborChoresLeft,
            unreadMailCount,
            starterOnly
        };
    }

    global.FarmLogic = {
        getLocalDateKey,
        createEmptyPlot,
        createEmptyAnimalPen,
        createEmptyWorkshop,
        createInitialFarm,
        addBarnItem,
        addSeedItem,
        countOwnedSeeds,
        buySeeds,
        canClaimEmergencySeeds,
        claimEmergencySeeds,
        getLevelForXp,
        addFarmXp,
        getBaseMaxEnergy,
        getMaxEnergy,
        ensureEnergyDay,
        getEdibleBarnItems,
        eatBarnItem,
        tickFarm,
        getStarInstantCost,
        tillPlot,
        plantCrop,
        waterPlot,
        fertilizePlot,
        instantFinishPlot,
        harvestPlot,
        unlockPlot,
        upgradePlotSoil,
        unlockExoticCrop,
        buyAnimalPen,
        buyAnimal,
        buyExtraAnimal: buyAnimal,
        isLivestockPen,
        getBondHearts,
        getQualityForBond,
        getQualityProductId,
        getAvailableQualityTotal,
        getFeedTier,
        getFeedOptionsForSpecies,
        ensureLivestockList,
        buyHay,
        renameAnimal,
        feedAnimal,
        waterAnimal,
        petAnimal,
        collectAnimal,
        isRanchShiftActive,
        hireRanchLeoShift,
        feedAnimalPen,
        fertilizeAnimalPen,
        instantFinishAnimalPen,
        collectAnimalPen,
        buyWorkshop,
        upgradeWorkshopSlot,
        queueCraft,
        fertilizeWorkshop,
        instantFinishWorkshop,
        collectWorkshopTray,
        sellFromBarn,
        getOrderSlotCount,
        getUnlockedOrderPool,
        refreshOrders,
        fulfillOrder,
        discardOrder,
        ensureNeighborDay,
        getNeighborStatus,
        doNeighborChore,
        buyDecor,
        placeDecor,
        removeDecor,
        buyBackdropTheme,
        equipBackdropTheme,
        getAlmanacEntries,
        getItemFact,
        hasTool,
        buyFarmTool,
        waterAllPlots,
        harvestAllPlots,
        collectExteriorReady,
        hasScarecrowPlaced,
        getPlotEventSpec,
        rollPlotEvents,
        clearPlotEvent,
        tickActivePlotEvents,
        getFarmReadySummary
    };
})(typeof window !== 'undefined' ? window : globalThis);
