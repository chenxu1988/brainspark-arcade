'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');

function makeFixedDate(iso) {
    const fixedMs = new Date(iso).getTime();
    const RealDate = Date;
    function FakeDate(...args) {
        if (!(this instanceof FakeDate)) return new RealDate(fixedMs).toString();
        if (args.length === 0) return new RealDate(fixedMs);
        return new RealDate(...args);
    }
    FakeDate.prototype = RealDate.prototype;
    FakeDate.now = () => fixedMs;
    FakeDate.parse = RealDate.parse;
    FakeDate.UTC = RealDate.UTC;
    return FakeDate;
}

function loadEnv(files, nowIso) {
    const storage = new Map();
    const localStorage = {
        getItem: (k) => (storage.has(k) ? storage.get(k) : null),
        setItem: (k, v) => storage.set(k, String(v)),
        removeItem: (k) => storage.delete(k),
        clear: () => storage.clear()
    };
    const sandbox = {
        console,
        Date: nowIso ? makeFixedDate(nowIso) : Date,
        Math,
        JSON,
        Object,
        Array,
        Set,
        Map,
        String,
        Number,
        Boolean,
        RegExp,
        Error,
        TypeError,
        localStorage
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    for (const rel of files) {
        const full = path.join(rootDir, rel);
        vm.runInContext(fs.readFileSync(full, 'utf8'), sandbox, { filename: rel });
    }
    return sandbox;
}

let passed = 0;
function test(name, fn) {
    try {
        fn();
        passed++;
    } catch (err) {
        console.error(`FAIL: ${name}\n  ${err.message}`);
        process.exitCode = 1;
    }
}

// =========================================================================
// Seam 2: ArcadeProfile (v2 migration, pendingHighlights, sync, HUD summary)
// =========================================================================

test('Seam 2: fresh farm uses schemaVersion 2 with bounded npcs defaults', () => {
    const env = loadEnv(['shared/profile.js']);
    const profile = env.ArcadeProfile.loadProfile();
    assert.strictEqual(profile.farm.schemaVersion, 2);
    assert.ok(profile.farm.npcs, 'farm.npcs should exist');
    assert.strictEqual(profile.farm.npcs.baselineSeeded, true);
    assert.deepStrictEqual(Object.keys(profile.farm.npcs.friendship).sort(), ['gus', 'leo', 'mei', 'nia', 'rosa']);
    assert.strictEqual(profile.farm.npcs.mailbox.friendLetter, null);
    assert.strictEqual(profile.farm.npcs.mailbox.holidayCard, null);
});

test('Seam 2: v1->v2 lazy migration seeds existing badges & streak milestones into seenEvents', () => {
    const env = loadEnv(['shared/profile.js']);
    const legacy = env.ArcadeProfile.loadProfile();
    legacy.badges = ['sharp_shooter', 'boss_slayer'];
    legacy.streak = { count: 7, best: 7, lastDate: '2026-12-20', milestonesAwarded: [3, 7] };
    legacy.farm.schemaVersion = 1;
    delete legacy.farm.npcs;
    env.ArcadeProfile.saveProfile(legacy);

    const upgraded = env.ArcadeProfile.loadProfile();
    assert.strictEqual(upgraded.farm.schemaVersion, 2);
    assert.strictEqual(upgraded.farm.npcs.baselineSeeded, true);
    assert.ok(upgraded.farm.npcs.seenEvents.includes('badge:sharp_shooter'));
    assert.ok(upgraded.farm.npcs.seenEvents.includes('badge:boss_slayer'));
    assert.ok(upgraded.farm.npcs.seenEvents.includes('streak:7'));
});

test('Seam 2: recordSession stamps prioritized pendingHighlights (cap 3, 48h TTL)', () => {
    const t0Iso = '2026-12-22T10:00:00Z';
    const env = loadEnv(['shared/profile.js'], t0Iso);
    const t0 = new Date(t0Iso);
    // Seed an expired highlight (>48h old)
    const p = env.ArcadeProfile.loadProfile();
    p.farm.npcs.pendingHighlights = [
        { id: 'perfect:old_game:2026-12-19', type: 'perfect_run', label: 'Old Game', gameId: 'old_game', createdAt: '2026-12-19T08:00:00Z' }
    ];
    env.ArcadeProfile.saveProfile(p);

    // Record a perfect run with badge + mastery
    env.ArcadeProfile.recordSession({
        gameId: 'math-tanks',
        grade: 4,
        accuracy: 100,
        score: 500,
        completed: true,
        attempts: 10,
        badgeId: 'math_ace',
        now: t0
    });

    const after = env.ArcadeProfile.loadProfile();
    const hl = after.farm.npcs.pendingHighlights;
    assert.ok(hl.length >= 2 && hl.length <= 3, `Expected 2-3 highlights, got ${hl.length}`);
    assert.ok(!hl.some((h) => h.id === 'perfect:old_game:2026-12-19'), 'Expired >48h highlight must be pruned');
    // Badge (priority 3) must rank ahead of mastery (2) and perfect_run (1)
    assert.strictEqual(hl[0].type, 'badge');
});

test('Seam 2: getFarmHudSummary exposes unreadMailCount (0-2)', () => {
    const env = loadEnv(['shared/profile.js']);
    assert.strictEqual(typeof env.ArcadeProfile.getFarmHudSummary, 'function');
    const p = env.ArcadeProfile.loadProfile();
    assert.strictEqual(env.ArcadeProfile.getFarmHudSummary(Date.now(), p).unreadMailCount, 0);

    p.farm.npcs.mailbox.friendLetter = { id: 'let1', hostId: 'rosa', templateId: 'rosa_let_1', createdDate: '2026-12-22', gift: { type: 'seeds', amount: 2 } };
    assert.strictEqual(env.ArcadeProfile.getFarmHudSummary(Date.now(), p).unreadMailCount, 1);

    p.farm.npcs.mailbox.holidayCard = { year: 2026, holidayId: 'christmas', createdDate: '2026-12-22', gift: { coins: 30, fertilizer: 1 } };
    assert.strictEqual(env.ArcadeProfile.getFarmHudSummary(Date.now(), p).unreadMailCount, 2);
});

test('Seam 2: mergeProfiles merges farm.npcs monotonically (unions, max floorHeart, holidayClaimed drops card)', () => {
    const mergeNowIso = '2026-12-22T12:00:00Z';
    const env = loadEnv(['shared/profile.js'], mergeNowIso);
    const local = env.ArcadeProfile.loadProfile();
    local.updatedAt = '2026-12-22T10:00:00Z';
    local.farm.updatedAt = '2026-12-22T10:00:00Z';
    local.farm.npcs.metHosts = ['rosa'];
    local.farm.npcs.friendship.rosa.points = 120;
    local.farm.npcs.friendship.rosa.floorHeart = 2;
    local.farm.npcs.friendship.rosa.claimedHearts = [1, 2];
    local.farm.npcs.mailbox.holidayCard = { year: 2026, holidayId: 'christmas', createdDate: '2026-12-22', gift: { coins: 30, fertilizer: 1 } };

    const remote = JSON.parse(JSON.stringify(local));
    remote.updatedAt = '2026-12-22T12:00:00Z';
    remote.farm.updatedAt = '2026-12-22T12:00:00Z';
    remote.farm.npcs.metHosts = ['leo'];
    remote.farm.npcs.friendship.rosa.points = 80; // lower than local floorHeart 2 (100)
    remote.farm.npcs.friendship.rosa.floorHeart = 1;
    remote.farm.npcs.holidayClaimed = ['2026:christmas'];
    remote.farm.npcs.mailbox.holidayCard = null;

    const merged = env.ArcadeProfile.mergeProfiles(local, remote, new Date(mergeNowIso));
    assert.deepStrictEqual(merged.farm.npcs.metHosts.slice().sort(), ['leo', 'rosa']);
    assert.strictEqual(merged.farm.npcs.friendship.rosa.floorHeart, 2);
    assert.strictEqual(merged.farm.npcs.friendship.rosa.points, 120);
    assert.ok(merged.farm.npcs.holidayClaimed.includes('2026:christmas'));
    assert.strictEqual(merged.farm.npcs.mailbox.holidayCard, null, 'Claimed holiday card must be dropped on merge');
});

// =========================================================================
// Seam 1: ArcadeFarmNpcEngine (pure { now, rng } injected engine)
// =========================================================================

function loadEngine(nowIso, rngVal) {
    const startIso = nowIso || '2026-06-15T10:00:00Z';
    const env = loadEnv(['shared/profile.js', 'db/farm-catalog.js', 'db/farm-npcs.js', 'games/arcade-farm/npc-engine.js'], startIso);
    let currentNow = new Date(startIso);
    let nextRng = typeof rngVal === 'number' ? rngVal : 0.1;
    const engine = env.ArcadeFarmNpcEngine.create({
        catalog: env.ArcadeDB.FARM_CATALOG,
        npcs: env.ArcadeDB.FARM_NPCS,
        now: () => currentNow,
        rng: () => nextRng
    });
    const profile = env.ArcadeProfile.loadProfile();
    return {
        env,
        engine,
        profile,
        setNow: (iso) => { currentNow = new Date(iso); },
        setRng: (v) => { nextRng = v; }
    };
}

test('Seam 1: 7-tier priority ladder (locked -> firstMeeting -> learning -> absence -> holiday -> roomState -> timeOfDay)', () => {
    const { engine, profile, setNow } = loadEngine('2026-12-25T10:00:00Z');
    const farm = profile.farm;

    // Tier 1: Locked room preview (pen_cow is locked at Lv1)
    const rLocked = engine.enterRoom(farm, 'pen_cow', { playerName: 'Mia' });
    assert.strictEqual(rLocked.hostId, 'leo');
    assert.strictEqual(rLocked.tier, 'locked_preview');
    assert.strictEqual(rLocked.locked, true);
    assert.ok(!farm.npcs.metHosts.includes('leo'), 'Locked preview must not mark host met or grant friendship');

    // Tier 2: First-ever meeting in unlocked room (farm_shop is always unlocked)
    const rFirst = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(rFirst.hostId, 'rosa');
    assert.strictEqual(rFirst.tier, 'first_meeting');
    assert.ok(farm.npcs.metHosts.includes('rosa'));
    assert.strictEqual(farm.npcs.friendship.rosa.points, 5, 'First unlocked visit grants +5 daily visit pts');

    // Tier 3: Fresh learning celebration
    farm.npcs.pendingHighlights = [
        { id: 'daily_chest:2026-12-25', type: 'daily_chest', label: 'Daily Chest', gameId: 'math-tanks', createdAt: '2026-12-25T09:00:00Z' }
    ];
    const rLearn = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(rLearn.tier, 'learning_celebration');
    assert.strictEqual(farm.npcs.pendingHighlights.length, 0);
    assert.ok(farm.npcs.seenEvents.includes('daily_chest:2026-12-25'));

    // Tier 4: Absence welcome-back (4 days away)
    farm.npcs.lastVisitAt = '2026-12-21T10:00:00Z';
    engine.onFarmEnter(farm);
    const rAbs = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(rAbs.tier, 'absence');
    assert.ok(rAbs.text.includes('4'), `Expected absence days in text: ${rAbs.text}`);

    // Tier 5: Seasonal Holiday greeting (Dec 25 = christmas window, once per host)
    const rHol = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(rHol.tier, 'holiday');
    assert.ok(farm.npcs.holidayGreeted['2026:christmas'].includes('rosa'));

    // Tier 6: Room-state cue (needsSupply when seeds empty)
    farm.seeds = {};
    const rState = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(rState.tier, 'room_state');

    // Tier 7: Time-of-day fallback (morning -> night)
    farm.seeds = { wheat: 6 };
    setNow('2026-12-25T22:30:00Z');
    const rTod = engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia', roomState: 'none' });
    assert.strictEqual(rTod.tier, 'time_of_day');
});

test('Seam 1: 7-token safe fallbacks, 3-line no-repeat, and 1.5s action throttle', () => {
    const { engine, profile, setNow } = loadEngine('2026-06-15T10:00:00Z');
    const farm = profile.farm;
    farm.npcs.metHosts.push('rosa');

    // Safe fallback interpolation when values omitted
    const interp = engine.interpolate('Hi {player}, try {item} in {room} for {game} ({badge}, {days}, {craving})!', {});
    assert.ok(!interp.includes('{'), `Unreplaced token found: ${interp}`);
    assert.ok(interp.includes('friend') && interp.includes('that treat'));

    // 1.5s action throttle
    const a1 = engine.onRoomAction(farm, 'farm_shop', 'buy', { itemName: 'Wheat' });
    assert.ok(a1 && a1.text.includes('Wheat'));
    setNow('2026-06-15T10:00:00.500Z'); // +500ms (< 1500ms)
    const a2 = engine.onRoomAction(farm, 'farm_shop', 'buy', { itemName: 'Carrot' });
    assert.strictEqual(a2.throttled, true);
    setNow('2026-06-15T10:00:02.000Z'); // +2000ms (> 1500ms)
    const a3 = engine.onRoomAction(farm, 'farm_shop', 'buy', { itemName: 'Carrot' });
    assert.strictEqual(Boolean(a3.throttled), false);

    // 3-line no-repeat on chat
    const ids = [];
    for (let i = 0; i < 4; i++) {
        const c = engine.chatWithHost(farm, 'rosa', { playerName: 'Sam' });
        ids.push(c.id);
    }
    assert.notStrictEqual(ids[0], ids[1]);
});

test('Seam 1: Fibonacci hearts, permanent Heart Floor, 3-day grace drift, gift tiers, fatigue & Weekly Craving', () => {
    const { engine, profile, setNow } = loadEngine('2026-06-15T10:00:00Z');
    const farm = profile.farm;
    farm.level = 10;
    farm.barn = { sunflower: 5, carrot: 5, potato: 5, strawberry: 5 };

    // Daily domain action (+3 once/day)
    const d1 = engine.recordDomainAction(farm, 'rosa');
    assert.strictEqual(d1.pointsAdded, 3);
    const d2 = engine.recordDomainAction(farm, 'rosa');
    assert.strictEqual(d2.pointsAdded, 0);

    // Favorite gift (+20)
    const g1 = engine.giveGift(farm, 'rosa', 'sunflower');
    assert.strictEqual(g1.ok, true);
    assert.strictEqual(g1.tier, 'favorite');
    assert.strictEqual(g1.pointsDelta, 20);
    assert.strictEqual(farm.barn.sunflower, 4);

    // Second gift same day blocked
    const gSameDay = engine.giveGift(farm, 'rosa', 'carrot');
    assert.strictEqual(gSameDay.ok, false);

    // Next day repeat same item -> halved (+10)
    setNow('2026-06-16T10:00:00Z');
    const g2 = engine.giveGift(farm, 'rosa', 'sunflower');
    assert.strictEqual(g2.pointsDelta, 10);
    assert.strictEqual(g2.fatigued, true);

    // Day 3 repeat same item -> 0 pts
    setNow('2026-06-17T10:00:00Z');
    const g3 = engine.giveGift(farm, 'rosa', 'sunflower');
    assert.strictEqual(g3.pointsDelta, 0);
    assert.strictEqual(g3.fatigued, true);

    // Push past Heart 1 (40 pts) -> claims Heart 1 reward (+1 fertilizer, 0 stars)
    setNow('2026-06-18T10:00:00Z');
    const fertBefore = farm.fertilizer;
    const g4 = engine.giveGift(farm, 'rosa', 'strawberry'); // favorite +20 -> total 53 -> Heart 1!
    assert.strictEqual(g4.heartUp, 1);
    assert.strictEqual(farm.npcs.friendship.rosa.floorHeart, 1);
    assert.strictEqual(farm.fertilizer, fertBefore + 1);

    // Not My Thing (-5) and 6-day absence drift (-12) must NEVER drop below Heart Floor 1 (40 pts)
    setNow('2026-06-24T10:00:00Z'); // 6 days later -> 3 days past grace -> -12 pts
    engine.onFarmEnter(farm);
    assert.ok(farm.npcs.friendship.rosa.points >= 40, 'Drift must clamp at Heart Floor 1 (40)');
    const gNmt = engine.giveGift(farm, 'rosa', 'potato');
    assert.strictEqual(gNmt.tier, 'not_my_thing');
    assert.ok(farm.npcs.friendship.rosa.points >= 40, 'Not My Thing must clamp at Heart Floor 1 (40)');

    // Deterministic Weekly Craving (+30, ignores fatigue, level-safe)
    const cravingId = engine.getWeeklyCraving(farm, 'rosa');
    assert.ok(cravingId && !['potato', 'egg'].includes(cravingId));
    farm.barn[cravingId] = 2;
    setNow('2026-06-25T10:00:00Z');
    const gCrave = engine.giveGift(farm, 'rosa', cravingId);
    assert.strictEqual(gCrave.tier, 'craving');
    assert.strictEqual(gCrave.pointsDelta, 30);
});

test('Seam 1: 2-slot Farm Mailbox (Friend Letters + 6 Holidays) and exit goodbye gating', () => {
    const { engine, profile, setNow, setRng } = loadEngine('2026-04-22T10:00:00Z', 0.05); // Earth Day
    const farm = profile.farm;
    farm.npcs.friendship.rosa.floorHeart = 2;
    farm.npcs.friendship.rosa.points = 110;

    engine.onFarmEnter(farm);
    assert.ok(farm.npcs.mailbox.friendLetter, 'Heart 2+ host should send Friend Letter on rng=0.05');
    assert.ok(farm.npcs.mailbox.holidayCard, 'Earth Day should deliver holiday postcard');
    assert.strictEqual(farm.npcs.mailbox.holidayCard.holidayId, 'earth_day');

    const coinsBefore = farm.coins;
    const fertBefore = farm.fertilizer;
    const claimHol = engine.claimHolidayCard(farm);
    assert.strictEqual(claimHol.ok, true);
    assert.strictEqual(farm.coins, coinsBefore + 30);
    assert.strictEqual(farm.fertilizer, fertBefore + 1);
    assert.ok(farm.npcs.holidayClaimed.includes('2026:earth_day'));
    assert.strictEqual(farm.npcs.mailbox.holidayCard, null);

    // Re-entering on same holiday must NOT regenerate claimed holiday card
    engine.onFarmEnter(farm);
    assert.strictEqual(farm.npcs.mailbox.holidayCard, null);

    // Claim Friend Letter
    const claimLet = engine.claimFriendLetter(farm);
    assert.strictEqual(claimLet.ok, true);
    assert.strictEqual(farm.npcs.mailbox.friendLetter, null);

    // Exit goodbye gating: locked room -> null; <3s & 0 actions -> null; >=3s or >=1 action -> <=55 char line
    assert.strictEqual(engine.getExitGoodbye(farm, 'pen_cow', { durationMs: 5000, actionCount: 2 }), null);
    assert.strictEqual(engine.getExitGoodbye(farm, 'farm_shop', { durationMs: 1000, actionCount: 0 }), null);
    const bye = engine.getExitGoodbye(farm, 'farm_shop', { durationMs: 3500, actionCount: 0, playerName: 'Mia' });
    assert.ok(bye && bye.text.length <= 55);
});

test('Regression: absence drift does not block return-day +5 visit, non-consecutive gift resets fatigue, per-slot mailbox merge', () => {
    const { env, engine, profile, setNow } = loadEngine('2026-06-10T10:00:00Z');
    const farm = profile.farm;
    farm.barn = { sunflower: 5 };
    farm.npcs.metHosts.push('rosa');
    farm.npcs.friendship.rosa.points = 60;
    farm.npcs.friendship.rosa.floorHeart = 1;
    farm.npcs.friendship.rosa.lastVisitDate = '2026-06-10';
    farm.npcs.lastVisitAt = '2026-06-10T10:00:00Z';

    // 5 days later -> 2 drift days (-8 -> 52 pts), and visiting Rosa still awards +5 -> 57 pts!
    setNow('2026-06-15T10:00:00Z');
    engine.onFarmEnter(farm);
    assert.strictEqual(farm.npcs.friendship.rosa.points, 52);
    engine.enterRoom(farm, 'farm_shop', { playerName: 'Mia' });
    assert.strictEqual(farm.npcs.friendship.rosa.points, 57, 'Return-day visit must still grant +5 pts after drift');

    // Non-consecutive gift (skip 1 day) must NOT trigger repeat fatigue
    const g1 = engine.giveGift(farm, 'rosa', 'sunflower');
    assert.strictEqual(g1.pointsDelta, 20);
    setNow('2026-06-17T10:00:00Z'); // 2 days later (non-consecutive)
    const g2 = engine.giveGift(farm, 'rosa', 'sunflower');
    assert.strictEqual(g2.fatigued, false);
    assert.strictEqual(g2.pointsDelta, 20);

    // Per-slot mailbox cloud merge preserves local friendLetter + remote holidayCard independently
    const local = env.ArcadeProfile.loadProfile();
    local.updatedAt = '2026-12-22T10:00:00Z';
    local.farm.updatedAt = '2026-12-22T10:00:00Z';
    local.farm.npcs.mailbox.friendLetter = { id: 'l1', hostId: 'rosa', templateId: 'rosa_let_1', createdDate: '2026-12-22', gift: { type: 'seeds', amount: 2 } };
    local.farm.npcs.mailbox.holidayCard = null;

    const remote = env.ArcadeProfile.loadProfile();
    remote.updatedAt = '2026-12-22T12:00:00Z';
    remote.farm.updatedAt = '2026-12-22T12:00:00Z';
    remote.farm.npcs.mailbox.friendLetter = null;
    remote.farm.npcs.mailbox.holidayCard = { year: 2026, holidayId: 'christmas', createdDate: '2026-12-22', gift: { coins: 30, fertilizer: 1 } };

    const merged = env.ArcadeProfile.mergeProfiles(local, remote, new Date('2026-12-22T12:00:00Z'));
    assert.ok(merged.farm.npcs.mailbox.friendLetter, 'Per-slot merge must keep local friendLetter');
    assert.ok(merged.farm.npcs.mailbox.holidayCard, 'Per-slot merge must keep remote holidayCard');
});

test('Seam 2 (#34 / ADR 0016): pen_* livestock ready/open-choice feed detection, roomState exposure & self-name guard', () => {
    const { env, engine, profile } = loadEngine('2026-06-15T10:00:00Z');
    const farm = profile.farm;
    const leoDlg = env.ArcadeDB.FARM_NPCS.DIALOGUE.leo;
    const readyIds = new Set(leoDlg.roomState.ready.map((l) => l.id));
    const supplyIds = new Set(leoDlg.roomState.needsSupply.map((l) => l.id));

    farm.npcs.metHosts.push('leo', 'rosa');
    farm.animals.chicken.unlocked = true;
    farm.animals.cow.unlocked = true;
    farm.animals.bee.unlocked = true;

    // 1. Empty unlocked livestock pen (0 animals) must stay 'idle', not false 'needsSupply'
    farm.animals.chicken.count = 0;
    farm.animals.chicken.list = [];
    farm.barn = {};
    const rEmpty = engine.enterRoom(farm, 'pen_chicken', { playerName: 'Mia' });
    assert.strictEqual(rEmpty.roomState, 'idle', '0-animal unlocked pen should be idle, not needsSupply');
    assert.ok(!supplyIds.has(rEmpty.id));

    // 2. Ready livestock item (readyQuality) takes precedence even when barn has 0 feed
    farm.animals.chicken.count = 1;
    farm.animals.chicken.list = [{
        id: 'chicken_1', name: 'Clucky', stage: 'adult', growthDays: 2, bond: 80,
        careDate: '2026-06-15', fedToday: false, wateredToday: false, pettedToday: false,
        startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyQuality: 'gold'
    }];
    const rReady = engine.enterRoom(farm, 'pen_chicken', { playerName: 'Mia' });
    assert.strictEqual(rReady.tier, 'room_state');
    assert.strictEqual(rReady.roomState, 'ready');
    assert.ok(readyIds.has(rReady.id), 'Must speak ready line when pen.list has readyQuality');

    // 3. Open-choice crop or forage in Storage Barn suppresses false needsSupply on livestock pens
    farm.animals.cow.count = 1;
    farm.animals.cow.list = [{
        id: 'cow_1', name: 'Daisy', stage: 'adult', growthDays: 4, bond: 20,
        careDate: '2026-06-15', fedToday: false, wateredToday: false, pettedToday: false,
        startedAt: 0, readyAt: 0, durationMs: 0, fertilized: false, readyQuality: null
    }];
    farm.barn = { potato: 2 }; // non-favorite crop, 0 cow_feed
    const rCrop = engine.enterRoom(farm, 'pen_cow', { playerName: 'Mia' });
    assert.strictEqual(rCrop.roomState, 'idle', 'Open-choice crop in barn must satisfy livestock feed check');
    assert.ok(!supplyIds.has(rCrop.id));

    farm.barn = { wheat_straw: 1 }; // forage byproduct, 0 cow_feed
    const rForage = engine.enterRoom(farm, 'pen_cow', { playerName: 'Mia' });
    assert.strictEqual(rForage.roomState, 'idle', 'Forage byproduct in barn must satisfy livestock feed check');

    // 4. Non-feed items only (egg) -> needsSupply triggers properly
    farm.barn = { egg: 3 };
    const rNoFeed = engine.enterRoom(farm, 'pen_cow', { playerName: 'Mia' });
    assert.strictEqual(rNoFeed.tier, 'room_state');
    assert.strictEqual(rNoFeed.roomState, 'needsSupply');
    assert.ok(supplyIds.has(rNoFeed.id));

    // 5. Bee Apiary (non-livestock) still requires bee_nectar even if crops exist
    farm.animals.bee.count = 1;
    farm.barn = { potato: 5 };
    const rBee = engine.enterRoom(farm, 'pen_bee', { playerName: 'Mia' });
    assert.strictEqual(rBee.roomState, 'needsSupply');

    // 6. Self-name guard: player named "Leo" talking to Ranger Leo avoids self-talk, while Sunny Rosa keeps "Leo"
    farm.npcs.metHosts = []; // force firstMeeting lines which contain {player}
    const rLeoSelf = engine.enterRoom(farm, 'pen_chicken', { playerName: 'Leo' });
    assert.ok(!/\bLeo\b/.test(rLeoSelf.text.replace(/Ranger Leo/g, '')), `Ranger Leo must not self-address player as Leo: "${rLeoSelf.text}"`);
    assert.ok(/friend/i.test(rLeoSelf.text), `Expected fallback "friend" in: "${rLeoSelf.text}"`);

    const rRosaToLeo = engine.enterRoom(farm, 'farm_shop', { playerName: 'Leo' });
    assert.ok(/\bLeo\b/.test(rRosaToLeo.text), `Sunny Rosa should still greet player named Leo by name: "${rRosaToLeo.text}"`);
});

if (!process.exitCode) {
    console.log(`test-farm-npcs OK: ${passed} tests passed.`);
}
