'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const catalogPath = path.join(rootDir, 'db', 'farm-catalog.js');
const logicPath = path.join(rootDir, 'games', 'arcade-farm', 'logic.js');
const routerPath = path.join(rootDir, 'games', 'arcade-farm', 'room-router.js');
const viewsPath = path.join(rootDir, 'games', 'arcade-farm', 'views.js');
const npcsDbPath = path.join(rootDir, 'db', 'farm-npcs.js');
const npcEnginePath = path.join(rootDir, 'games', 'arcade-farm', 'npc-engine.js');
const npcUiPath = path.join(rootDir, 'games', 'arcade-farm', 'npc-ui.js');
const profilePath = path.join(rootDir, 'shared', 'profile.js');
const shellPath = path.join(rootDir, 'shared', 'game-shell.js');

function createMockDom() {
    function makeEl(tagName) {
        const el = {
            tagName: String(tagName || 'div').toUpperCase(),
            id: '',
            className: '',
            textContent: '',
            innerHTML: '',
            href: '',
            children: [],
            attributes: {},
            dataset: {},
            style: {},
            parentNode: null,
            classList: {
                add(...cls) {
                    const set = new Set((el.className || '').split(/\s+/).filter(Boolean));
                    cls.forEach((c) => set.add(c));
                    el.className = Array.from(set).join(' ');
                },
                remove(...cls) {
                    const set = new Set((el.className || '').split(/\s+/).filter(Boolean));
                    cls.forEach((c) => set.delete(c));
                    el.className = Array.from(set).join(' ');
                },
                toggle(c, force) {
                    const set = new Set((el.className || '').split(/\s+/).filter(Boolean));
                    const has = set.has(c);
                    const next = force === undefined ? !has : Boolean(force);
                    if (next) set.add(c); else set.delete(c);
                    el.className = Array.from(set).join(' ');
                    return next;
                },
                contains(c) {
                    return (el.className || '').split(/\s+/).includes(c);
                }
            },
            setAttribute(k, v) {
                const sv = String(v);
                el.attributes[k] = sv;
                if (k === 'href') el.href = sv;
                if (k === 'id') el.id = sv;
                if (k === 'class') el.className = sv;
            },
            getAttribute(k) {
                if (k === 'href') return el.href || el.attributes.href || null;
                return Object.prototype.hasOwnProperty.call(el.attributes, k) ? el.attributes[k] : null;
            },
            appendChild(child) {
                if (child.parentNode && child.parentNode.children) {
                    const idx = child.parentNode.children.indexOf(child);
                    if (idx !== -1) child.parentNode.children.splice(idx, 1);
                }
                child.parentNode = el;
                el.children.push(child);
                return child;
            },
            insertBefore(child, ref) {
                if (!ref) return el.appendChild(child);
                const idx = el.children.indexOf(ref);
                if (idx === -1) return el.appendChild(child);
                child.parentNode = el;
                el.children.splice(idx, 0, child);
                return child;
            },
            querySelector(sel) {
                return el.querySelectorAll(sel)[0] || null;
            },
            querySelectorAll(sel) {
                const results = [];
                const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
                function matches(node, s) {
                    if (s.startsWith('.')) return node.classList.contains(s.slice(1));
                    if (s.startsWith('#')) return node.id === s.slice(1);
                    return node.tagName.toLowerCase() === s.toLowerCase();
                }
                function walk(node) {
                    for (const c of node.children) {
                        if (parts.some((s) => matches(c, s))) results.push(c);
                        walk(c);
                    }
                }
                walk(el);
                return results;
            }
        };
        return el;
    }
    const document = {
        createElement: makeEl,
        addEventListener() {},
        removeEventListener() {}
    };
    return { document, makeEl };
}

function loadFarmEnv(options = {}) {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };
    const sandbox = {
        localStorage,
        location: { search: '', protocol: options.protocol || 'https:' },
        URLSearchParams,
        Promise,
        Date,
        Math,
        Number,
        String,
        Boolean,
        Array,
        Object,
        Map,
        Set,
        JSON,
        Error,
        TypeError,
        setTimeout: () => 1,
        clearTimeout: () => {},
        requestAnimationFrame: (cb) => { if (typeof cb === 'function') cb(); return 1; },
        console
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);

    if (options.loadProfile !== false && fs.existsSync(profilePath)) {
        vm.runInContext(fs.readFileSync(profilePath, 'utf8'), sandbox, { filename: 'shared/profile.js' });
    }
    if (options.loadCatalog !== false) {
        vm.runInContext(fs.readFileSync(catalogPath, 'utf8'), sandbox, { filename: 'db/farm-catalog.js' });
    }
    if (options.loadLogic) {
        vm.runInContext(fs.readFileSync(logicPath, 'utf8'), sandbox, { filename: 'games/arcade-farm/logic.js' });
    }
    if (options.loadRouter) {
        vm.runInContext(fs.readFileSync(routerPath, 'utf8'), sandbox, { filename: 'games/arcade-farm/room-router.js' });
    }
    let mockDom = null;
    if (options.loadShell || options.loadViews || options.loadNpcs) {
        mockDom = createMockDom();
        sandbox.document = mockDom.document;
    }
    if (options.loadNpcs) {
        vm.runInContext(fs.readFileSync(npcsDbPath, 'utf8'), sandbox, { filename: 'db/farm-npcs.js' });
        vm.runInContext(fs.readFileSync(npcEnginePath, 'utf8'), sandbox, { filename: 'games/arcade-farm/npc-engine.js' });
        vm.runInContext(fs.readFileSync(npcUiPath, 'utf8'), sandbox, { filename: 'games/arcade-farm/npc-ui.js' });
    }
    if (options.loadViews) {
        vm.runInContext(fs.readFileSync(viewsPath, 'utf8'), sandbox, { filename: 'games/arcade-farm/views.js' });
    }
    if (options.loadShell) {
        vm.runInContext(fs.readFileSync(shellPath, 'utf8'), sandbox, { filename: 'shared/game-shell.js' });
    }

    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        ArcadeDB: sandbox.ArcadeDB,
        FARM_CATALOG: sandbox.ArcadeDB && sandbox.ArcadeDB.FARM_CATALOG,
        FarmLogic: sandbox.FarmLogic,
        ArcadeFarmRoomRouter: sandbox.ArcadeFarmRoomRouter,
        ArcadeFarmViews: sandbox.ArcadeFarmViews,
        ArcadeFarmNpcEngine: sandbox.ArcadeFarmNpcEngine,
        ArcadeFarmNpcUI: sandbox.ArcadeFarmNpcUI,
        ArcadeShell: sandbox.ArcadeShell,
        mockDom,
        localStorage
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('FARM_CATALOG exposes exact locked counts and Star sink total (1,839 Stars including Farm Tools)', () => {
    const { FARM_CATALOG } = loadFarmEnv();
    assert.ok(FARM_CATALOG, 'FARM_CATALOG must be attached to window.ArcadeDB');

    assert.strictEqual(FARM_CATALOG.CROPS.length, 15, '15 crops total');
    assert.strictEqual(FARM_CATALOG.CROPS.filter((c) => c.exotic).length, 3, '3 exotic crops');
    assert.strictEqual(FARM_CATALOG.SOIL_TIERS.length, 4, '4 soil tiers');
    assert.strictEqual(FARM_CATALOG.PLOTS.length, 18, '18 plots');
    assert.strictEqual(FARM_CATALOG.ANIMALS.length, 4, '4 animal pens');
    assert.strictEqual(FARM_CATALOG.ANIMAL_MAP.cow.name, 'Cow Barn', 'Cow Animal Pen is presented as Cow Barn');
    assert.strictEqual(FARM_CATALOG.WORKSHOPS.length, 4, '4 workshops');
    assert.strictEqual(FARM_CATALOG.RECIPES.length, 17, '17 workshop recipes');
    assert.strictEqual(FARM_CATALOG.LEVEL_THRESHOLDS.length, 25, '25 farm levels');
    assert.strictEqual(FARM_CATALOG.DECOR_ITEMS.length, 13, '13 decor items');
    assert.strictEqual(FARM_CATALOG.BACKDROP_THEMES.length, 4, '4 backdrop themes');
    assert.strictEqual(FARM_CATALOG.NEIGHBORS.length, 2, '2 neighbor farms');
    assert.ok(Array.isArray(FARM_CATALOG.FARM_TOOLS) && FARM_CATALOG.FARM_TOOLS.length === 4, '4 permanent Star-unlocked Farm Tools');
    assert.strictEqual(FARM_CATALOG.FARM_TOOL_MAP.sprinkler.starCost, 40, 'Irrigation Sprinkler costs 40 Stars');
    assert.strictEqual(FARM_CATALOG.FARM_TOOL_MAP.harvester.starCost, 60, 'Harvest Helper costs 60 Stars');
    assert.strictEqual(FARM_CATALOG.FARM_TOOL_MAP.ranchBell.starCost, 80, 'Ranch Bell costs 80 Stars');
    assert.strictEqual(FARM_CATALOG.FARM_TOOL_MAP.cozyHammock.starCost, 30, 'Cozy Hammock costs 30 Stars');
    assert.ok(FARM_CATALOG.ROOM_SCENES && Object.keys(FARM_CATALOG.ROOM_SCENES).length === 11, '11 unique Room View scenes including Farm Shop');
    assert.ok(FARM_CATALOG.ALMANAC_FACTS.length >= 15, 'Almanac facts populated');

    // Verify exact permanent Star sink total = 1,839 Stars (1,659 + 180 Farm Tools)
    const soilStarsPerPlot = FARM_CATALOG.SOIL_TIERS.reduce((sum, t) => sum + t.starCost, 0);
    assert.strictEqual(soilStarsPerPlot, 48, '8 + 15 + 25 = 48 Stars per plot');
    const totalSoilStars = soilStarsPerPlot * 18; // 864
    const plotStars = FARM_CATALOG.PLOTS.reduce((sum, p) => sum + (p.starCost || 0), 0); // 140
    const exoticStars = FARM_CATALOG.CROPS.reduce((sum, c) => sum + (c.starUnlock || 0), 0); // 125
    const animalStars = FARM_CATALOG.ANIMALS.reduce((sum, a) => sum + (a.starCost || 0), 0); // 50
    const workshopSlotStars = FARM_CATALOG.WORKSHOPS.length * FARM_CATALOG.WORKSHOP_SLOT_STAR_COSTS.reduce((s, c) => s + c, 0); // 120
    const themeStars = FARM_CATALOG.BACKDROP_THEMES.reduce((sum, t) => sum + (t.starCost || 0), 0); // 180
    const decorStars = FARM_CATALOG.DECOR_ITEMS.reduce((sum, d) => sum + (d.starCost || 0), 0); // 180
    const toolStars = FARM_CATALOG.FARM_TOOLS.reduce((sum, t) => sum + (t.starCost || 0), 0); // 210

    assert.strictEqual(totalSoilStars, 864);
    assert.strictEqual(plotStars, 140);
    assert.strictEqual(exoticStars, 125);
    assert.strictEqual(animalStars, 50);
    assert.strictEqual(workshopSlotStars, 120);
    assert.strictEqual(themeStars, 180);
    assert.strictEqual(decorStars, 180);
    assert.strictEqual(toolStars, 210);
    assert.strictEqual(
        totalSoilStars + plotStars + exoticStars + animalStars + workshopSlotStars + themeStars + decorStars + toolStars,
        1869,
        'Permanent Star sinks must total exactly 1,869 Stars'
    );

    // Verify Coin plots 4..12 total = 7,450 Coins
    const plotCoins = FARM_CATALOG.PLOTS.reduce((sum, p) => sum + (p.coinCost || 0), 0);
    assert.strictEqual(plotCoins, 7450, 'Plots 4-12 must total 7,450 Coins');

    // Verify 25-level XP curve boundaries
    assert.strictEqual(FARM_CATALOG.LEVEL_THRESHOLDS[0], 0);
    assert.strictEqual(FARM_CATALOG.LEVEL_THRESHOLDS[24], 82000);
    for (let i = 1; i < FARM_CATALOG.LEVEL_THRESHOLDS.length; i++) {
        assert.ok(FARM_CATALOG.LEVEL_THRESHOLDS[i] > FARM_CATALOG.LEVEL_THRESHOLDS[i - 1], 'XP thresholds strictly increasing');
    }
});

test('FarmLogic crop cycle: plant, Soil Tier speed & instant Coin bonus, Water -10%, Fertilizer -15m, Star Instant, 3-harvest regrow, zero withering', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    assert.ok(FarmLogic, 'FarmLogic must be attached to window.FarmLogic');

    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;
    const farm = FarmLogic.createInitialFarm(T0);

    assert.strictEqual(farm.coins, 100);
    assert.strictEqual(farm.plots.length, 18);
    assert.strictEqual(farm.plots.filter((p) => p.unlocked).length, 3);
    assert.strictEqual(farm.barn.wheat, 3);

    // Till plot 0 & plot 1, then plant Wheat on plot 0 (Normal soil, 5m = 300,000 ms, consumes 1 starter Wheat seed)
    assert.strictEqual(farm.seeds.wheat, 6, 'new farm starts with 6 Wheat seeds');
    FarmLogic.tillPlot(farm, 0, T0);
    FarmLogic.tillPlot(farm, 1, T0);
    const plantRes = FarmLogic.plantCrop(farm, 0, 'wheat', T0);
    assert.strictEqual(plantRes.ok, true);
    assert.strictEqual(farm.coins, 100, 'plantCrop consumes owned seed rather than charging coins');
    assert.strictEqual(farm.seeds.wheat, 5, 'planting consumes 1 Wheat seed');
    assert.strictEqual(farm.plots[0].durationMs, 5 * MIN);
    assert.strictEqual(farm.plots[0].readyAt, T0 + 5 * MIN);

    // Water once (-10% remaining time = -30s), second water rejected
    const waterRes = FarmLogic.waterPlot(farm, 0, T0);
    assert.strictEqual(waterRes.ok, true);
    assert.strictEqual(farm.plots[0].readyAt, T0 + 4.5 * MIN);
    assert.strictEqual(FarmLogic.waterPlot(farm, 0, T0).ok, false, 'Water allowed once per cycle');

    // Fertilizer costs 15 coins when free inventory is 0, clamps readyAt to nowMs
    const fertRes = FarmLogic.fertilizePlot(farm, 0, T0);
    assert.strictEqual(fertRes.ok, true);
    assert.strictEqual(farm.coins, 85);
    assert.strictEqual(farm.plots[0].readyAt, T0);
    assert.strictEqual(FarmLogic.fertilizePlot(farm, 0, T0).ok, false, 'Fertilizer allowed once per cycle');

    // Harvest far in the future (7 days later) -> zero withering!
    const harvestRes = FarmLogic.harvestPlot(farm, 0, T0 + 7 * 86400000);
    assert.strictEqual(harvestRes.ok, true);
    assert.strictEqual(harvestRes.soilBonusCoins, 0);
    assert.strictEqual(farm.barn.wheat, 4);
    assert.strictEqual(farm.xp, 2);
    assert.strictEqual(farm.plots[0].cropId, null);

    // Upgrade plot 1 through Red -> Black -> Gold soil & verify Star Instant brackets
    assert.strictEqual(FarmLogic.getStarInstantCost(0), 0);
    assert.strictEqual(FarmLogic.getStarInstantCost(30 * MIN), 1);
    assert.strictEqual(FarmLogic.getStarInstantCost(31 * MIN), 2);
    assert.strictEqual(FarmLogic.getStarInstantCost(120 * MIN), 2);
    assert.strictEqual(FarmLogic.getStarInstantCost(121 * MIN), 3);

    assert.strictEqual(FarmLogic.upgradePlotSoil(farm, 1, 100).starCost, 8);  // Red
    assert.strictEqual(FarmLogic.upgradePlotSoil(farm, 1, 100).starCost, 15); // Black
    assert.strictEqual(FarmLogic.upgradePlotSoil(farm, 1, 100).starCost, 25); // Gold
    assert.strictEqual(farm.plots[1].soilTier, 3);

    // Exotic crop (Golden Apple) requires Lv10, Star unlock, AND Gold Soil
    farm.level = 10;
    farm.coins = 500;
    assert.strictEqual(FarmLogic.plantCrop(farm, 1, 'golden_apple', T0).ok, false, 'Locked exotic crop rejected');
    const exRes = FarmLogic.unlockExoticCrop(farm, 'golden_apple', 30);
    assert.strictEqual(exRes.ok, true);
    assert.strictEqual(exRes.starCost, 25);
    assert.strictEqual(FarmLogic.plantCrop(farm, 0, 'golden_apple', T0).ok, false, 'Normal soil rejects exotic crop');

    // Buy 1 Golden Apple seed, then plant on Gold Soil (3h * 0.55 = 99m), 3 harvests
    const gaBuy = FarmLogic.buySeeds(farm, 'golden_apple', 1, T0);
    assert.strictEqual(gaBuy.ok, true);
    const gaPlant = FarmLogic.plantCrop(farm, 1, 'golden_apple', T0);
    assert.strictEqual(gaPlant.ok, true);
    assert.strictEqual(farm.plots[1].durationMs, Math.round(180 * MIN * 0.55));
    assert.strictEqual(farm.plots[1].harvestsLeft, 3);

    // Star Instant Finish (99m remaining -> 2 Stars)
    const instRes = FarmLogic.instantFinishPlot(farm, 1, T0, 10);
    assert.strictEqual(instRes.ok, true);
    assert.strictEqual(instRes.starCost, 2);

    // Harvest 1 -> instant Gold Soil bonus (+3 coins min) + regrows at 50% time (49.5m)
    const coinsBefore = farm.coins;
    const h1 = FarmLogic.harvestPlot(farm, 1, T0);
    assert.strictEqual(h1.ok, true);
    assert.strictEqual(h1.soilBonusCoins, 3);
    assert.strictEqual(farm.coins, coinsBefore + 3);
    assert.strictEqual(farm.barn.golden_apple, 1);
    assert.strictEqual(farm.plots[1].harvestsLeft, 2);
    assert.strictEqual(farm.plots[1].durationMs, Math.round(180 * MIN * 0.5 * 0.55));

    // Harvest 2 & Harvest 3 -> auto-clears after harvest 3
    FarmLogic.harvestPlot(farm, 1, farm.plots[1].readyAt);
    assert.strictEqual(farm.plots[1].harvestsLeft, 1);
    FarmLogic.harvestPlot(farm, 1, farm.plots[1].readyAt);
    assert.strictEqual(farm.plots[1].cropId, null);
    assert.strictEqual(farm.barn.golden_apple, 3);
});

test('FarmLogic backward clock-jump clamping [0, durationMs]', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;
    const farm = FarmLogic.createInitialFarm(T0);

    FarmLogic.tillPlot(farm, 0, T0);
    FarmLogic.buySeeds(farm, 'carrot', 1, T0);
    FarmLogic.plantCrop(farm, 0, 'carrot', T0); // 10m
    // Clock jumps backward 2 hours
    const T_BACK = T0 - 120 * MIN;
    FarmLogic.tickFarm(farm, T_BACK);
    assert.strictEqual(farm.plots[0].startedAt, T_BACK);
    assert.strictEqual(farm.plots[0].readyAt, T_BACK + 10 * MIN);
    assert.strictEqual(farm.plots[0].readyAt - T_BACK, farm.plots[0].durationMs);
});

test('FarmLogic Animal Pens, non-blocking FIFO Workshops (offline readyTray), and Barn Direct Sell', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 12;
    farm.coins = 5000;
    farm.barn = { wheat: 10, milk: 5 };

    // Build Feed Mill (Lv2, 150 coins), upgrade queue slot 3 (5 Stars)
    const fmBuy = FarmLogic.buyWorkshop(farm, 'feed_mill', T0);
    assert.strictEqual(fmBuy.ok, true);
    assert.strictEqual(farm.workshops.feed_mill.slots, 2);
    const slotUp = FarmLogic.upgradeWorkshopSlot(farm, 'feed_mill', 10, T0);
    assert.strictEqual(slotUp.ok, true);
    assert.strictEqual(slotUp.starCost, 5);
    assert.strictEqual(farm.workshops.feed_mill.slots, 3);

    // Queue 3 Chicken Feeds (1m each, yields 2 feed per craft -> 6 total)
    assert.strictEqual(FarmLogic.queueCraft(farm, 'feed_mill', 'chicken_feed', T0).ok, true);
    assert.strictEqual(FarmLogic.queueCraft(farm, 'feed_mill', 'chicken_feed', T0).ok, true);
    assert.strictEqual(FarmLogic.queueCraft(farm, 'feed_mill', 'chicken_feed', T0).ok, true);
    assert.strictEqual(FarmLogic.queueCraft(farm, 'feed_mill', 'chicken_feed', T0).ok, false, 'Queue full at 3 slots');
    assert.strictEqual(farm.barn.wheat, 4);

    // Advance 2m 30s offline -> first 2 items pop into readyTray non-blocking; 3rd is halfway done!
    FarmLogic.tickFarm(farm, T0 + 2.5 * MIN);
    assert.strictEqual(farm.workshops.feed_mill.readyTray.length, 2);
    assert.strictEqual(farm.workshops.feed_mill.queue.length, 1);
    assert.strictEqual(farm.workshops.feed_mill.queue[0].startedAt, T0 + 2 * MIN);
    assert.strictEqual(farm.workshops.feed_mill.queue[0].readyAt, T0 + 3 * MIN);

    // Collect readyTray -> yields 4 chicken_feed (2 per craft) + 6 XP
    const colWs = FarmLogic.collectWorkshopTray(farm, 'feed_mill', T0 + 2.5 * MIN);
    assert.strictEqual(colWs.ok, true);
    assert.strictEqual(colWs.collectedCount, 2);
    assert.strictEqual(farm.barn.chicken_feed, 4);
    assert.strictEqual(farm.workshops.feed_mill.readyTray.length, 0);

    // Buy Chicken Coop (builds empty pen count: 0), then buy 2 hens (120 coins each)
    const coopBuy = FarmLogic.buyAnimalPen(farm, 'chicken', 0, T0 + 2.5 * MIN);
    assert.strictEqual(coopBuy.ok, true);
    assert.strictEqual(farm.animals.chicken.count, 0, 'unlocked Animal Pen starts empty (count: 0)');
    const hen1 = FarmLogic.buyAnimal(farm, 'chicken', T0 + 2.5 * MIN);
    assert.strictEqual(hen1.ok, true);
    assert.strictEqual(farm.animals.chicken.count, 1);
    const hen2 = FarmLogic.buyExtraAnimal(farm, 'chicken', T0 + 2.5 * MIN);
    assert.strictEqual(hen2.ok, true);
    assert.strictEqual(farm.animals.chicken.count, 2);

    // Feed 2 hens -> consumes 2 chicken_feed, 20m cycle
    const feedRes = FarmLogic.feedAnimalPen(farm, 'chicken', T0 + 2.5 * MIN);
    assert.strictEqual(feedRes.ok, true);
    assert.strictEqual(farm.barn.chicken_feed, 2);

    // Fertilize animal pen (-15m -> 5m remaining)
    const fertPen = FarmLogic.fertilizeAnimalPen(farm, 'chicken', T0 + 2.5 * MIN);
    assert.strictEqual(fertPen.ok, true);

    // Collect after 5m -> 2 eggs + 10 XP, pen returns to happy napping (readyCount=0)
    const colPen = FarmLogic.collectAnimalPen(farm, 'chicken', T0 + 7.5 * MIN);
    assert.strictEqual(colPen.ok, true);
    assert.strictEqual(colPen.qty, 2);
    assert.strictEqual(farm.barn.egg, 2);
    assert.strictEqual(farm.animals.chicken.readyCount, 0);

    // Direct Sell 2 eggs (7 coins each = 14 coins), barn entry pruned
    const coinsBeforeSell = farm.coins;
    const sellRes = FarmLogic.sellFromBarn(farm, 'egg', 2, T0 + 7.5 * MIN);
    assert.strictEqual(sellRes.ok, true);
    assert.strictEqual(sellRes.coinsEarned, 14);
    assert.strictEqual(farm.coins, coinsBeforeSell + 14);
    assert.strictEqual(farm.barn.egg, undefined, 'Zero-qty barn key pruned');
});

