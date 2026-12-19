'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const profileSource = fs.readFileSync(path.join(__dirname, '..', 'shared', 'profile.js'), 'utf8');
const shellSource = fs.readFileSync(path.join(__dirname, '..', 'shared', 'game-shell.js'), 'utf8');

function createHarness(options = {}) {
    const store = new Map();
    const localStorage = {
        getItem(k) { return store.has(k) ? store.get(k) : null; },
        setItem(k, v) { store.set(k, String(v)); },
        removeItem(k) { store.delete(k); },
        clear() { store.clear(); }
    };
    const sandbox = {
        localStorage,
        location: { search: options.search || '', protocol: options.protocol || 'file:' },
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
        console
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(profileSource, sandbox, { filename: 'shared/profile.js' });
    vm.runInContext(shellSource, sandbox, { filename: 'shared/game-shell.js' });
    return {
        ArcadeProfile: sandbox.ArcadeProfile,
        ArcadeShell: sandbox.ArcadeShell,
        localStorage
    };
}

const tests = [];
function test(name, fn) {
    tests.push({ name, fn });
}

test('Seam 1: Sticker Board themes, purchase/select, slot placement/removal, v1 migration, and merge', () => {
    const { ArcadeProfile } = createHarness();
    assert.ok(Array.isArray(ArcadeProfile.BOARD_THEMES), 'BOARD_THEMES catalog must exist');
    assert.ok(ArcadeProfile.BOARD_THEMES.length >= 5, 'Expected at least 5 board themes');
    const coast = ArcadeProfile.BOARD_THEMES.find(t => t.id === 'coast');
    const space = ArcadeProfile.BOARD_THEMES.find(t => t.id === 'space');
    assert.ok(coast && coast.cost === 0, 'coast must be free starter theme');
    assert.ok(space && space.cost === 15, 'space theme must cost 15 stars');

    // Default profile initializes 8 empty slots and coast theme
    const init = ArcadeProfile.loadProfile();
    assert.strictEqual(init.stickerBoard.theme, 'coast');
    assert.deepStrictEqual(Array.from(init.stickerBoard.unlockedThemes), ['coast']);
    assert.strictEqual(init.stickerBoard.slots.length, 8);
    assert.ok(init.stickerBoard.slots.every(s => s === null));

    // Cannot select locked theme or place unowned sticker
    const lockedRes = ArcadeProfile.setStickerBoardTheme('space');
    assert.strictEqual(lockedRes.ok, false);
    const unownedPlace = ArcadeProfile.placeStickerOnBoard(0, 'stk_la_bear');
    assert.strictEqual(unownedPlace.ok, false);

    // Award stars, buy sticker + space theme
    ArcadeProfile.awardStars(30);
    const buyStk = ArcadeProfile.purchaseSticker('stk_la_bear');
    assert.strictEqual(buyStk.ok, true);
    const buyTheme = ArcadeProfile.purchaseBoardTheme('space');
    assert.strictEqual(buyTheme.ok, true);
    assert.strictEqual(buyTheme.profile.stickerBoard.theme, 'space');
    assert.ok(buyTheme.profile.stickerBoard.unlockedThemes.includes('space'));
    assert.strictEqual(buyTheme.profile.stars, 30 - 3 - 15);

    // Place sticker in slot 2, move to slot 5 (no duplicate), then remove
    const p1 = ArcadeProfile.placeStickerOnBoard(2, 'stk_la_bear');
    assert.strictEqual(p1.ok, true);
    assert.strictEqual(p1.profile.stickerBoard.slots[2], 'stk_la_bear');

    const p2 = ArcadeProfile.placeStickerOnBoard(5, 'stk_la_bear');
    assert.strictEqual(p2.ok, true);
    assert.strictEqual(p2.profile.stickerBoard.slots[2], null);
    assert.strictEqual(p2.profile.stickerBoard.slots[5], 'stk_la_bear');

    // Out-of-bounds slot rejected
    assert.strictEqual(ArcadeProfile.placeStickerOnBoard(8, 'stk_la_bear').ok, false);
    assert.strictEqual(ArcadeProfile.placeStickerOnBoard(-1, 'stk_la_bear').ok, false);

    const rm = ArcadeProfile.removeStickerFromBoard(5);
    assert.strictEqual(rm.ok, true);
    assert.strictEqual(rm.profile.stickerBoard.slots[5], null);

    // v1 profile JSON import normalizes stickerBoard without losing stars or stickers
    const v1Json = JSON.stringify({
        version: 1,
        name: 'LegacyKid',
        profile: {
            stars: 22,
            stickers: ['stk_la_bear', 'stk_redwood'],
            unlocks: ['plane_gold'],
            equipped: { plane: 'plane_gold' }
        }
    });
    const imp = ArcadeProfile.importProfileJSON(v1Json);
    assert.strictEqual(imp.ok, true);
    assert.strictEqual(imp.profile.stars, 22);
    assert.deepStrictEqual(Array.from(imp.profile.stickers), ['stk_la_bear', 'stk_redwood']);
    assert.strictEqual(imp.profile.stickerBoard.theme, 'coast');
    assert.strictEqual(imp.profile.stickerBoard.slots.length, 8);

    // mergeProfiles unions unlockedThemes, prefers newer theme & slots, and filters unowned stickers
    const local = {
        updatedAt: '2026-12-10T10:00:00.000Z',
        stickers: ['stk_la_bear'],
        stickerBoard: {
            theme: 'coast',
            unlockedThemes: ['coast', 'space'],
            slots: ['stk_la_bear', null, null, null, null, null, null, null]
        }
    };
    const remote = {
        updatedAt: '2026-12-12T10:00:00.000Z',
        stickers: ['stk_redwood'],
        stickerBoard: {
            theme: 'trophy_wall',
            unlockedThemes: ['coast', 'trophy_wall'],
            slots: [null, 'stk_redwood', 'stk_not_owned', null, null, null, null, null]
        }
    };
    const merged = ArcadeProfile.mergeProfiles(local, remote);
    assert.ok(merged.stickerBoard.unlockedThemes.includes('space'));
    assert.ok(merged.stickerBoard.unlockedThemes.includes('trophy_wall'));
    assert.strictEqual(merged.stickerBoard.theme, 'trophy_wall');
    assert.strictEqual(merged.stickerBoard.slots[1], 'stk_redwood');
    assert.strictEqual(merged.stickerBoard.slots[2], null);
});

test('Seam 2: 180-day Star Economy, Streak Milestones (no double-award), Explorer Ranks 6-8, expanded catalogs', () => {
    const { ArcadeProfile } = createHarness();

    // Expanded catalogs preserve v1 starter items and add mid/prestige tiers + 4 newer games
    assert.ok(ArcadeProfile.STICKER_CATALOG.length >= 36, 'Expected 36+ stickers in STICKER_CATALOG');
    assert.strictEqual(ArcadeProfile.STICKER_CATALOG.find(s => s.id === 'stk_la_bear').cost, 3, 'v1 starter sticker price preserved');
    assert.ok(ArcadeProfile.STICKER_CATALOG.some(s => s.cost >= 10 && s.cost <= 25), 'Expected mid-tier stickers');
    assert.ok(ArcadeProfile.STICKER_CATALOG.some(s => s.cost >= 30), 'Expected prestige stickers');

    for (const cat of ['logic_patterns', 'star_market', 'story_detective', 'us_states']) {
        assert.ok(
            ArcadeProfile.SHOP_ITEMS.some(i => i.category === cat),
            `Expected SHOP_ITEMS cosmetics for ${cat}`
        );
    }
    assert.strictEqual(ArcadeProfile.SHOP_ITEMS.find(i => i.id === 'plane_gold').cost, 3, 'v1 starter shop price preserved');
    assert.ok(ArcadeProfile.SHOP_ITEMS.some(i => i.cost >= 30), 'Expected prestige shop items (30+ stars)');

    // Explorer Ranks tiers 6-8
    assert.strictEqual(ArcadeProfile.EXPLORER_RANKS.length, 8);
    const r5 = ArcadeProfile.computeExplorerRank({ badges: [], questsCompleted: 70, sessions: { count: 0 }, mastery: {} });
    assert.strictEqual(r5.tier, 5);
    assert.strictEqual(r5.name, 'Arcade Legend');
    assert.strictEqual(r5.nextXp, 1200);
    assert.strictEqual(r5.isMaxRank, false);

    const r6 = ArcadeProfile.computeExplorerRank({ badges: [], questsCompleted: 120, sessions: { count: 0 }, mastery: {} });
    assert.strictEqual(r6.tier, 6);
    assert.strictEqual(r6.name, 'Cosmic Pioneer');

    const r7 = ArcadeProfile.computeExplorerRank({ badges: [], questsCompleted: 200, sessions: { count: 0 }, mastery: {} });
    assert.strictEqual(r7.tier, 7);
    assert.strictEqual(r7.name, 'Grand Scholar');

    const r8 = ArcadeProfile.computeExplorerRank({ badges: [], questsCompleted: 300, sessions: { count: 0 }, mastery: {} });
    assert.strictEqual(r8.tier, 8);
    assert.strictEqual(r8.name, '180-Day Luminary');
    assert.strictEqual(r8.isMaxRank, true);
    assert.strictEqual(r8.nextXp, null);

    // Streak milestones catalog
    assert.ok(Array.isArray(ArcadeProfile.STREAK_MILESTONES), 'STREAK_MILESTONES must exist');
    assert.deepStrictEqual(
        Array.from(ArcadeProfile.STREAK_MILESTONES, m => m.days),
        [7, 14, 30, 60, 100, 180]
    );

    // Simulate 7 consecutive days -> awards +5 star milestone once
    ArcadeProfile.switchUser('StreakHero');
    let day7Res = null;
    for (let d = 1; d <= 7; d++) {
        day7Res = ArcadeProfile.recordSession({
            gameId: 'astro_math',
            grade: 4,
            accuracy: 90,
            completed: true,
            attempts: 5,
            now: new Date(2026, 11, d, 12, 0, 0)
        });
    }
    assert.strictEqual(day7Res.profile.streak.count, 7);
    assert.strictEqual(day7Res.streakMilestoneStars, 5);
    assert.deepStrictEqual(Array.from(day7Res.streakMilestonesAwarded), [7]);
    assert.deepStrictEqual(Array.from(day7Res.profile.streak.milestonesClaimed), [7]);

    // Playing again on day 7 does NOT re-award
    const day7Repeat = ArcadeProfile.recordSession({
        gameId: 'astro_math',
        grade: 4,
        accuracy: 90,
        completed: true,
        attempts: 5,
        now: new Date(2026, 11, 7, 15, 0, 0)
    });
    assert.strictEqual(day7Repeat.streakMilestoneStars, 0);
    assert.deepStrictEqual(Array.from(day7Repeat.streakMilestonesAwarded), []);

    // Break streak (gap > 2 days), climb back to 7 days -> still does NOT re-award 7-day milestone
    let secondDay7Res = null;
    for (let d = 15; d <= 21; d++) {
        secondDay7Res = ArcadeProfile.recordSession({
            gameId: 'astro_math',
            grade: 4,
            accuracy: 90,
            completed: true,
            attempts: 5,
            now: new Date(2026, 11, d, 12, 0, 0)
        });
    }
    assert.strictEqual(secondDay7Res.profile.streak.count, 7);
    assert.strictEqual(secondDay7Res.streakMilestoneStars, 0);
    assert.deepStrictEqual(Array.from(secondDay7Res.profile.streak.milestonesClaimed), [7]);

    // mergeProfiles unions milestonesClaimed
    const merged = ArcadeProfile.mergeProfiles(
        { streak: { count: 7, lastPlayDate: '2026-12-07', milestonesClaimed: [7] } },
        { streak: { count: 14, lastPlayDate: '2026-12-14', milestonesClaimed: [7, 14] } }
    );
    assert.deepStrictEqual(Array.from(merged.streak.milestonesClaimed), [7, 14]);
});

test('Seam 3: ArcadeShell.isMissionMode and end-modal Hub CTA relabeling (?mission=1)', () => {
    const createLink = (href, text) => ({
        tagName: 'A',
        href,
        textContent: text,
        classList: {
            set: new Set(['arcade-btn', 'secondary']),
            add(c) { this.set.add(c); },
            remove(c) { this.set.delete(c); },
            toggle(c, f) { if (f === undefined) { if (this.set.has(c)) this.set.delete(c); else this.set.add(c); } else if (f) this.set.add(c); else this.set.delete(c); },
            contains(c) { return this.set.has(c); }
        }
    });
    const createModal = (links) => ({
        tagName: 'DIV',
        classList: {
            set: new Set(['hidden']),
            toggle(c, f) { if (f) this.set.add(c); else this.set.delete(c); },
            contains(c) { return this.set.has(c); }
        },
        querySelectorAll(sel) {
            return sel.includes('index.html') ? links : [];
        }
    });

    // Mission mode active (?grade=4&mission=1)
    const hMission = createHarness({ search: '?grade=4&mission=1' });
    assert.strictEqual(hMission.ArcadeShell.isMissionMode(), true);
    assert.strictEqual(hMission.ArcadeShell.isMissionMode('?grade=4'), false);
    assert.strictEqual(hMission.ArcadeShell.isMissionMode('?mission=1'), true);

    const endHubLink = createLink('../../index.html', '🏠 Back to Arcade Hub');
    const menuHubLink = createLink('../../index.html', '🏠 Back to Arcade Hub');
    const endModal = createModal([endHubLink]);
    const menuScreen = createModal([menuHubLink]);

    const shellMission = hMission.ArcadeShell.create({
        elements: { menuScreen, endModal }
    });
    assert.strictEqual(shellMission.isMissionMode(), true);
    assert.strictEqual(endHubLink.textContent, '🏠 Back to Mission');
    assert.strictEqual(menuHubLink.textContent, '🏠 Back to Arcade Hub', 'Start menu link must remain unchanged');

    // Re-check after end()
    endHubLink.textContent = '🏠 Back to Arcade Hub';
    shellMission.start();
    shellMission.end({ score: 500 });
    assert.strictEqual(endHubLink.textContent, '🏠 Back to Mission');

    // Standalone mode (no ?mission=1) preserves original label
    const hStandalone = createHarness({ search: '?grade=4' });
    const standaloneEndLink = createLink('../../index.html', '🏠 Back to Arcade Hub');
    const standaloneEndModal = createModal([standaloneEndLink]);
    const shellStandalone = hStandalone.ArcadeShell.create({
        elements: { endModal: standaloneEndModal }
    });
    assert.strictEqual(shellStandalone.isMissionMode(), false);
    shellStandalone.start();
    shellStandalone.end({ score: 500 });
    assert.strictEqual(standaloneEndLink.textContent, '🏠 Back to Arcade Hub');
});

let passed = 0;
for (const t of tests) {
    try {
        t.fn();
        passed++;
    } catch (err) {
        console.error(`FAIL: ${t.name}`);
        console.error(err);
        process.exit(1);
    }
}
console.log(`test-retention OK: ${passed}/${tests.length} passed`);
