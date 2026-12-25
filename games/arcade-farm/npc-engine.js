(function (global) {
    'use strict';

    const DAY_MS = 24 * 60 * 60 * 1000;
    const ACTION_THROTTLE_MS = 1500;
    const NO_REPEAT_BUFFER = 3;

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function getLocalDateKey(date) {
        const d = date instanceof Date ? date : new Date(date);
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function parseLocalDateMidday(dateKey) {
        if (!dateKey || typeof dateKey !== 'string') return NaN;
        const parts = dateKey.slice(0, 10).split('-').map(Number);
        if (parts.length !== 3 || parts.some(Number.isNaN)) return NaN;
        return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0).getTime();
    }

    function calendarDaysBetween(earlierKey, laterKey) {
        const a = parseLocalDateMidday(earlierKey);
        const b = parseLocalDateMidday(laterKey);
        if (Number.isNaN(a) || Number.isNaN(b)) return 0;
        return Math.max(0, Math.round((b - a) / DAY_MS));
    }

    function getISOWeekKey(date) {
        const d = date instanceof Date ? new Date(date.getTime()) : new Date(date);
        const tmp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
        const dayNum = tmp.getUTCDay() || 7;
        tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((tmp - yearStart) / DAY_MS) + 1) / 7);
        return `${tmp.getUTCFullYear()}-W${pad2(weekNo)}`;
    }

    function hashString(str) {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function getTimeBucket(date) {
        const hr = (date instanceof Date ? date : new Date(date)).getHours();
        if (hr >= 5 && hr <= 11) return 'morning';
        if (hr >= 12 && hr <= 16) return 'afternoon';
        if (hr >= 17 && hr <= 20) return 'evening';
        return 'night';
    }

    function create(options) {
        const opts = options || {};
        const catalog = opts.catalog || (global.ArcadeDB && global.ArcadeDB.FARM_CATALOG);
        const npcs = opts.npcs || (global.ArcadeDB && global.ArcadeDB.FARM_NPCS);
        const getNow = typeof opts.now === 'function' ? opts.now : () => new Date();
        const getRng = typeof opts.rng === 'function' ? opts.rng : () => Math.random();

        const THRESHOLDS = (npcs && npcs.HEART_THRESHOLDS) || [0, 40, 100, 200, 360, 620];
        const FALLBACKS = (npcs && npcs.TOKEN_FALLBACKS) || {
            player: 'friend', item: 'that treat', room: 'this room',
            game: 'your game', badge: 'that badge', days: 'a few', craving: 'something tasty'
        };

        // In-memory runtime state (per session)
        let sessionAbsenceDays = 0;
        const recentLinesByHost = {};
        let lastActionSpeechAt = 0;

        function ensureNpcs(farm) {
            if (!farm.npcs || typeof farm.npcs !== 'object') {
                farm.npcs = {
                    lastVisitAt: null,
                    baselineSeeded: true,
                    metHosts: [],
                    seenEvents: [],
                    holidayClaimed: [],
                    holidayGreeted: {},
                    pendingHighlights: [],
                    friendship: {},
                    mailbox: { friendLetter: null, holidayCard: null, lastLetterCheckDate: null, daysSinceLetter: 0 }
                };
            }
            if (!farm.npcs.friendship) farm.npcs.friendship = {};
            if (!farm.npcs.mailbox) {
                farm.npcs.mailbox = { friendLetter: null, holidayCard: null, lastLetterCheckDate: null, daysSinceLetter: 0 };
            }
            Object.keys((npcs && npcs.HOSTS) || {}).forEach((id) => {
                if (!farm.npcs.friendship[id]) {
                    farm.npcs.friendship[id] = {
                        points: 0, floorHeart: 0,
                        lastVisitDate: null, lastChatDate: null, lastActionDate: null,
                        lastGiftDate: null, lastGiftItemId: null, giftRepeatStreak: 0,
                        weeklyCravingWeek: null, weeklyCravingDone: false,
                        claimedHearts: [], discoveredPrefs: []
                    };
                }
            });
            return farm.npcs;
        }

        function getHost(hostId) {
            return (npcs && npcs.HOSTS && npcs.HOSTS[hostId]) || null;
        }

        function getHostForRoom(roomId) {
            const hostId = npcs && npcs.ROOM_TO_HOST ? npcs.ROOM_TO_HOST[roomId] : null;
            return getHost(hostId);
        }

        function isRoomUnlocked(farm, roomId) {
            if (!roomId) return false;
            if (roomId === 'farm_shop' || roomId === 'storage_barn' || roomId === 'order_board') return true;
            if (roomId.startsWith('pen_')) {
                const animalId = roomId.slice(4);
                return Boolean(farm && farm.animals && farm.animals[animalId] && farm.animals[animalId].unlocked);
            }
            if (roomId.startsWith('ws_')) {
                const wsId = roomId.slice(3);
                return Boolean(farm && farm.workshops && farm.workshops[wsId] && farm.workshops[wsId].unlocked);
            }
            return false;
        }

        function isHostUnlocked(farm, hostId) {
            const host = npcs && npcs.HOSTS && npcs.HOSTS[hostId];
            if (!host) return false;
            return host.rooms.some((r) => isRoomUnlocked(farm, r));
        }

        function computeHeartForPoints(points) {
            let h = 0;
            for (let i = 1; i < THRESHOLDS.length; i++) {
                if (points >= THRESHOLDS[i]) h = i;
            }
            return h;
        }

        function getHostHeartInfo(farm, hostId) {
            const n = ensureNpcs(farm);
            const f = n.friendship[hostId] || { points: 0, floorHeart: 0 };
            const points = Math.max(THRESHOLDS[f.floorHeart || 0] || 0, Math.min(620, Number(f.points) || 0));
            const heart = Math.max(f.floorHeart || 0, computeHeartForPoints(points));
            const maxed = heart >= 5;
            const prevThreshold = THRESHOLDS[heart] || 0;
            const nextThreshold = maxed ? THRESHOLDS[5] : THRESHOLDS[heart + 1];
            const pct = maxed ? 100 : Math.max(0, Math.min(100, Math.round(((points - prevThreshold) / (nextThreshold - prevThreshold)) * 100)));
            return { heart, points, floorHeart: f.floorHeart || 0, prevThreshold, nextThreshold, pct, maxed };
        }

        function interpolate(text, ctx) {
            const c = ctx || {};
            return String(text || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_m, key) => {
                const val = c[key];
                if (val !== undefined && val !== null && String(val).trim() !== '') {
                    return String(val).trim();
                }
                return FALLBACKS[key] || '';
            });
        }

        function pickNoRepeat(hostId, candidates) {
            if (!Array.isArray(candidates) || candidates.length === 0) return null;
            if (candidates.length === 1) return candidates[0];
            const recent = recentLinesByHost[hostId] || [];
            const filtered = candidates.filter((c) => c && !recent.includes(c.id));
            const pool = filtered.length > 0 ? filtered : candidates;
            const idx = Math.floor(Math.max(0, Math.min(0.999999, getRng())) * pool.length);
            const chosen = pool[idx];
            if (chosen && chosen.id) {
                recent.push(chosen.id);
                if (recent.length > NO_REPEAT_BUFFER) recent.shift();
                recentLinesByHost[hostId] = recent;
            }
            return chosen;
        }

        function getActiveHoliday(dateInput) {
            const d = dateInput instanceof Date ? dateInput : getNow();
            const todayKey = getLocalDateKey(d);
            const year = d.getFullYear();
            const holidays = (npcs && npcs.HOLIDAYS) || {};
            const ids = Object.keys(holidays);
            for (let i = 0; i < ids.length; i++) {
                const hol = holidays[ids[i]];
                if (!hol || !hol.datesByYear) continue;
                const center = hol.datesByYear[year];
                if (!center) continue;
                const half = Math.floor((Number(hol.windowDays) || 3) / 2);
                const diff = Math.abs(Math.round((parseLocalDateMidday(todayKey) - parseLocalDateMidday(center)) / DAY_MS));
                if (diff <= half) {
                    return { year, holidayId: hol.id, holiday: hol };
                }
            }
            return null;
        }

        function getUnlockedGiftableIds(farm) {
            const lv = Math.max(1, Number(farm && farm.level) || 1);
            const unlockedExotics = new Set((farm && farm.unlocks && farm.unlocks.crops) || []);
            const out = [];
            if (!catalog) return out;
            (catalog.CROPS || []).forEach((c) => {
                if (c.unlockLv <= lv && (!c.exotic || unlockedExotics.has(c.id))) {
                    out.push(c.id);
                }
            });
            (catalog.ANIMALS || []).forEach((a) => {
                if (farm && farm.animals && farm.animals[a.id] && farm.animals[a.id].unlocked) {
                    out.push(a.productId);
                }
            });
            (catalog.RECIPES || []).forEach((r) => {
                if (!r.isFeed && r.unlockLv <= lv && farm && farm.workshops && farm.workshops[r.workshopId] && farm.workshops[r.workshopId].unlocked) {
                    out.push(r.outputId);
                }
            });
            return out;
        }

        function getUnlockedSeedIds(farm) {
            const lv = Math.max(1, Number(farm && farm.level) || 1);
            const unlockedExotics = new Set((farm && farm.unlocks && farm.unlocks.crops) || []);
            if (!catalog || !Array.isArray(catalog.CROPS)) return ['wheat'];
            const list = catalog.CROPS
                .filter((c) => c.unlockLv <= lv && (!c.exotic || unlockedExotics.has(c.id)))
                .map((c) => c.id);
            return list.length > 0 ? list : ['wheat'];
        }

        function getWeeklyCraving(farm, hostId) {
            const host = npcs && npcs.HOSTS && npcs.HOSTS[hostId];
            if (!host) return 'wheat';
            const nmt = new Set((host.preferences && host.preferences.notMyThing) || []);
            const pool = getUnlockedGiftableIds(farm).filter((id) => !nmt.has(id));
            const safePool = pool.length > 0 ? pool : ['wheat', 'carrot'].filter((id) => !nmt.has(id));
            const weekKey = getISOWeekKey(getNow());
            const idx = hashString(`${weekKey}:${hostId}`) % safePool.length;
            return safePool[idx];
        }

        function getItemDisplayName(itemId) {
            const item = catalog && catalog.ITEM_MAP && catalog.ITEM_MAP[itemId];
            return (item && item.name) || itemId || FALLBACKS.item;
        }

        function getGiftableInventory(farm) {
            const barn = (farm && farm.barn) || {};
            const out = [];
            Object.keys(barn).forEach((id) => {
                const qty = Math.floor(Number(barn[id]) || 0);
                if (qty <= 0) return;
                const item = catalog && catalog.ITEM_MAP && catalog.ITEM_MAP[id];
                if (!item || item.kind === 'feed') return;
                out.push({ id, name: item.name, qty, sprite: item.sprite, kind: item.kind });
            });
            return out.sort((a, b) => a.name.localeCompare(b.name));
        }

        function applyFriendshipPoints(farm, hostId, delta) {
            const n = ensureNpcs(farm);
            const f = n.friendship[hostId];
            const host = npcs && npcs.HOSTS && npcs.HOSTS[hostId];
            if (!f || !host) return { heartUp: 0, rewards: [] };

            const floorMin = THRESHOLDS[f.floorHeart || 0] || 0;
            const prevHeart = Math.max(f.floorHeart || 0, computeHeartForPoints(f.points || 0));
            const nextPoints = Math.max(floorMin, Math.min(620, (Number(f.points) || 0) + delta));
            f.points = nextPoints;

            const nextHeart = Math.max(f.floorHeart || 0, computeHeartForPoints(nextPoints));
            if (nextHeart > (f.floorHeart || 0)) {
                f.floorHeart = nextHeart;
            }

            let heartUp = 0;
            const rewards = [];
            if (nextHeart > prevHeart) {
                for (let h = prevHeart + 1; h <= nextHeart; h++) {
                    if (!f.claimedHearts.includes(h)) {
                        f.claimedHearts.push(h);
                        f.claimedHearts.sort((a, b) => a - b);
                        const m = host.milestones && host.milestones[h];
                        if (m) {
                            if (m.coins > 0) farm.coins = (Number(farm.coins) || 0) + m.coins;
                            if (m.fertilizer > 0) farm.fertilizer = (Number(farm.fertilizer) || 0) + m.fertilizer;
                            if (m.hintCount > 0 && host.preferences && Array.isArray(host.preferences.favorites)) {
                                host.preferences.favorites.slice(0, m.hintCount).forEach((favId) => {
                                    if (!f.discoveredPrefs.includes(favId)) f.discoveredPrefs.push(favId);
                                });
                            }
                            rewards.push({ heart: h, ...m });
                        }
                        heartUp = h;
                    }
                }
            }
            return { heartUp, rewards };
        }

        function onFarmEnter(farm) {
            const n = ensureNpcs(farm);
            const now = getNow();
            const todayKey = getLocalDateKey(now);

            // 1. Capture session absence days once from lastVisitAt
            const prevFarmVisitKey = n.lastVisitAt ? getLocalDateKey(new Date(n.lastVisitAt)) : null;
            if (prevFarmVisitKey) {
                const daysAway = calendarDaysBetween(prevFarmVisitKey, todayKey);
                if (daysAway >= 3) {
                    sessionAbsenceDays = daysAway;
                }
            }
            n.lastVisitAt = now.toISOString();

            // 2. Apply incremental per-host absence drift (3-day grace, -4/day Day 4+, clamped at Heart Floor)
            // Does NOT mutate f.lastVisitDate so returning today still awards +5 first-visit pts.
            Object.keys(npcs.HOSTS).forEach((hostId) => {
                if (!isHostUnlocked(farm, hostId)) return;
                const f = n.friendship[hostId];
                if (!f || !f.lastVisitDate) return;
                if ((f.floorHeart || 0) >= 5) return;
                const totalDriftDays = Math.max(0, calendarDaysBetween(f.lastVisitDate, todayKey) - 3);
                const prevDriftDays = prevFarmVisitKey
                    ? Math.max(0, calendarDaysBetween(f.lastVisitDate, prevFarmVisitKey) - 3)
                    : 0;
                const incrementalDays = Math.max(0, totalDriftDays - prevDriftDays);
                if (incrementalDays > 0) {
                    const penalty = incrementalDays * 4;
                    const floorMin = THRESHOLDS[f.floorHeart || 0] || 0;
                    f.points = Math.max(floorMin, (Number(f.points) || 0) - penalty);
                }
            });

            // 3. Daily Farm Mailbox check (Holiday Card + Heart 2+ Friend Letter)
            const activeHol = getActiveHoliday(now);
            if (activeHol) {
                const claimKey = `${activeHol.year}:${activeHol.holidayId}`;
                if (!n.holidayClaimed.includes(claimKey) && !n.mailbox.holidayCard) {
                    const g = activeHol.holiday.gift || { coins: 30, fertilizer: 1 };
                    const cardGift = { coins: g.coins || 30, fertilizer: g.fertilizer || 1 };
                    if (g.bonusSeed) {
                        const seeds = getUnlockedSeedIds(farm);
                        cardGift.seedId = seeds[hashString(claimKey) % seeds.length];
                        cardGift.seedQty = g.bonusSeed;
                    }
                    n.mailbox.holidayCard = {
                        year: activeHol.year,
                        holidayId: activeHol.holidayId,
                        createdDate: todayKey,
                        gift: cardGift
                    };
                }
            }

            if (n.mailbox.lastLetterCheckDate !== todayKey) {
                n.mailbox.lastLetterCheckDate = todayKey;
                if (!n.mailbox.friendLetter) {
                    const eligibleHosts = Object.keys(npcs.HOSTS).filter((id) => {
                        const f = n.friendship[id];
                        return f && (f.floorHeart || 0) >= 2 && isHostUnlocked(farm, id);
                    });
                    if (eligibleHosts.length > 0) {
                        n.mailbox.daysSinceLetter = (Number(n.mailbox.daysSinceLetter) || 0) + 1;
                        const guaranteed = n.mailbox.daysSinceLetter >= 4;
                        if (guaranteed || getRng() < 0.30) {
                            const hostId = eligibleHosts[Math.floor(Math.max(0, Math.min(0.999999, getRng())) * eligibleHosts.length)];
                            const host = npcs.HOSTS[hostId];
                            const letters = (npcs.DIALOGUE[hostId] && npcs.DIALOGUE[hostId].letters) || [];
                            const tpl = letters[Math.floor(Math.max(0, Math.min(0.999999, getRng())) * letters.length)] || letters[0];
                            const giftDef = host.letterGift || { type: 'coins', amount: 15 };
                            const gift = { ...giftDef };
                            if (gift.type === 'seeds') {
                                const seeds = getUnlockedSeedIds(farm);
                                gift.seedId = seeds[Math.floor(Math.max(0, Math.min(0.999999, getRng())) * seeds.length)];
                            }
                            n.mailbox.friendLetter = {
                                id: `letter:${todayKey}:${hostId}`,
                                hostId,
                                templateId: tpl ? tpl.id : '',
                                createdDate: todayKey,
                                gift
                            };
                            n.mailbox.daysSinceLetter = 0;
                        }
                    }
                }
            }

            return { sessionAbsenceDays, activeHoliday: activeHol, mailbox: n.mailbox };
        }

        function hasValidLivestockFeed(farm, penId) {
            const sp = catalog && catalog.LIVESTOCK_CONFIG && catalog.LIVESTOCK_CONFIG.SPECIES && catalog.LIVESTOCK_CONFIG.SPECIES[penId];
            if (!sp || !farm || !farm.barn) return false;
            const barn = farm.barn;
            if (sp.milledFeed && (Number(barn[sp.milledFeed]) || 0) >= 1) return true;
            const favs = Array.isArray(sp.favoriteFeeds) ? sp.favoriteFeeds : [];
            const raws = Array.isArray(sp.rawFeeds) ? sp.rawFeeds : [];
            for (let i = 0; i < favs.length; i++) {
                if ((Number(barn[favs[i]]) || 0) >= 1) return true;
            }
            for (let i = 0; i < raws.length; i++) {
                if ((Number(barn[raws[i]]) || 0) >= 1) return true;
            }
            const forageMap = (catalog && catalog.FORAGE_MAP) || {};
            const cropMap = (catalog && catalog.CROP_MAP) || {};
            const barnKeys = Object.keys(barn);
            for (let i = 0; i < barnKeys.length; i++) {
                const id = barnKeys[i];
                if ((Number(barn[id]) || 0) >= 1 && (forageMap[id] || cropMap[id])) {
                    return true;
                }
            }
            return false;
        }

        function detectRoomState(farm, roomId) {
            if (!farm || !roomId) return 'idle';
            if (roomId === 'farm_shop') {
                const seedTotal = Object.values(farm.seeds || {}).reduce((s, q) => s + (Number(q) || 0), 0);
                return seedTotal <= 0 ? 'needsSupply' : 'ready';
            }
            if (roomId.startsWith('pen_')) {
                const penId = roomId.slice(4);
                const pen = farm.animals && farm.animals[penId];
                if (!pen || !pen.unlocked) return 'idle';
                const nowMs = getNow().getTime();
                const sp = catalog && catalog.LIVESTOCK_CONFIG && catalog.LIVESTOCK_CONFIG.SPECIES && catalog.LIVESTOCK_CONFIG.SPECIES[penId];
                if (sp) {
                    const list = Array.isArray(pen.list) ? pen.list : [];
                    const count = Math.max(list.length, Number(pen.count) || 0);
                    const anyReady = (pen.readyCount || 0) > 0
                        || (pen.readyAt > 0 && pen.readyAt <= nowMs)
                        || list.some((a) => a && (Boolean(a.readyQuality) || (a.readyAt > 0 && a.readyAt <= nowMs)));
                    if (anyReady) return 'ready';
                    if (count <= 0) return 'idle';
                    if (list.length > 0 && list.every((a) => a && (a.fedToday || (a.readyAt > nowMs)))) return 'idle';
                    return hasValidLivestockFeed(farm, penId) ? 'idle' : 'needsSupply';
                }
                if ((pen.readyCount || 0) > 0 || (pen.readyAt > 0 && pen.readyAt <= nowMs)) return 'ready';
                if ((Number(pen.count) || 0) <= 0) return 'idle';
                const animal = catalog && catalog.ANIMAL_MAP && catalog.ANIMAL_MAP[penId];
                const feedQty = animal && farm.barn ? (Number(farm.barn[animal.feedId]) || 0) : 0;
                return feedQty <= 0 ? 'needsSupply' : 'idle';
            }
            if (roomId.startsWith('ws_')) {
                const ws = farm.workshops && farm.workshops[roomId.slice(3)];
                if (!ws || !ws.unlocked) return 'idle';
                const nowMs = getNow().getTime();
                const readyCount = (ws.readyTray ? ws.readyTray.length : 0)
                    + (Array.isArray(ws.queue) ? ws.queue.filter((q) => q && q.readyAt > 0 && q.readyAt <= nowMs).length : 0);
                return readyCount > 0 ? 'ready' : 'idle';
            }
            if (roomId === 'order_board') {
                const slots = (farm.orders && farm.orders.slots) || [];
                const anyReady = slots.some((s) => s && Array.isArray(s.items) && s.items.length > 0 && s.items.every((req) => ((farm.barn && Number(farm.barn[req.id])) || 0) >= req.qty));
                return anyReady ? 'ready' : 'needsSupply';
            }
            if (roomId === 'storage_barn') {
                const total = Object.values(farm.barn || {}).reduce((s, q) => s + (Number(q) || 0), 0);
                return total > 0 ? 'ready' : 'needsSupply';
            }
            return 'idle';
        }

        function resolvePlayerName(hostId, rawName) {
            const cleaned = String(rawName || '').trim();
            if (!cleaned) return FALLBACKS.player;
            const host = hostId && npcs && npcs.HOSTS ? npcs.HOSTS[hostId] : null;
            if (host) {
                const norm = cleaned.toLowerCase();
                const hostIdNorm = String(host.id || '').toLowerCase();
                const hostNameNorm = String(host.name || '').toLowerCase();
                const hostTokens = hostNameNorm.split(/\s+/).filter(Boolean);
                if (norm === hostIdNorm || norm === hostNameNorm || hostTokens.includes(norm)) {
                    return FALLBACKS.player;
                }
            }
            return cleaned;
        }

        function makeTokenCtx(farm, hostId, roomId, ctx) {
            const c = ctx || {};
            const scene = catalog && catalog.ROOM_SCENES && catalog.ROOM_SCENES[roomId];
            const cravingId = getWeeklyCraving(farm, hostId);
            return {
                player: resolvePlayerName(hostId, c.playerName || c.player),
                item: c.itemName || (c.itemId ? getItemDisplayName(c.itemId) : c.item) || FALLBACKS.item,
                room: c.room || (scene && scene.title) || FALLBACKS.room,
                game: c.game || FALLBACKS.game,
                badge: c.badge || FALLBACKS.badge,
                days: c.days !== undefined ? String(c.days) : FALLBACKS.days,
                craving: getItemDisplayName(cravingId)
            };
        }

        function enterRoom(farm, roomId, ctx) {
            const n = ensureNpcs(farm);
            const host = getHostForRoom(roomId);
            if (!host) return null;
            const hostId = host.id;
            const dlg = npcs.DIALOGUE[hostId];
            const unlocked = isRoomUnlocked(farm, roomId);
            const now = getNow();
            const todayKey = getLocalDateKey(now);
            const tCtx = makeTokenCtx(farm, hostId, roomId, ctx);
            const stateHint = unlocked
                ? ((ctx && ctx.roomState !== undefined) ? ctx.roomState : detectRoomState(farm, roomId))
                : 'idle';

            // Tier 1: Locked room preview
            if (!unlocked) {
                const picked = pickNoRepeat(hostId, dlg.lockedPreview) || dlg.firstMeeting;
                return {
                    hostId, host, locked: true, tier: 'locked_preview', roomState: 'idle',
                    id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                    heartUp: 0, rewards: []
                };
            }

            // Grant daily first-visit friendship (+5 pts once/day)
            const f = n.friendship[hostId];
            let heartUp = 0;
            let rewards = [];
            if (f.lastVisitDate !== todayKey) {
                f.lastVisitDate = todayKey;
                const res = applyFriendshipPoints(farm, hostId, 5);
                heartUp = res.heartUp;
                rewards = res.rewards;
            }

            // Tier 2: First-ever meeting
            if (!n.metHosts.includes(hostId)) {
                n.metHosts.push(hostId);
                const picked = dlg.firstMeeting;
                return {
                    hostId, host, locked: false, tier: 'first_meeting', roomState: stateHint,
                    id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                    heartUp, rewards
                };
            }

            // Tier 3: Fresh cross-game learning celebration (at most 1 per room entry)
            if (Array.isArray(n.pendingHighlights) && n.pendingHighlights.length > 0) {
                const hl = n.pendingHighlights.shift();
                if (hl && hl.id && !n.seenEvents.includes(hl.id)) {
                    n.seenEvents.push(hl.id);
                    if (n.seenEvents.length > 30) n.seenEvents = n.seenEvents.slice(-30);
                }
                const bucketKey = hl.type === 'fast_track' ? 'mastery' : hl.type;
                const pool = (dlg.learning && dlg.learning[bucketKey]) || dlg.learning.mastery;
                const picked = pickNoRepeat(hostId, pool);
                const hlCtx = {
                    ...tCtx,
                    game: hl.gameId ? hl.gameId.replace(/[-_]/g, ' ') : tCtx.game,
                    badge: hl.label || tCtx.badge
                };
                return {
                    hostId, host, locked: false, tier: 'learning_celebration', roomState: stateHint,
                    id: picked.id, expr: picked.expr, text: interpolate(picked.text, hlCtx),
                    heartUp, rewards
                };
            }

            // Tier 4: Absence welcome-back (3-6d short, 7+d long; consumed once per session)
            if (sessionAbsenceDays >= 3) {
                const days = sessionAbsenceDays;
                sessionAbsenceDays = 0;
                const absPool = days >= 7 ? dlg.absence.long : dlg.absence.short;
                const picked = pickNoRepeat(hostId, absPool);
                return {
                    hostId, host, locked: false, tier: 'absence', roomState: stateHint,
                    id: picked.id, expr: picked.expr, text: interpolate(picked.text, { ...tCtx, days: String(days) }),
                    heartUp, rewards
                };
            }

            // Tier 5: Seasonal Holiday greeting (once per host per active holiday window)
            const activeHol = getActiveHoliday(now);
            if (activeHol) {
                const holKey = `${activeHol.year}:${activeHol.holidayId}`;
                const greeted = Array.isArray(n.holidayGreeted[holKey]) ? n.holidayGreeted[holKey] : [];
                if (!greeted.includes(hostId)) {
                    greeted.push(hostId);
                    n.holidayGreeted[holKey] = greeted;
                    const picked = dlg.holiday && dlg.holiday[activeHol.holidayId];
                    if (picked) {
                        return {
                            hostId, host, locked: false, tier: 'holiday', roomState: stateHint,
                            id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                            heartUp, rewards
                        };
                    }
                }
            }

            // Tier 6: Room-state cue (ready / needsSupply)
            if (stateHint === 'ready' || stateHint === 'needsSupply') {
                const statePool = dlg.roomState && dlg.roomState[stateHint];
                if (statePool && statePool.length > 0) {
                    const picked = pickNoRepeat(hostId, statePool);
                    return {
                        hostId, host, locked: false, tier: 'room_state', roomState: stateHint,
                        id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                        heartUp, rewards
                    };
                }
            }

            // Tier 7: Time-of-day / weighted heart-tier ambient greeting
            const bucket = getTimeBucket(now);
            const todPool = (dlg.timeOfDay && dlg.timeOfDay[bucket]) || dlg.timeOfDay.morning;
            const heartInfo = getHostHeartInfo(farm, hostId);
            const heartChatPool = heartInfo.heart >= 1
                ? (dlg.chat || []).filter((l) => (l.minHeart || 0) > 0 && (l.minHeart || 0) <= heartInfo.heart)
                : [];
            const combinedPool = heartChatPool.length > 0 ? [...todPool, ...heartChatPool] : todPool;
            const picked = pickNoRepeat(hostId, combinedPool);
            return {
                hostId, host, locked: false, tier: 'time_of_day', roomState: stateHint,
                id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                heartUp, rewards
            };
        }

        function chatWithHost(farm, hostId, ctx) {
            const n = ensureNpcs(farm);
            const host = npcs.HOSTS[hostId];
            if (!host) return null;
            const dlg = npcs.DIALOGUE[hostId];
            const unlocked = isHostUnlocked(farm, hostId);
            const heartInfo = getHostHeartInfo(farm, hostId);
            const todayKey = getLocalDateKey(getNow());

            let heartUp = 0;
            let rewards = [];
            if (unlocked) {
                const f = n.friendship[hostId];
                if (f.lastVisitDate !== todayKey && f.lastChatDate !== todayKey) {
                    f.lastVisitDate = todayKey;
                    f.lastChatDate = todayKey;
                    const res = applyFriendshipPoints(farm, hostId, 5);
                    heartUp = res.heartUp;
                    rewards = res.rewards;
                }
            }

            const eligible = (dlg.chat || []).filter((l) => (l.minHeart || 0) <= heartInfo.heart);
            // Weight toward highest unlocked heart tier
            const maxTier = eligible.reduce((m, l) => Math.max(m, l.minHeart || 0), 0);
            const weighted = [];
            eligible.forEach((l) => {
                weighted.push(l);
                if ((l.minHeart || 0) === maxTier && maxTier > 0) weighted.push(l);
            });
            const picked = pickNoRepeat(hostId, weighted.length > 0 ? weighted : dlg.chat);
            const tCtx = makeTokenCtx(farm, hostId, host.rooms[0], ctx);
            return {
                hostId, host, id: picked.id, expr: picked.expr, text: interpolate(picked.text, tCtx),
                heartUp, rewards
            };
        }

        function recordDomainAction(farm, hostId) {
            const n = ensureNpcs(farm);
            if (!isHostUnlocked(farm, hostId)) return { pointsAdded: 0, heartUp: 0, rewards: [] };
            const f = n.friendship[hostId];
            const todayKey = getLocalDateKey(getNow());
            if (!f || f.lastActionDate === todayKey) return { pointsAdded: 0, heartUp: 0, rewards: [] };
            f.lastActionDate = todayKey;
            const res = applyFriendshipPoints(farm, hostId, 3);
            return { pointsAdded: 3, heartUp: res.heartUp, rewards: res.rewards };
        }

        function onRoomAction(farm, roomId, actionType, ctx) {
            const host = getHostForRoom(roomId);
            if (!host) return null;
            const hostId = host.id;
            const nowMs = getNow().getTime();

            let domainRes = { pointsAdded: 0, heartUp: 0, rewards: [] };
            if (actionType !== 'error_hint') {
                domainRes = recordDomainAction(farm, hostId);
            }

            if (nowMs - lastActionSpeechAt < ACTION_THROTTLE_MS && domainRes.heartUp === 0) {
                return { hostId, throttled: true, ...domainRes };
            }
            lastActionSpeechAt = nowMs;

            const dlg = npcs.DIALOGUE[hostId];
            const tCtx = makeTokenCtx(farm, hostId, roomId, ctx);
            if (domainRes.heartUp > 0 && dlg.heartUp && dlg.heartUp[domainRes.heartUp]) {
                const hu = dlg.heartUp[domainRes.heartUp];
                return {
                    hostId, host, throttled: false, id: hu.id, expr: hu.expr,
                    text: interpolate(hu.text, tCtx), ...domainRes
                };
            }

            const pool = (dlg.actions && dlg.actions[actionType]) || (dlg.actions && dlg.actions.error_hint) || [];
            const picked = pickNoRepeat(hostId, pool);
            if (!picked) return null;
            return {
                hostId, host, throttled: false, id: picked.id, expr: picked.expr,
                text: interpolate(picked.text, tCtx), ...domainRes
            };
        }

        function giveGift(farm, hostId, itemId, ctx) {
            const n = ensureNpcs(farm);
            const host = npcs.HOSTS[hostId];
            if (!host) return { ok: false, reason: 'Unknown host' };
            if (!isHostUnlocked(farm, hostId)) return { ok: false, reason: 'Unlock this room first!' };

            const f = n.friendship[hostId];
            const todayKey = getLocalDateKey(getNow());
            if (f.lastGiftDate === todayKey) {
                return { ok: false, reason: 'Already gifted today!' };
            }

            const itemMeta = catalog && catalog.ITEM_MAP && catalog.ITEM_MAP[itemId];
            if (!itemMeta || itemMeta.kind === 'feed') {
                return { ok: false, reason: 'That item cannot be gifted.' };
            }
            const qty = (farm.barn && Number(farm.barn[itemId])) || 0;
            if (qty <= 0) {
                return { ok: false, reason: 'You do not have that item in the barn.' };
            }

            // Deduct 1 item from Storage Barn
            farm.barn[itemId] = qty - 1;
            if (farm.barn[itemId] <= 0) delete farm.barn[itemId];

            const weekKey = getISOWeekKey(getNow());
            const cravingId = getWeeklyCraving(farm, hostId);
            const isCraving = itemId === cravingId && !(f.weeklyCravingWeek === weekKey && f.weeklyCravingDone);
            const isFavorite = host.preferences.favorites.includes(itemId);
            const isNotMyThing = host.preferences.notMyThing.includes(itemId);

            // Repeat-gift fatigue check (strictly consecutive calendar days of exact same item)
            const isConsecutiveRepeat = Boolean(
                f.lastGiftItemId === itemId
                && f.lastGiftDate
                && calendarDaysBetween(f.lastGiftDate, todayKey) === 1
            );
            const nextStreak = isConsecutiveRepeat ? (Number(f.giftRepeatStreak) || 1) + 1 : 1;
            f.lastGiftDate = todayKey;
            f.lastGiftItemId = itemId;
            f.giftRepeatStreak = nextStreak;

            let tier = 'liked';
            let pointsDelta = 10;
            let fatigued = false;

            if (isCraving) {
                tier = 'craving';
                pointsDelta = 30;
                f.weeklyCravingWeek = weekKey;
                f.weeklyCravingDone = true;
            } else if (isFavorite) {
                tier = 'favorite';
                pointsDelta = 20;
            } else if (isNotMyThing) {
                tier = 'not_my_thing';
                pointsDelta = -5;
            }

            if (!isCraving && pointsDelta > 0 && nextStreak >= 2) {
                fatigued = true;
                pointsDelta = nextStreak === 2 ? Math.floor(pointsDelta / 2) : 0;
            }

            if ((isFavorite || isNotMyThing) && !f.discoveredPrefs.includes(itemId)) {
                f.discoveredPrefs.push(itemId);
            }

            const res = applyFriendshipPoints(farm, hostId, pointsDelta);
            const dlg = npcs.DIALOGUE[hostId];
            const tCtx = makeTokenCtx(farm, hostId, host.rooms[0], { ...ctx, itemId });

            let picked;
            if (res.heartUp > 0 && dlg.heartUp && dlg.heartUp[res.heartUp]) {
                picked = dlg.heartUp[res.heartUp];
            } else if (fatigued && dlg.gift.repeat_fatigue) {
                picked = pickNoRepeat(hostId, dlg.gift.repeat_fatigue);
            } else {
                picked = pickNoRepeat(hostId, dlg.gift[tier] || dlg.gift.liked);
            }

            return {
                ok: true,
                hostId,
                itemId,
                tier,
                pointsDelta,
                fatigued,
                heartUp: res.heartUp,
                rewards: res.rewards,
                id: picked.id,
                expr: picked.expr,
                text: interpolate(picked.text, tCtx)
            };
        }

        function getExitGoodbye(farm, roomId, opts) {
            const o = opts || {};
            if (!isRoomUnlocked(farm, roomId)) return null;
            const durationMs = Number(o.durationMs) || 0;
            const actionCount = Number(o.actionCount) || 0;
            if (durationMs < 3000 && actionCount < 1) return null;
            const host = getHostForRoom(roomId);
            if (!host) return null;
            const dlg = npcs.DIALOGUE[host.id];
            const picked = pickNoRepeat(host.id, dlg.goodbye);
            if (!picked) return null;
            const tCtx = makeTokenCtx(farm, host.id, roomId, { playerName: o.playerName });
            return {
                hostId: host.id,
                host,
                id: picked.id,
                expr: picked.expr,
                text: interpolate(picked.text, tCtx)
            };
        }

        function claimFriendLetter(farm) {
            const n = ensureNpcs(farm);
            const letter = n.mailbox.friendLetter;
            if (!letter) return { ok: false, reason: 'No friend letter to claim.' };
            const gift = letter.gift || { type: 'coins', amount: 15 };
            if (gift.type === 'coins') {
                farm.coins = (Number(farm.coins) || 0) + (Number(gift.amount) || 15);
            } else if (gift.type === 'fertilizer') {
                farm.fertilizer = (Number(farm.fertilizer) || 0) + (Number(gift.amount) || 1);
            } else if (gift.type === 'seeds') {
                const seedId = gift.seedId || 'wheat';
                farm.seeds = farm.seeds || {};
                farm.seeds[seedId] = (Number(farm.seeds[seedId]) || 0) + (Number(gift.amount) || 2);
            }
            n.mailbox.friendLetter = null;
            n.mailbox.daysSinceLetter = 0;
            return { ok: true, claimed: letter };
        }

        function claimHolidayCard(farm) {
            const n = ensureNpcs(farm);
            const card = n.mailbox.holidayCard;
            if (!card) return { ok: false, reason: 'No holiday card to claim.' };
            const claimKey = `${card.year}:${card.holidayId}`;
            const gift = card.gift || { coins: 30, fertilizer: 1 };
            if (gift.coins > 0) farm.coins = (Number(farm.coins) || 0) + gift.coins;
            if (gift.fertilizer > 0) farm.fertilizer = (Number(farm.fertilizer) || 0) + gift.fertilizer;
            if (gift.seedId && gift.seedQty > 0) {
                farm.seeds = farm.seeds || {};
                farm.seeds[gift.seedId] = (Number(farm.seeds[gift.seedId]) || 0) + gift.seedQty;
            }
            if (!n.holidayClaimed.includes(claimKey)) {
                n.holidayClaimed.push(claimKey);
            }
            n.mailbox.holidayCard = null;
            return { ok: true, claimed: card };
        }

        function getAlmanacFriendsSummary(farm) {
            const n = ensureNpcs(farm);
            const weekKey = getISOWeekKey(getNow());
            return Object.keys(npcs.HOSTS).map((hostId) => {
                const host = npcs.HOSTS[hostId];
                const f = n.friendship[hostId];
                const heartInfo = getHostHeartInfo(farm, hostId);
                const cravingId = getWeeklyCraving(farm, hostId);
                const discovered = new Set(f.discoveredPrefs || []);
                return {
                    hostId,
                    name: host.name,
                    role: host.role,
                    asset: host.assets.happy,
                    unlocked: isHostUnlocked(farm, hostId),
                    met: n.metHosts.includes(hostId),
                    heartInfo,
                    flair: heartInfo.heart >= 5 ? 'best_friend_crest' : (heartInfo.heart >= 3 ? 'gold_ribbon' : null),
                    favorites: host.preferences.favorites.map((id) => ({
                        id,
                        name: getItemDisplayName(id),
                        known: discovered.has(id)
                    })),
                    notMyThing: host.preferences.notMyThing.map((id) => ({
                        id,
                        name: getItemDisplayName(id),
                        known: discovered.has(id)
                    })),
                    weeklyCraving: {
                        id: cravingId,
                        name: getItemDisplayName(cravingId),
                        done: f.weeklyCravingWeek === weekKey && f.weeklyCravingDone
                    },
                    almanacFact: heartInfo.heart >= 2 && host.milestones[2] ? host.milestones[2].almanacFact : null
                };
            });
        }

        return {
            getHost,
            getHostForRoom,
            isRoomUnlocked,
            isHostUnlocked,
            getHostHeartInfo,
            getActiveHoliday,
            getWeeklyCraving,
            getGiftableInventory,
            getItemDisplayName,
            resolvePlayerName,
            detectRoomState,
            interpolate,
            onFarmEnter,
            enterRoom,
            chatWithHost,
            recordDomainAction,
            onRoomAction,
            giveGift,
            getExitGoodbye,
            claimFriendLetter,
            claimHolidayCard,
            getAlmanacFriendsSummary
        };
    }

    global.ArcadeFarmNpcEngine = Object.freeze({
        create,
        getLocalDateKey,
        getISOWeekKey,
        getTimeBucket
    });
})(typeof window !== 'undefined' ? window : globalThis);