test('FarmLogic Order Board unlocked-only filtering, Daily Special, discard cooldown, and 25-Level bonuses', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;
    const farm = FarmLogic.createInitialFarm(T0);

    // At Lv1 with no animals/workshops, only wheat & carrot are unlocked
    const poolLv1 = FarmLogic.getUnlockedOrderPool(farm);
    assert.deepStrictEqual(Array.from(poolLv1).sort(), ['carrot', 'wheat']);

    FarmLogic.refreshOrders(farm, T0, '2026-12-21');
    assert.strictEqual(farm.orders.slots.length, 2, 'Lv1 has 2 Order Board slots');
    assert.strictEqual(farm.orders.slots.filter((s) => s && s.isDailySpecial).length, 1, '1 Daily Special per day');
    farm.orders.slots.forEach((order) => {
        order.items.forEach((req) => {
            assert.ok(poolLv1.includes(req.id), `Order item ${req.id} must be unlocked at Lv1`);
        });
    });

    // Fulfill the Daily Special order
    const specialIdx = farm.orders.slots.findIndex((s) => s && s.isDailySpecial);
    const special = farm.orders.slots[specialIdx];
    special.items.forEach((req) => { farm.barn[req.id] = (farm.barn[req.id] || 0) + req.qty; });
    const coinsBefore = farm.coins;
    const ful = FarmLogic.fulfillOrder(farm, specialIdx, T0, '2026-12-21');
    assert.strictEqual(ful.ok, true);
    assert.strictEqual(farm.orders.dailySpecialDone, true);
    assert.strictEqual(farm.coins, coinsBefore + special.rewardCoins + ful.levelBonusCoins);

    // Discard slot 0 -> 15m cooldown
    const otherIdx = specialIdx === 0 ? 1 : 0;
    const disc = FarmLogic.discardOrder(farm, otherIdx, T0);
    assert.strictEqual(disc.ok, true);
    assert.strictEqual(farm.orders.slots[otherIdx].items.length, 0);
    assert.strictEqual(farm.orders.slots[otherIdx].refreshReadyAt, T0 + 15 * MIN);

    // Still cooling down at +10m, refreshes at +15m
    FarmLogic.refreshOrders(farm, T0 + 10 * MIN, '2026-12-21');
    assert.strictEqual(farm.orders.slots[otherIdx].items.length, 0);
    FarmLogic.refreshOrders(farm, T0 + 15 * MIN, '2026-12-21');
    assert.ok(farm.orders.slots[otherIdx].items.length > 0);
    assert.strictEqual(farm.orders.slots[otherIdx].isDailySpecial, false, 'No second Daily Special same day');

    // Level-up bonuses across 25 levels: Lv1 -> Lv2 (75 XP) awards +50 coins
    const farm2 = FarmLogic.createInitialFarm(T0);
    const lvRes = FarmLogic.addFarmXp(farm2, 75);
    assert.strictEqual(lvRes.leveledUp, true);
    assert.strictEqual(lvRes.newLevel, 2);
    assert.strictEqual(lvRes.bonusCoins, 50);
    assert.strictEqual(farm2.coins, 150);

    // Lv4 gets 3 order slots, Lv8 gets 4 order slots
    assert.strictEqual(FarmLogic.getOrderSlotCount(1), 2);
    assert.strictEqual(FarmLogic.getOrderSlotCount(4), 3);
    assert.strictEqual(FarmLogic.getOrderSlotCount(8), 4);
});

test('FarmLogic getUnlockedOrderPool excludes multi-step recipes whose intermediate ingredients lack unlocked producers', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 12;
    farm.workshops.dairy.unlocked = true;
    farm.workshops.bakery.unlocked = true;
    farm.animals.chicken.unlocked = true;
    farm.animals.chicken.count = 1;
    // Cow (milk) is intentionally locked!
    farm.animals.cow.unlocked = false;

    const poolWithoutCow = FarmLogic.getUnlockedOrderPool(farm);
    assert.strictEqual(poolWithoutCow.includes('milk'), false, 'milk must not be in pool when cow is locked');
    assert.strictEqual(poolWithoutCow.includes('butter'), false, 'butter must not be in pool when cow is locked');
    assert.strictEqual(poolWithoutCow.includes('strawberry_cake'), false, 'strawberry_cake must not be in pool when butter is unproducible');
    assert.strictEqual(poolWithoutCow.includes('golden_custard_pie'), false, 'golden_custard_pie must not be in pool when milk/butter are unproducible');

    // Generate many orders and verify none request butter or strawberry_cake
    for (let trial = 0; trial < 20; trial++) {
        farm.orders.slots = [];
        FarmLogic.refreshOrders(farm, T0 + trial * 1000, '2026-12-21');
        farm.orders.slots.forEach((order) => {
            order.items.forEach((req) => {
                assert.notStrictEqual(req.id, 'butter', 'Generated order must never request unproducible butter');
                assert.notStrictEqual(req.id, 'strawberry_cake', 'Generated order must never request unproducible strawberry_cake');
                assert.ok(poolWithoutCow.includes(req.id), `Generated order item ${req.id} must be in producible pool`);
            });
        });
    }

    // Once cow is unlocked, milk -> butter -> strawberry_cake all become producible
    farm.animals.cow.unlocked = true;
    farm.animals.cow.count = 1;
    const poolWithCow = FarmLogic.getUnlockedOrderPool(farm);
    assert.strictEqual(poolWithCow.includes('milk'), true, 'milk unlocked once cow is unlocked');
    assert.strictEqual(poolWithCow.includes('butter'), true, 'butter producible once cow is unlocked');
    assert.strictEqual(poolWithCow.includes('strawberry_cake'), true, 'strawberry_cake producible once cow is unlocked');
});

test('FarmLogic Neighbor Farms, Decor/Themes, and Ready Summary', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);

    // Leo locked at Lv1, Rosa unlocked at Lv1
    assert.strictEqual(FarmLogic.doNeighborChore(farm, 'leo', 0, '2026-12-21').ok, false);
    const c0 = FarmLogic.doNeighborChore(farm, 'rosa', 0, '2026-12-21');
    assert.strictEqual(c0.ok, true);
    assert.strictEqual(c0.coinsEarned, 10);
    assert.strictEqual(c0.xpEarned, 5);
    assert.strictEqual(c0.freeFertilizer, 0);
    assert.strictEqual(FarmLogic.doNeighborChore(farm, 'rosa', 0, '2026-12-21').ok, false, 'Chore once per day');

    FarmLogic.doNeighborChore(farm, 'rosa', 1, '2026-12-21');
    const c2 = FarmLogic.doNeighborChore(farm, 'rosa', 2, '2026-12-21');
    assert.strictEqual(c2.ok, true);
    assert.strictEqual(c2.freeFertilizer, 1, '3/3 chores grants 1 free Fertilizer');
    assert.strictEqual(farm.fertilizer, 1);

    // Next local day resets neighbor chores
    const nextDayChore = FarmLogic.doNeighborChore(farm, 'rosa', 0, '2026-12-22');
    assert.strictEqual(nextDayChore.ok, true);

    // Decor & Backdrop Themes
    farm.coins = 5000;
    farm.level = 10;
    const decBuy = FarmLogic.buyDecor(farm, 'scarecrow', 0, T0);
    assert.strictEqual(decBuy.ok, true);
    assert.strictEqual(FarmLogic.placeDecor(farm, 0, 'scarecrow', T0).ok, true);
    assert.strictEqual(farm.decor.slots[0], 'scarecrow');

    const themeBuy = FarmLogic.buyBackdropTheme(farm, 'coast', 50, T0);
    assert.strictEqual(themeBuy.ok, true);
    assert.strictEqual(themeBuy.starCost, 40);
    assert.strictEqual(farm.decor.theme, 'coast');

    // Ready summary detects ready crops & neighbor chores
    FarmLogic.tillPlot(farm, 0, T0);
    FarmLogic.plantCrop(farm, 0, 'wheat', T0);
    const summary = FarmLogic.getFarmReadySummary(farm, T0 + 10 * 60 * 1000, '2026-12-22');
    assert.strictEqual(summary.readyCrops, 1);
    assert.strictEqual(summary.totalReady, 1);
    assert.ok(summary.neighborChoresLeft >= 2);
});

test('FarmLogic Neighbor Farms: getNeighborStatus, Leo Lv4 unlock, 3/3 Fertilizer on both, midnight reset, zero stealing', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.barn = { wheat: 5, carrot: 2 };

    // Lv1: Rosa unlocked (3 chores left), Leo locked (0 available)
    const stLv1 = FarmLogic.getNeighborStatus(farm, '2026-12-21');
    assert.strictEqual(stLv1.totalRemaining, 3);
    assert.strictEqual(stLv1.neighbors.length, 2);
    assert.strictEqual(stLv1.neighbors[0].id, 'rosa');
    assert.strictEqual(stLv1.neighbors[0].unlocked, true);
    assert.strictEqual(stLv1.neighbors[0].remainingChores, 3);
    assert.strictEqual(stLv1.neighbors[1].id, 'leo');
    assert.strictEqual(stLv1.neighbors[1].unlocked, false);
    assert.strictEqual(stLv1.neighbors[1].remainingChores, 0);

    // Complete all 3 chores on Rosa -> +30 coins, +15 XP, +1 free Fertilizer; zero barn items stolen
    const coinsStart = farm.coins;
    for (let i = 0; i < 3; i++) {
        const res = FarmLogic.doNeighborChore(farm, 'rosa', i, '2026-12-21', T0);
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.coinsEarned, 10);
        assert.strictEqual(res.xpEarned, 5);
        assert.strictEqual(res.freeFertilizer, i === 2 ? 1 : 0);
    }
    assert.strictEqual(farm.coins, coinsStart + 30);
    assert.strictEqual(farm.xp, 15);
    assert.strictEqual(farm.fertilizer, 1);
    assert.deepStrictEqual(farm.barn, { wheat: 5, carrot: 2 }, 'Zero stealing or barn mutation');

    // Level up to Lv4 -> Leo unlocks with 3 chores available on same day
    farm.level = 4;
    const stLv4 = FarmLogic.getNeighborStatus(farm, '2026-12-21');
    assert.strictEqual(stLv4.neighbors[0].doneCount, 3);
    assert.strictEqual(stLv4.neighbors[0].remainingChores, 0);
    assert.strictEqual(stLv4.neighbors[1].unlocked, true);
    assert.strictEqual(stLv4.neighbors[1].remainingChores, 3);
    assert.strictEqual(stLv4.totalRemaining, 3);

    // Complete all 3 chores on Leo -> grants 2nd free Fertilizer
    for (let i = 0; i < 3; i++) {
        const res = FarmLogic.doNeighborChore(farm, 'leo', i, '2026-12-21', T0);
        assert.strictEqual(res.ok, true);
        assert.strictEqual(res.freeFertilizer, i === 2 ? 1 : 0);
    }
    assert.strictEqual(farm.fertilizer, 2);
    assert.strictEqual(FarmLogic.getNeighborStatus(farm, '2026-12-21').totalRemaining, 0);

    // Next local day resets both neighbors read-only without mutating farm.neighbors.date
    const stNextDay = FarmLogic.getNeighborStatus(farm, '2026-12-22');
    assert.strictEqual(stNextDay.totalRemaining, 6);
    assert.strictEqual(farm.neighbors.date, '2026-12-21', 'getNeighborStatus must be read-only');
});

test('FarmLogic Scenic Decor (8 fixed slots, Coin & Star Prestige) and Backdrop Themes (Valley + 3 Star Prestige)', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 18;
    farm.coins = 1000;

    // Coin decor purchase & duplicate rejection
    const d1 = FarmLogic.buyDecor(farm, 'scarecrow', 0, T0);
    assert.strictEqual(d1.ok, true);
    assert.strictEqual(d1.coinCost, 400);
    assert.strictEqual(farm.coins, 600);
    assert.strictEqual(FarmLogic.buyDecor(farm, 'scarecrow', 0, T0).ok, false, 'Cannot buy owned decor twice');

    // Star Prestige decor requires Stars
    assert.strictEqual(FarmLogic.buyDecor(farm, 'weathervane', 10, T0).ok, false, 'Insufficient Stars');
    const d2 = FarmLogic.buyDecor(farm, 'weathervane', 30, T0);
    assert.strictEqual(d2.ok, true);
    assert.strictEqual(d2.starCost, 25);

    // 8 fixed scenic slots (0..7), moving placed decor clears previous slot, invalid slot rejected
    assert.strictEqual(farm.decor.slots.length, 8);
    assert.strictEqual(FarmLogic.placeDecor(farm, -1, 'scarecrow', T0).ok, false);
    assert.strictEqual(FarmLogic.placeDecor(farm, 8, 'scarecrow', T0).ok, false);
    assert.strictEqual(FarmLogic.placeDecor(farm, 0, 'windmill', T0).ok, false, 'Cannot place unowned decor');

    assert.strictEqual(FarmLogic.placeDecor(farm, 0, 'scarecrow', T0).ok, true);
    assert.strictEqual(FarmLogic.placeDecor(farm, 7, 'weathervane', T0).ok, true);
    assert.strictEqual(farm.decor.slots[0], 'scarecrow');
    assert.strictEqual(farm.decor.slots[7], 'weathervane');

    // Moving scarecrow from slot 0 to slot 3 leaves slot 0 null (no duplicates)
    assert.strictEqual(FarmLogic.placeDecor(farm, 3, 'scarecrow', T0).ok, true);
    assert.strictEqual(farm.decor.slots[0], null);
    assert.strictEqual(farm.decor.slots[3], 'scarecrow');

    // Removing decor clears slot
    assert.strictEqual(FarmLogic.removeDecor(farm, 3, T0).ok, true);
    assert.strictEqual(farm.decor.slots[3], null);

    // Backdrop Themes: Default valley unlocked; 3 Star Prestige themes (40, 60, 80 Stars)
    assert.strictEqual(farm.decor.theme, 'valley');
    assert.strictEqual(FarmLogic.equipBackdropTheme(farm, 'sierra', T0).ok, false, 'Locked theme cannot be equipped');
    assert.strictEqual(FarmLogic.buyBackdropTheme(farm, 'coast', 39, T0).ok, false);

    const tCoast = FarmLogic.buyBackdropTheme(farm, 'coast', 40, T0);
    assert.strictEqual(tCoast.ok, true);
    assert.strictEqual(tCoast.starCost, 40);
    assert.strictEqual(farm.decor.theme, 'coast');

    const tSierra = FarmLogic.buyBackdropTheme(farm, 'sierra', 60, T0);
    assert.strictEqual(tSierra.ok, true);
    assert.strictEqual(tSierra.starCost, 60);
    assert.strictEqual(farm.decor.theme, 'sierra');

    const tStar = FarmLogic.buyBackdropTheme(farm, 'starlight', 80, T0);
    assert.strictEqual(tStar.ok, true);
    assert.strictEqual(tStar.starCost, 80);
    assert.strictEqual(farm.decor.theme, 'starlight');

    // Swap back to Default California Valley at 0 cost
    assert.strictEqual(FarmLogic.equipBackdropTheme(farm, 'valley', T0).ok, true);
    assert.strictEqual(farm.decor.theme, 'valley');
    const reEquip = FarmLogic.buyBackdropTheme(farm, 'coast', 0, T0);
    assert.strictEqual(reEquip.ok, true);
    assert.strictEqual(reEquip.starCost, 0);
    assert.strictEqual(farm.decor.theme, 'coast');
});

test('FarmLogic Almanac helpers: getAlmanacEntries category filtering and getItemFact lookup', () => {
    const { FarmLogic } = loadFarmEnv({ loadLogic: true });
    const allFacts = FarmLogic.getAlmanacEntries('all');
    assert.strictEqual(allFacts.length, 22, '15 crops + 4 animals + 1 forage byproduct fact + 2 soil/water = 22 facts');
    assert.strictEqual(FarmLogic.getAlmanacEntries('Crops').length, 15);
    assert.strictEqual(FarmLogic.getAlmanacEntries('Animals').length, 5);
    assert.strictEqual(FarmLogic.getAlmanacEntries('Soil & Water').length, 2);

    const wheatFact = FarmLogic.getItemFact('wheat');
    assert.ok(wheatFact && wheatFact.title === 'Wheat' && wheatFact.text.length > 20);
    const chickenFact = FarmLogic.getItemFact('chicken');
    assert.ok(chickenFact && chickenFact.title === 'Chicken Coop' && chickenFact.text.length > 20);
    const eggFact = FarmLogic.getItemFact('egg');
    assert.ok(eggFact && eggFact.title === 'Egg' && eggFact.text.length > 20);
    assert.strictEqual(FarmLogic.getItemFact('nonexistent_item'), null);
});

test('ArcadeProfile Starter Grant, Retroactive Bonus (capped at 200), and idempotency', () => {
    const { ArcadeProfile } = loadFarmEnv({ loadCatalog: false });
    const fresh = ArcadeProfile.loadProfile();
    assert.strictEqual(fresh.farm.schemaVersion, 2);
    assert.strictEqual(fresh.farm.starterGranted, true);
    assert.strictEqual(fresh.farm.coins, 100);
    assert.strictEqual(fresh.farm.plots.filter((p) => p.unlocked).length, 3);
    assert.strictEqual(fresh.farm.barn.wheat, 3);

    // Pre-Farm v1 JSON import with 12 prior valid runs -> 100 starter + 120 retroactive = 220 coins
    const preFarmJson = JSON.stringify({
        version: 1,
        name: 'Veteran12',
        profile: {
            stars: 25,
            games: {
                astro_math: { plays: 10, validPlays: 8, bestScore: 500, bestAcc: 90 },
                word_quest: { plays: 4, validPlays: 4, bestScore: 300, bestAcc: 85 }
            }
        }
    });
    const imp12 = ArcadeProfile.importProfileJSON(preFarmJson);
    assert.strictEqual(imp12.ok, true);
    assert.strictEqual(imp12.profile.farm.coins, 220, '100 starter + 12 * 10 retroactive = 220');
    assert.strictEqual(imp12.profile.farm.starterGranted, true);

    // Re-importing / normalizing an already-granted profile must NOT double-grant
    const reExport = ArcadeProfile.exportProfileJSON('Veteran12');
    const impAgain = ArcadeProfile.importProfileJSON(reExport);
    assert.strictEqual(impAgain.profile.farm.coins, 220, 'Retroactive bonus is idempotent');

    // Pre-Farm profile with 50 prior valid runs -> capped at +200 (total 300 coins)
    const preFarm50 = JSON.stringify({
        version: 1,
        name: 'Veteran50',
        profile: {
            stars: 80,
            games: {
                plane: { plays: 50, validPlays: 50, bestScore: 1000, bestAcc: 98 }
            }
        }
    });
    const imp50 = ArcadeProfile.importProfileJSON(preFarm50);
    assert.strictEqual(imp50.profile.farm.coins, 300, '100 starter + 200 cap = 300');
});

test('ArcadeProfile Coin Bridge: accuracy tiers, Practice Drill 0 coins, 8-run/day 50% cap, Daily Quest +30 & Chest +60', () => {
    const { ArcadeProfile } = loadFarmEnv({ loadCatalog: false });
    ArcadeProfile.switchUser('CoinTester');
    const day1 = new Date(2026, 11, 21, 10, 0, 0);
    const day2 = new Date(2026, 11, 22, 10, 0, 0);

    // Practice Drill earns 0 Farm Coins and does not consume daily run cap
    const drillRes = ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: '4',
        accuracy: 100,
        completed: true,
        attempts: 10,
        isPracticeDrill: true,
        now: day1
    });
    assert.strictEqual(drillRes.farmCoinsEarned, 0);
    assert.strictEqual(ArcadeProfile.loadProfile().farm.dailyCoinRuns.count, 0);

    // Run 1 (<80%) -> 25 coins; Run 2 (80-94%) -> 40 coins; Run 3 (95%+) -> 60 coins
    const r1 = ArcadeProfile.recordSession({ gameId: 'astro_math', grade: '4', accuracy: 70, completed: true, attempts: 10, now: day1 });
    assert.strictEqual(r1.farmCoinsEarned, 25);
    const r2 = ArcadeProfile.recordSession({ gameId: 'word_quest', grade: '4', accuracy: 88, completed: true, attempts: 10, now: day1 });
    assert.strictEqual(r2.farmCoinsEarned, 40);
    const r3 = ArcadeProfile.recordSession({ gameId: 'science_explorer', grade: '4', accuracy: 96, completed: true, attempts: 10, now: day1 });
    assert.strictEqual(r3.farmCoinsEarned, 60);

    // Complete all 3 Daily Quests -> verify +30 per quest and +60 Daily Chest
    const dq = ArcadeProfile.getDailyQuests(day1);
    let totalQuestCoins = (r1.questCoinsEarned || 0) + (r2.questCoinsEarned || 0) + (r3.questCoinsEarned || 0);
    let totalChestCoins = (r1.dailyChestCoins || 0) + (r2.dailyChestCoins || 0) + (r3.dailyChestCoins || 0);
    dq.quests.forEach((q) => {
        if (!q.done) {
            const gId = q.targetGame || (q.targetGames && q.targetGames[0]) || 'plane';
            const res = ArcadeProfile.recordSession({ gameId: gId, grade: '4', accuracy: 98, completed: true, attempts: 10, now: day1 });
            totalQuestCoins += res.questCoinsEarned || 0;
            totalChestCoins += res.dailyChestCoins || 0;
        }
    });
    assert.strictEqual(totalQuestCoins, 90, '3 quests * 30 coins = 90 coins');
    assert.strictEqual(totalChestCoins, 60, 'Daily Chest = 60 coins');

    // Fill up to 8 valid runs on day1, then verify run 9 earns 50% (never 0)
    while (ArcadeProfile.loadProfile().farm.dailyCoinRuns.count < 8) {
        const res = ArcadeProfile.recordSession({ gameId: 'plane', grade: '4', accuracy: 95, completed: true, attempts: 10, now: day1 });
        assert.strictEqual(res.farmCoinsEarned, 60);
    }
    const r9 = ArcadeProfile.recordSession({ gameId: 'plane', grade: '4', accuracy: 95, completed: true, attempts: 10, now: day1 });
    assert.strictEqual(r9.farmCoinsEarned, 30, 'Run 9 earns 50% of 60 = 30');
    assert.strictEqual(r9.farmCoinsDiminished, true, 'Run 9 flags farmCoinsDiminished = true');
    const r10 = ArcadeProfile.recordSession({ gameId: 'plane', grade: '4', accuracy: 60, completed: true, attempts: 10, now: day1 });
    assert.strictEqual(r10.farmCoinsEarned, 12, 'Run 10 earns 50% of 25 = 12 (never 0)');

    // Next local day resets daily cap to 100%
    const nextDayRun = ArcadeProfile.recordSession({ gameId: 'plane', grade: '4', accuracy: 95, completed: true, attempts: 10, now: day2 });
    assert.strictEqual(nextDayRun.farmCoinsEarned, 60, 'New local day restores 100% Coin award');
});

