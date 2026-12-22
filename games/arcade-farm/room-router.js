(function (global) {
    'use strict';

    function getSceneId(kind, targetId) {
        if (kind === 'animal') return `pen_${targetId}`;
        if (kind === 'workshop') return `ws_${targetId}`;
        if (kind === 'barn') return 'storage_barn';
        if (kind === 'orders') return 'order_board';
        if (kind === 'shop') return 'farm_shop';
        return null;
    }

    function getLandmarkReadyCount(lm, farm, nowMs) {
        if (!lm || !farm) return 0;
        const now = nowMs || Date.now();
        if (lm.kind === 'animal') {
            const pen = farm.animals && farm.animals[lm.targetId];
            if (!pen || !pen.unlocked) return 0;
            const ready = Number(pen.readyCount) || 0;
            const finished = (pen.readyAt > 0 && pen.readyAt <= now) ? Math.max(1, Number(pen.count) || 1) : 0;
            return ready + finished;
        }
        if (lm.kind === 'workshop') {
            const ws = farm.workshops && farm.workshops[lm.targetId];
            if (!ws || !ws.unlocked) return 0;
            let count = Array.isArray(ws.readyTray) ? ws.readyTray.length : 0;
            if (Array.isArray(ws.queue)) {
                for (let i = 0; i < ws.queue.length; i++) {
                    if (ws.queue[i] && ws.queue[i].readyAt > 0 && ws.queue[i].readyAt <= now) {
                        count += 1;
                    }
                }
            }
            return count;
        }
        if (lm.kind === 'orders') {
            const slots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
            let count = 0;
            for (let i = 0; i < slots.length; i++) {
                const s = slots[i];
                if (s && Array.isArray(s.items) && s.items.length > 0) {
                    const ok = s.items.every((req) => ((farm.barn && Number(farm.barn[req.id])) || 0) >= req.qty);
                    if (ok) count++;
                }
            }
            return count;
        }
        return 0;
    }

    function computeYardLayout(width, height, catalog) {
        const w = Math.max(320, Number(width) || 1280);
        const h = Math.max(240, Number(height) || 610);
        const cat = catalog || (global.ArcadeDB && global.ArcadeDB.FARM_CATALOG) || {};
        const animalMap = cat.ANIMAL_MAP || {};
        const workshopMap = cat.WORKSHOP_MAP || {};

        function makeLandmark(def) {
            const x = Math.round(def.nx * w);
            const y = Math.round(def.ny * h);
            const lw = Math.round(def.nw * w);
            const lh = Math.round(def.nh * h);
            const hasBubble = def.kind === 'animal' || def.kind === 'workshop' || def.kind === 'orders';
            return {
                id: def.id,
                kind: def.kind,
                targetId: def.targetId,
                sceneId: getSceneId(def.kind, def.targetId),
                label: def.label,
                zone: def.zone,
                x,
                y,
                w: lw,
                h: lh,
                cx: Math.round(x + lw / 2),
                cy: Math.round(y + lh / 2),
                readyBubble: hasBubble
                    ? { x: Math.round(x + lw * 0.84), y: Math.round(y + Math.max(12, lh * 0.14)), r: 20 }
                    : null
            };
        }

        const landmarks = [
            // Top-left roadside (raised horizon ~28% opens taller meadow)
            makeLandmark({
                id: 'storage_barn', kind: 'barn', targetId: 'storage_barn',
                label: 'Storage Barn', zone: 'top-left',
                nx: 0.022, ny: 0.285, nw: 0.104, nh: 0.185
            }),
            makeLandmark({
                id: 'order_board', kind: 'orders', targetId: 'order_board',
                label: 'Order Board', zone: 'top-left',
                nx: 0.134, ny: 0.29, nw: 0.086, nh: 0.165
            }),

            // Left / bottom-left meadow: 4 Animal Pens
            makeLandmark({
                id: 'pen_chicken', kind: 'animal', targetId: 'chicken',
                label: (animalMap.chicken && animalMap.chicken.name) || 'Chicken Coop', zone: 'left-meadow',
                nx: 0.018, ny: 0.495, nw: 0.120, nh: 0.158
            }),
            makeLandmark({
                id: 'pen_cow', kind: 'animal', targetId: 'cow',
                label: (animalMap.cow && animalMap.cow.name) || 'Cow Barn', zone: 'left-meadow',
                nx: 0.018, ny: 0.652, nw: 0.118, nh: 0.158
            }),
            makeLandmark({
                id: 'pen_bee', kind: 'animal', targetId: 'bee',
                label: (animalMap.bee && animalMap.bee.name) || 'Bee Apiary', zone: 'bottom-left',
                nx: 0.140, ny: 0.814, nw: 0.110, nh: 0.166
            }),
            makeLandmark({
                id: 'pen_golden_duck', kind: 'animal', targetId: 'golden_duck',
                label: (animalMap.golden_duck && animalMap.golden_duck.name) || 'Golden Duck Pond', zone: 'bottom-left',
                nx: 0.254, ny: 0.814, nw: 0.112, nh: 0.166
            }),

            // Bottom-right perimeter gap: 11th Landmark — Farm Shop (between Golden Duck Pond & Juice & Jam Press)
            makeLandmark({
                id: 'farm_shop', kind: 'shop', targetId: 'farm_shop',
                label: 'Farm Shop', zone: 'bottom-right',
                nx: 0.680, ny: 0.805, nw: 0.114, nh: 0.176
            }),

            // Top-right / right meadow: 4 Workshops
            makeLandmark({
                id: 'ws_feed_mill', kind: 'workshop', targetId: 'feed_mill',
                label: (workshopMap.feed_mill && workshopMap.feed_mill.name) || 'Feed Mill', zone: 'top-right',
                nx: 0.768, ny: 0.285, nw: 0.100, nh: 0.180
            }),
            makeLandmark({
                id: 'ws_dairy', kind: 'workshop', targetId: 'dairy',
                label: (workshopMap.dairy && workshopMap.dairy.name) || 'Dairy', zone: 'right-ridge',
                nx: 0.876, ny: 0.285, nw: 0.100, nh: 0.178
            }),
            makeLandmark({
                id: 'ws_bakery', kind: 'workshop', targetId: 'bakery',
                label: (workshopMap.bakery && workshopMap.bakery.name) || 'Bakery', zone: 'right-ridge',
                nx: 0.872, ny: 0.495, nw: 0.104, nh: 0.174
            }),
            makeLandmark({
                id: 'ws_juice_press', kind: 'workshop', targetId: 'juice_press',
                label: (workshopMap.juice_press && workshopMap.juice_press.name) || 'Juice & Jam Press', zone: 'right-ridge',
                nx: 0.842, ny: 0.790, nw: 0.112, nh: 0.180
            })
        ];

        // 8 Perimeter Scenic Decor spots (all grounded in meadow, outside enlarged crop diamond & nameplates)
        const decorCoords = [
            { nx: 0.265, ny: 0.34 },
            { nx: 0.720, ny: 0.34 },
            { nx: 0.185, ny: 0.53 },
            { nx: 0.822, ny: 0.53 },
            { nx: 0.185, ny: 0.71 },
            { nx: 0.818, ny: 0.71 },
            { nx: 0.295, ny: 0.74 },
            { nx: 0.745, ny: 0.74 }
        ];
        const decorRadius = Math.max(20, Math.min(28, Math.round(w * 0.022)));
        const decorSpots = decorCoords.map((pt, idx) => ({
            id: `decor_${idx}`,
            kind: 'decor',
            slotIdx: idx,
            x: Math.round(pt.nx * w),
            y: Math.round(pt.ny * h),
            r: decorRadius
        }));

        return { width: w, height: h, landmarks, decorSpots };
    }

    function hitTestYard(x, y, layout, opts) {
        if (!layout || (opts && opts.visitingNeighborId)) return null;
        const farm = opts && opts.farm;
        const nowMs = (opts && opts.nowMs) || Date.now();

        // 1. Check Ready bubbles first on animal pens & workshops that have ready items
        for (let i = 0; i < layout.landmarks.length; i++) {
            const lm = layout.landmarks[i];
            if ((lm.kind === 'animal' || lm.kind === 'workshop') && lm.readyBubble) {
                const readyCount = getLandmarkReadyCount(lm, farm, nowMs);
                if (readyCount > 0) {
                    const dx = x - lm.readyBubble.x;
                    const dy = y - lm.readyBubble.y;
                    if (dx * dx + dy * dy <= (lm.readyBubble.r + 4) * (lm.readyBubble.r + 4)) {
                        return {
                            kind: lm.kind,
                            targetId: lm.targetId,
                            sceneId: lm.sceneId,
                            landmark: lm,
                            isReadyBubble: true
                        };
                    }
                }
            }
        }

        // 2. Check the 10 building/board landmarks
        for (let i = 0; i < layout.landmarks.length; i++) {
            const lm = layout.landmarks[i];
            if (x >= lm.x && x <= lm.x + lm.w && y >= lm.y && y <= lm.y + lm.h) {
                return {
                    kind: lm.kind,
                    targetId: lm.targetId,
                    sceneId: lm.sceneId,
                    landmark: lm,
                    isReadyBubble: false
                };
            }
        }

        // 3. Check the 8 perimeter Scenic Decor spots
        for (let i = 0; i < layout.decorSpots.length; i++) {
            const sp = layout.decorSpots[i];
            const dx = x - sp.x;
            const dy = y - sp.y;
            if (dx * dx + dy * dy <= (sp.r + 4) * (sp.r + 4)) {
                return {
                    kind: 'decor',
                    slotIdx: sp.slotIdx,
                    targetId: sp.slotIdx,
                    spot: sp,
                    isReadyBubble: false
                };
            }
        }

        return null;
    }

    function create(opts) {
        const o = opts || {};
        const catalog = o.catalog || (global.ArcadeDB && global.ArcadeDB.FARM_CATALOG);
        const logic = o.logic || global.FarmLogic;
        const getFarm = typeof o.getFarm === 'function' ? o.getFarm : () => null;
        const getNow = typeof o.getNow === 'function' ? o.getNow : () => Date.now();
        const stopSpeech = typeof o.onStopSpeech === 'function' ? o.onStopSpeech : () => {};

        let activeRoom = null;
        let visitingNeighborId = null;

        function getState() {
            return { activeRoom, visitingNeighborId };
        }

        function openRoom(sceneId) {
            const scene = catalog && catalog.ROOM_SCENES ? catalog.ROOM_SCENES[sceneId] : null;
            if (!scene) return null;
            stopSpeech();
            activeRoom = scene;
            if (typeof o.onOpenRoom === 'function') o.onOpenRoom(scene);
            return scene;
        }

        function closeRoom() {
            if (!activeRoom) return false;
            stopSpeech();
            activeRoom = null;
            if (typeof o.onCloseRoom === 'function') o.onCloseRoom();
            return true;
        }

        function enterNeighborVisit(neighborId) {
            if (!neighborId) return false;
            if (activeRoom) closeRoom();
            stopSpeech();
            visitingNeighborId = String(neighborId);
            if (typeof o.onNeighborVisitChange === 'function') o.onNeighborVisitChange(visitingNeighborId);
            return true;
        }

        function exitNeighborVisit() {
            if (!visitingNeighborId) return false;
            stopSpeech();
            visitingNeighborId = null;
            if (typeof o.onNeighborVisitChange === 'function') o.onNeighborVisitChange(null);
            return true;
        }

        function handleEscape() {
            if (activeRoom) return closeRoom();
            if (visitingNeighborId) return exitNeighborVisit();
            return false;
        }

        function activateLandmark(kind, targetId, extra) {
            if (visitingNeighborId) {
                return { action: 'ignored_neighbor_visit' };
            }
            const farm = getFarm();
            const nowMs = (extra && extra.nowMs) || getNow();
            const isReadyBubble = Boolean(extra && extra.isReadyBubble);

            if (kind === 'decor') {
                const slotIdx = Number(targetId) || 0;
                if (typeof o.onOpenDecor === 'function') o.onOpenDecor(slotIdx);
                return { action: 'open_decor', slotIdx };
            }

            if (kind === 'animal' || kind === 'workshop') {
                const stateObj = kind === 'animal'
                    ? (farm && farm.animals && farm.animals[targetId])
                    : (farm && farm.workshops && farm.workshops[targetId]);
                const locked = !(stateObj && stateObj.unlocked);

                if (isReadyBubble && !locked && logic && logic.hasTool(farm, 'ranchBell')) {
                    const res = logic.collectExteriorReady(farm, kind, targetId, nowMs, catalog);
                    if (res && res.ok) {
                        if (typeof o.onExteriorCollect === 'function') o.onExteriorCollect(res, kind, targetId);
                        return { action: 'exterior_collect', kind, targetId, result: res };
                    }
                }

                const sceneId = getSceneId(kind, targetId);
                const scene = openRoom(sceneId);
                return { action: 'open_room', scene, locked };
            }

            if (kind === 'barn' || kind === 'orders' || kind === 'shop') {
                const sceneId = getSceneId(kind, targetId);
                const scene = openRoom(sceneId);
                return { action: 'open_room', scene, locked: false };
            }

            return { action: 'noop' };
        }

        function activateToolbarBulk(toolId) {
            const farm = getFarm();
            if (logic && !logic.hasTool(farm, toolId)) {
                if (typeof o.onOpenUpgrades === 'function') o.onOpenUpgrades('tools', toolId);
                return { action: 'open_upgrades', tab: 'tools', toolId };
            }
            return { action: 'execute_bulk', toolId };
        }

        return {
            getState,
            openRoom,
            closeRoom,
            enterNeighborVisit,
            exitNeighborVisit,
            handleEscape,
            activateLandmark,
            activateToolbarBulk
        };
    }

    global.ArcadeFarmRoomRouter = {
        getSceneId,
        getLandmarkReadyCount,
        computeYardLayout,
        hitTestYard,
        create
    };
})(typeof window !== 'undefined' ? window : globalThis);