test('ArcadeProfile hybrid mergeProfiles(), spendStarsForFarm(), getFarmReadySummary(), <12KB cap, and CSV isolation', () => {
    const { ArcadeProfile, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const localProf = ArcadeProfile.loadProfile();
    localProf.stars = 50;
    localProf.farm.updatedAt = '2026-12-21T10:00:00.000Z';
    localProf.farm.coins = 500;
    localProf.farm.xp = 400;
    localProf.farm.level = 4;
    localProf.farm.plots[3].unlocked = true;
    localProf.farm.plots[0].soilTier = 2; // Black locally
    localProf.farm.animals.chicken.unlocked = true;
    localProf.farm.animals.chicken.count = 2;
    localProf.farm.workshops.feed_mill.unlocked = true;
    localProf.farm.workshops.feed_mill.slots = 4;
    localProf.farm.unlocks.crops = ['golden_apple'];
    localProf.farm.decor.unlockedThemes = ['valley', 'coast'];
    localProf.farm.barn = { wheat: 10 };
    localProf.farm.dailyCoinRuns = { date: '2026-12-21', count: 5 };
    localProf.farm.neighbors = { date: '2026-12-21', done: { rosa: [true, false, false], leo: [false, false, false] } };

    const remoteProf = JSON.parse(JSON.stringify(localProf));
    remoteProf.farm.updatedAt = '2026-12-21T14:00:00.000Z'; // Remote is newer
    remoteProf.updatedAt = '2026-12-21T14:00:00.000Z';
    remoteProf.farm.coins = 250; // Newer balance wins
    remoteProf.farm.xp = 200;    // Lower XP must NOT regress local 400
    remoteProf.farm.level = 3;   // Lower level must NOT regress local 4
    remoteProf.farm.plots[3].unlocked = false; // Must stay unlocked
    remoteProf.farm.plots[4].unlocked = true;  // Union unlock
    remoteProf.farm.plots[0].soilTier = 1;     // Must stay Black (2)
    remoteProf.farm.animals.chicken.count = 1; // Must stay 2
    remoteProf.farm.workshops.feed_mill.slots = 3; // Must stay 4
    remoteProf.farm.unlocks.crops = ['rainbow_melon']; // Union
    remoteProf.farm.decor.unlockedThemes = ['valley', 'sierra']; // Union
    remoteProf.farm.decor.theme = 'sierra';    // Newer equipped theme wins
    remoteProf.farm.barn = { carrot: 7 };      // Newer barn wins
    remoteProf.farm.dailyCoinRuns = { date: '2026-12-21', count: 3 }; // Same-day max = 5
    remoteProf.farm.neighbors = { date: '2026-12-21', done: { rosa: [false, true, false], leo: [false, false, false] } };

    const merged = ArcadeProfile.mergeProfiles(localProf, remoteProf);
    assert.strictEqual(merged.farm.coins, 250, 'Newer timestamp wins for coins');
    assert.strictEqual(merged.farm.barn.carrot, 7, 'Newer timestamp wins for barn');
    assert.strictEqual(merged.farm.barn.wheat, undefined);
    assert.strictEqual(merged.farm.xp, 400, 'Monotonic XP');
    assert.strictEqual(merged.farm.level, 4, 'Monotonic level');
    assert.strictEqual(merged.farm.plots[3].unlocked, true, 'Monotonic plot 3');
    assert.strictEqual(merged.farm.plots[4].unlocked, true, 'Monotonic plot 4');
    assert.strictEqual(merged.farm.plots[0].soilTier, 2, 'Monotonic soilTier');
    assert.strictEqual(merged.farm.animals.chicken.count, 2, 'Monotonic animal count');
    assert.strictEqual(merged.farm.workshops.feed_mill.slots, 4, 'Monotonic workshop slots');
    assert.ok(merged.farm.unlocks.crops.includes('golden_apple') && merged.farm.unlocks.crops.includes('rainbow_melon'));
    assert.ok(merged.farm.decor.unlockedThemes.includes('coast') && merged.farm.decor.unlockedThemes.includes('sierra'));
    assert.strictEqual(merged.farm.decor.theme, 'sierra');
    assert.strictEqual(merged.farm.dailyCoinRuns.count, 5);
    assert.deepStrictEqual(Array.from(merged.farm.neighbors.done.rosa), [true, true, false]);

    // spendStarsForFarm validates balance and debits atomically
    ArcadeProfile.awardStars(20);
    assert.strictEqual(ArcadeProfile.spendStarsForFarm(50).ok, false);
    const spend = ArcadeProfile.spendStarsForFarm(8);
    assert.strictEqual(spend.ok, true);
    assert.strictEqual(ArcadeProfile.loadProfile().stars, 12);

    // Payload size budget: maxed farm < 12 KB
    const maxFarm = FarmLogic.createInitialFarm(T0);
    maxFarm.plots.forEach((p) => { p.unlocked = true; p.soilTier = 3; p.cropId = 'starfruit'; p.startedAt = T0; p.readyAt = T0 + 10000; p.durationMs = 10000; p.harvestsLeft = 3; });
    FarmLogic.refreshOrders(maxFarm, T0, '2026-12-21');
    const farmBytes = Buffer.byteLength(JSON.stringify(maxFarm), 'utf8');
    assert.ok(farmBytes < 12 * 1024, `profile.farm payload (${farmBytes} bytes) must stay under 12 KB`);

    // getFarmReadySummary works on ArcadeProfile directly
    ArcadeProfile.saveFarmState(maxFarm);
    const ready = ArcadeProfile.getFarmReadySummary(T0 + 20000);
    assert.strictEqual(ready.readyCrops, 18);

    // Academic isolation: exportProfileCSV() must contain zero farm/coins references
    const csv = ArcadeProfile.exportProfileCSV();
    assert.strictEqual(/\bfarm\b/i.test(csv), false, 'CSV export must not contain farm section');
    assert.strictEqual(/\bcoins\b/i.test(csv), false, 'CSV export must not contain coins');
    assert.strictEqual(/\bsprinkler\b|\bharvester\b|\branchBell\b/i.test(csv), false, 'CSV export must not contain farm tools');
});

test('FarmLogic & ArcadeProfile Farm Tools: Lv1 defaults, Star unlocks, gated bulk/exterior actions, legacy normalization & monotonic merge', () => {
    const { ArcadeProfile, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;

    // 1. Lv 1 defaults: all 4 tools locked
    const farm = FarmLogic.createInitialFarm(T0);
    assert.deepStrictEqual({ ...farm.tools }, { sprinkler: false, harvester: false, ranchBell: false, cozyHammock: false });
    assert.strictEqual(FarmLogic.hasTool(farm, 'sprinkler'), false);
    assert.strictEqual(FarmLogic.hasTool(farm, 'harvester'), false);
    assert.strictEqual(FarmLogic.hasTool(farm, 'ranchBell'), false);
    assert.strictEqual(FarmLogic.hasTool(farm, 'cozyHammock'), false);

    // 2. Plant 2 wheat plots -> bulk Water All & Harvest All rejected while locked
    FarmLogic.tillPlot(farm, 0, T0);
    FarmLogic.tillPlot(farm, 1, T0);
    FarmLogic.plantCrop(farm, 0, 'wheat', T0);
    FarmLogic.plantCrop(farm, 1, 'wheat', T0);
    const lockedWater = FarmLogic.waterAllPlots(farm, T0);
    assert.strictEqual(lockedWater.ok, false);
    assert.strictEqual(lockedWater.lockedTool, 'sprinkler');
    assert.strictEqual(lockedWater.starCost, 40);

    const lockedHarvest = FarmLogic.harvestAllPlots(farm, T0 + 10 * MIN);
    assert.strictEqual(lockedHarvest.ok, false);
    assert.strictEqual(lockedHarvest.lockedTool, 'harvester');
    assert.strictEqual(lockedHarvest.starCost, 60);

    // 3. Buy Irrigation Sprinkler (40 Stars): insufficient Stars rejected, valid purchase unlocks, duplicate rejected
    assert.strictEqual(FarmLogic.buyFarmTool(farm, 'sprinkler', 39, T0).ok, false);
    assert.strictEqual(FarmLogic.buyFarmTool(farm, 'nonexistent', 100, T0).ok, false);
    const buySprinkler = FarmLogic.buyFarmTool(farm, 'sprinkler', 40, T0);
    assert.strictEqual(buySprinkler.ok, true);
    assert.strictEqual(buySprinkler.starCost, 40);
    assert.strictEqual(farm.tools.sprinkler, true);
    assert.strictEqual(FarmLogic.buyFarmTool(farm, 'sprinkler', 100, T0).ok, false, 'duplicate tool unlock rejected');

    // Now Water All waters both unwatered growing plots
    const waterAllRes = FarmLogic.waterAllPlots(farm, T0);
    assert.strictEqual(waterAllRes.ok, true);
    assert.strictEqual(waterAllRes.wateredCount, 2);
    assert.strictEqual(farm.plots[0].watered, true);
    assert.strictEqual(farm.plots[1].watered, true);

    // 4. Buy Harvest Helper (60 Stars) -> Harvest All harvests both ready plots
    const buyHarvester = FarmLogic.buyFarmTool(farm, 'harvester', 60, T0);
    assert.strictEqual(buyHarvester.ok, true);
    assert.strictEqual(buyHarvester.starCost, 60);
    const harvestAllRes = FarmLogic.harvestAllPlots(farm, T0 + 10 * MIN);
    assert.strictEqual(harvestAllRes.ok, true);
    assert.strictEqual(harvestAllRes.harvestedCount, 2);
    assert.strictEqual(farm.plots[0].cropId, null);
    assert.strictEqual(farm.plots[1].cropId, null);

    // 5. Ranch Bell (80 Stars) gates exterior 1-tap collection on Animal Pens & Workshops
    farm.level = 5;
    farm.coins = 2000;
    farm.animals.chicken.unlocked = true;
    farm.animals.chicken.count = 2;
    farm.animals.chicken.readyCount = 2;
    farm.workshops.feed_mill.unlocked = true;
    farm.workshops.feed_mill.readyTray = [{ recipeId: 'chicken_feed', completedAt: T0 }];

    const lockedBellPen = FarmLogic.collectExteriorReady(farm, 'animal', 'chicken', T0);
    assert.strictEqual(lockedBellPen.ok, false);
    assert.strictEqual(lockedBellPen.lockedTool, 'ranchBell');
    assert.strictEqual(lockedBellPen.starCost, 80);

    const lockedBellWs = FarmLogic.collectExteriorReady(farm, 'workshop', 'feed_mill', T0);
    assert.strictEqual(lockedBellWs.ok, false);
    assert.strictEqual(lockedBellWs.lockedTool, 'ranchBell');

    const buyBell = FarmLogic.buyFarmTool(farm, 'ranchBell', 80, T0);
    assert.strictEqual(buyBell.ok, true);
    assert.strictEqual(buyBell.starCost, 80);

    const extPen = FarmLogic.collectExteriorReady(farm, 'animal', 'chicken', T0);
    assert.strictEqual(extPen.ok, true);
    assert.strictEqual(extPen.collectedCount, 2);
    assert.strictEqual(farm.barn.egg, 2);

    const extWs = FarmLogic.collectExteriorReady(farm, 'workshop', 'feed_mill', T0);
    assert.strictEqual(extWs.ok, true);
    assert.strictEqual(extWs.collectedCount, 1);
    assert.strictEqual(farm.barn.chicken_feed, 2);

    // 6. ArcadeProfile: legacy profile missing farm.tools normalizes safely & merges monotonically via OR
    const legacyFarm = ArcadeProfile.getFarmState();
    delete legacyFarm.tools;
    const saved = ArcadeProfile.saveFarmState(legacyFarm);
    assert.deepStrictEqual({ ...saved.tools }, { sprinkler: false, harvester: false, ranchBell: false, cozyHammock: false });

    const localProf = ArcadeProfile.loadProfile();
    localProf.updatedAt = '2026-12-21T10:00:00.000Z';
    localProf.farm.updatedAt = '2026-12-21T10:00:00.000Z';
    localProf.farm.tools = { sprinkler: true, harvester: false, ranchBell: false };

    const remoteProf = JSON.parse(JSON.stringify(localProf));
    remoteProf.updatedAt = '2026-12-21T12:00:00.000Z';
    remoteProf.farm.updatedAt = '2026-12-21T12:00:00.000Z';
    remoteProf.farm.tools = { sprinkler: false, harvester: true, ranchBell: true };

    const merged = ArcadeProfile.mergeProfiles(localProf, remoteProf);
    assert.deepStrictEqual(
        { ...merged.farm.tools },
        { sprinkler: true, harvester: true, ranchBell: true, cozyHammock: false },
        'farm.tools must merge monotonically via boolean OR'
    );
});

test('ArcadeShell.renderFarmRewardBar() renders coins, bonuses, diminishing returns, practice drill, ready badge, and is idempotent', () => {
    const { ArcadeProfile, ArcadeShell, mockDom } = loadFarmEnv({ loadShell: true });
    assert.strictEqual(typeof ArcadeShell.renderFarmRewardBar, 'function', 'ArcadeShell.renderFarmRewardBar must be exported');

    function collectText(node) {
        if (!node) return '';
        let out = node.textContent || '';
        if (Array.isArray(node.children)) {
            node.children.forEach((c) => { out += ' ' + collectText(c); });
        }
        return out;
    }

    const modal = mockDom.makeEl('div');
    const card = mockDom.makeEl('div');
    card.className = 'arcade-modal-card';
    const actions = mockDom.makeEl('div');
    actions.className = 'modal-actions';
    card.appendChild(actions);
    modal.appendChild(card);

    // 1. Starter state + standard run with quest & chest bonuses
    const bar1 = ArcadeShell.renderFarmRewardBar(modal, {
        farmCoinsEarned: 60,
        questCoinsEarned: 30,
        dailyChestCoins: 60
    });
    assert.ok(bar1, 'renderFarmRewardBar returns rendered bar element');
    assert.strictEqual(modal.querySelectorAll('.farm-reward-bar').length, 1);
    const link1 = bar1.querySelector('a');
    assert.ok(link1, 'renders Visit Arcade Farm anchor');
    assert.strictEqual(link1.getAttribute('href'), '../arcade-farm/index.html');
    const barText1 = collectText(bar1);
    assert.ok(barText1.includes('+150'), 'shows total earned Farm Coins (+150)');
    assert.ok(barText1.includes('Start Your Farm'), 'shows starter badge when starterOnly');

    // 2. Idempotent re-render with 50% diminishing returns + ready crops
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = ArcadeProfile.getFarmState();
    farm.xp = 10;
    farm.plots[0].cropId = 'wheat';
    farm.plots[0].startedAt = T0 - 600000;
    farm.plots[0].readyAt = T0 - 1000;
    farm.plots[0].durationMs = 300000;
    farm.plots[1].cropId = 'carrot';
    farm.plots[1].startedAt = T0 - 600000;
    farm.plots[1].readyAt = T0 - 1000;
    farm.plots[1].durationMs = 600000;
    ArcadeProfile.saveFarmState(farm);

    const bar2 = ArcadeShell.renderFarmRewardBar(modal, {
        farmCoinsEarned: 30,
        farmCoinsDiminished: true,
        nowMs: T0
    });
    assert.strictEqual(modal.querySelectorAll('.farm-reward-bar').length, 1, 'idempotent: does not duplicate bar');
    const barText2 = collectText(bar2);
    assert.ok(barText2.includes('+30'), 'shows +30 Farm Coins');
    assert.ok(barText2.includes('50%'), 'shows 50% diminishing-returns note');
    assert.ok(barText2.includes('2 ready'), 'shows live ready badge (2 ready)');

    // 3. Practice Drill shows 0 coins and still keeps Visit Arcade Farm CTA
    const bar3 = ArcadeShell.renderFarmRewardBar(modal, { isPracticeDrill: true, nowMs: T0 });
    assert.strictEqual(modal.querySelectorAll('.farm-reward-bar').length, 1);
    const barText3 = collectText(bar3);
    assert.ok(barText3.includes('Practice Drill') && barText3.includes('0'), 'shows Practice Drill 0 coins');
    assert.ok(bar3.querySelector('a'), 'still renders Visit Arcade Farm CTA');
});

test('Hub index.html renders Coin pill + Farm spotlight strip above filters, keeps Arcade Farm out of #games-grid & Parent Report / parent.html', () => {
    const hubHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8') + '\n' + fs.readFileSync(path.join(rootDir, 'shared', 'hub.js'), 'utf8');
    const parentHtml = fs.readFileSync(path.join(rootDir, 'parent.html'), 'utf8');

    // Coin pill beside #hub-stars
    assert.ok(/id=["']hub-coins["']/.test(hubHtml), 'index.html must include #hub-coins pill');
    const starsIdx = hubHtml.indexOf('id="hub-stars"');
    const coinsIdx = hubHtml.indexOf('id="hub-coins"');
    assert.ok(starsIdx !== -1 && coinsIdx !== -1 && Math.abs(coinsIdx - starsIdx) < 400, '#hub-coins must sit alongside #hub-stars in .profile-bar');

    // Always-visible Farm spotlight strip above Subject/Grade filters
    const stripIdx = hubHtml.indexOf('id="farm-spotlight-strip"');
    const filterIdx = hubHtml.indexOf('class="filter-row');
    assert.ok(stripIdx !== -1, 'index.html must include #farm-spotlight-strip');
    assert.ok(filterIdx !== -1 && stripIdx < filterIdx, '#farm-spotlight-strip must appear above Subject/Grade .filter-row');
    const stripSection = hubHtml.slice(stripIdx, filterIdx);
    assert.ok(stripSection.includes('assets/farm/farm-hero.png'), 'Farm strip must use illustrated assets/farm/farm-hero.png emblem');
    assert.ok(stripSection.includes('games/arcade-farm/index.html'), 'Farm strip must link to games/arcade-farm/index.html');
    assert.ok(hubHtml.includes('getFarmReadySummary'), 'index.html must update Farm strip badge via ArcadeProfile.getFarmReadySummary()');

    // Arcade Farm must NOT be in #games-grid
    const gridStart = hubHtml.indexOf('id="games-grid"');
    const gridEnd = hubHtml.indexOf('<!-- Report Modal', gridStart) !== -1
        ? hubHtml.indexOf('<!-- Report Modal', gridStart)
        : hubHtml.indexOf('id="report-modal"', gridStart);
    assert.ok(gridStart !== -1 && gridEnd > gridStart, 'located #games-grid');
    const gridHtml = hubHtml.slice(gridStart, gridEnd);
    assert.strictEqual(/arcade-farm/i.test(gridHtml), false, 'Arcade Farm must NOT appear inside #games-grid');

    // Parent Report modal and parent.html must contain ZERO Arcade Farm or Farm Coins metrics
    const reportStart = hubHtml.indexOf('id="report-modal"');
    const reportEnd = hubHtml.indexOf('<script', reportStart);
    assert.ok(reportStart !== -1 && reportEnd > reportStart, 'located #report-modal');
    const reportHtml = hubHtml.slice(reportStart, reportEnd);
    assert.strictEqual(/arcade-farm|farm\s*coins|hub-coins/i.test(reportHtml), false, '#report-modal must contain zero Arcade Farm / Farm Coins metrics');
    assert.strictEqual(/arcade-farm|farm\s*coins/i.test(parentHtml), false, 'parent.html must contain zero Arcade Farm / Farm Coins metrics');
});

test('Living Ranch RoomRouter seam: 10 landmarks -> unique Room Views, Escape/Back + stopSpeech, Ranch Bell 1-tap Ready bubbles, locked toolbar & Neighbor Visit isolation', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmRoomRouter } = loadFarmEnv({ loadLogic: true, loadRouter: true });
    assert.ok(ArcadeFarmRoomRouter, 'ArcadeFarmRoomRouter must be attached to window');

    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 12;
    farm.coins = 5000;

    // Unlock chicken pen (ready) and feed_mill (readyTray) while leaving cow pen locked
    farm.animals.chicken.unlocked = true;
    farm.animals.chicken.count = 2;
    farm.animals.chicken.readyCount = 2;
    farm.workshops.feed_mill.unlocked = true;
    farm.workshops.feed_mill.readyTray = [{ recipeId: 'chicken_feed', completedAt: T0 }];

    // 1. Layout covers 11 landmarks + 8 perimeter decor spots inside 1280x610 with zero landmark overlap
    const layout = ArcadeFarmRoomRouter.computeYardLayout(1280, 610, FARM_CATALOG);
    assert.strictEqual(layout.landmarks.length, 11, '11 Farm Yard building/board landmarks including Farm Shop');
    assert.strictEqual(layout.decorSpots.length, 8, '8 perimeter Scenic Decor spots');
    layout.landmarks.forEach((lm) => {
        assert.ok(lm.x >= 0 && lm.x + lm.w <= 1280, `landmark ${lm.id} within width`);
        assert.ok(lm.y >= 0 && lm.y + lm.h <= 610, `landmark ${lm.id} within height`);
    });
    for (let i = 0; i < layout.landmarks.length; i++) {
        for (let j = i + 1; j < layout.landmarks.length; j++) {
            const a = layout.landmarks[i];
            const b = layout.landmarks[j];
            const overlaps = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
            assert.strictEqual(overlaps, false, `landmarks ${a.id} and ${b.id} must not overlap at 1280x610`);
        }
    }

    // Hit-testing finds every landmark (including Farm Shop) & decor spot by center point
    const storageLm = layout.landmarks.find((l) => l.sceneId === 'storage_barn');
    assert.ok(storageLm, 'Storage Barn landmark present');
    const hitBarn = ArcadeFarmRoomRouter.hitTestYard(storageLm.x + storageLm.w / 2, storageLm.y + storageLm.h / 2, layout, { farm, nowMs: T0 });
    assert.strictEqual(hitBarn.kind, 'barn');
    assert.strictEqual(hitBarn.targetId, 'storage_barn');

    const shopLm = layout.landmarks.find((l) => l.sceneId === 'farm_shop');
    assert.ok(shopLm, 'Farm Shop 11th landmark present');
    const hitShop = ArcadeFarmRoomRouter.hitTestYard(shopLm.x + shopLm.w / 2, shopLm.y + shopLm.h / 2, layout, { farm, nowMs: T0 });
    assert.strictEqual(hitShop.kind, 'shop');
    assert.strictEqual(hitShop.targetId, 'farm_shop');

    const decor0 = layout.decorSpots[0];
    const hitDecor = ArcadeFarmRoomRouter.hitTestYard(decor0.x, decor0.y, layout, { farm, nowMs: T0 });
    assert.strictEqual(hitDecor.kind, 'decor');
    assert.strictEqual(hitDecor.slotIdx, 0);

    // 2. Router opens all 10 unique Room Views, invokes stopSpeech on open/close/Escape
    let speechStops = 0;
    let openedRooms = [];
    let closedCount = 0;
    let exteriorCollections = [];
    let upgradesOpened = [];
    let decorOpened = [];
    let neighborChanges = [];

    const router = ArcadeFarmRoomRouter.create({
        catalog: FARM_CATALOG,
        logic: FarmLogic,
        getFarm: () => farm,
        getNow: () => T0,
        onOpenRoom: (scene) => openedRooms.push(scene),
        onCloseRoom: () => { closedCount++; },
        onExteriorCollect: (res, kind, id) => exteriorCollections.push({ res, kind, id }),
        onOpenUpgrades: (tab, toolId) => upgradesOpened.push({ tab, toolId }),
        onOpenDecor: (slotIdx) => decorOpened.push(slotIdx),
        onStopSpeech: () => { speechStops++; },
        onNeighborVisitChange: (nId) => neighborChanges.push(nId)
    });

    const seenBgs = new Set();
    const expectedLandmarks = [
        ['animal', 'chicken', 'animal'],
        ['animal', 'cow', 'animal'],
        ['animal', 'bee', 'animal'],
        ['animal', 'golden_duck', 'animal'],
        ['workshop', 'feed_mill', 'workshop'],
        ['workshop', 'dairy', 'workshop'],
        ['workshop', 'bakery', 'workshop'],
        ['workshop', 'juice_press', 'workshop'],
        ['barn', 'storage_barn', 'barn'],
        ['orders', 'order_board', 'orders']
    ];
    for (const [kind, targetId, archetype] of expectedLandmarks) {
        const res = router.activateLandmark(kind, targetId);
        assert.strictEqual(res.action, 'open_room');
        assert.strictEqual(res.scene.archetype, archetype);
        assert.ok(res.scene.bg.endsWith('.jpg'), `${targetId} uses compressed .jpg room background`);
        seenBgs.add(res.scene.bg);
        assert.strictEqual(router.getState().activeRoom.id, res.scene.id);
    }
    assert.strictEqual(seenBgs.size, 10, 'all 10 landmarks open unique room background scenes');

    // Escape closes active room and invokes stopSpeech()
    const stopsBeforeEsc = speechStops;
    assert.strictEqual(router.handleEscape(), true);
    assert.strictEqual(router.getState().activeRoom, null);
    assert.strictEqual(closedCount, 1);
    assert.ok(speechStops > stopsBeforeEsc, 'Escape from Room View invokes stopSpeech()');

    // Locked Animal Pen (cow) reports locked=true when activated
    const cowLocked = router.activateLandmark('animal', 'cow');
    assert.strictEqual(cowLocked.action, 'open_room');
    assert.strictEqual(cowLocked.locked, true);
    router.closeRoom();

    // Decor spot click routes to onOpenDecor(slotIdx)
    const decorRes = router.activateLandmark('decor', 3);
    assert.strictEqual(decorRes.action, 'open_decor');
    assert.deepStrictEqual(decorOpened, [3]);

    // 3. Ready bubble: while ranchBell is locked, opens Room View; once unlocked, collects immediately without opening room
    const penBubbleLocked = router.activateLandmark('animal', 'chicken', { isReadyBubble: true });
    assert.strictEqual(penBubbleLocked.action, 'open_room', 'locked ranchBell Ready bubble opens Animal Pen Room View');
    router.closeRoom();

    FarmLogic.buyFarmTool(farm, 'ranchBell', 100, T0);
    const penBubbleUnlocked = router.activateLandmark('animal', 'chicken', { isReadyBubble: true });
    assert.strictEqual(penBubbleUnlocked.action, 'exterior_collect');
    assert.strictEqual(router.getState().activeRoom, null, 'ranchBell 1-tap collection does not open Room View');
    assert.strictEqual(farm.barn.egg, 2);

    const wsBubbleUnlocked = router.activateLandmark('workshop', 'feed_mill', { isReadyBubble: true });
    assert.strictEqual(wsBubbleUnlocked.action, 'exterior_collect');
    assert.strictEqual(router.getState().activeRoom, null);
    assert.strictEqual(farm.barn.chicken_feed, 2);
    assert.strictEqual(exteriorCollections.length, 2);

    // 4. Locked toolbar bulk buttons open Upgrades -> Farm Tools tab
    const waterLocked = router.activateToolbarBulk('sprinkler');
    assert.strictEqual(waterLocked.action, 'open_upgrades');
    assert.strictEqual(waterLocked.tab, 'tools');
    const harvestLocked = router.activateToolbarBulk('harvester');
    assert.strictEqual(harvestLocked.action, 'open_upgrades');
    assert.strictEqual(upgradesOpened.length, 2);

    FarmLogic.buyFarmTool(farm, 'sprinkler', 100, T0);
    assert.strictEqual(router.activateToolbarBulk('sprinkler').action, 'execute_bulk');

    // 5. Neighbor Farm visit mode isolates homestead landmarks & restores cleanly on Escape
    router.enterNeighborVisit('rosa');
    assert.strictEqual(router.getState().visitingNeighborId, 'rosa');
    assert.strictEqual(
        ArcadeFarmRoomRouter.hitTestYard(storageLm.x + storageLm.w / 2, storageLm.y + storageLm.h / 2, layout, { farm, nowMs: T0, visitingNeighborId: 'rosa' }),
        null,
        'homestead landmarks hidden during Neighbor Farm visit'
    );
    assert.strictEqual(router.activateLandmark('barn', 'storage_barn').action, 'ignored_neighbor_visit');
    assert.strictEqual(router.handleEscape(), true);
    assert.strictEqual(router.getState().visitingNeighborId, null);
    assert.deepStrictEqual(neighborChanges, ['rosa', null]);
});

test('Arcade Farm index.html static parity: Living Ranch single-screen stage, Room View, HUD Almanac, Farm Tools tab, accessible landmarks, no Split Workbench', () => {
    const farmHtml = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'index.html'), 'utf8');

    // Old Split Ranch Workbench elements removed
    assert.strictEqual(/class=["'][^"']*workbench-panel/.test(farmHtml), false, 'Split Ranch Workbench sidebar removed');
    assert.strictEqual(/id=["']workbench-tabs["']/.test(farmHtml), false, 'Workbench tab bar removed');
    assert.strictEqual(/class=["'][^"']*pasture-section/.test(farmHtml), false, 'Bottom Animal Pasture card strip removed');
    assert.strictEqual(/id=["']animals-row["']/.test(farmHtml), false, 'Bottom #animals-row removed');
    assert.strictEqual(/id=["']scenic-decor-layer["']/.test(farmHtml), false, 'Duplicate top #scenic-decor-layer DOM bar removed');

    // New Living Ranch & Room View elements present
    assert.ok(/id=["']ranch-stage["']/.test(farmHtml), 'Fixed single-screen #ranch-stage present');
    assert.ok(/id=["']room-view["']/.test(farmHtml), 'Full-stage illustrated #room-view present');
    assert.ok(/id=["']btn-back-to-yard["']/.test(farmHtml) && farmHtml.includes('Back to Farm Yard'), '← Back to Farm Yard control present');
    assert.ok(/id=["']btn-almanac["']/.test(farmHtml), 'Dedicated HUD Almanac button present');
    assert.ok(/id=["']almanac-modal["']/.test(farmHtml), 'Non-blocking Almanac modal present');
    assert.ok(/data-upg-tab=["']tools["']/.test(farmHtml), 'Farm Tools tab present in Upgrades modal');
    assert.ok(/id=["']yard-landmarks-a11y["']/.test(farmHtml), 'Accessible landmark controls container present');
    assert.ok(/src=["']\.\/room-router\.js["']/.test(farmHtml), 'room-router.js script included');

    // FARM-5 Hand Tool Dock present and duplicate Quick-Plant removed from top toolbar
    assert.strictEqual(/id=["']btn-quick-seed["']/.test(farmHtml), false, 'Duplicate top Quick-Plant button removed');
    assert.ok(/id=["']hand-tool-dock["']/.test(farmHtml), 'Hand Tool Dock present');
    for (const toolId of ['hoe', 'seeds', 'water', 'sickle']) {
        assert.ok(new RegExp(`data-hand-tool=["']${toolId}["']`).test(farmHtml), `Hand Tool ${toolId} button present`);
    }
    assert.ok(farmHtml.includes('icon-hoe.png'), 'icon-hoe.png referenced in Tool Dock');
    assert.ok(farmHtml.includes('icon-sickle.png'), 'icon-sickle.png referenced in Tool Dock');
});

test('FARM-4 Storage Barn view-model seam: order-need aggregation, spare qty, Sell All guard, live tab counts, empty hints, auto-selection & stepper clamping', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmViews } = loadFarmEnv({ loadLogic: true, loadViews: true });
    assert.strictEqual(typeof ArcadeFarmViews.buildBarnViewModel, 'function', 'buildBarnViewModel must be exported on ArcadeFarmViews');

    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.barn = { wheat: 7, carrot: 2, egg: 0 };
    farm.orders = {
        slots: [
            { id: 'o1', isDailySpecial: false, items: [{ id: 'wheat', qty: 3 }], rewardCoins: 20, rewardXp: 10 },
            { id: 'o2', isDailySpecial: true, items: [{ id: 'wheat', qty: 2 }, { id: 'carrot', qty: 4 }], rewardCoins: 50, rewardXp: 30 },
            { id: 'o3', refreshReadyAt: T0 + 60000 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };

    // 1. Default filter='all', no prior selection -> auto-selects first item (wheat), aggregates wheat need across 2 orders (3+2=5)
    const vm1 = ArcadeFarmViews.buildBarnViewModel(farm, { barnFilter: 'all', barnSelectedId: null, barnSellQty: 99 }, FARM_CATALOG);
    assert.strictEqual(vm1.totalQty, 15, '9 barn goods + 6 starter wheat seeds');
    assert.strictEqual(vm1.readyOrderCount, 1, 'o1 is fulfillable with 7 wheat');
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'all').count, 3);
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'seed').count, 1);
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'crop').count, 2);
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'animal').count, 0);
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'crafted').count, 0);
    assert.strictEqual(vm1.tabs.find((t) => t.key === 'feed').count, 0);
    assert.strictEqual(vm1.selected.id, 'wheat');
    assert.strictEqual(vm1.selected.orderNeed, 5, 'aggregates 3 + 2 wheat needed across active orders');
    assert.strictEqual(vm1.selected.spareQty, 2, '7 owned - 5 needed = 2 spare');
    assert.strictEqual(vm1.selected.isOrderProtected, true);
    assert.strictEqual(vm1.sellQty, 7, 'stepper quantity clamped to max owned qty');
    assert.strictEqual(vm1.sellPayout, 7 * FARM_CATALOG.ITEM_MAP.wheat.baseSell);

    // 2. Preserves valid selection (carrot) and computes zero spare when owned < needed (2 < 4)
    const vm2 = ArcadeFarmViews.buildBarnViewModel(farm, { barnFilter: 'crop', barnSelectedId: 'carrot', barnSellQty: 0 }, FARM_CATALOG);
    assert.strictEqual(vm2.selected.id, 'carrot');
    assert.strictEqual(vm2.selected.orderNeed, 4);
    assert.strictEqual(vm2.selected.spareQty, 0);
    assert.strictEqual(vm2.selected.isOrderProtected, true);
    assert.strictEqual(vm2.sellQty, 1, 'stepper quantity clamped to min 1');

    // 3. Empty category ('animal') returns null selected + progression unlock hint
    const vm3 = ArcadeFarmViews.buildBarnViewModel(farm, { barnFilter: 'animal', barnSelectedId: 'wheat', barnSellQty: 1 }, FARM_CATALOG);
    assert.strictEqual(vm3.items.length, 0);
    assert.strictEqual(vm3.selected, null);
    assert.ok(/Chicken Coop/i.test(vm3.emptyHint) && /Lv 2/i.test(vm3.emptyHint), 'empty animal category shows Chicken Coop Lv 2 unlock hint');

    const vm4 = ArcadeFarmViews.buildBarnViewModel(farm, { barnFilter: 'feed', barnSelectedId: null, barnSellQty: 1 }, FARM_CATALOG);
    assert.ok(/Feed Mill/i.test(vm4.emptyHint) && /Lv 2/i.test(vm4.emptyHint), 'empty feed category shows Feed Mill Lv 2 unlock hint');

    const vm5 = ArcadeFarmViews.buildBarnViewModel(farm, { barnFilter: 'crafted', barnSelectedId: null, barnSellQty: 1 }, FARM_CATALOG);
    assert.ok(/Dairy|Bakery|Workshop/i.test(vm5.emptyHint) && /Lv 4/i.test(vm5.emptyHint), 'empty crafted category shows Lv 4 workshop unlock hint');
});

test('FARM-4 renderRoomView DOM seam: Storage Barn Master-Detail, order-safe sell ledger, live tabs, and unified 4-archetype stage frame', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmViews, mockDom } = loadFarmEnv({ loadLogic: true, loadViews: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.barn = { wheat: 7, carrot: 2 };
    farm.orders = {
        slots: [
            { id: 'o1', isDailySpecial: false, items: [{ id: 'wheat', qty: 3 }], rewardCoins: 20, rewardXp: 10 },
            { id: 'o2', isDailySpecial: true, items: [{ id: 'wheat', qty: 2 }, { id: 'carrot', qty: 4 }], rewardCoins: 50, rewardXp: 30 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };

    const makeEl = mockDom.makeEl;
    const els = {
        farmYardView: makeEl('section'),
        roomView: makeEl('section'),
        roomBg: makeEl('div'),
        roomTitle: makeEl('h1'),
        roomSubtitle: makeEl('span'),
        roomHeaderExtra: makeEl('div'),
        roomBody: makeEl('div')
    };
    els.roomView.contains = () => false;

    const ui = {
        activeRoom: FARM_CATALOG.ROOM_SCENES.storage_barn,
        barnFilter: 'all',
        barnSelectedId: 'wheat',
        barnSellQty: 2
    };
    const ctx = {
        farm,
        currentStars: 20,
        ui,
        els,
        CAT: FARM_CATALOG,
        LOGIC: FarmLogic,
        hasOpenModal: () => false
    };

    // 1. Storage Barn Master-Detail + order-safe sell controls + Order Ready shortcut + 12-slot minimum crate grid
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.strictEqual(els.roomView.getAttribute('data-room-archetype'), 'barn');
    const headerHtml = els.roomHeaderExtra.innerHTML;
    assert.ok(headerHtml.includes('All (3)'), 'header tabs show All (3) including starter Seeds');
    assert.ok(headerHtml.includes('Seeds (1)'), 'header tabs show Seeds (1)');
    assert.ok(headerHtml.includes('Crops (2)'), 'header tabs show Crops (2)');
    assert.ok(headerHtml.includes('Animals (0)') && headerHtml.includes('is-empty'), '0-count category tab is dimmed with is-empty');
    assert.ok(headerHtml.includes('data-go-orders="1"') && /Order Ready/i.test(headerHtml), 'Order Ready -> Order Board shortcut surfaced when orders are fulfillable');

    const bodyHtml = els.roomBody.innerHTML;
    assert.ok(bodyHtml.includes('room-stage-frame'), 'Storage Barn wrapped in unified .room-stage-frame');
    assert.ok(bodyHtml.includes('barn-master-detail'), 'Master-Detail layout container rendered');
    const crateMatches = bodyHtml.match(/class="barn-crate(?:\s|")/g) || [];
    assert.strictEqual(crateMatches.length, 12, 'minimum 4x3 = 12 crate slots rendered');
    assert.ok(bodyHtml.includes('data-barn-select="wheat"'), 'filled crate button selectable');
    assert.ok(bodyHtml.includes('×7'), 'chunky ×N quantity badge shown');
    assert.ok(bodyHtml.includes('📋'), 'order-need pip 📋 shown on needed item');
    assert.ok(bodyHtml.includes('Harvest crops to fill!'), 'dimmed empty slots include helpful prompt');
    assert.ok(bodyHtml.includes('data-sell-step="-1"') && bodyHtml.includes('data-sell-step="1"'), 'stepper -/+ controls rendered');
    assert.ok(bodyHtml.includes('Sell 2 (+10 🪙)'), 'primary sell button shows exact Farm Coins payout');
    assert.ok(bodyHtml.includes('data-sell-item="wheat" data-sell-qty="2"') && /Sell Spare \(2\)/i.test(bodyHtml), 'Sell Spare (qty - K) quick button rendered');
    assert.ok(bodyHtml.includes('is-order-guarded') && /Needed for Order/i.test(bodyHtml), 'Sell All styled as muted/amber guard with Needed for Order warning');
    assert.ok(bodyHtml.includes('data-speak-fact=') && bodyHtml.includes('🔊'), 'inline Farm Almanac science fact with 🔊 read-aloud button');

    // 2. Empty category renders unlock hint inside stage frame
    ui.barnFilter = 'animal';
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(/Chicken Coop/i.test(els.roomBody.innerHTML) && /Lv 2/i.test(els.roomBody.innerHTML), 'empty category displays Chicken Coop Lv 2 unlock hint');

    // 3. Other Room View archetypes set data-room-archetype (Order Board pins directly to corkboard; locked pen & workshop use .room-stage-frame)
    for (const [sceneId, expectedArchetype, expectFrame] of [
        ['order_board', 'orders', false],
        ['pen_chicken', 'animal', true],
        ['ws_feed_mill', 'workshop', true]
    ]) {
        ui.activeRoom = FARM_CATALOG.ROOM_SCENES[sceneId];
        ArcadeFarmViews.renderRoomView(ctx, T0);
        assert.strictEqual(els.roomView.getAttribute('data-room-archetype'), expectedArchetype, `${sceneId} sets data-room-archetype`);
        assert.strictEqual(els.roomBody.innerHTML.includes('room-stage-frame'), expectFrame, `${sceneId} stage-frame expectation`);
    }
});

test('FARM-5 Soil Lifecycle: untilled -> tillPlot -> plant -> water -> harvest (stubble) -> tillPlot, regrow skip, harvestAll tilled, legacy migration & merge', () => {
    const { ArcadeProfile, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const MIN = 60 * 1000;

    // 1. Brand-new plots start untilled; planting on untilled plot is rejected
    const farm = FarmLogic.createInitialFarm(T0);
    assert.strictEqual(farm.plots[0].soilState, 'untilled', 'new unlocked plot starts untilled');
    assert.strictEqual(farm.plots[3].soilState, 'untilled', 'new locked plot starts untilled');
    const blockedPlant = FarmLogic.plantCrop(farm, 0, 'wheat', T0);
    assert.strictEqual(blockedPlant.ok, false, 'plantCrop rejects untilled plot');

    // Newly unlocked plot also starts untilled
    farm.level = 2;
    farm.coins = 500;
    const unlockRes = FarmLogic.unlockPlot(farm, 3, 0, T0);
    assert.strictEqual(unlockRes.ok, true);
    assert.strictEqual(farm.plots[3].soilState, 'untilled', 'newly unlocked plot starts untilled');

    // 2. tillPlot transitions untilled -> tilled; rejects already tilled, locked, or planted
    const tillRes = FarmLogic.tillPlot(farm, 0, T0);
    assert.strictEqual(tillRes.ok, true);
    assert.strictEqual(tillRes.fromState, 'untilled');
    assert.strictEqual(farm.plots[0].soilState, 'tilled');
    assert.strictEqual(FarmLogic.tillPlot(farm, 0, T0).ok, false, 'tillPlot rejects already tilled plot');
    assert.strictEqual(FarmLogic.tillPlot(farm, 4, T0).ok, false, 'tillPlot rejects locked plot');

    // 3. Single-harvest cycle: plant -> water -> manual harvest -> stubble -> plant rejected -> tillPlot clears stubble
    assert.strictEqual(FarmLogic.plantCrop(farm, 0, 'wheat', T0).ok, true);
    assert.strictEqual(FarmLogic.tillPlot(farm, 0, T0).ok, false, 'tillPlot rejects planted plot');
    assert.strictEqual(FarmLogic.waterPlot(farm, 0, T0).ok, true);
    const hSingle = FarmLogic.harvestPlot(farm, 0, T0 + 10 * MIN);
    assert.strictEqual(hSingle.ok, true);
    assert.strictEqual(farm.plots[0].cropId, null);
    assert.strictEqual(farm.plots[0].soilState, 'stubble', 'final manual harvest leaves stubble');
    assert.strictEqual(FarmLogic.plantCrop(farm, 0, 'wheat', T0 + 10 * MIN).ok, false, 'plantCrop rejects stubble plot');

    const clearStubble = FarmLogic.tillPlot(farm, 0, T0 + 10 * MIN);
    assert.strictEqual(clearStubble.ok, true);
    assert.strictEqual(clearStubble.fromState, 'stubble');
    assert.strictEqual(farm.plots[0].soilState, 'tilled', 'Hoe clears stubble directly to tilled');

    // 4. Multi-harvest regrow (Tomato, 3 harvests) skips stubble until final harvest
    farm.level = 6;
    assert.strictEqual(FarmLogic.buySeeds(farm, 'tomato', 1, T0).ok, true);
    assert.strictEqual(FarmLogic.tillPlot(farm, 1, T0).ok, true);
    assert.strictEqual(FarmLogic.plantCrop(farm, 1, 'tomato', T0).ok, true);
    const h1 = FarmLogic.harvestPlot(farm, 1, farm.plots[1].readyAt);
    assert.strictEqual(h1.ok, true);
    assert.strictEqual(h1.regrowing, true);
    assert.strictEqual(farm.plots[1].soilState, 'tilled', 'regrow harvest 1 stays tilled (no stubble)');
    const h2 = FarmLogic.harvestPlot(farm, 1, farm.plots[1].readyAt);
    assert.strictEqual(h2.ok, true);
    assert.strictEqual(h2.regrowing, true);
    assert.strictEqual(farm.plots[1].soilState, 'tilled', 'regrow harvest 2 stays tilled (no stubble)');
    const h3 = FarmLogic.harvestPlot(farm, 1, farm.plots[1].readyAt);
    assert.strictEqual(h3.ok, true);
    assert.strictEqual(h3.regrowing, false);
    assert.strictEqual(farm.plots[1].soilState, 'stubble', 'final harvest 3 leaves stubble');

    // 5. Harvest All (Harvest Helper) leaves final-harvested plots cleanly tilled (not stubble)
    assert.strictEqual(FarmLogic.buyFarmTool(farm, 'harvester', 60, T0).ok, true);
    assert.strictEqual(FarmLogic.plantCrop(farm, 0, 'wheat', T0 + 20 * MIN).ok, true);
    const hAll = FarmLogic.harvestAllPlots(farm, T0 + 30 * MIN);
    assert.strictEqual(hAll.ok, true);
    assert.strictEqual(farm.plots[0].cropId, null);
    assert.strictEqual(farm.plots[0].soilState, 'tilled', 'Harvest All leaves final-harvested plot cleanly tilled');

    // 6. Legacy save migration & hybrid merge in ArcadeProfile
    const legacyFarm = {
        schemaVersion: 1,
        updatedAt: '2026-12-20T10:00:00.000Z',
        starterGranted: true,
        coins: 120,
        xp: 10,
        level: 1,
        plots: [
            { unlocked: true, soilTier: 0, cropId: null, startedAt: 0, readyAt: 0, durationMs: 0, watered: false, fertilized: false, harvestsLeft: 0 },
            { unlocked: true, soilTier: 0, cropId: 'wheat', startedAt: T0, readyAt: T0 + 5 * MIN, durationMs: 5 * MIN, watered: false, fertilized: false, harvestsLeft: 1 },
            { unlocked: true, soilTier: 0, cropId: null, soilState: 'stubble', startedAt: 0, readyAt: 0, durationMs: 0, watered: false, fertilized: false, harvestsLeft: 0 }
        ]
    };
    const norm = ArcadeProfile.saveFarmState(legacyFarm);
    assert.strictEqual(norm.plots[0].soilState, 'tilled', 'legacy empty plot without soilState migrates to tilled');
    assert.strictEqual(norm.plots[1].soilState, 'tilled', 'legacy planted plot migrates to tilled');
    assert.strictEqual(norm.plots[2].soilState, 'stubble', 'explicit stubble soilState preserved');
    assert.strictEqual(norm.plots[3].soilState, 'untilled', 'missing locked plot defaults to untilled');

    // Hybrid merge preserves soilState from newer farm.updatedAt
    const pLocal = ArcadeProfile.loadProfile();
    pLocal.farm.updatedAt = '2026-12-21T12:00:00.000Z';
    pLocal.farm.plots[0].soilState = 'tilled';
    const pRemote = JSON.parse(JSON.stringify(pLocal));
    pRemote.farm.updatedAt = '2026-12-21T13:00:00.000Z';
    pRemote.farm.plots[0].soilState = 'stubble';
    const merged = ArcadeProfile.mergeProfiles(pLocal, pRemote);
    assert.strictEqual(merged.farm.plots[0].soilState, 'stubble', 'newer farm.updatedAt soilState wins in mergeProfiles');
});

test('FARM-6 pre-bought seeds, softlock emergency gift, empty Animal Pen + buyAnimal gating, and legacy save preservation', () => {
    const { ArcadeProfile, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const T0 = Date.UTC(2026, 11, 22, 12, 0, 0);

    // 1. New farm starts with 6 Wheat seeds
    const farm = FarmLogic.createInitialFarm(T0);
    assert.strictEqual(farm.seeds.wheat, 6);
    assert.strictEqual(FarmLogic.canClaimEmergencySeeds(farm), false);

    // 2. buySeeds supports x1 and x5 packs, enforces level, exotic unlock & coins
    const buy5 = FarmLogic.buySeeds(farm, 'carrot', 5, T0);
    assert.strictEqual(buy5.ok, true);
    assert.strictEqual(buy5.costCoins, 25);
    assert.strictEqual(farm.seeds.carrot, 5);
    assert.strictEqual(farm.coins, 75);
    assert.strictEqual(FarmLogic.buySeeds(farm, 'corn', 1, T0).ok, false, 'level-locked crop rejected');
    assert.strictEqual(FarmLogic.buySeeds(farm, 'wheat', 50, T0).ok, false, 'insufficient coins rejected');

    // 3. plantCrop consumes owned seed and rejects with needsShop when out of stock
    FarmLogic.tillPlot(farm, 0, T0);
    const plantCarrot = FarmLogic.plantCrop(farm, 0, 'carrot', T0);
    assert.strictEqual(plantCarrot.ok, true);
    assert.strictEqual(farm.seeds.carrot, 4);
    assert.strictEqual(farm.coins, 75, 'planting does not deduct coins');

    farm.seeds = {};
    FarmLogic.tillPlot(farm, 1, T0);
    const noSeedRes = FarmLogic.plantCrop(farm, 1, 'wheat', T0);
    assert.strictEqual(noSeedRes.ok, false);
    assert.strictEqual(noSeedRes.needsShop, true);

    // 4. Softlock emergency Neighbor Seed Gift (+3 Wheat Seeds) only when 0 seeds, 0 planted, 0 barn goods, <4 coins
    farm.plots[0].cropId = null;
    farm.barn = {};
    farm.coins = 3;
    assert.strictEqual(FarmLogic.canClaimEmergencySeeds(farm), true);
    const giftRes = FarmLogic.claimEmergencySeeds(farm, T0);
    assert.strictEqual(giftRes.ok, true);
    assert.strictEqual(giftRes.qty, 3);
    assert.strictEqual(farm.seeds.wheat, 3);
    assert.strictEqual(FarmLogic.canClaimEmergencySeeds(farm), false, 'cannot claim again once seeds > 0');

    // 5. Empty Animal Pen unlock (count: 0) + buyAnimal gating until pen unlocked
    farm.level = 5;
    farm.coins = 1000;
    assert.strictEqual(FarmLogic.buyAnimal(farm, 'chicken', T0).ok, false, 'cannot buy animal before pen unlocked');
    const penRes = FarmLogic.buyAnimalPen(farm, 'chicken', 0, T0);
    assert.strictEqual(penRes.ok, true);
    assert.strictEqual(farm.animals.chicken.unlocked, true);
    assert.strictEqual(farm.animals.chicken.count, 0, 'newly unlocked pen starts empty');
    assert.strictEqual(FarmLogic.feedAnimalPen(farm, 'chicken', T0).ok, false, 'cannot feed empty pen');
    const firstHen = FarmLogic.buyAnimal(farm, 'chicken', T0);
    assert.strictEqual(firstHen.ok, true);
    assert.strictEqual(farm.animals.chicken.count, 1);

    // 6. ArcadeProfile preserves empty unlocked pens (count: 0) AND legacy pens with count >= 1, plus seeds merge
    const savedEmpty = ArcadeProfile.saveFarmState(farm);
    assert.strictEqual(savedEmpty.animals.chicken.count, 1);
    farm.animals.cow.unlocked = true;
    farm.animals.cow.count = 0;
    const savedZero = ArcadeProfile.saveFarmState(farm);
    assert.strictEqual(savedZero.animals.cow.unlocked, true);
    assert.strictEqual(savedZero.animals.cow.count, 0, 'profile normalization preserves count: 0 on unlocked pen');

    const legacySave = {
        starterGranted: true,
        coins: 200,
        xp: 100,
        level: 3,
        animals: { chicken: { unlocked: true, count: 2, startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyCount: 0 } }
    };
    const normLegacy = ArcadeProfile.saveFarmState(legacySave);
    assert.strictEqual(normLegacy.animals.chicken.count, 2, 'legacy save with 2 hens preserved');
    assert.strictEqual(normLegacy.seeds.wheat, 6, 'legacy save without seeds receives 6 starter Wheat seeds');

    // Hybrid mergeProfiles resolves seeds under newer farm.updatedAt
    const p1 = ArcadeProfile.loadProfile();
    p1.farm.updatedAt = '2026-12-22T10:00:00.000Z';
    p1.farm.seeds = { wheat: 2 };
    const p2 = JSON.parse(JSON.stringify(p1));
    p2.farm.updatedAt = '2026-12-22T12:00:00.000Z';
    p2.farm.seeds = { carrot: 5 };
    const mergedSeeds = ArcadeProfile.mergeProfiles(p1, p2);
    assert.strictEqual(mergedSeeds.farm.seeds.carrot, 5);
    assert.strictEqual(mergedSeeds.farm.seeds.wheat, undefined);
});

test('FARM-6 renderRoomView DOM seam: Farm Shop (Seeds x1/x5, emergency gift, Animals gating) & Storage Barn plant-only Seeds tab', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmViews, mockDom } = loadFarmEnv({ loadLogic: true, loadViews: true });
    const T0 = Date.UTC(2026, 11, 22, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    const makeEl = mockDom.makeEl;
    const els = {
        farmYardView: makeEl('section'),
        roomView: makeEl('section'),
        roomBg: makeEl('div'),
        roomTitle: makeEl('h1'),
        roomSubtitle: makeEl('span'),
        roomHeaderExtra: makeEl('div'),
        roomBody: makeEl('div')
    };

    // 1. Farm Shop Seeds tab renders x1/x5 buttons and owned pill
    const shopUi = { activeRoom: FARM_CATALOG.ROOM_SCENES.farm_shop, shopTab: 'seeds' };
    ArcadeFarmViews.renderRoomView({ farm, currentStars: 20, ui: shopUi, els, CAT: FARM_CATALOG, LOGIC: FarmLogic, hasOpenModal: () => false }, T0);
    assert.strictEqual(els.roomTitle.textContent, 'Farm Shop');
    assert.ok(els.roomBody.innerHTML.includes('data-buy-seed="wheat"'), 'Wheat seed buy buttons rendered');
    assert.ok(els.roomBody.innerHTML.includes('data-buy-qty="5"'), 'x5 pack buy button rendered');
    assert.strictEqual(els.roomBody.innerHTML.includes('data-claim-emergency-seeds'), false, 'emergency gift hidden when not softlocked');

    // 2. Softlocked farm shows Neighbor Seed Gift banner in Farm Shop
    farm.seeds = {};
    farm.barn = {};
    farm.coins = 2;
    ArcadeFarmViews.renderRoomView({ farm, currentStars: 0, ui: shopUi, els, CAT: FARM_CATALOG, LOGIC: FarmLogic, hasOpenModal: () => false }, T0);
    assert.ok(els.roomBody.innerHTML.includes('data-claim-emergency-seeds="1"'), 'emergency Neighbor Seed Gift banner shown when softlocked');

    // 3. Farm Shop Animals tab locks unbuilt pens and allows buying when pen unlocked
    farm.level = 5;
    farm.coins = 500;
    FarmLogic.buyAnimalPen(farm, 'chicken', 0, T0);
    shopUi.shopTab = 'animals';
    ArcadeFarmViews.renderRoomView({ farm, currentStars: 0, ui: shopUi, els, CAT: FARM_CATALOG, LOGIC: FarmLogic, hasOpenModal: () => false }, T0);
    assert.ok(els.roomBody.innerHTML.includes('data-shop-buy-animal="chicken"'), 'unlocked Chicken Coop enables buying Hen in Farm Shop');
    assert.strictEqual(els.roomBody.innerHTML.includes('data-shop-buy-animal="cow"'), false, 'unbuilt Cow Barn locks Dairy Cow purchase');

    // 4. Storage Barn Seeds tab shows plant-only ledger with zero sell buttons
    farm.seeds = { wheat: 4 };
    const barnUi = { activeRoom: FARM_CATALOG.ROOM_SCENES.storage_barn, barnFilter: 'seed', barnSelectedId: null, barnSellQty: 1 };
    ArcadeFarmViews.renderRoomView({ farm, currentStars: 0, ui: barnUi, els, CAT: FARM_CATALOG, LOGIC: FarmLogic, hasOpenModal: () => false }, T0);
    assert.ok(els.roomBody.innerHTML.includes('data-plant-seed-from-barn="wheat"'), 'Storage Barn Seeds tab offers Plant in Farm Yard');
    assert.strictEqual(els.roomBody.innerHTML.includes('data-sell-item'), false, 'Seeds in Storage Barn must not have sell buttons');
});

test('FARM-8 layout seam: theme-aware Storage Barn, grounded landmarks below horizon, 2.5D depthScale & zero overlap', () => {
    const { FARM_CATALOG, ArcadeFarmRoomRouter } = loadFarmEnv({ loadRouter: true });

    // 1. California Valley (default): Storage Barn binds to painted center-right red barn (useBackdropArt=true)
    const valleyLayout = ArcadeFarmRoomRouter.computeYardLayout(1280, 666, FARM_CATALOG, { themeId: 'valley' });
    const valleyBarn = valleyLayout.landmarks.find((l) => l.id === 'storage_barn');
    assert.ok(valleyBarn, 'Storage Barn landmark present on valley');
    assert.strictEqual(valleyBarn.useBackdropArt, true, 'valley Storage Barn uses painted backdrop barn');
    assert.ok(valleyBarn.cx > 1280 * 0.55 && valleyBarn.cx < 1280 * 0.72, `valley Storage Barn centered on painted barn (got cx=${valleyBarn.cx})`);
    assert.ok(valleyBarn.y >= 120 && valleyBarn.y < 260, `valley Storage Barn aligns vertically with painted barn (got y=${valleyBarn.y})`);
    for (const sp of valleyLayout.decorSpots) {
        const hit = ArcadeFarmRoomRouter.hitTestYard(sp.x, sp.y, valleyLayout, { farm: null });
        assert.ok(hit && hit.kind === 'decor' && hit.slotIdx === sp.slotIdx, `valley decor_${sp.slotIdx} must be reachable without landmark occlusion`);
    }

    // 2. Non-valley themes (coast/sierra/starlight): Storage Barn uses sprite in grounded top-left meadow
    for (const themeId of ['coast', 'sierra', 'starlight']) {
        const lay = ArcadeFarmRoomRouter.computeYardLayout(1280, 666, FARM_CATALOG, { themeId });
        const barn = lay.landmarks.find((l) => l.id === 'storage_barn');
        assert.strictEqual(barn.useBackdropArt, false, `${themeId} Storage Barn renders sprite`);
        assert.ok(barn.cx < 1280 * 0.25, `${themeId} Storage Barn positioned in left meadow`);
        assert.ok(barn.y >= 666 * 0.36, `${themeId} Storage Barn sits below horizon`);
        for (let i = 0; i < lay.landmarks.length; i++) {
            for (let j = i + 1; j < lay.landmarks.length; j++) {
                const a = lay.landmarks[i];
                const b = lay.landmarks[j];
                const overlaps = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
                assert.strictEqual(overlaps, false, `${themeId}: ${a.id} and ${b.id} must not overlap`);
            }
        }
    }

    // 3. All non-backdrop landmarks grounded below horizon/fence (y >= 0.36 * h) and have increasing depthScale back->front
    const nonBackdrop = valleyLayout.landmarks.filter((l) => !l.useBackdropArt);
    for (const lm of nonBackdrop) {
        assert.ok(lm.y >= 666 * 0.36, `landmark ${lm.id} grounded below horizon (y=${lm.y})`);
        assert.ok(typeof lm.depthScale === 'number' && lm.depthScale >= 0.84 && lm.depthScale <= 1.08, `landmark ${lm.id} has valid depthScale`);
    }
    const orderBoard = valleyLayout.landmarks.find((l) => l.id === 'order_board');
    const farmShop = valleyLayout.landmarks.find((l) => l.id === 'farm_shop');
    assert.ok(orderBoard.depthScale < farmShop.depthScale, 'upper-meadow landmarks scale smaller than foreground landmarks');

    // 4. CSS parity: floating sky pills, unclipped status chip (>230px), and zero-shift floating neighbor visit bar
    const farmCss = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'style.css'), 'utf8');
    assert.ok(/\.yard-toolbar\s*\{[^}]*position:\s*absolute/.test(farmCss), '.yard-toolbar floats over canvas sky');
    assert.ok(/\.neighbor-visit-bar\s*\{[^}]*position:\s*absolute/.test(farmCss), '.neighbor-visit-bar floats over canvas sky');
    assert.ok(/\.yard-status-chip\s*\{[^}]*max-width:\s*min\(560px,\s*55vw\)/.test(farmCss), '.yard-status-chip widens past 230px so tips do not truncate');
});

test('FARM-9 Hand Tool cursor parity: DOM overlay, reduced-motion swing guard, right-click unequip & seed badge wiring', () => {
    const farmHtml = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'index.html'), 'utf8');
    const farmCss = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'style.css'), 'utf8');
    const isoJs = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'iso-yard.js'), 'utf8');
    const gameJs = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'game.js'), 'utf8');

    assert.ok(/id=["']hand-tool-cursor["']/.test(farmHtml), '#hand-tool-cursor overlay present in index.html');
    assert.ok(/id=["']hand-tool-cursor-badge["']/.test(farmHtml), '#hand-tool-cursor-badge present for Seeds count');
    assert.ok(/\.hand-tool-cursor\s*\{[^}]*pointer-events:\s*none/.test(farmCss), '.hand-tool-cursor is pointer-events: none');
    assert.ok(/prefers-reduced-motion:\s*reduce[\s\S]*hand-tool-cursor\.is-swinging/.test(farmCss), 'cursor swing respects prefers-reduced-motion');
    assert.ok(isoJs.includes("canvas.style.cursor = 'none'") && isoJs.includes("addEventListener('contextmenu'"), 'iso-yard hides OS cursor when tool active and binds right-click unequip');
    assert.ok(gameJs.includes('buildActiveToolMeta') && gameJs.includes("cursorEl: $('#hand-tool-cursor')"), 'game.js wires seed badge meta and cursorEl');
});

test('FARM-10 Farm Energy, Fullness Limit, Lunchbox, Learning Recharge & Cloud Merge', () => {
    const { ArcadeProfile, FarmLogic, FARM_CATALOG } = loadFarmEnv({ loadLogic: true });
    const day1Ms = new Date(2026, 4, 10, 10, 0, 0).getTime();
    const day2Ms = new Date(2026, 4, 11, 8, 0, 0).getTime();
    const farm = FarmLogic.createInitialFarm(day1Ms, FARM_CATALOG);

    // 1. Cap progression: Lv1 = 30, Lv25 = 78, +15 Cozy Hammock = 93
    assert.strictEqual(FarmLogic.getBaseMaxEnergy(farm, FARM_CATALOG), 30, 'Lv1 base max Energy is 30');
    assert.strictEqual(farm.energy.current, 30, 'Starts at full Energy');
    farm.level = 25;
    assert.strictEqual(FarmLogic.getBaseMaxEnergy(farm, FARM_CATALOG), 78, 'Lv25 base max Energy is 78');
    farm.level = 1;

    // 2. Action costs: Hoe (1), Plant (1), Water (1), Harvest (0)
    const tillRes = FarmLogic.tillPlot(farm, 0, day1Ms, FARM_CATALOG);
    assert.strictEqual(tillRes.ok, true);
    assert.strictEqual(farm.energy.current, 29, 'Hoe costs 1 Energy');

    const plantRes = FarmLogic.plantCrop(farm, 0, 'wheat', day1Ms, FARM_CATALOG);
    assert.strictEqual(plantRes.ok, true);
    assert.strictEqual(farm.energy.current, 28, 'Plant costs 1 Energy');

    const waterRes = FarmLogic.waterPlot(farm, 0, day1Ms, FARM_CATALOG);
    assert.strictEqual(waterRes.ok, true);
    assert.strictEqual(farm.energy.current, 27, 'Manual Water costs 1 Energy');

    // Harvest is 0 Energy even at 0 Energy
    farm.energy.current = 0;
    const harvestRes = FarmLogic.harvestPlot(farm, 0, day1Ms + 10 * 60 * 1000, FARM_CATALOG);
    assert.strictEqual(harvestRes.ok, true, 'Harvest stays free at 0 Energy');
    assert.strictEqual(farm.energy.current, 0);

    // Atomic rollback when out of Energy (plot state stays stubble)
    const blockedTill = FarmLogic.tillPlot(farm, 0, day1Ms + 10 * 60 * 1000, FARM_CATALOG);
    assert.strictEqual(blockedTill.ok, false);
    assert.strictEqual(blockedTill.code, 'LOW_ENERGY');
    assert.strictEqual(farm.plots[0].soilState, 'stubble', 'Plot state unchanged when out of Energy');

    // 3. Stars-unlocked Irrigation Sprinkler (Water All) costs 0 Energy
    farm.energy.current = 5;
    FarmLogic.tillPlot(farm, 1, day1Ms, FARM_CATALOG);
    FarmLogic.plantCrop(farm, 1, 'wheat', day1Ms, FARM_CATALOG);
    farm.tools.sprinkler = true;
    farm.energy.current = 0;
    const waterAllRes = FarmLogic.waterAllPlots(farm, day1Ms, FARM_CATALOG);
    assert.strictEqual(waterAllRes.ok, true, 'Water All succeeds at 0 Energy');
    assert.strictEqual(farm.energy.current, 0);

    // 4. Cozy Hammock (30 Stars) permanently adds +15 max Energy and restores +15 immediately
    const hammockRes = FarmLogic.buyFarmTool(farm, 'cozyHammock', 30, day1Ms, FARM_CATALOG);
    assert.strictEqual(hammockRes.ok, true);
    assert.strictEqual(FarmLogic.getBaseMaxEnergy(farm, FARM_CATALOG), 45, 'Cozy Hammock raises Lv1 max Energy to 45');
    assert.strictEqual(farm.energy.current, 15, 'Buying Cozy Hammock restores +15 Energy immediately');

    // 5. Lunchbox eating, 3 Meals / 2 Drinks Fullness Limit, and Feast tempCapBonus
    farm.barn.carrot = 5;
    farm.barn.golden_custard_pie = 2;
    farm.barn.carrot_juice = 3;
    farm.energy.current = 5;

    const m1 = FarmLogic.eatBarnItem(farm, 'carrot', day1Ms, FARM_CATALOG);
    assert.strictEqual(m1.ok, true);
    assert.strictEqual(farm.energy.current, 9, 'Carrot restores +4 Energy');
    assert.strictEqual(farm.energy.mealsUsed, 1);

    const m2 = FarmLogic.eatBarnItem(farm, 'carrot', day1Ms, FARM_CATALOG);
    assert.strictEqual(m2.ok, true);
    const m3 = FarmLogic.eatBarnItem(farm, 'golden_custard_pie', day1Ms, FARM_CATALOG);
    assert.strictEqual(m3.ok, true);
    assert.strictEqual(farm.energy.tempCapBonus, 15, 'Golden Custard Pie grants +15 tempCapBonus today');
    assert.strictEqual(FarmLogic.getMaxEnergy(farm, FARM_CATALOG), 60, 'Effective max = 45 + 15 = 60');

    // 4th meal blocked by Fullness Limit
    const m4 = FarmLogic.eatBarnItem(farm, 'carrot', day1Ms, FARM_CATALOG);
    assert.strictEqual(m4.ok, false);
    assert.strictEqual(m4.code, 'FULL_MEALS');
    assert.ok(/full/i.test(m4.reason), 'Playful fullness message returned');

    // Drinks cap at 2/day
    farm.energy.current = 10;
    assert.strictEqual(FarmLogic.eatBarnItem(farm, 'carrot_juice', day1Ms, FARM_CATALOG).ok, true);
    assert.strictEqual(FarmLogic.eatBarnItem(farm, 'carrot_juice', day1Ms, FARM_CATALOG).ok, true);
    const d3 = FarmLogic.eatBarnItem(farm, 'carrot_juice', day1Ms, FARM_CATALOG);
    assert.strictEqual(d3.ok, false);
    assert.strictEqual(d3.code, 'FULL_DRINKS');

    // 6. Local midnight rollover resets Energy to base max, clears tempCapBonus & fullness counters
    FarmLogic.tickFarm(farm, day2Ms, FARM_CATALOG);
    assert.strictEqual(farm.energy.current, 45, 'Midnight rollover refills to base max (45)');
    assert.strictEqual(farm.energy.tempCapBonus, 0, 'tempCapBonus clears on new day');
    assert.strictEqual(farm.energy.mealsUsed, 0);
    assert.strictEqual(farm.energy.drinksUsed, 0);

    // Wasteful-eat guard at full Energy
    const wasteRes = FarmLogic.eatBarnItem(farm, 'carrot', day2Ms, FARM_CATALOG);
    assert.strictEqual(wasteRes.ok, false);
    assert.strictEqual(wasteRes.code, 'ENERGY_FULL');

    // 7. Learning-run recharge via ArcadeProfile.recordSession (+15 valid, 0 Practice Drill, no diminishing returns)
    const p = ArcadeProfile.loadProfile();
    p.farm.energy.current = 0;
    p.farm.dailyCoinRuns = { date: ArcadeProfile.getLocalDateKey(new Date()), count: 9 };
    ArcadeProfile.saveFarmState(p.farm);

    const practiceRes = ArcadeProfile.recordSession({
        gameId: 'astro-math',
        grade: 3,
        score: 100,
        attempts: 10,
        correct: 10,
        isPracticeDrill: true
    });
    assert.strictEqual(practiceRes.farmEnergyRestored, 0, 'Practice Drill restores 0 Energy');
    assert.strictEqual(ArcadeProfile.loadProfile().farm.energy.current, 0);

    const validRes = ArcadeProfile.recordSession({
        gameId: 'astro-math',
        grade: 3,
        score: 100,
        attempts: 10,
        correct: 10
    });
    assert.strictEqual(validRes.farmEnergyRestored, 15, 'Valid learning run restores flat +15 Energy even past 8 daily runs');
    assert.strictEqual(ArcadeProfile.loadProfile().farm.energy.current, 15);

    // 8. mergeProfiles keeps cozyHammock monotonically
    const localP = ArcadeProfile.loadProfile();
    const remoteP = JSON.parse(JSON.stringify(localP));
    remoteP.farm.tools.cozyHammock = true;
    remoteP.farm.updatedAt = new Date(Date.now() + 60000).toISOString();
    const merged = ArcadeProfile.mergeProfiles(localP, remoteP);
    assert.strictEqual(merged.farm.tools.cozyHammock, true, 'mergeProfiles preserves cozyHammock monotonically');

    // 9. HUD & Lunchbox DOM parity
    const farmHtml = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'index.html'), 'utf8');
    assert.ok(/id=["']btn-energy["']/.test(farmHtml), '#btn-energy HUD pill present');
    assert.ok(/id=["']lunchbox-popover["']/.test(farmHtml), '#lunchbox-popover present');
});

test('FARM-11 Plot Events: Lv2 gate, max-2 cap, 15m cooldown & Friendly Scarecrow crow ward', () => {
    const { FARM_CATALOG, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const cfg = FARM_CATALOG.PLOT_EVENT_CONFIG;
    assert.ok(cfg, 'PLOT_EVENT_CONFIG exported');
    assert.strictEqual(cfg.UNLOCK_LV, 2);
    assert.strictEqual(cfg.MAX_ACTIVE, 2);
    assert.strictEqual(cfg.ROLL_COOLDOWN_MS, 15 * 60 * 1000);
    assert.strictEqual(cfg.DURATION_MS, 3 * 60 * 1000);
    assert.strictEqual(cfg.CLEAR_XP, 5);

    const t0 = Date.UTC(2026, 6, 1, 14, 0, 0);
    const farm = FarmLogic.createInitialFarm(t0, FARM_CATALOG);
    farm.plots[0].soilState = 'tilled';
    farm.plots[1].soilState = 'tilled';
    farm.plots[2].soilState = 'tilled';
    FarmLogic.plantCrop(farm, 0, 'wheat', t0, FARM_CATALOG);
    FarmLogic.plantCrop(farm, 1, 'wheat', t0, FARM_CATALOG);
    // Plot 2 stays empty tilled

    // Lv1 gate: never spawns
    const lv1Res = FarmLogic.rollPlotEvents(farm, t0 + 1000, () => 0.1, FARM_CATALOG);
    assert.strictEqual(lv1Res.spawned.length, 0, 'Lv1 farm never spawns Plot Events');

    // Lv2+ spawns on planted plots only, respects max 2 cap
    farm.level = 2;
    const roll1 = FarmLogic.rollPlotEvents(farm, t0 + 2000, () => 0.0, FARM_CATALOG);
    assert.ok(roll1.spawned.length >= 1 && roll1.spawned.length <= 2, 'Spawns 1-2 Plot Events on planted plots');
    assert.strictEqual(farm.plots[2].plotEvent, null, 'Empty tilled plot never gets a Plot Event');

    // Cooldown blocks immediate re-roll
    const roll2 = FarmLogic.rollPlotEvents(farm, t0 + 5 * 60 * 1000, () => 0.0, FARM_CATALOG);
    assert.strictEqual(roll2.spawned.length, 0, '15m cooldown blocks early re-roll');

    // Friendly Scarecrow blocks Curious Crows even on ready crops
    farm.plots[0].plotEvent = null;
    farm.plots[1].plotEvent = null;
    farm.plots[0].readyAt = t0 + 1000; // ready crop (only crows can spawn on ready crops)
    farm.plots[1].cropId = null;
    farm.decor.slots[0] = 'scarecrow';
    assert.strictEqual(FarmLogic.hasScarecrowPlaced(farm), true);
    const crowBlocked = FarmLogic.rollPlotEvents(farm, t0 + 20 * 60 * 1000, () => 0.0, FARM_CATALOG);
    assert.strictEqual(crowBlocked.spawned.length, 0, 'Friendly Scarecrow blocks Curious Crows on ready plot');
    assert.strictEqual(farm.plots[0].plotEvent, null);
});

test('FARM-11 Plot Events: clearPlotEvent (1 Energy +5 XP & 0-Energy fallback), active-play wither & Harvest All guard', () => {
    const { FARM_CATALOG, FarmLogic } = loadFarmEnv({ loadLogic: true });
    const t0 = Date.UTC(2026, 6, 1, 15, 0, 0);
    const farm = FarmLogic.createInitialFarm(t0, FARM_CATALOG);
    farm.level = 10;
    farm.unlocks.crops = ['golden_apple'];
    farm.seeds.wheat = 5;
    farm.seeds.tomato = 5;
    farm.seeds.golden_apple = 5;
    farm.plots[0].soilState = 'tilled';
    farm.plots[1].soilState = 'tilled';
    farm.plots[2].soilState = 'tilled';
    farm.plots[2].soilTier = 3; // Gold soil for Exotic

    FarmLogic.plantCrop(farm, 0, 'wheat', t0, FARM_CATALOG);
    FarmLogic.plantCrop(farm, 1, 'tomato', t0, FARM_CATALOG);
    FarmLogic.plantCrop(farm, 2, 'golden_apple', t0, FARM_CATALOG);

    // 1. Normal clear: spends 1 Energy, awards +5 Farm XP
    farm.plots[0].plotEvent = { type: 'bugs', remainingMs: 180000 };
    const energyBefore = farm.energy.current;
    const xpBefore = farm.xp;
    const clear1 = FarmLogic.clearPlotEvent(farm, 0, t0 + 1000, FARM_CATALOG);
    assert.strictEqual(clear1.ok, true);
    assert.strictEqual(clear1.energySpent, 1);
    assert.strictEqual(clear1.xpEarned, 5);
    assert.strictEqual(clear1.emergencyFree, false);
    assert.strictEqual(farm.energy.current, energyBefore - 1);
    assert.strictEqual(farm.xp, xpBefore + 5);
    assert.strictEqual(farm.plots[0].plotEvent, null);

    // 2. Zero-Energy emergency fallback: clears for 0 Energy, 0 XP
    farm.energy.current = 0;
    farm.plots[0].plotEvent = { type: 'weeds', remainingMs: 180000 };
    const xpBeforeFree = farm.xp;
    const clearFree = FarmLogic.clearPlotEvent(farm, 0, t0 + 2000, FARM_CATALOG);
    assert.strictEqual(clearFree.ok, true);
    assert.strictEqual(clearFree.energySpent, 0);
    assert.strictEqual(clearFree.xpEarned, 0);
    assert.strictEqual(clearFree.emergencyFree, true);
    assert.strictEqual(farm.xp, xpBeforeFree);
    assert.strictEqual(farm.plots[0].plotEvent, null);

    // 3. Active-play countdown clamping & wither rules (single -> stubble, multi -> -1 harvest, Exotic -> immune)
    farm.plots[0].plotEvent = { type: 'bugs', remainingMs: 4000 };
    farm.plots[1].plotEvent = { type: 'weeds', remainingMs: 4000 };
    farm.plots[2].plotEvent = { type: 'crow', remainingMs: 4000 };

    // Oversized deltaMs (e.g. 60s tab wakeup) clamps to 5000ms max per tick
    const tickRes = FarmLogic.tickActivePlotEvents(farm, 60000, t0 + 5000, FARM_CATALOG);
    assert.strictEqual(tickRes.withered.length, 1, 'Single-harvest wheat withers to stubble');
    assert.strictEqual(farm.plots[0].cropId, null);
    assert.strictEqual(farm.plots[0].soilState, 'stubble');
    assert.strictEqual(farm.plots[0].plotEvent, null);

    assert.strictEqual(tickRes.degraded.length, 1, 'Multi-harvest tomato loses 1 harvest instead of dying');
    assert.strictEqual(farm.plots[1].cropId, 'tomato');
    assert.strictEqual(farm.plots[1].harvestsLeft, 2);
    assert.strictEqual(farm.plots[1].plotEvent, null);

    assert.strictEqual(tickRes.exoticBlocked.length, 1, 'Exotic golden_apple is immune to withering');
    assert.strictEqual(farm.plots[2].cropId, 'golden_apple');
    assert.strictEqual(farm.plots[2].plotEvent.remainingMs, 0);

    // 4. Harvest & Harvest All guards when Plot Event active
    farm.tools.harvester = true;
    farm.plots[1].readyAt = t0 + 1000; // ready tomato (no event)
    farm.plots[2].readyAt = t0 + 1000; // ready golden_apple (crow event still active at 0ms)
    const blockedHarvest = FarmLogic.harvestPlot(farm, 2, t0 + 6000, FARM_CATALOG);
    assert.strictEqual(blockedHarvest.ok, false);
    assert.strictEqual(blockedHarvest.blockedByEvent, 'crow');

    const harvestAllRes = FarmLogic.harvestAllPlots(farm, t0 + 6000, FARM_CATALOG);
    assert.strictEqual(harvestAllRes.ok, true);
    assert.strictEqual(harvestAllRes.harvestedCount, 1, 'Harvest All harvests clean ready tomato');
    assert.strictEqual(harvestAllRes.skippedEventsCount, 1, 'Harvest All skips plot with active Crow');
    assert.strictEqual(farm.plots[2].cropId, 'golden_apple', 'Blocked exotic plot untouched');
});

test('FARM-11 Plot Events: ArcadeProfile normalization & mergeProfiles preservation', () => {
    const { ArcadeProfile } = loadFarmEnv({ loadLogic: true });
    const p = ArcadeProfile.loadProfile();
    p.farm.plots[0].cropId = 'wheat';
    p.farm.plots[0].plotEvent = { type: 'crow', remainingMs: 120000 };
    p.farm.plots[1].cropId = null;
    p.farm.plots[1].plotEvent = { type: 'bugs', remainingMs: 90000 }; // invalid on empty plot -> stripped
    p.farm.plotEvents = { lastRollAt: 1750000000000 };
    ArcadeProfile.saveFarmState(p.farm);

    const reloaded = ArcadeProfile.loadProfile();
    assert.strictEqual(reloaded.farm.plots[0].plotEvent.type, 'crow');
    assert.strictEqual(reloaded.farm.plots[0].plotEvent.remainingMs, 120000);
    assert.strictEqual(reloaded.farm.plots[1].plotEvent, null, 'Empty plot cannot keep plotEvent after normalize');
    assert.strictEqual(reloaded.farm.plotEvents.lastRollAt, 1750000000000);

    const remote = JSON.parse(JSON.stringify(reloaded));
    remote.farm.plots[0].plotEvent = { type: 'bugs', remainingMs: 60000 };
    remote.farm.plotEvents = { lastRollAt: 1750000900000 };
    remote.farm.updatedAt = new Date(Date.now() + 60000).toISOString();
    const merged = ArcadeProfile.mergeProfiles(reloaded, remote);
    assert.strictEqual(merged.farm.plots[0].plotEvent.type, 'bugs');
    assert.strictEqual(merged.farm.plots[0].plotEvent.remainingMs, 60000);
    assert.strictEqual(merged.farm.plotEvents.lastRollAt, 1750000900000);
});

test('FARM-2 (FEN-134): ArcadeProfile exports frozen FARM_DEFAULTS, createDefaultFarm, computeFarmReadySummary with FARM_CATALOG parity and FarmLogic delegation', () => {
    const { ArcadeProfile, FARM_CATALOG, FarmLogic } = loadFarmEnv({ loadLogic: true });

    // 1. Frozen FARM_DEFAULTS exported and matches FARM_CATALOG
    const D = ArcadeProfile.FARM_DEFAULTS;
    assert.ok(D && typeof D === 'object', 'ArcadeProfile.FARM_DEFAULTS must be exported');
    assert.strictEqual(Object.isFrozen(D), true, 'FARM_DEFAULTS must be frozen');
    assert.strictEqual(Object.isFrozen(D.ANIMAL_IDS), true, 'FARM_DEFAULTS.ANIMAL_IDS must be frozen');
    assert.strictEqual(Object.isFrozen(D.WORKSHOP_IDS), true, 'FARM_DEFAULTS.WORKSHOP_IDS must be frozen');
    assert.strictEqual(Object.isFrozen(D.NEIGHBORS), true, 'FARM_DEFAULTS.NEIGHBORS must be frozen');
    assert.strictEqual(Object.isFrozen(D.ENERGY), true, 'FARM_DEFAULTS.ENERGY must be frozen');

    const C = FARM_CATALOG.CONSTANTS;
    assert.strictEqual(D.SCHEMA_VERSION, C.SCHEMA_VERSION, 'SCHEMA_VERSION parity');
    assert.strictEqual(D.STARTER_COINS, C.STARTER_COINS, 'STARTER_COINS parity');
    assert.strictEqual(D.STARTER_PLOTS, C.STARTER_PLOTS, 'STARTER_PLOTS parity');
    assert.strictEqual(D.PLOT_COUNT, FARM_CATALOG.PLOTS.length, 'PLOT_COUNT parity');
    assert.strictEqual(D.STARTER_SEED_CROP, C.STARTER_SEED_CROP, 'STARTER_SEED_CROP parity');
    assert.strictEqual(D.STARTER_SEED_QTY, C.STARTER_SEED_QTY, 'STARTER_SEED_QTY parity');
    assert.strictEqual(D.STARTER_OWNED_SEEDS_QTY, C.STARTER_OWNED_SEEDS_QTY, 'STARTER_OWNED_SEEDS_QTY parity');
    assert.strictEqual(D.RETROACTIVE_COINS_PER_RUN, C.RETROACTIVE_COINS_PER_RUN, 'RETROACTIVE_COINS_PER_RUN parity');
    assert.strictEqual(D.RETROACTIVE_COINS_MAX, C.RETROACTIVE_COINS_MAX, 'RETROACTIVE_COINS_MAX parity');
    assert.strictEqual(D.DAILY_COIN_FULL_RUN_CAP, C.DAILY_COIN_FULL_RUN_CAP, 'DAILY_COIN_FULL_RUN_CAP parity');
    assert.strictEqual(D.DAILY_COIN_DIMINISHED_MULT, C.DAILY_COIN_DIMINISHED_MULT, 'DAILY_COIN_DIMINISHED_MULT parity');
    assert.strictEqual(D.DAILY_QUEST_COINS, C.DAILY_QUEST_COINS, 'DAILY_QUEST_COINS parity');
    assert.strictEqual(D.DAILY_CHEST_COINS, C.DAILY_CHEST_COINS, 'DAILY_CHEST_COINS parity');
    assert.strictEqual(D.DECOR_SLOTS, C.DECOR_SLOTS, 'DECOR_SLOTS parity');
    assert.strictEqual(D.DEFAULT_THEME, FARM_CATALOG.BACKDROP_THEMES[0].id, 'DEFAULT_THEME parity');
    assert.strictEqual(D.MAX_ANIMALS_PER_PEN, C.MAX_ANIMALS_PER_PEN, 'MAX_ANIMALS_PER_PEN parity');
    assert.strictEqual(D.BASE_WORKSHOP_SLOTS, C.BASE_WORKSHOP_SLOTS, 'BASE_WORKSHOP_SLOTS parity');
    assert.strictEqual(D.MAX_WORKSHOP_SLOTS, C.MAX_WORKSHOP_SLOTS, 'MAX_WORKSHOP_SLOTS parity');
    assert.strictEqual(D.MAX_LEVEL, FARM_CATALOG.LEVEL_THRESHOLDS.length, 'MAX_LEVEL parity');
    assert.strictEqual(D.MAX_SOIL_TIER, FARM_CATALOG.SOIL_TIERS.length - 1, 'MAX_SOIL_TIER parity');
    assert.deepStrictEqual([...D.ANIMAL_IDS], [...FARM_CATALOG.ANIMALS.map((a) => a.id)], 'ANIMAL_IDS parity');
    assert.deepStrictEqual([...D.WORKSHOP_IDS], [...FARM_CATALOG.WORKSHOPS.map((w) => w.id)], 'WORKSHOP_IDS parity');
    assert.deepStrictEqual(
        [...D.NEIGHBORS].map((n) => ({ id: n.id, unlockLv: n.unlockLv })),
        [...FARM_CATALOG.NEIGHBORS].map((n) => ({ id: n.id, unlockLv: n.unlockLv })),
        'NEIGHBORS parity'
    );
    assert.strictEqual(D.NEIGHBOR_CHORES_PER_DAY, C.NEIGHBOR_CHORES_PER_DAY, 'NEIGHBOR_CHORES_PER_DAY parity');
    assert.strictEqual(D.ENERGY.BASE_MAX, FARM_CATALOG.ENERGY_CONFIG.BASE_MAX, 'ENERGY.BASE_MAX parity');
    assert.strictEqual(D.ENERGY.PER_LEVEL_MAX, FARM_CATALOG.ENERGY_CONFIG.PER_LEVEL_MAX, 'ENERGY.PER_LEVEL_MAX parity');
    assert.strictEqual(D.ENERGY.HAMMOCK_BONUS, FARM_CATALOG.ENERGY_CONFIG.HAMMOCK_BONUS, 'ENERGY.HAMMOCK_BONUS parity');
    assert.strictEqual(D.ENERGY.LEARNING_RUN_RECHARGE, FARM_CATALOG.ENERGY_CONFIG.LEARNING_RUN_RECHARGE, 'ENERGY.LEARNING_RUN_RECHARGE parity');
    assert.strictEqual(D.ENERGY.DAILY_MEAL_LIMIT, FARM_CATALOG.ENERGY_CONFIG.DAILY_MEAL_LIMIT, 'ENERGY.DAILY_MEAL_LIMIT parity');
    assert.strictEqual(D.ENERGY.DAILY_DRINK_LIMIT, FARM_CATALOG.ENERGY_CONFIG.DAILY_DRINK_LIMIT, 'ENERGY.DAILY_DRINK_LIMIT parity');

    // 2. createDefaultFarm exported and supports both Date and numeric timestamp
    assert.strictEqual(typeof ArcadeProfile.createDefaultFarm, 'function', 'ArcadeProfile.createDefaultFarm exported');
    const t0 = Date.UTC(2026, 6, 1, 15, 0, 0);
    const fDate = ArcadeProfile.createDefaultFarm(new Date(t0));
    const fNum = ArcadeProfile.createDefaultFarm(t0);
    assert.strictEqual(fDate.schemaVersion, D.SCHEMA_VERSION);
    assert.strictEqual(fDate.updatedAt, new Date(t0).toISOString());
    assert.deepStrictEqual(fNum, fDate, 'createDefaultFarm handles Date and epoch ms identically');

    // 3. computeFarmReadySummary exported and pure
    assert.strictEqual(typeof ArcadeProfile.computeFarmReadySummary, 'function', 'ArcadeProfile.computeFarmReadySummary exported');
    fNum.plots[0].cropId = 'wheat';
    fNum.plots[0].readyAt = t0 - 1000;
    fNum.animals.chicken.unlocked = true;
    fNum.animals.chicken.count = 1;
    fNum.animals.chicken.readyCount = 1;
    fNum.workshops.feed_mill.unlocked = true;
    fNum.workshops.feed_mill.readyTray = [{ recipeId: 'chicken_feed', completedAt: t0 - 500 }];
    fNum.level = 4; // unlocks Leo too
    const todayKey = ArcadeProfile.getLocalDateKey(new Date(t0));
    const summary = ArcadeProfile.computeFarmReadySummary(fNum, t0, todayKey);
    assert.strictEqual(summary.readyCrops, 1);
    assert.strictEqual(summary.readyAnimals, 1);
    assert.strictEqual(summary.readyWorkshops, 1);
    assert.strictEqual(summary.totalReady, 3);
    assert.strictEqual(summary.neighborChoresLeft, 6);
    assert.strictEqual(summary.starterOnly, false);

    // 4. FarmLogic delegates to ArcadeProfile when loaded
    let createCalls = 0;
    let summaryCalls = 0;
    const origCreate = ArcadeProfile.createDefaultFarm;
    const origSummary = ArcadeProfile.computeFarmReadySummary;
    ArcadeProfile.createDefaultFarm = (...args) => { createCalls += 1; return origCreate(...args); };
    ArcadeProfile.computeFarmReadySummary = (...args) => { summaryCalls += 1; return origSummary(...args); };
    try {
        const delegatedFarm = FarmLogic.createInitialFarm(t0);
        assert.strictEqual(createCalls, 1, 'FarmLogic.createInitialFarm delegates to ArcadeProfile.createDefaultFarm');
        assert.strictEqual(delegatedFarm.schemaVersion, D.SCHEMA_VERSION);

        const delegatedSummary = FarmLogic.getFarmReadySummary(fNum, t0, todayKey);
        assert.strictEqual(summaryCalls, 1, 'FarmLogic.getFarmReadySummary delegates to ArcadeProfile.computeFarmReadySummary');
        assert.deepStrictEqual(delegatedSummary, summary);
    } finally {
        ArcadeProfile.createDefaultFarm = origCreate;
        ArcadeProfile.computeFarmReadySummary = origSummary;
    }

    // 5. FarmLogic standalone fallback still works when ArcadeProfile is absent (zero-DOM unit test)
    const standalone = loadFarmEnv({ loadProfile: false, loadLogic: true });
    assert.strictEqual(standalone.ArcadeProfile, undefined, 'Standalone VM has no ArcadeProfile');
    const standaloneFarm = standalone.FarmLogic.createInitialFarm(t0);
    assert.strictEqual(standaloneFarm.schemaVersion, C.SCHEMA_VERSION);
    assert.strictEqual(standaloneFarm.plots.length, FARM_CATALOG.PLOTS.length);
    assert.strictEqual(standaloneFarm.coins, C.STARTER_COINS);
    const standaloneSummary = standalone.FarmLogic.getFarmReadySummary(standaloneFarm, t0, todayKey);
    assert.strictEqual(standaloneSummary.totalReady, 0);
    assert.strictEqual(standaloneSummary.neighborChoresLeft, C.NEIGHBOR_CHORES_PER_DAY);
    assert.strictEqual(standaloneSummary.starterOnly, true);
});

test('Hand Tool Dock dynamic field-anchor positioning & bottom toast clearance', () => {
    const isoPath = path.join(rootDir, 'games', 'arcade-farm', 'iso-yard.js');
    const sandbox = { window: null, globalThis: null, Math, Number, Map, Set, Float32Array };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(isoPath, 'utf8'), sandbox, { filename: 'games/arcade-farm/iso-yard.js' });

    const { ArcadeFarmIsoYard } = sandbox;
    assert.strictEqual(typeof ArcadeFarmIsoYard.computeHandToolDockBottom, 'function', 'computeHandToolDockBottom exported');

    // Short Chromebook/1280x720 stages clamp cleanly to >= 12px from bottom
    assert.strictEqual(ArcadeFarmIsoYard.computeHandToolDockBottom(1280, 610, 77), 12, '1280x610 clamps to 12px bottom');
    assert.strictEqual(ArcadeFarmIsoYard.computeHandToolDockBottom(1280, 666, 77), 12, '1280x666 (1280x720 stage) clamps to 12px bottom');

    // Tall screens raise dock to hug 20px below the 3x6 plot diamond bottom tip
    assert.strictEqual(ArcadeFarmIsoYard.computeHandToolDockBottom(1920, 1026, 77), 94, '1920x1026 raises dock to 94px bottom');
    assert.strictEqual(ArcadeFarmIsoYard.computeHandToolDockBottom(2560, 1386, 77), 275, '2560x1386 raises dock to 275px bottom');

    // Toast banner sits at bottom: 12px so it clears raised dock on tall screens
    const farmCss = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'style.css'), 'utf8');
    assert.ok(/\.toast-banner\s*\{[^}]*bottom:\s*12px/.test(farmCss), '.toast-banner positioned at bottom: 12px');

    // dockEl injected from game.js (matching cursorEl); no parentElement DOM crawl in iso-yard.js
    const isoJs = fs.readFileSync(isoPath, 'utf8');
    const gameJs = fs.readFileSync(path.join(rootDir, 'games', 'arcade-farm', 'game.js'), 'utf8');
    assert.ok(gameJs.includes('dockEl: els.handToolDock'), 'game.js injects dockEl: els.handToolDock into ISO_YARD.create');
    assert.strictEqual(isoJs.includes("querySelector('#hand-tool-dock')"), false, 'iso-yard.js avoids parentElement.querySelector DOM crawl');
});

test('FarmLogic livestock care: baby growth stages, daily care reset, bond-to-quality, byproducts, Workshop lowest-quality-first, and Ranger Leo shift', () => {
    const { FarmLogic, FARM_CATALOG } = loadFarmEnv({ loadLogic: true });
    const DAY = 24 * 60 * 60 * 1000;
    const MIN = 60 * 1000;
    const T0 = new Date(2026, 11, 24, 9, 0, 0).getTime();
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 6;
    farm.coins = 2000;

    // Harvest wheat -> wheat + bonus wheat_straw; corn -> corn + bonus corn_stover
    farm.plots[0].soilState = 'tilled';
    farm.seeds.wheat = 2;
    farm.seeds.corn = 2;
    FarmLogic.plantCrop(farm, 0, 'wheat', T0);
    const whRes = FarmLogic.harvestPlot(farm, 0, T0 + 10 * MIN);
    assert.strictEqual(whRes.ok, true);
    assert.strictEqual(whRes.byproductId, 'wheat_straw');
    assert.strictEqual(farm.barn.wheat_straw, 1);

    farm.plots[1].soilState = 'tilled';
    FarmLogic.plantCrop(farm, 1, 'corn', T0);
    const cornRes = FarmLogic.harvestPlot(farm, 1, T0 + 40 * MIN);
    assert.strictEqual(cornRes.ok, true);
    assert.strictEqual(cornRes.byproductId, 'corn_stover');
    assert.strictEqual(farm.barn.corn_stover, 1);

    // Buy Chicken Coop + 1st chicken -> starts as baby Chick (0/2 days)
    FarmLogic.buyAnimalPen(farm, 'chicken', 0, T0);
    const buyChick = FarmLogic.buyAnimal(farm, 'chicken', T0);
    assert.strictEqual(buyChick.ok, true);
    assert.strictEqual(buyChick.stage, 'baby');
    const chick = farm.animals.chicken.list[0];
    assert.strictEqual(chick.stage, 'baby');
    assert.strictEqual(chick.growthDays, 0);

    // Rename works
    assert.strictEqual(FarmLogic.renameAnimal(farm, 'chicken', chick.id, 'Nugget', T0).ok, true);
    assert.strictEqual(chick.name, 'Nugget');

    // Day 1 care: water (0 energy, +2), pet (0 energy, +4), feed favorite wheat (1 energy, +6, growth 1/2)
    farm.energy.current = 10;
    assert.strictEqual(FarmLogic.waterAnimal(farm, 'chicken', chick.id, T0).bondGain, 2);
    assert.strictEqual(farm.energy.current, 10, 'Water costs 0 energy');
    assert.strictEqual(FarmLogic.petAnimal(farm, 'chicken', chick.id, T0).bondGain, 4);
    assert.strictEqual(farm.energy.current, 10, 'Pet costs 0 energy');
    const f1 = FarmLogic.feedAnimal(farm, 'chicken', chick.id, 'wheat', T0);
    assert.strictEqual(f1.ok, true);
    assert.strictEqual(f1.feedTier, 'favorite');
    assert.strictEqual(f1.bondGain, 6);
    assert.strictEqual(f1.matured, false);
    assert.strictEqual(f1.growthDays, 1);
    assert.strictEqual(f1.energySpent, 1);
    assert.strictEqual(chick.bond, 12);

    // Second feed same day blocked
    assert.strictEqual(FarmLogic.feedAnimal(farm, 'chicken', chick.id, 'wheat', T0).ok, false);

    // Day 2: flags reset, bond stays 12 (zero decay), milled feed promotes Chick -> Hen (+8 bond)
    const T1 = T0 + DAY;
    farm.barn.chicken_feed = 3;
    const f2 = FarmLogic.feedAnimal(farm, 'chicken', chick.id, 'chicken_feed', T1);
    assert.strictEqual(f2.ok, true);
    assert.strictEqual(f2.matured, true);
    assert.strictEqual(chick.stage, 'adult');
    assert.strictEqual(chick.bond, 20);

    // Day 3: adult produces 1 egg, milled feed is -25% faster (15m instead of 20m)
    const T2 = T1 + DAY;
    const f3 = FarmLogic.feedAnimal(farm, 'chicken', chick.id, 'chicken_feed', T2);
    assert.strictEqual(f3.ok, true);
    assert.strictEqual(f3.isMilled, true);
    assert.strictEqual(chick.readyAt - T2, Math.round(FARM_CATALOG.ANIMAL_MAP.chicken.cycleMs * 0.75));
    // Boost bond to Silver (40+) before collecting
    chick.bond = 45;
    const colSilver = FarmLogic.collectAnimal(farm, 'chicken', chick.id, T2 + 16 * MIN);
    assert.strictEqual(colSilver.ok, true);
    assert.strictEqual(colSilver.quality, 'silver');
    assert.strictEqual(colSilver.productId, 'egg_silver');
    assert.strictEqual(farm.barn.egg_silver, 1);

    // Workshop auto-consumes lowest quality first (egg before egg_silver before egg_gold)
    farm.barn.egg = 1;
    farm.barn.egg_gold = 1;
    farm.barn.wheat = 5;
    farm.workshops.bakery.unlocked = true;
    farm.level = 10;
    const qCraft = FarmLogic.queueCraft(farm, 'bakery', 'country_bread', T2 + 20 * MIN);
    assert.strictEqual(qCraft.ok, true);
    assert.strictEqual(farm.barn.egg, undefined, 'Normal egg consumed first');
    assert.strictEqual(farm.barn.egg_silver, 1, 'Silver egg preserved');
    assert.strictEqual(farm.barn.egg_gold, 1, 'Gold egg preserved');

    // Ranger Leo daily shift costs 25 coins, waters/pets/feeds at 0 Energy, notes missing feed
    const T3 = T2 + DAY;
    FarmLogic.ensureEnergyDay(farm, T3);
    farm.barn = {};
    const coinsBeforeLeo = farm.coins;
    const energyBeforeLeo = farm.energy.current;
    const leo1 = FarmLogic.hireRanchLeoShift(farm, T3);
    assert.strictEqual(leo1.ok, true);
    assert.strictEqual(leo1.costCoins, 25);
    assert.strictEqual(farm.coins, coinsBeforeLeo - 25);
    assert.strictEqual(farm.energy.current, energyBeforeLeo, 'Leo shift costs 0 energy');
    assert.strictEqual(leo1.wateredCount, 1);
    assert.strictEqual(leo1.pettedCount, 1);
    assert.strictEqual(leo1.fedCount, 0);
    assert.deepStrictEqual(Array.from(leo1.missingFeeds), ['chicken']);

    // Ranch Bell waives Ranger Leo daily fee permanently
    const T4 = T3 + DAY;
    farm.tools.ranchBell = true;
    farm.barn.hay = 5;
    FarmLogic.buyHay(farm, 2, T4);
    const coinsBeforeBellLeo = farm.coins;
    const leo2 = FarmLogic.hireRanchLeoShift(farm, T4);
    assert.strictEqual(leo2.ok, true);
    assert.strictEqual(leo2.costCoins, 0);
    assert.strictEqual(leo2.waivedByBell, true);
    assert.strictEqual(farm.coins, coinsBeforeBellLeo);
});

test('Living Habitat (#33 / ADR 0015): 3-tier crop feeding, exotic sort, cosmetic repeat pet & Room View markup', () => {
    const { FarmLogic, FARM_CATALOG, ArcadeProfile, ArcadeFarmViews } = loadFarmEnv({ loadLogic: true, loadProfile: true, loadViews: true });
    const T0 = Date.UTC(2026, 11, 25, 16, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 15;
    farm.coins = 5000;
    farm.energy.current = 20;
    farm.animals.chicken.unlocked = true;
    farm.animals.bee.unlocked = true;
    farm.animals.bee.count = 1;
    assert.strictEqual(FarmLogic.buyAnimal(farm, 'chicken', T0).ok, true);
    const chick = farm.animals.chicken.list[0];

    // 3-tier classification
    assert.strictEqual(FarmLogic.getFeedTier('chicken', 'chicken_feed'), 'milled');
    assert.strictEqual(FarmLogic.getFeedTier('chicken', 'wheat'), 'favorite');
    assert.strictEqual(FarmLogic.getFeedTier('chicken', 'strawberry'), 'favorite');
    assert.strictEqual(FarmLogic.getFeedTier('chicken', 'potato'), 'other');
    assert.strictEqual(FarmLogic.getFeedTier('cow', 'carrot'), 'favorite');
    assert.strictEqual(FarmLogic.getFeedTier('golden_duck', 'blueberry'), 'favorite');
    assert.strictEqual(FarmLogic.getFeedTier('golden_duck', 'pumpkin'), 'favorite');

    // Feed option ordering: Milled -> Favorite -> Other -> Rare/Exotic last
    const opts = FarmLogic.getFeedOptionsForSpecies(farm, 'chicken');
    assert.strictEqual(opts[0].tier, 'milled');
    assert.strictEqual(opts[1].tier, 'favorite');
    const firstRareIdx = opts.findIndex((o) => o.isRare);
    assert.ok(firstRareIdx > 0, 'Exotic crops must be present in picker');
    assert.ok(opts.slice(firstRareIdx).every((o) => o.isRare), 'All exotic crops must sort last');

    // Feed any non-favorite crop (+3 bond)
    farm.barn.potato = 2;
    const fOther = FarmLogic.feedAnimal(farm, 'chicken', chick.id, 'potato', T0);
    assert.strictEqual(fOther.ok, true);
    assert.strictEqual(fOther.feedTier, 'other');
    assert.strictEqual(fOther.bondGain, 3);
    assert.strictEqual(chick.bond, 3);

    // Repeat pet returns cosmetic ok with +0 bond
    const p1 = FarmLogic.petAnimal(farm, 'chicken', chick.id, T0);
    assert.strictEqual(p1.ok, true);
    assert.strictEqual(p1.bondGain, 4);
    assert.strictEqual(Boolean(p1.cosmetic), false);
    const p2 = FarmLogic.petAnimal(farm, 'chicken', chick.id, T0);
    assert.strictEqual(p2.ok, true);
    assert.strictEqual(p2.cosmetic, true);
    assert.strictEqual(p2.bondGain, 0);
    assert.strictEqual(chick.bond, 7);

    // Room View markup: Living Habitat + baby sprite + roster strip + popover when selected
    const views = ArcadeFarmViews;
    const { document } = createMockDom();
    const makeNode = (id) => {
        const el = document.createElement('div');
        el.id = id;
        return el;
    };
    const els = {
        roomView: makeNode('room-view'),
        farmYardView: makeNode('farm-yard-view'),
        roomBg: makeNode('room-bg'),
        roomTitle: makeNode('room-title'),
        roomSubtitle: makeNode('room-subtitle'),
        roomHeaderExtra: makeNode('room-header-extra'),
        roomBody: makeNode('room-body')
    };
    const baseCtx = {
        farm,
        currentStars: 100,
        els,
        CAT: FARM_CATALOG,
        LOGIC: FarmLogic,
        PROFILE: ArcadeProfile,
        ui: { activeRoom: FARM_CATALOG.ROOM_SCENES.pen_chicken, selectedAnimalId: null, habitatPositions: {} }
    };
    views.renderRoomView(baseCtx, T0);
    assert.ok(els.roomBody.innerHTML.includes('data-habitat-stage="1"'), 'Chicken room renders Living Habitat stage');
    assert.ok(els.roomBody.innerHTML.includes('animal-chick.svg'), 'Baby chick uses dedicated baby sprite');
    assert.ok(els.roomBody.innerHTML.includes('data-habitat-roster="1"'), 'Roster strip renders');
    assert.ok(!els.roomBody.innerHTML.includes('data-habitat-popover='), 'No popover when unselected');

    baseCtx.ui.selectedAnimalId = chick.id;
    farm.barn.golden_apple = 1;
    views.renderRoomView(baseCtx, T0);
    assert.ok(els.roomBody.innerHTML.includes(`data-habitat-popover="${chick.id}"`), 'Popover renders when animal selected');
    assert.ok(els.roomBody.innerHTML.includes('Pet Again'), 'Repeat cosmetic pet button stays interactive');
    assert.ok(els.roomBody.innerHTML.includes('(Rare)'), 'Owned exotic crops tagged (Rare) in picker');

    // Bee Apiary remains unchanged (no Living Habitat stage)
    baseCtx.ui.activeRoom = FARM_CATALOG.ROOM_SCENES.pen_bee;
    baseCtx.ui.selectedAnimalId = null;
    views.renderRoomView(baseCtx, T0);
    assert.ok(!els.roomBody.innerHTML.includes('data-habitat-stage="1"'), 'Bee Apiary stays exempt from Living Habitat');
});

test('Seam 1 (#34 / ADR 0016): declarative collectMode/trapezoid config & uncollected readyQuality overwrite guard', () => {
    const { FarmLogic, FARM_CATALOG } = loadFarmEnv({ loadLogic: true, loadProfile: true });
    const DAY = 24 * 60 * 60 * 1000;
    const T0 = Date.UTC(2026, 11, 25, 16, 0, 0);

    // Declarative collectMode, perspective trapezoid bounds (clear of right-side Room Host), dropSlots & ranchTool
    const spChicken = FARM_CATALOG.LIVESTOCK_CONFIG.SPECIES.chicken;
    const spDuck = FARM_CATALOG.LIVESTOCK_CONFIG.SPECIES.golden_duck;
    const spCow = FARM_CATALOG.LIVESTOCK_CONFIG.SPECIES.cow;

    assert.strictEqual(spChicken.collectMode, 'ground_drop');
    assert.strictEqual(spDuck.collectMode, 'ground_drop');
    assert.strictEqual(spCow.collectMode, 'tool');
    assert.ok(spCow.ranchTool && spCow.ranchTool.id === 'milk_pail' && spCow.ranchTool.actionVerb === 'Milk');
    assert.strictEqual(Array.isArray(spChicken.dropSlots) && spChicken.dropSlots.length, 3);
    assert.strictEqual(Array.isArray(spDuck.dropSlots) && spDuck.dropSlots.length, 3);

    for (const [id, sp] of [['chicken', spChicken], ['cow', spCow], ['golden_duck', spDuck]]) {
        assert.ok(sp.trapezoid, `${id} must declare perspective trapezoid bounds`);
        assert.ok(sp.trapezoid.minY < sp.trapezoid.maxY, `${id} minY < maxY`);
        assert.ok(sp.trapezoid.topMaxX <= 76 && sp.trapezoid.botMaxX <= 80, `${id} trapezoid must stay clear of right Room Host column`);
    }
    assert.ok(spDuck.trapezoid.minY >= 44, 'Golden Duck trapezoid must stay off hilltop grass (y >= 44%)');

    // Setup adult hen & adult cow with finished uncollected products across midnight
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 15;
    farm.coins = 1000;
    farm.energy.current = 20;
    farm.animals.chicken.unlocked = true;
    farm.animals.cow.unlocked = true;
    farm.animals.chicken.count = 1;
    farm.animals.cow.count = 1;
    const [hen] = FarmLogic.ensureLivestockList(farm, 'chicken', T0);
    const [cow] = FarmLogic.ensureLivestockList(farm, 'cow', T0);
    hen.name = 'Clucky';
    hen.bond = 85; // Gold
    cow.name = 'Daisy';
    cow.bond = 50; // Silver

    farm.barn = { wheat: 3, hay: 3 };
    assert.strictEqual(FarmLogic.feedAnimal(farm, 'chicken', hen.id, 'wheat', T0).ok, true);
    assert.strictEqual(FarmLogic.feedAnimal(farm, 'cow', cow.id, 'hay', T0).ok, true);

    // Next local day: timers long finished -> gold egg & silver milk waiting uncollected
    const T1 = T0 + DAY;
    FarmLogic.ensureEnergyDay(farm, T1);
    const energyBefore = farm.energy.current;
    const wheatBefore = farm.barn.wheat;
    const hayBefore = farm.barn.hay;

    const blockedHen = FarmLogic.feedAnimal(farm, 'chicken', hen.id, 'wheat', T1);
    assert.strictEqual(blockedHen.ok, false, 'Must block feeding adult bird with uncollected egg');
    assert.strictEqual(blockedHen.code, 'COLLECT_FIRST');
    assert.strictEqual(blockedHen.reason, "Pick up Clucky's Egg first!");
    assert.strictEqual(hen.readyQuality, 'gold', 'Gold egg preserved');
    assert.strictEqual(hen.fedToday, false);
    assert.strictEqual(farm.barn.wheat, wheatBefore, 'No wheat consumed');
    assert.strictEqual(farm.energy.current, energyBefore, '0 Farm Energy spent');

    const blockedCow = FarmLogic.feedAnimal(farm, 'cow', cow.id, 'hay', T1);
    assert.strictEqual(blockedCow.ok, false, 'Must block feeding adult cow with uncollected milk');
    assert.strictEqual(blockedCow.code, 'COLLECT_FIRST');
    assert.strictEqual(blockedCow.reason, 'Milk Daisy first!');
    assert.strictEqual(cow.readyQuality, 'silver', 'Silver milk preserved');
    assert.strictEqual(farm.barn.hay, hayBefore, 'No hay consumed');

    // Ranger Leo shift waters & pets ready-product adults without overwriting readyQuality or flagging missingFeeds
    const leoRes = FarmLogic.hireRanchLeoShift(farm, T1);
    assert.strictEqual(leoRes.ok, true);
    assert.strictEqual(leoRes.wateredCount, 2);
    assert.strictEqual(leoRes.pettedCount, 2);
    assert.strictEqual(leoRes.fedCount, 0);
    assert.deepStrictEqual(Array.from(leoRes.missingFeeds), []);
    assert.strictEqual(hen.readyQuality, 'gold');
    assert.strictEqual(cow.readyQuality, 'silver');

    // After collecting Clucky's egg, feeding succeeds normally
    const colHen = FarmLogic.collectAnimal(farm, 'chicken', hen.id, T1);
    assert.strictEqual(colHen.ok, true);
    assert.strictEqual(colHen.productId, 'egg_gold');
    const feedAfterCol = FarmLogic.feedAnimal(farm, 'chicken', hen.id, 'wheat', T1);
    assert.strictEqual(feedAfterCol.ok, true);
});

test('Seam 3 (#34 / ADR 0016): Open-Floor Living Habitat, ground drops vs Milk Pail Ranch Tool, anchored popover & Unified Room Host UI', () => {
    const {
        FarmLogic,
        FARM_CATALOG,
        ArcadeDB,
        ArcadeProfile,
        ArcadeFarmViews,
        ArcadeFarmNpcEngine,
        ArcadeFarmNpcUI,
        mockDom
    } = loadFarmEnv({ loadLogic: true, loadProfile: true, loadViews: true, loadNpcs: true });
    const T0 = Date.UTC(2026, 11, 25, 16, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 15;
    farm.coins = 2000;
    farm.energy.current = 25;

    const makeNode = (id) => {
        const el = mockDom.document.createElement('div');
        el.id = id;
        return el;
    };
    const els = {
        roomView: makeNode('room-view'),
        farmYardView: makeNode('farm-yard-view'),
        roomBg: makeNode('room-bg'),
        roomTitle: makeNode('room-title'),
        roomSubtitle: makeNode('room-subtitle'),
        roomHeaderExtra: makeNode('room-header-extra'),
        roomBody: makeNode('room-body'),
        npcHostCol: makeNode('npc-host-col')
    };
    const ui = {
        activeRoom: FARM_CATALOG.ROOM_SCENES.pen_chicken,
        selectedAnimalId: null,
        activeRanchTool: null,
        confirmRareFeedKey: null,
        scienceNoteOpen: false,
        habitatPositions: {}
    };
    const ctx = {
        farm,
        currentStars: 100,
        els,
        CAT: FARM_CATALOG,
        LOGIC: FarmLogic,
        PROFILE: ArcadeProfile,
        ui,
        hasOpenModal: () => false
    };

    // 1. Locked livestock pen keeps .room-stage-frame and does NOT turn on is-open-habitat
    farm.animals.chicken.unlocked = false;
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomBody.innerHTML.includes('room-stage-frame'), 'Locked pen keeps .room-stage-frame');
    assert.strictEqual(els.roomView.classList.contains('is-open-habitat'), false);

    // 2. Unlocked empty livestock pen (0 animals): unframed open-floor welcome card + Science Note in header + no detached Leo banner
    farm.animals.chicken.unlocked = true;
    farm.animals.chicken.count = 0;
    farm.animals.chicken.list = [];
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.strictEqual(els.roomView.classList.contains('is-open-habitat'), true, 'Unlocked livestock pen activates open-floor mode');
    assert.ok(!els.roomBody.innerHTML.includes('room-stage-frame'), 'Unlocked livestock pen omits opaque .room-stage-frame');
    assert.ok(!els.roomBody.innerHTML.includes('leo-shift-bar'), 'Detached top Leo banner removed from roomBody');
    assert.ok(els.roomBody.innerHTML.includes('habitat-welcome-float'), '0-animal pen renders floating welcome prompt');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('data-toggle-science-note="1"'), 'Header Science Note button restored');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('data-speak-fact='), 'Header Science Note read-aloud button restored');

    // 3. Chicken Coop (ground_drop): perspective trapezoid clamping, Y-depth scale/z-index, floor egg drop, single calm cue, roster pips
    farm.animals.chicken.count = 2;
    const hens = FarmLogic.ensureLivestockList(farm, 'chicken', T0);
    hens[0].name = 'Clucky';
    hens[0].readyQuality = 'gold';
    hens[0].fedToday = false;
    hens[1].name = 'Pip';
    hens[1].stage = 'baby';
    hens[1].fedToday = true;
    hens[1].wateredToday = true;
    hens[1].pettedToday = false;
    ui.habitatPositions = {
        [hens[0].id]: { x: 95, y: 50, facing: 'right', behavior: 'walk' }, // back & way too far right -> clamped into top trapezoid
        [hens[1].id]: { x: 10, y: 90, facing: 'left', behavior: 'rest' }   // front -> clamped to maxY=84, higher scale & z-index
    };
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const chickenHtml = els.roomBody.innerHTML;
    assert.ok(chickenHtml.includes(`data-ground-drop="chicken|${hens[0].id}"`), 'Ready bird spawns collectible floor egg drop');
    assert.ok(chickenHtml.includes('is-gold'), 'Floor egg carries Gold quality class');
    assert.ok(!chickenHtml.includes('data-ranch-tool='), 'Chicken Coop has no Milk Pail Ranch Tool');

    // Extract depth scales & z-index for back hen vs front chick
    const backMatch = chickenHtml.match(new RegExp(`data-habitat-animal="${hens[0].id}"[^>]*data-depth-scale="([0-9.]+)"[^>]*data-depth-z="([0-9]+)"`));
    const frontMatch = chickenHtml.match(new RegExp(`data-habitat-animal="${hens[1].id}"[^>]*data-depth-scale="([0-9.]+)"[^>]*data-depth-z="([0-9]+)"`));
    assert.ok(backMatch && frontMatch, 'Sprites expose depth scale and z-index attributes');
    assert.strictEqual(Number(backMatch[1]), 0.84, 'Back minY sprite scales to 0.84x');
    assert.strictEqual(Number(frontMatch[1]), 1.08, 'Front maxY sprite scales to 1.08x');
    assert.ok(Number(frontMatch[2]) > Number(backMatch[2]), 'Foreground animal sorts above background animal');
    assert.ok(!chickenHtml.includes('left: 95'), 'Right-side X is clamped inside trapezoid clear of Room Host');

    // Roster chips show explicit stage labels ("Hen", "Chick") + 🌾 💧 💖 completion pips (no .habitat-roster-dot)
    assert.ok(chickenHtml.includes('habitat-roster-stage'), 'Roster chips show explicit stage label');
    assert.ok(!chickenHtml.includes('habitat-roster-dot'), 'Ambiguous green stage dot removed from roster chips');
    assert.ok(chickenHtml.includes('🌾') && chickenHtml.includes('💧') && chickenHtml.includes('💖'), 'Roster chips render 3 care pips');

    // 4. Anchored Care Popover & Visual Feed Strip (no <select>, 0-stock filler hidden, 0-stock Milled/Fav hinted, 2-tap Rare confirm)
    hens[0].readyQuality = null; // ready to feed
    farm.barn = { wheat: 2, golden_apple: 1 }; // chicken_feed=0, corn=0, potato=0, golden_apple=1
    ui.selectedAnimalId = hens[0].id;
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const popHtml = els.roomBody.innerHTML;
    assert.ok(!popHtml.includes('<select'), 'Native <select> removed from care popover');
    assert.ok(!popHtml.includes('-25% timer'), 'Raw bond/timer math removed from footer');
    assert.ok(popHtml.includes('data-popover-side='), 'Care popover is anchored beside selected animal');
    assert.ok(popHtml.includes('calc(100% - 316px)'), 'Care popover clamps right edge inside habitat-stage');
    assert.ok(popHtml.includes('★ Fastest · Best Bond'), 'Milled feed pill uses warm tier badge');
    assert.ok(popHtml.includes('data-empty-feed="chicken_feed"') && popHtml.includes('Feed Mill'), '0-stock Milled feed stays visible with Feed Mill hint');
    assert.ok(popHtml.includes('data-empty-feed="corn"'), '0-stock Favorite crop stays visible with hint');
    assert.ok(!popHtml.includes('potato'), '0-stock non-favorite filler crops hidden from feed strip');
    assert.ok(popHtml.includes(`data-feed-pill="chicken|${hens[0].id}|golden_apple"`), 'Owned Rare exotic crop shown in feed strip');
    assert.ok(!popHtml.includes('Tap again to feed'), 'Rare crop not yet in confirm state on 0 taps');

    ui.confirmRareFeedKey = `${hens[0].id}|golden_apple`;
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomBody.innerHTML.includes('Tap again to feed'), 'Armed Rare crop displays 2-tap confirmation prompt');

    // 5. Cow Barn (tool): free Milk Pail Ranch Tool dock toggle + accessible popover Milk button + single 🪣 cue
    farm.animals.cow.unlocked = true;
    farm.animals.cow.count = 1;
    const [cow] = FarmLogic.ensureLivestockList(farm, 'cow', T0);
    cow.name = 'Daisy';
    cow.readyQuality = 'silver';
    ui.activeRoom = FARM_CATALOG.ROOM_SCENES.pen_cow;
    ui.selectedAnimalId = cow.id;
    ui.activeRanchTool = 'milk_pail';
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const cowHtml = els.roomBody.innerHTML;
    assert.ok(!cowHtml.includes('data-ground-drop='), 'Cow Barn does not drop milk on floor');
    assert.ok(cowHtml.includes('data-ranch-tool="milk_pail"') && cowHtml.includes('aria-pressed="true"'), 'Cow Barn docks free Milk Pail Ranch Tool toggle');
    assert.ok(cowHtml.includes('habitat-roster-ready') && cowHtml.includes('🪣'), 'Cow roster chip shows explicit tool ready indicator');
    assert.ok(cowHtml.includes(`data-collect-animal="cow|${cow.id}"`) && cowHtml.includes('Milk Daisy'), 'Cow popover includes accessible Milk button');
    const cowCueMatches = cowHtml.match(/data-animal-cue="/g) || [];
    assert.strictEqual(cowCueMatches.length, 1, 'At most one calm overhead cue on cow');

    // 6. Bee Apiary keeps .room-stage-frame
    farm.animals.bee.unlocked = true;
    farm.animals.bee.count = 1;
    ui.activeRoom = FARM_CATALOG.ROOM_SCENES.pen_bee;
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomBody.innerHTML.includes('room-stage-frame'), 'Bee Apiary keeps .room-stage-frame');
    assert.strictEqual(els.roomView.classList.contains('is-open-habitat'), false);

    // 7. Unified Room Host UI: docked Ranch Chore Shift on Ranger Leo, needsSupply destination chips, high-contrast thinking emote
    const engine = ArcadeFarmNpcEngine.create({
        catalog: FARM_CATALOG,
        npcs: ArcadeDB.FARM_NPCS,
        now: () => new Date('2026-06-15T10:00:00Z'),
        rng: () => 0.2
    });
    const npcUi = ArcadeFarmNpcUI.create({ getPlayerName: () => 'Mia' });
    farm.npcs.metHosts.push('leo');
    farm.barn = {}; // trigger needsSupply on unfed cow once readyQuality cleared
    cow.readyQuality = null;
    cow.fedToday = false;
    const enterRes = engine.enterRoom(farm, 'pen_cow', { playerName: 'Mia' });
    // Force thinking expression check alongside needsSupply + docked Ranch Chore Shift
    enterRes.expr = 'thinking';
    npcUi.renderHostColumn(els.npcHostCol, farm, engine, enterRes, false, {
        roomId: 'pen_cow',
        ranchShift: { active: false, hasBell: false, costCoins: 25, canHire: true }
    });
    const hostHtml = els.npcHostCol.innerHTML;
    assert.ok(hostHtml.includes('data-hire-leo="1"'), 'Ranger Leo card docks Ranch Chore Shift button in unlocked livestock pens');
    assert.ok(hostHtml.includes('data-npc-supply-chips="1"'), 'needsSupply renders contextual destination chips in Room Host card');
    assert.ok(hostHtml.includes('data-go-feed-mill="1"') && hostHtml.includes('data-go-shop="seeds"'), 'Pen needsSupply offers Feed Mill and Farm Shop 1-click chips');
    assert.ok(hostHtml.includes('npc-emote-thinking'), 'Thinking emote carries high-contrast thinking modifier class');

    // syncRoomContext preserves current expression (does not clobber thinking -> happy) while updating shift button
    npcUi.syncRoomContext(els.npcHostCol, farm, engine, {
        roomId: 'pen_cow',
        ranchShift: { active: true, hasBell: false, costCoins: 0, canHire: true }
    });
    assert.ok(els.npcHostCol.innerHTML.includes('npc-emote-thinking'), 'syncRoomContext preserves non-happy host expression');
    assert.ok(els.npcHostCol.innerHTML.includes('Run Leo Shift (0 🪙)'), 'syncRoomContext refreshes docked Ranch Chore Shift button');
});

test('Order Board (#48) Seam 1+2: customerId persistence, deterministic legacy fallback, non-Nia assignment & flavor lines', () => {
    const { ArcadeProfile, ArcadeDB, FarmLogic } = loadFarmEnv({ loadLogic: true, loadNpcs: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const VALID_CUSTOMERS = ['rosa', 'leo', 'gus', 'mei'];

    // 1. db/farm-npcs.js exposes ORDER_CUSTOMER_IDS and 1-line ORDER_FLAVOR_LINES for all 4 non-Nia hosts
    assert.deepStrictEqual(Array.from(ArcadeDB.FARM_NPCS.ORDER_CUSTOMER_IDS), VALID_CUSTOMERS);
    for (const id of VALID_CUSTOMERS) {
        const lines = ArcadeDB.FARM_NPCS.ORDER_FLAVOR_LINES[id];
        assert.ok(Array.isArray(lines) && lines.length >= 2, `Neighbor ${id} has order flavor lines`);
        lines.forEach((txt) => {
            assert.ok(typeof txt === 'string' && txt.trim().length > 0 && txt.length <= 64, `Neighbor ${id} flavor line is concise 1-liner: "${txt}"`);
        });
    }

    // 2. FarmLogic.refreshOrders assigns valid non-Nia customerId and prefers distinct neighbors across slots
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 8; // 4 slots
    let seed = 0;
    const rng = () => {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
    FarmLogic.refreshOrders(farm, T0, '2026-12-21', null, rng);
    assert.strictEqual(farm.orders.slots.length, 4);
    const ids = farm.orders.slots.map((s) => s.customerId);
    ids.forEach((cid) => assert.ok(VALID_CUSTOMERS.includes(cid), `Generated customerId "${cid}" must be a non-Nia neighbor`));
    assert.strictEqual(new Set(ids).size, 4, '4-slot board assigns all 4 distinct neighbors');

    // 3. discardOrder clears customerId on cooling stub
    FarmLogic.discardOrder(farm, 1, T0);
    assert.strictEqual(farm.orders.slots[1].customerId, '', 'Cooling order clears customerId');

    // 4. ArcadeProfile.saveFarmState + getFarmState preserves valid customerId and deterministically backfills legacy orders
    const legacyFarm = FarmLogic.createInitialFarm(T0);
    legacyFarm.orders = {
        slots: [
            { id: 'ord_legacy_alpha', isDailySpecial: true, items: [{ id: 'wheat', qty: 2 }], rewardCoins: 15, rewardXp: 10, refreshReadyAt: 0 },
            { id: 'ord_explicit_mei', customerId: 'mei', isDailySpecial: false, items: [{ id: 'carrot', qty: 1 }], rewardCoins: 12, rewardXp: 8, refreshReadyAt: 0 },
            { id: 'ord_invalid_nia', customerId: 'nia', isDailySpecial: false, items: [{ id: 'wheat', qty: 1 }], rewardCoins: 8, rewardXp: 4, refreshReadyAt: 0 },
            { id: '', isDailySpecial: false, items: [], rewardCoins: 0, rewardXp: 0, refreshReadyAt: T0 + 60000 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };
    const saved1 = ArcadeProfile.saveFarmState(legacyFarm);
    const saved2 = ArcadeProfile.saveFarmState(legacyFarm);
    assert.ok(VALID_CUSTOMERS.includes(saved1.orders.slots[0].customerId), 'Legacy order without customerId gets valid non-Nia fallback');
    assert.strictEqual(saved1.orders.slots[0].customerId, saved2.orders.slots[0].customerId, 'Legacy fallback customerId is deterministic');
    assert.strictEqual(saved1.orders.slots[1].customerId, 'mei', 'Valid customerId mei is preserved');
    assert.ok(VALID_CUSTOMERS.includes(saved1.orders.slots[2].customerId), 'Invalid customerId nia is replaced with non-Nia fallback');
    assert.strictEqual(saved1.orders.slots[3].customerId, '', 'Cooling empty slot keeps empty customerId');
});

test('Order Board (#48) Seam 3: corkboard pinning, 2x2 locked slots, Daily Special pill, neighbor portrait/flavor, readiness & Skip (15m)', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmViews, mockDom } = loadFarmEnv({ loadLogic: true, loadViews: true, loadNpcs: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 1; // 2 active slots + 2 locked slots (Lv 4, Lv 8)
    farm.barn = { wheat: 3, carrot: 0 };
    farm.orders = {
        slots: [
            { id: 'ord_ready_1', customerId: 'rosa', isDailySpecial: true, items: [{ id: 'wheat', qty: 2 }], rewardCoins: 24, rewardXp: 18, refreshReadyAt: 0 },
            { id: 'ord_short_2', customerId: 'gus', isDailySpecial: false, items: [{ id: 'carrot', qty: 2 }], rewardCoins: 16, rewardXp: 10, refreshReadyAt: 0 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };

    const makeEl = mockDom.makeEl;
    const els = {
        farmYardView: makeEl('section'),
        roomView: makeEl('section'),
        roomBg: makeEl('div'),
        roomTitle: makeEl('h1'),
        roomSubtitle: makeEl('span'),
        roomHeaderExtra: makeEl('div'),
        roomBody: makeEl('div')
    };
    els.roomView.contains = () => false;

    const ctx = {
        farm,
        currentStars: 10,
        ui: { activeRoom: FARM_CATALOG.ROOM_SCENES.order_board },
        els,
        CAT: FARM_CATALOG,
        LOGIC: FarmLogic,
        hasOpenModal: () => false
    };

    // 1. Lv 1: no .room-stage-orders wrapper, Daily Special Active pill, 2 active + 2 locked slots
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const body1 = els.roomBody.innerHTML;
    assert.ok(!body1.includes('room-stage-orders') && !body1.includes('room-stage-frame'), 'Order Board pins directly to corkboard without dark-brown stage frame');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('Daily Special: Active'), 'Header plaque shows Daily Special: Active');
    assert.ok(body1.includes('Sunny Rosa') && body1.includes('npc-rosa-happy.png'), 'Card 1 renders Sunny Rosa name and mini portrait');
    assert.ok(body1.includes('Miller Gus') && body1.includes('npc-gus-happy.png'), 'Card 2 renders Miller Gus name and mini portrait');
    assert.ok(!body1.includes('Order #1') && !body1.includes('Order #2'), 'Legacy Order #N labels are replaced by neighbor identity');
    assert.ok(body1.includes('order-flavor-line'), 'Order cards include 1-line neighbor flavor request');
    assert.ok(body1.includes('3/2 ✓') && body1.includes('is-met'), 'Met item chip shows checkmark and green met class');
    assert.ok(body1.includes('0/2') && body1.includes('is-short'), 'Short item chip shows amber/red short class');
    assert.ok(body1.includes('Deliver Order') && body1.includes('Need Items'), 'Ready card shows Deliver Order; unfulfillable card shows Need Items');
    assert.ok(body1.includes('Skip (15m)'), 'Discard button labeled Skip (15m)');
    assert.ok(body1.includes('Unlocks Lv 4') && body1.includes('Unlocks Lv 8'), 'Lv 1 board shows Unlocks Lv 4 and Unlocks Lv 8 placeholders');

    // 2. Lv 5 + Daily Special Done + cooling slot: 3 active/cooling slots + 1 locked (Unlocks Lv 8)
    farm.level = 5;
    farm.orders.dailySpecialDone = true;
    farm.orders.slots.push({ id: '', customerId: '', isDailySpecial: false, items: [], rewardCoins: 0, rewardXp: 0, refreshReadyAt: T0 + 10 * 60 * 1000 });
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const body2 = els.roomBody.innerHTML;
    assert.ok(els.roomHeaderExtra.innerHTML.includes('Daily Special: Done ✓'), 'Header plaque shows Daily Special: Done ✓ when completed');
    assert.ok(!body2.includes('Unlocks Lv 4') && body2.includes('Unlocks Lv 8'), 'Lv 5 hides Lv 4 lock and keeps Lv 8 lock');
    assert.ok(body2.includes('New Order Arriving') && body2.includes('10m 00s'), 'Cooling slot displays remaining arrival timer');

    // 3. Lv 8: 4 active slots, 0 locked placeholders
    farm.level = 8;
    farm.orders.slots.push({ id: 'ord_four', customerId: 'mei', isDailySpecial: false, items: [{ id: 'wheat', qty: 1 }], rewardCoins: 10, rewardXp: 6, refreshReadyAt: 0 });
    ArcadeFarmViews.renderRoomView(ctx, T0);
    const body3 = els.roomBody.innerHTML;
    assert.ok(!body3.includes('Unlocks Lv 4') && !body3.includes('Unlocks Lv 8'), 'Lv 8 shows all 4 active slots with no locked placeholders');
    assert.ok(body3.includes('Chef Mei') && body3.includes('npc-mei-happy.png'), 'Slot 4 renders Chef Mei');
});

test('Order Board (#49) Seam 1: normalizeFarm deduplicates legacy order customerIds across slots', () => {
    const { ArcadeProfile, FarmLogic } = loadFarmEnv({ loadLogic: true, loadNpcs: true });
    const T0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    const VALID_CUSTOMERS = ['rosa', 'leo', 'gus', 'mei'];

    // 4 legacy orders whose IDs all collide mod 4 ('a'=97, 'e'=101, 'i'=105, 'm'=109)
    const farm1 = FarmLogic.createInitialFarm(T0);
    farm1.level = 8;
    farm1.orders = {
        slots: [
            { id: 'ord_a', isDailySpecial: true, items: [{ id: 'wheat', qty: 1 }], rewardCoins: 12, rewardXp: 8, refreshReadyAt: 0 },
            { id: 'ord_e', isDailySpecial: false, items: [{ id: 'carrot', qty: 1 }], rewardCoins: 10, rewardXp: 6, refreshReadyAt: 0 },
            { id: 'ord_i', isDailySpecial: false, items: [{ id: 'wheat', qty: 2 }], rewardCoins: 14, rewardXp: 8, refreshReadyAt: 0 },
            { id: 'ord_m', isDailySpecial: false, items: [{ id: 'carrot', qty: 2 }], rewardCoins: 16, rewardXp: 10, refreshReadyAt: 0 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };
    const norm1 = ArcadeProfile.saveFarmState(farm1);
    const norm2 = ArcadeProfile.saveFarmState(farm1);
    const ids = norm1.orders.slots.map((s) => s.customerId);
    ids.forEach((cid) => assert.ok(VALID_CUSTOMERS.includes(cid), `Fallback customerId "${cid}" must be a valid non-Nia neighbor`));
    assert.strictEqual(new Set(ids).size, 4, `All 4 colliding legacy orders must resolve to distinct neighbors (got ${ids.join(', ')})`);
    assert.deepStrictEqual(ids, norm2.orders.slots.map((s) => s.customerId), 'Deduplicated legacy customerIds must remain deterministic');

    // Legacy slot colliding with an explicit valid customerId in a later slot must yield to the explicit neighbor
    const collidingTarget = ArcadeProfile.resolveOrderCustomerId('', 'ord_a', 0);
    const farm2 = FarmLogic.createInitialFarm(T0);
    farm2.level = 4;
    farm2.orders = {
        slots: [
            { id: 'ord_a', isDailySpecial: false, items: [{ id: 'wheat', qty: 1 }], rewardCoins: 10, rewardXp: 6, refreshReadyAt: 0 },
            { id: 'ord_explicit', customerId: collidingTarget, isDailySpecial: false, items: [{ id: 'carrot', qty: 1 }], rewardCoins: 10, rewardXp: 6, refreshReadyAt: 0 }
        ],
        dailySpecialDate: '2026-12-21',
        dailySpecialDone: false
    };
    const normMixed = ArcadeProfile.saveFarmState(farm2);
    assert.strictEqual(normMixed.orders.slots[1].customerId, collidingTarget, 'Explicit valid customerId is preserved');
    assert.notStrictEqual(normMixed.orders.slots[0].customerId, collidingTarget, 'Legacy fallback avoids neighbor already explicitly assigned in another slot');
});

test('Order Board (#49) Seam 2: Daily Special header pill aligns with on-board state after midnight rollover', () => {
    const { FARM_CATALOG, FarmLogic, ArcadeFarmViews, mockDom } = loadFarmEnv({ loadLogic: true, loadViews: true, loadNpcs: true });
    const T0 = Date.UTC(2026, 11, 22, 0, 5, 0);
    const farm = FarmLogic.createInitialFarm(T0);
    farm.level = 1; // 2 unlocked slots
    farm.orders = {
        slots: [
            { id: 'ord_prev_1', customerId: 'rosa', isDailySpecial: false, items: [{ id: 'wheat', qty: 2 }], rewardCoins: 14, rewardXp: 8, refreshReadyAt: 0 },
            { id: 'ord_prev_2', customerId: 'leo', isDailySpecial: false, items: [{ id: 'carrot', qty: 2 }], rewardCoins: 16, rewardXp: 10, refreshReadyAt: 0 }
        ],
        dailySpecialDate: '2026-12-22',
        dailySpecialDone: false
    };

    const makeEl = mockDom.makeEl;
    const els = {
        farmYardView: makeEl('section'),
        roomView: makeEl('section'),
        roomBg: makeEl('div'),
        roomTitle: makeEl('h1'),
        roomSubtitle: makeEl('span'),
        roomHeaderExtra: makeEl('div'),
        roomBody: makeEl('div')
    };
    els.roomView.contains = () => false;

    const ctx = {
        farm,
        currentStars: 10,
        ui: { activeRoom: FARM_CATALOG.ROOM_SCENES.order_board },
        els,
        CAT: FARM_CATALOG,
        LOGIC: FarmLogic,
        hasOpenModal: () => false
    };

    // 1. Midnight rollover: dailySpecialDone=false, all active slots regular -> "Next Order"
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomHeaderExtra.innerHTML.includes('★ Daily Special: Next Order'), 'Header pill shows Next Order when no pinned Daily Special is on board');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('data-daily-special-status="next"'), 'Header pill sets data-daily-special-status="next"');
    assert.ok(!els.roomHeaderExtra.innerHTML.includes('Daily Special: Active'), 'Header pill must not claim Active when no Daily Special is pinned');

    // 2. Cooling empty slot with stale isDailySpecial=true still shows "Next Order"
    farm.orders.slots[1] = { id: '', customerId: '', isDailySpecial: true, items: [], rewardCoins: 0, rewardXp: 0, refreshReadyAt: T0 + 60000 };
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomHeaderExtra.innerHTML.includes('★ Daily Special: Next Order'), 'Cooling empty slot does not count as pinned Daily Special');

    // 3. Pinned Daily Special active on board -> "Active"
    farm.orders.slots[1] = { id: 'ord_special_today', customerId: 'gus', isDailySpecial: true, items: [{ id: 'wheat', qty: 3 }], rewardCoins: 30, rewardXp: 20, refreshReadyAt: 0 };
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomHeaderExtra.innerHTML.includes('★ Daily Special: Active'), 'Header pill shows Active when Daily Special is pinned');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('data-daily-special-status="active"'), 'Header pill sets data-daily-special-status="active"');

    // 4. Daily Special completed -> "Done ✓"
    farm.orders.dailySpecialDone = true;
    ArcadeFarmViews.renderRoomView(ctx, T0);
    assert.ok(els.roomHeaderExtra.innerHTML.includes('★ Daily Special: Done ✓'), 'Header pill shows Done ✓ when completed');
    assert.ok(els.roomHeaderExtra.innerHTML.includes('data-daily-special-status="done"'), 'Header pill sets data-daily-special-status="done"');
});

test('Top HUD & Keeper Nia chrome polish (#47): deduplicated Farm Yard chip & neutral emote hidden', () => {
    const { ArcadeProfile, ArcadeDB, ArcadeFarmNpcEngine, ArcadeFarmNpcUI } = loadFarmEnv({ loadLogic: true, loadNpcs: true });
    const farm = ArcadeProfile.loadProfile().farm;
    const engine = ArcadeFarmNpcEngine.create({
        catalog: ArcadeDB.FARM_CATALOG,
        npcs: ArcadeDB.FARM_NPCS,
        now: () => new Date('2026-06-15T10:00:00Z'),
        rng: () => 0.2
    });
    const npcUi = ArcadeFarmNpcUI.create({ getPlayerName: () => 'Mia' });
    const hostCol = { innerHTML: '', querySelector: () => null };

    // 1. Keeper Nia needsSupply in order_board and storage_barn omits redundant Farm Yard chip, keeps Farm Shop chip
    farm.npcs.metHosts.push('nia');
    const niaHost = engine.getHost('nia');
    for (const roomId of ['order_board', 'storage_barn']) {
        npcUi.renderHostColumn(hostCol, farm, engine, {
            hostId: 'nia',
            host: niaHost,
            expr: 'neutral',
            text: 'Need supplies!',
            locked: false,
            roomState: 'needsSupply'
        }, false, { roomId });
        assert.ok(hostCol.innerHTML.includes('data-go-shop="seeds"'), `${roomId} needsSupply keeps Farm Shop chip`);
        assert.ok(!hostCol.innerHTML.includes('data-npc-go-yard'), `${roomId} needsSupply omits redundant Farm Yard chip`);
    }

    // 2. Neutral expression hides #npc-emote-badge and skips is-pop
    assert.ok(/id="npc-emote-badge"[^>]*class="[^"]*\bhidden\b[^"]*"/.test(hostCol.innerHTML), 'neutral expression hides #npc-emote-badge');
    assert.ok(!/id="npc-emote-badge"[^>]*is-pop/.test(hostCol.innerHTML), 'neutral expression does not pop #npc-emote-badge');

    // 3. Active expressions (happy, excited, thinking) display and pop #npc-emote-badge
    for (const expr of ['happy', 'excited', 'thinking']) {
        npcUi.renderHostColumn(hostCol, farm, engine, {
            hostId: 'nia',
            host: niaHost,
            expr,
            text: 'Active reaction!',
            locked: false,
            roomState: 'idle'
        }, false, { roomId: 'order_board' });
        assert.ok(!/id="npc-emote-badge"[^>]*class="[^"]*\bhidden\b[^"]*"/.test(hostCol.innerHTML), `${expr} expression shows #npc-emote-badge`);
        assert.ok(hostCol.innerHTML.includes(`npc-emote-${expr}`) && hostCol.innerHTML.includes('is-pop'), `${expr} expression pops #npc-emote-badge`);
    }
});

(async () => {
    let passed = 0;
    for (const t of tests) {
        await t.fn();
        passed++;
        console.log(`PASS: ${t.name}`);
    }
    console.log(`\ntest-farm OK: ${passed} tests passed.`);
})().catch((err) => {
    console.error(err);
    process.exit(1);
});
