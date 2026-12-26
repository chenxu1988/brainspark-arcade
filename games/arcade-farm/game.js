(function () {
    'use strict';

    const CAT = window.ArcadeDB && window.ArcadeDB.FARM_CATALOG;
    const NPC_DB = window.ArcadeDB && window.ArcadeDB.FARM_NPCS;
    const LOGIC = window.FarmLogic;
    const ROUTER = window.ArcadeFarmRoomRouter;
    const PROFILE = window.ArcadeProfile;
    const AUDIO = window.ArcadeAudio;
    const SHELL = window.ArcadeShell;
    const VIEWS = window.ArcadeFarmViews;
    const MODALS = window.ArcadeFarmModals;
    const NPC_ENGINE = window.ArcadeFarmNpcEngine || null;
    const NPC_UI = window.ArcadeFarmNpcUI || null;
    const FX = window.ArcadeFX || null;
    const ISO_YARD = window.ArcadeFarmIsoYard || null;

    if (!CAT || !LOGIC || !ROUTER || !PROFILE || !AUDIO || !SHELL || !VIEWS || !MODALS) {
        return;
    }

    const FARM_BGM_TRACKS = {
        farm: {
            src: '../../assets/audio/bgm-farm.mp3',
            volume: 0.24,
            bpm: 108,
            drums: false,
            leadWave: 'triangle',
            bassWave: 'sine',
            lead: [
                'C5', 'E5', 'G5', 'A5', 'G5', 'E5', 'D5', 'E5',
                'F5', 'A5', 'G5', 'E5', 'D5', 'C5', null, null
            ],
            bass: [
                'C3', null, 'G3', null, 'A2', null, 'E3', null,
                'F2', null, 'C3', null, 'G2', null, 'C3', null
            ]
        }
    };

    const sound = new AUDIO.BaseSoundManager(FARM_BGM_TRACKS, 'farm');

    const ui = {
        activeRoom: null,
        shopTab: 'seeds',
        barnFilter: 'all',
        barnSelectedId: null,
        barnSellQty: 1,
        almanacFilter: 'all',
        quickSeedId: 'wheat',
        activeHandTool: null, // null (Inspect) | 'hoe' | 'seeds' | 'water' | 'sickle'
        toolPulseTimer: null,
        seedTargetPlotIdx: null,
        activePopover: null, // { type: 'plot', id }
        selectedAnimalId: null,
        activeRanchTool: null,
        confirmRareFeedKey: null,
        scienceNoteOpen: false,
        habitatPositions: {},
        upgradesTab: 'plots',
        activeNeighbor: 'rosa',
        visitingNeighborId: null,
        decorTab: 'decor',
        selectedDecorId: null,
        activeFact: null,
        isPaused: false,
        toastTimer: null,
        dragLowEnergyNotified: false,
        lunchboxOutsideBound: false,
        tickerId: null
    };

    const $ = (sel) => document.querySelector(sel);
    const els = {
        hubBtn: $('#hub-btn'),
        graphicsToggle: $('#graphics-toggle'),
        bgmToggle: $('#bgm-toggle'),
        soundToggle: $('#sound-toggle'),
        coinsPill: $('#hud-coins'),
        isoCanvas: $('#farm-iso-canvas'),
        themeLabel: $('#farm-theme-label'),
        backdrop: $('#ranch-backdrop'),
        farmYardView: $('#farm-yard-view'),
        roomView: $('#room-view'),
        roomBg: $('#room-bg'),
        roomTitle: $('#room-title'),
        roomSubtitle: $('#room-subtitle'),
        roomHeaderExtra: $('#room-header-extra'),
        roomBody: $('#room-body'),
        npcHostCol: $('#npc-host-col'),
        ranchToolCursor: $('#ranch-tool-cursor'),
        btnBackToYard: $('#btn-back-to-yard'),
        levelBadge: $('#hud-level-badge'),
        xpTrack: $('#hud-xp-track'),
        xpFill: $('#hud-xp-fill'),
        xpLabel: $('#hud-xp-label'),
        starsPill: $('#hud-stars'),
        coinsVal: $('#hud-coins-val'),
        energyBtn: $('#btn-energy'),
        energyVal: $('#hud-energy-val'),
        lunchboxPopover: $('#lunchbox-popover'),
        lunchboxBody: $('#lunchbox-body'),
        lunchboxClose: $('#btn-lunchbox-close'),
        fertPill: $('#hud-fert'),
        fertVal: $('#hud-fert-val'),
        btnUpgrades: $('#btn-upgrades'),
        btnMailbox: $('#btn-mailbox'),
        badgeMailbox: $('#badge-mailbox'),
        btnNeighbors: $('#btn-neighbors'),
        badgeNeighbors: $('#badge-neighbors'),
        btnDecor: $('#btn-decor'),
        btnAlmanac: $('#btn-almanac'),
        handToolDock: $('#hand-tool-dock'),
        dockSeedImg: $('#dock-seed-img'),
        dockSeedName: $('#dock-seed-name'),
        btnHarvestAll: $('#btn-harvest-all'),
        harvestAllCount: $('#harvest-all-count'),
        btnWaterAll: $('#btn-water-all'),
        waterAllCount: $('#water-all-count'),
        yardStatus: $('#yard-status-chip'),
        yardToolbar: document.querySelector('.yard-toolbar'),
        neighborVisitBar: $('#neighbor-visit-bar'),
        neighborVisitPortrait: $('#neighbor-visit-portrait'),
        neighborVisitTitle: $('#neighbor-visit-title'),
        neighborVisitSub: $('#neighbor-visit-sub'),
        neighborVisitProgress: $('#neighbor-visit-progress'),
        btnExitVisit: $('#btn-exit-visit'),
        plotsGrid: $('#plots-grid'),
        yardLandmarksA11y: $('#yard-landmarks-a11y'),
        almanacModal: $('#almanac-modal'),
        almanacFilters: $('#almanac-filters'),
        almanacList: $('#almanac-list'),
        mailboxModal: $('#mailbox-modal'),
        mailboxBody: $('#mailbox-body'),
        seedPopover: $('#seed-popover'),
        seedPopoverTitle: $('#seed-popover-title'),
        seedPopoverSubtitle: $('#seed-popover-subtitle'),
        seedGrid: $('#seed-grid'),
        actionPopover: $('#action-popover'),
        actionPopoverTitle: $('#action-popover-title'),
        actionPopoverBody: $('#action-popover-body'),
        upgradesModal: $('#upgrades-modal'),
        upgradesBody: $('#upgrades-body'),
        neighborsModal: $('#neighbors-modal'),
        neighborTabs: $('#neighbor-tabs'),
        neighborsBody: $('#neighbors-body'),
        decorModal: $('#decor-modal'),
        decorBody: $('#decor-body'),
        factTooltip: $('#fact-tooltip'),
        factTooltipImg: $('#fact-tooltip-img'),
        factTooltipTitle: $('#fact-tooltip-title'),
        factTooltipCat: $('#fact-tooltip-cat'),
        factTooltipText: $('#fact-tooltip-text'),
        factTooltipSpeak: $('#fact-tooltip-speak'),
        factTooltipClose: $('#fact-tooltip-close'),
        floatLayer: $('#float-layer'),
        toastBanner: $('#toast-banner')
    };

    let farm = null;
    let currentStars = 0;
    let isoYard = null;
    let npcEnterDone = false;

    function getActivePlayerName() {
        const name = PROFILE && typeof PROFILE.getActiveUser === 'function' ? PROFILE.getActiveUser() : '';
        return (name && name !== 'Guest') ? name : 'friend';
    }

    const npcEngine = (NPC_ENGINE && NPC_DB) ? NPC_ENGINE.create({ catalog: CAT, npcs: NPC_DB }) : null;
    const npcUI = NPC_UI ? NPC_UI.create({ sound, getPlayerName: getActivePlayerName }) : null;

    function announceHeartUp(res) {
        if (res && res.heartUp > 0) {
            sound.playAction('farm_levelup');
            showToast(`♥ Friendship Heart ${res.heartUp} unlocked!`, true);
        }
    }

    function buildHostRoomContext(scene, nowMs) {
        const activeScene = scene || ui.activeRoom;
        if (!activeScene) return null;
        const t = nowMs || Date.now();
        let ranchShift = null;
        if (activeScene.archetype === 'animal' && LOGIC.isLivestockPen(activeScene.targetId, CAT)) {
            const pen = farm && farm.animals && farm.animals[activeScene.targetId];
            if (pen && pen.unlocked) {
                const hasBell = LOGIC.hasTool(farm, 'ranchBell');
                const active = LOGIC.isRanchShiftActive(farm, t);
                const costCoins = hasBell ? 0 : (CAT.CONSTANTS.RANCH_SHIFT_COST || 25);
                ranchShift = {
                    active,
                    hasBell,
                    costCoins,
                    canHire: active || hasBell || (Number(farm.coins) || 0) >= costCoins
                };
            }
        }
        return {
            roomId: activeScene.id,
            ranchShift
        };
    }

    function syncHostColumnContext() {
        if (!npcEngine || !npcUI || !ui.activeRoom || !els.npcHostCol) return;
        const roomCtx = buildHostRoomContext(ui.activeRoom, Date.now());
        if (typeof npcUI.syncRoomContext === 'function') {
            npcUI.syncRoomContext(els.npcHostCol, farm, npcEngine, roomCtx);
        }
    }

    function hideRanchToolCursor() {
        if (els.ranchToolCursor) {
            els.ranchToolCursor.classList.add('hidden');
        }
    }

    function resetHabitatTransientUi() {
        ui.selectedAnimalId = null;
        ui.activeRanchTool = null;
        ui.confirmRareFeedKey = null;
        ui.scienceNoteOpen = false;
        if (typeof habitatState !== 'undefined' && habitatState) {
            habitatState.sweepActive = false;
            habitatState.sweptKeys.clear();
            habitatState.justSweptKeys.clear();
        }
        hideRanchToolCursor();
    }

    function triggerHostRoomAction(actionType, itemName) {
        if (!npcEngine || !npcUI || !ui.activeRoom || !els.npcHostCol) return;
        roomRouter.recordRoomAction();
        const res = npcEngine.onRoomAction(farm, ui.activeRoom.id, actionType, {
            playerName: getActivePlayerName(),
            itemName
        });
        if (!res) return;
        if (res.pointsAdded > 0 || res.heartUp > 0) commitFarm();
        announceHeartUp(res);
        const roomCtx = buildHostRoomContext(ui.activeRoom, Date.now());
        if (!res.throttled && res.text) {
            npcUI.renderHostColumn(els.npcHostCol, farm, npcEngine, res, true, roomCtx);
        } else {
            syncHostColumnContext();
        }
    }

    function loadState() {
        const profile = PROFILE.loadProfile();
        currentStars = Number(profile.stars) || 0;
        farm = PROFILE.getFarmState();
        const now = Date.now();
        LOGIC.tickFarm(farm, now, CAT);
        LOGIC.refreshOrders(farm, now, PROFILE.getLocalDateKey(new Date(now)), CAT);
        if (npcEngine && !npcEnterDone) {
            npcEnterDone = true;
            npcEngine.onFarmEnter(farm);
        }
        PROFILE.saveFarmState(farm);
    }

    function commitFarm() {
        farm = PROFILE.saveFarmState(farm);
        const profile = PROFILE.loadProfile();
        currentStars = Number(profile.stars) || 0;
    }

    function showToast(msg, isLevelUp = false) {
        if (!els.toastBanner) return;
        els.toastBanner.textContent = msg;
        els.toastBanner.className = isLevelUp ? 'toast-banner levelup' : 'toast-banner';
        if (ui.toastTimer) {
            shell.clearTimer(ui.toastTimer);
            ui.toastTimer = null;
        }
        ui.toastTimer = shell.setTimeout(() => {
            ui.toastTimer = null;
            els.toastBanner.classList.add('hidden');
        }, isLevelUp ? 3400 : 2200);
    }

    function spawnFloat(targetEl, text, variant = 'coin') {
        if (FX && targetEl) {
            const color = variant === 'coin' ? '#fef08a' : (variant === 'xp' ? '#86efac' : '#e0f2fe');
            FX.floatAtElement(targetEl, text, { color });
            return;
        }
        if (!els.floatLayer || !targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = `float-pop ${variant}`;
        el.textContent = text;
        el.style.left = `${rect.left + rect.width / 2}px`;
        el.style.top = `${rect.top + rect.height * 0.35}px`;
        els.floatLayer.appendChild(el);
        shell.setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 1200);
    }

    function spawnWaterSplash(targetEl) {
        if (FX && targetEl) {
            FX.burstAtElement(targetEl, 'water', { count: 12 });
            return;
        }
        if (!els.floatLayer || !targetEl) return;
        const rect = targetEl.getBoundingClientRect();
        const el = document.createElement('div');
        el.className = 'water-splash';
        el.style.left = `${rect.left + rect.width / 2}px`;
        el.style.top = `${rect.top + rect.height * 0.45}px`;
        el.innerHTML = `<img src="${VIEWS.assetUrl('fx-water-drop.png')}" alt="" class="water-splash-drop">`;
        els.floatLayer.appendChild(el);
        shell.setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 650);
    }

    function announceLevelUp(res) {
        if (res && res.leveledUp) {
            sound.playAction('farm_levelup');
            showToast(`Farm Level ${res.newLevel}! +${res.levelBonusCoins} Farm Coins`, true);
            if (FX) {
                if (els.levelBadge) {
                    FX.react(els.levelBadge, 'pop');
                    FX.burstAtElement(els.levelBadge, 'confetti', { count: 30 });
                    FX.floatAtElement(els.levelBadge, `🎉 Level ${res.newLevel}!`, { color: '#fef08a' });
                }
                if (els.coinsPill) {
                    FX.flyToTarget(els.levelBadge || els.isoCanvas, els.coinsPill, {
                        iconSrc: VIEWS.assetUrl('icon-coin.png'),
                        count: 5
                    });
                }
            }
        }
    }

    function hasOpenModal() {
        return !els.seedPopover.classList.contains('hidden')
            || !els.actionPopover.classList.contains('hidden')
            || !els.upgradesModal.classList.contains('hidden')
            || !els.neighborsModal.classList.contains('hidden')
            || !els.decorModal.classList.contains('hidden')
            || (els.lunchboxPopover && !els.lunchboxPopover.classList.contains('hidden'))
            || (els.almanacModal && !els.almanacModal.classList.contains('hidden'))
            || (els.mailboxModal && !els.mailboxModal.classList.contains('hidden'));
    }

    function handleLunchboxOutsideClick(e) {
        if (!els.lunchboxPopover || els.lunchboxPopover.classList.contains('hidden')) return;
        if (els.lunchboxPopover.contains(e.target) || (els.energyBtn && els.energyBtn.contains(e.target))) return;
        closeLunchbox();
    }

    function closeLunchbox() {
        if (els.lunchboxPopover) els.lunchboxPopover.classList.add('hidden');
        if (els.energyBtn) els.energyBtn.setAttribute('aria-expanded', 'false');
        if (ui.lunchboxOutsideBound) {
            document.removeEventListener('click', handleLunchboxOutsideClick);
            ui.lunchboxOutsideBound = false;
        }
    }

    function openLunchbox() {
        if (!els.lunchboxPopover) return;
        VIEWS.renderLunchbox(getCtx());
        els.lunchboxPopover.classList.remove('hidden');
        if (els.energyBtn) els.energyBtn.setAttribute('aria-expanded', 'true');
        if (!ui.lunchboxOutsideBound) {
            document.addEventListener('click', handleLunchboxOutsideClick);
            ui.lunchboxOutsideBound = true;
        }
    }

    function closeAllModals() {
        els.seedPopover.classList.add('hidden');
        els.actionPopover.classList.add('hidden');
        els.upgradesModal.classList.add('hidden');
        els.neighborsModal.classList.add('hidden');
        els.decorModal.classList.add('hidden');
        closeLunchbox();
        if (els.almanacModal) els.almanacModal.classList.add('hidden');
        if (els.mailboxModal) els.mailboxModal.classList.add('hidden');
        ui.seedTargetPlotIdx = null;
        ui.activePopover = null;
        ui.selectedDecorId = null;
        sound.stopSpeech();
    }

    function getCtx() {
        return { farm, currentStars, ui, els, CAT, LOGIC, PROFILE, sound, hasOpenModal, closeAllModals, npcEngine, npcUI };
    }

    // ---- Room View & Farm Yard Router Seam ----

    const roomRouter = ROUTER.create({
        catalog: CAT,
        logic: LOGIC,
        getFarm: () => farm,
        getNow: () => Date.now(),
        onStopSpeech: () => sound.stopSpeech(),
        onOpenRoom(scene) {
            ui.activeRoom = scene;
            resetHabitatTransientUi();
            if (isoYard) isoYard.pause();
            if (npcUI) npcUI.clearFarewellToast();
            sound.playClick();
            renderAll();
            syncHabitatLoop();
            if (npcEngine && npcUI && els.npcHostCol) {
                const entry = npcEngine.enterRoom(farm, scene.id, { playerName: getActivePlayerName() });
                if (entry) {
                    commitFarm();
                    announceHeartUp(entry);
                    npcUI.renderHostColumn(els.npcHostCol, farm, npcEngine, entry, true, buildHostRoomContext(scene, Date.now()));
                }
            }
            if (els.btnBackToYard) els.btnBackToYard.focus({ preventScroll: true });
        },
        onCloseRoom(info) {
            const closingInfo = info || {};
            ui.activeRoom = null;
            resetHabitatTransientUi();
            stopHabitatLoop();
            sound.playClick();
            if (npcUI) npcUI.cleanup();
            if (isoYard && !ui.isPaused) isoYard.resume();
            renderAll();
            if (npcEngine && npcUI && closingInfo.scene) {
                const bye = npcEngine.getExitGoodbye(farm, closingInfo.scene.id, {
                    durationMs: closingInfo.durationMs,
                    actionCount: closingInfo.actionCount,
                    playerName: getActivePlayerName()
                });
                if (bye) npcUI.showFarewellToast(bye);
            }
        },
        onExteriorCollect(res, kind, targetId) {
            commitFarm();
            sound.playAction(kind === 'animal' ? 'farm_animal' : 'farm_craft');
            const pt = isoYard ? isoYard.getLandmarkScreenPoint(kind, targetId) : null;
            const label = kind === 'animal'
                ? `+${res.qty} ${CAT.ANIMAL_MAP[targetId].productName} (+${res.xpEarned} XP)`
                : `+${res.collectedCount} Crafted (+${res.xpEarned} XP)`;
            if (FX && pt) {
                FX.burst(pt.x, pt.y, 'sparkle', { count: 18 });
                FX.floatText(pt.x, pt.y - 16, label, { color: '#86efac' });
            }
            showToast(`Ranch Bell collected ${label}!`);
            announceLevelUp(res);
            renderAll();
        },
        onOpenUpgrades(tab) {
            ui.upgradesTab = tab || 'tools';
            MODALS.renderUpgradesModal(getCtx());
            els.upgradesModal.classList.remove('hidden');
            sound.playClick();
        },
        onOpenDecor(slotIdx) {
            ui.decorTab = 'decor';
            ui.selectedDecorId = null;
            MODALS.renderDecorModal(getCtx());
            els.decorModal.classList.remove('hidden');
            sound.playClick();
            const target = els.decorBody && els.decorBody.querySelector(`[data-decor-slot="${slotIdx}"]`);
            if (target) target.focus();
        },
        onNeighborVisitChange(neighborId) {
            ui.visitingNeighborId = neighborId;
            renderAll();
        }
    });

    function renderAll(opts) {
        const skipRoomView = Boolean(opts && opts.skipRoomView);
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        LOGIC.refreshOrders(farm, nowMs, PROFILE.getLocalDateKey(new Date(nowMs)), CAT);
        const ctx = getCtx();
        VIEWS.renderHud(ctx);
        VIEWS.renderToolbar(ctx, nowMs);
        VIEWS.renderPlots(ctx, nowMs);
        VIEWS.renderLandmarksA11y(ctx, nowMs);
        syncNeighborVisitView(nowMs);
        if (!skipRoomView) {
            VIEWS.renderRoomView(ctx, nowMs);
        }
        if (isoYard && typeof isoYard.setActiveTool === 'function') {
            isoYard.setActiveTool(ui.activeHandTool, buildActiveToolMeta());
        }
        if (isoYard && !ui.activeRoom) isoYard.update(farm, nowMs);
        if (els.almanacModal && !els.almanacModal.classList.contains('hidden')) {
            VIEWS.renderAlmanac(ctx);
        }
        if (!els.actionPopover.classList.contains('hidden')) {
            MODALS.renderActionPopover(ctx, nowMs);
        }
        if (!els.neighborsModal.classList.contains('hidden')) {
            MODALS.renderNeighborsModal(ctx);
        }
        if (els.lunchboxPopover && !els.lunchboxPopover.classList.contains('hidden')) {
            VIEWS.renderLunchbox(ctx);
        }
    }

    function syncNeighborVisitView(nowMs) {
        if (!ui.visitingNeighborId) {
            if (els.yardToolbar) els.yardToolbar.classList.remove('hidden');
            if (els.neighborVisitBar) els.neighborVisitBar.classList.add('hidden');
            if (isoYard) isoYard.setVisitMode(null);
            return;
        }
        const neighbor = CAT.NEIGHBOR_MAP[ui.visitingNeighborId];
        if (!neighbor) {
            roomRouter.exitNeighborVisit();
            return;
        }
        const today = PROFILE.getLocalDateKey(new Date(nowMs || Date.now()));
        const nStatus = LOGIC.getNeighborStatus(farm, today, CAT);
        const st = nStatus.neighbors.find((x) => x.id === neighbor.id);
        if (!st || !st.unlocked) {
            roomRouter.exitNeighborVisit();
            return;
        }
        if (els.yardToolbar) els.yardToolbar.classList.add('hidden');
        if (els.neighborVisitBar) els.neighborVisitBar.classList.remove('hidden');
        if (els.neighborVisitPortrait) els.neighborVisitPortrait.src = VIEWS.assetUrl(neighbor.portrait);
        if (els.neighborVisitTitle) els.neighborVisitTitle.textContent = `Visiting ${neighbor.name}'s Farm`;
        if (els.neighborVisitSub) {
            els.neighborVisitSub.textContent = st.allDone
                ? `"${neighbor.greeting}" — All chores done for today!`
                : 'Click the glowing chore badges on the isometric plots to help!';
        }
        if (els.neighborVisitProgress) els.neighborVisitProgress.textContent = `${st.doneCount} / ${st.totalChores} Helped`;
        if (els.backdrop && neighbor.backdrop) {
            els.backdrop.style.backgroundImage = `url('${VIEWS.assetUrl(neighbor.backdrop)}')`;
        }
        if (isoYard) isoYard.setVisitMode({ neighbor, status: st });
    }

    function enterNeighborVisit(neighborId) {
        const neighbor = CAT.NEIGHBOR_MAP[neighborId];
        if (!neighbor) return;
        closeAllModals();
        roomRouter.enterNeighborVisit(neighbor.id);
    }

    function exitNeighborVisit() {
        if (!ui.visitingNeighborId) return;
        sound.playClick();
        roomRouter.exitNeighborVisit();
    }

    function handleNeighborCanvasChore(choreIdx, pt) {
        if (!ui.visitingNeighborId) return;
        const nowMs = Date.now();
        const today = PROFILE.getLocalDateKey(new Date(nowMs));
        const res = LOGIC.doNeighborChore(farm, ui.visitingNeighborId, choreIdx, today, nowMs, CAT);
        if (res.ok) {
            if (npcEngine && (ui.visitingNeighborId === 'rosa' || ui.visitingNeighborId === 'leo')) {
                const domRes = npcEngine.recordDomainAction(farm, ui.visitingNeighborId);
                announceHeartUp(domRes);
            }
            commitFarm();
            if (FX && pt) {
                FX.burst(pt.x, pt.y, res.freeFertilizer > 0 ? 'confetti' : 'water', { count: res.freeFertilizer > 0 ? 28 : 16 });
                FX.floatText(
                    pt.x,
                    pt.y - 16,
                    res.freeFertilizer > 0 ? '+1 Free Fertilizer!' : `+${res.coinsEarned} 🪙 · +${res.xpEarned} XP`,
                    { color: res.freeFertilizer > 0 ? '#86efac' : '#fef08a' }
                );
                if (els.coinsPill) {
                    FX.flyToTarget(pt, els.coinsPill, {
                        iconSrc: VIEWS.assetUrl(res.freeFertilizer > 0 ? 'icon-fertilizer.png' : 'icon-coin.png'),
                        count: res.freeFertilizer > 0 ? 4 : 3
                    });
                }
                if (els.neighborVisitPortrait) FX.react(els.neighborVisitPortrait, 'wobble');
            }
            if (res.freeFertilizer > 0) {
                sound.playAction('farm_fertilize');
                showToast('3/3 Neighbor Chores done! +1 Free Fertilizer earned!');
            } else {
                sound.playAction('farm_water');
            }
            announceLevelUp(res);
            renderAll();
        } else {
            sound.playError();
            if (res.reason) showToast(res.reason);
        }
    }

    // ---- Farm Actions ----

    function spendStarsAndCommit(onApply) {
        const res = onApply();
        if (!res || !res.ok) {
            sound.playError();
            if (res && res.reason) showToast(res.reason);
            return false;
        }
        if (res.starCost > 0) {
            const spend = PROFILE.spendStarsForFarm(res.starCost);
            if (!spend.ok) {
                loadState();
                renderAll();
                showToast(spend.reason);
                return false;
            }
        }
        commitFarm();
        return res;
    }

    function applyActionResult(res, sfx, toastMsg) {
        if (res && res.ok) {
            commitFarm();
            if (sfx) sound.playAction(sfx);
            if (toastMsg) showToast(toastMsg);
            renderAll();
            return true;
        }
        sound.playError();
        if (res && res.reason) showToast(res.reason);
        return false;
    }

    function clearToolPulse() {
        if (ui.toolPulseTimer) {
            shell.clearTimer(ui.toolPulseTimer);
            ui.toolPulseTimer = null;
        }
        if (els.handToolDock) {
            els.handToolDock.querySelectorAll('.hand-tool-btn.tool-pulse').forEach((b) => b.classList.remove('tool-pulse'));
        }
    }

    function pulseHandTool(toolId) {
        if (!els.handToolDock || !toolId) return;
        clearToolPulse();
        const btn = els.handToolDock.querySelector(`[data-hand-tool="${toolId}"]`);
        if (!btn) return;
        // Force reflow so rapid clicks re-trigger the pulse animation
        void btn.offsetWidth;
        btn.classList.add('tool-pulse');
        ui.toolPulseTimer = shell.setTimeout(() => {
            ui.toolPulseTimer = null;
            btn.classList.remove('tool-pulse');
        }, 1100);
    }

    function buildActiveToolMeta() {
        if (ui.activeHandTool !== 'seeds') return null;
        const crop = CAT.CROP_MAP[ui.quickSeedId] || CAT.CROPS[0];
        const qty = (farm && crop && typeof LOGIC.getSeedCount === 'function')
            ? LOGIC.getSeedCount(farm, crop.id)
            : 0;
        return {
            sprite: crop ? crop.sprite : 'crop-wheat.png',
            badgeText: `×${qty}`,
            isEmpty: qty <= 0
        };
    }

    function setActiveHandTool(toolId) {
        ui.activeHandTool = toolId || null;
        if (isoYard && typeof isoYard.setActiveTool === 'function') {
            isoYard.setActiveTool(ui.activeHandTool, buildActiveToolMeta());
        }
        renderAll();
    }

    function openPlotPopover(plotIdx, nowMs) {
        ui.activePopover = { type: 'plot', id: plotIdx };
        MODALS.renderActionPopover(getCtx(), nowMs);
        els.actionPopover.classList.remove('hidden');
        sound.playClick();
    }

    function getNeededToolForPlot(plot, nowMs) {
        if (!plot || !plot.unlocked) return null;
        if (!plot.cropId) {
            if (plot.soilState === 'stubble') return { tool: 'hoe', hint: 'Equip Hoe (1) to clear stubble!' };
            if (plot.soilState !== 'tilled') return { tool: 'hoe', hint: 'Equip Hoe (1) to till soil first!' };
            return { tool: 'seeds', hint: 'Equip Seeds (2) to plant!' };
        }
        if (nowMs >= plot.readyAt) {
            return { tool: 'sickle', hint: 'Equip Sickle (4) to harvest!' };
        }
        if (!plot.watered) {
            return { tool: 'water', hint: 'Equip Watering Can (3) to water (-10% time)!' };
        }
        return null;
    }

    function notifyLowEnergy(res, isDrag) {
        if (isDrag) {
            if (ui.dragLowEnergyNotified) return;
            ui.dragLowEnergyNotified = true;
        }
        sound.playClick();
        showToast((res && res.reason) || 'Out of energy! Eat a snack in your Lunchbox or play a learning game to recharge!');
    }

    function handlePlotClick(plotIdx, btnEl, opts = {}) {
        const isDrag = Boolean(opts && opts.isDrag);
        if (!isDrag) {
            ui.dragLowEnergyNotified = false;
        } else if (ui.dragLowEnergyNotified) {
            return;
        }
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        const plot = farm.plots[plotIdx];
        if (!plot) return;

        if (!plot.unlocked) {
            if (isDrag) return;
            ui.upgradesTab = 'plots';
            MODALS.renderUpgradesModal(getCtx());
            els.upgradesModal.classList.remove('hidden');
            sound.playClick();
            return;
        }

        // Direct 1-tap Plot Event clear (works with any Hand Tool or Inspect mode)
        if (plot.plotEvent && plot.plotEvent.type) {
            const evSpec = LOGIC.getPlotEventSpec(plot.plotEvent.type, CAT);
            const res = LOGIC.clearPlotEvent(farm, plotIdx, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_water');
                const pt = isoYard ? isoYard.getPlotScreenPoint(plotIdx) : null;
                const clearText = res.emergencyFree
                    ? `${evSpec ? evSpec.actionLabel : 'Cleared'}! (0 Energy)`
                    : `${evSpec ? evSpec.actionLabel : 'Cleared'}! +${res.xpEarned} XP`;
                if (FX && pt) {
                    FX.burst(pt.x, pt.y, 'sparkle', { count: 14 });
                    FX.floatText(pt.x, pt.y - 16, clearText, { color: res.emergencyFree ? '#fde68a' : '#86efac' });
                } else {
                    spawnFloat(btnEl, clearText, 'xp');
                }
                if (isoYard) isoYard.bouncePlot(plotIdx);
                showToast(res.emergencyFree
                    ? `Cleared ${evSpec ? evSpec.name : 'Plot Event'} to save your crop (0 Energy -> 0 XP).`
                    : `Cleared ${evSpec ? evSpec.name : 'Plot Event'}! (+${res.xpEarned} Farm XP)`);
                announceLevelUp(res);
                renderAll();
            }
            return;
        }

        const isEmpty = !plot.cropId;
        const soilState = plot.soilState || 'untilled';
        const isReady = !isEmpty && nowMs >= plot.readyAt;
        const isGrowing = !isEmpty && nowMs < plot.readyAt;
        const tool = ui.activeHandTool;

        // Inspect mode (no Hand Tool equipped)
        if (!tool) {
            if (isDrag) return;
            if (isGrowing) {
                openPlotPopover(plotIdx, nowMs);
                return;
            }
            const need = getNeededToolForPlot(plot, nowMs);
            if (need) {
                sound.playClick();
                showToast(need.hint);
                pulseHandTool(need.tool);
            }
            return;
        }

        // Tool 1: Hoe (clears stubble + tills untilled soil)
        if (tool === 'hoe') {
            if (isEmpty && soilState !== 'tilled') {
                const res = LOGIC.tillPlot(farm, plotIdx, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_plant');
                    const pt = isoYard ? isoYard.getPlotScreenPoint(plotIdx) : null;
                    const label = res.fromState === 'stubble' ? 'Cleared & Tilled!' : 'Tilled!';
                    if (FX && pt) {
                        FX.burst(pt.x, pt.y, 'dust', { count: 10 });
                        FX.floatText(pt.x, pt.y - 12, label, { color: '#fde68a' });
                    } else {
                        spawnFloat(btnEl, label, 'xp');
                    }
                    if (isoYard) isoYard.bouncePlot(plotIdx);
                    renderAll();
                } else if (res.code === 'LOW_ENERGY') {
                    notifyLowEnergy(res, isDrag);
                }
                return;
            }
        }

        // Tool 2: Seeds (plants active seed on tilled plot)
        if (tool === 'seeds') {
            if (isEmpty && soilState === 'tilled') {
                const res = LOGIC.plantCrop(farm, plotIdx, ui.quickSeedId, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_plant');
                    const pt = isoYard ? isoYard.getPlotScreenPoint(plotIdx) : null;
                    if (FX && pt) {
                        FX.burst(pt.x, pt.y, 'plant');
                        FX.floatText(pt.x, pt.y - 12, '🌱 Planted!', { color: '#86efac' });
                    } else {
                        spawnFloat(btnEl, 'Planted!', 'xp');
                    }
                    if (isoYard) isoYard.bouncePlot(plotIdx);
                    renderAll();
                } else if (res.code === 'LOW_ENERGY') {
                    notifyLowEnergy(res, isDrag);
                } else if (!isDrag) {
                    ui.seedTargetPlotIdx = plotIdx;
                    MODALS.renderSeedModal(getCtx());
                    els.seedPopover.classList.remove('hidden');
                    sound.playClick();
                }
                return;
            }
        }

        // Tool 3: Watering Can (waters unwatered growing crop)
        if (tool === 'water') {
            if (isGrowing && !plot.watered) {
                const res = LOGIC.waterPlot(farm, plotIdx, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_water');
                    const pt = isoYard ? isoYard.getPlotScreenPoint(plotIdx) : null;
                    if (FX && pt) {
                        FX.burst(pt.x, pt.y, 'water', { count: 12 });
                        FX.floatText(pt.x, pt.y - 12, '💧 -10% Time', { color: '#bae6fd' });
                    } else {
                        spawnWaterSplash(btnEl);
                    }
                    if (isoYard) isoYard.bouncePlot(plotIdx);
                    renderAll();
                } else if (res.code === 'LOW_ENERGY') {
                    notifyLowEnergy(res, isDrag);
                }
                return;
            }
        }

        // Tool 4: Sickle (harvests ready crop)
        if (tool === 'sickle') {
            if (isReady) {
                const res = LOGIC.harvestPlot(farm, plotIdx, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_harvest');
                    const crop = CAT.CROP_MAP[res.cropId];
                    if (res.byproductId && CAT.ITEM_MAP[res.byproductId]) {
                        showToast(`Bonus: +1 ${CAT.ITEM_MAP[res.byproductId].name} for cows!`);
                    }
                    const pt = isoYard ? isoYard.getPlotScreenPoint(plotIdx) : null;
                    if (FX && pt) {
                        FX.burst(pt.x, pt.y, 'harvest');
                        FX.floatText(
                            pt.x,
                            pt.y - 16,
                            res.soilBonusCoins > 0 ? `+${res.soilBonusCoins} 🪙` : `+1 ${crop.name} (+${res.xpEarned} XP)`,
                            { color: res.soilBonusCoins > 0 ? '#fef08a' : '#86efac' }
                        );
                        if (res.soilBonusCoins > 0 && els.coinsPill) {
                            FX.flyToTarget(pt, els.coinsPill, {
                                iconSrc: VIEWS.assetUrl('icon-coin.png'),
                                count: 3
                            });
                        }
                    } else {
                        spawnFloat(
                            btnEl,
                            res.soilBonusCoins > 0
                                ? `+${res.soilBonusCoins} Farm Coins Soil Bonus!`
                                : `+1 ${crop.name} (+${res.xpEarned} XP)`,
                            res.soilBonusCoins > 0 ? 'coin' : 'xp'
                        );
                    }
                    if (isoYard) isoYard.bouncePlot(plotIdx);
                    announceLevelUp(res);
                    renderAll();
                }
                return;
            }
        }

        // Mismatch during drag-sweep -> silently skip (no toast spam)
        if (isDrag) return;

        // Clicking an already-watered growing plot opens Action Popover (Fertilizer / Star Instant / Science Note)
        if (isGrowing && plot.watered) {
            openPlotPopover(plotIdx, nowMs);
            return;
        }

        const need = getNeededToolForPlot(plot, nowMs);
        if (need) {
            sound.playClick();
            showToast(need.hint);
            pulseHandTool(need.tool);
        }
    }

    function handleHarvestAll() {
        const route = roomRouter.activateToolbarBulk('harvester');
        if (route.action !== 'execute_bulk') return;
        const res = LOGIC.harvestAllPlots(farm, Date.now(), CAT);
        if (res.ok) {
            commitFarm();
            sound.playAction('farm_harvest');
            const skipNote = res.skippedEventsCount > 0
                ? ` (${res.skippedEventsCount} skipped — clear Plot Events first!)`
                : '';
            showToast((res.soilBonusCoins > 0
                ? `Harvested ${res.harvestedCount} crops! (+${res.soilBonusCoins} Soil Bonus Farm Coins)`
                : `Harvested ${res.harvestedCount} crop${res.harvestedCount === 1 ? '' : 's'} into Storage Barn!`) + skipNote);
            if (FX && els.isoCanvas) {
                FX.burstAtElement(els.isoCanvas, 'harvest', { count: 24 });
                if (els.coinsPill) {
                    FX.flyToTarget(els.isoCanvas, els.coinsPill, {
                        iconSrc: VIEWS.assetUrl('icon-coin.png'),
                        count: Math.min(5, res.harvestedCount + 1)
                    });
                }
            }
            announceLevelUp(res);
            renderAll();
        } else if (res.skippedEventsCount > 0) {
            sound.playClick();
            showToast(res.reason || 'Clear active Plot Events before using Harvest All!');
        }
    }

    function handleWaterAll() {
        const route = roomRouter.activateToolbarBulk('sprinkler');
        if (route.action !== 'execute_bulk') return;
        const res = LOGIC.waterAllPlots(farm, Date.now(), CAT);
        if (res.ok) {
            commitFarm();
            sound.playAction('farm_water');
            showToast(`Watered ${res.wateredCount} plot${res.wateredCount === 1 ? '' : 's'} (-10% growth time)!`);
            renderAll();
            res.wateredIndices.forEach((idx) => {
                if (FX && isoYard) {
                    const pt = isoYard.getPlotScreenPoint(idx);
                    FX.burst(pt.x, pt.y, 'water', { count: 10 });
                    isoYard.bouncePlot(idx);
                } else {
                    const tile = els.plotsGrid.querySelector(`[data-plot-idx="${idx}"]`);
                    if (tile) spawnWaterSplash(tile);
                }
            });
        }
    }

    // ---- Event Wiring ----

    if (els.handToolDock) {
        els.handToolDock.addEventListener('click', (e) => {
            const swapBtn = e.target.closest('[data-open-seed-picker]');
            if (swapBtn) {
                ui.seedTargetPlotIdx = null;
                MODALS.renderSeedModal(getCtx());
                els.seedPopover.classList.remove('hidden');
                sound.playClick();
                return;
            }
            const toolBtn = e.target.closest('[data-hand-tool]');
            if (!toolBtn) return;
            const nextTool = toolBtn.dataset.handTool;
            sound.playClick();
            if (nextTool === 'seeds') {
                if (ui.activeHandTool === 'seeds') {
                    ui.seedTargetPlotIdx = null;
                    MODALS.renderSeedModal(getCtx());
                    els.seedPopover.classList.remove('hidden');
                } else {
                    setActiveHandTool('seeds');
                }
                return;
            }
            setActiveHandTool(ui.activeHandTool === nextTool ? null : nextTool);
        });
    }

    els.btnHarvestAll.addEventListener('click', handleHarvestAll);
    els.btnWaterAll.addEventListener('click', handleWaterAll);

    if (els.btnBackToYard) {
        els.btnBackToYard.addEventListener('click', () => {
            roomRouter.closeRoom();
        });
    }

    els.btnUpgrades.addEventListener('click', () => {
        MODALS.renderUpgradesModal(getCtx());
        els.upgradesModal.classList.remove('hidden');
        sound.playClick();
    });

    if (els.btnNeighbors) {
        els.btnNeighbors.addEventListener('click', () => {
            MODALS.renderNeighborsModal(getCtx());
            els.neighborsModal.classList.remove('hidden');
            sound.playClick();
        });
    }

    if (els.btnDecor) {
        els.btnDecor.addEventListener('click', () => {
            ui.selectedDecorId = null;
            MODALS.renderDecorModal(getCtx());
            els.decorModal.classList.remove('hidden');
            sound.playClick();
        });
    }

    if (els.btnAlmanac && els.almanacModal) {
        els.btnAlmanac.addEventListener('click', () => {
            VIEWS.renderAlmanac(getCtx());
            els.almanacModal.classList.remove('hidden');
            sound.playClick();
        });
    }

    els.plotsGrid.addEventListener('click', (e) => {
        const tile = e.target.closest('[data-plot-idx]');
        if (tile) handlePlotClick(Number(tile.dataset.plotIdx), tile);
    });

    if (els.yardLandmarksA11y) {
        els.yardLandmarksA11y.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-lm-kind]');
            if (!btn) return;
            roomRouter.activateLandmark(btn.dataset.lmKind, btn.dataset.lmTarget, {
                isReadyBubble: btn.dataset.lmReady === '1'
            });
        });
    }

    function selectBarnItem(nextId, nowMs) {
        if (!nextId) return;
        if (ui.barnSelectedId !== nextId) {
            ui.barnSelectedId = nextId;
            ui.barnSellQty = 1;
            sound.stopSpeech();
        }
        VIEWS.renderRoomView(getCtx(), nowMs || Date.now());
    }

    // Room View Header & Body Delegated Events (all 5 archetypes)
    if (els.roomHeaderExtra) {
        els.roomHeaderExtra.addEventListener('click', (e) => {
            if (e.target.closest('[data-toggle-science-note]')) {
                ui.scienceNoteOpen = !ui.scienceNoteOpen;
                if (!ui.scienceNoteOpen) sound.stopSpeech();
                sound.playClick();
                VIEWS.renderRoomView(getCtx(), Date.now());
                return;
            }
            if (e.target.closest('[data-go-orders]')) {
                roomRouter.openRoom('order_board');
                return;
            }
            const goBarnBtn = e.target.closest('[data-go-barn]');
            if (goBarnBtn) {
                ui.barnFilter = goBarnBtn.dataset.goBarn || 'all';
                roomRouter.openRoom('storage_barn');
                return;
            }
            const shopTabBtn = e.target.closest('[data-shop-tab]');
            if (shopTabBtn) {
                ui.shopTab = shopTabBtn.dataset.shopTab === 'animals' ? 'animals' : 'seeds';
                sound.playClick();
                VIEWS.renderRoomView(getCtx(), Date.now());
                return;
            }
            const filterBtn = e.target.closest('[data-filter]');
            if (!filterBtn) return;
            ui.barnFilter = filterBtn.dataset.filter;
            ui.barnSellQty = 1;
            sound.stopSpeech();
            sound.playClick();
            VIEWS.renderRoomView(getCtx(), Date.now());
        });
    }

    function handleHireLeo(hireLeoBtn, nowMs) {
        const res = LOGIC.hireRanchLeoShift(farm, nowMs, CAT);
        if (res.ok) {
            commitFarm();
            sound.playAction('farm_animal');
            if (FX && hireLeoBtn) FX.burstAtElement(hireLeoBtn, 'sparkle', { count: 16 });
            const parts = [];
            if (res.fedCount > 0) parts.push(`fed ${res.fedCount}`);
            if (res.wateredCount > 0) parts.push(`watered ${res.wateredCount}`);
            if (res.pettedCount > 0) parts.push(`petted ${res.pettedCount}`);
            let msg = parts.length > 0
                ? `Ranger Leo ${parts.join(', ')} animal(s)!`
                : 'Ranger Leo checked in — all animals are already cared for!';
            if (res.maturedCount > 0) msg += ` 🎉 ${res.maturedCount} grew up!`;
            if (res.missingFeeds && res.missingFeeds.length > 0) {
                const names = res.missingFeeds.map((pid) => (CAT.ANIMAL_MAP[pid] && CAT.ANIMAL_MAP[pid].name) || pid).join(', ');
                msg += ` Missing feed for: ${names}.`;
            }
            showToast(msg);
            renderAll();
            triggerHostRoomAction('feed', 'your animals');
        } else {
            sound.playError();
            if (res.reason) showToast(res.reason);
        }
    }

    function collectAnimalWithFeedback(penId, animalId, sourceEl, nowMs) {
        const res = LOGIC.collectAnimal(farm, penId, animalId, nowMs, CAT);
        if (res.ok) {
            commitFarm();
            sound.playAction('farm_animal');
            const meta = CAT.ITEM_MAP[res.productId] || { name: res.productId };
            if (FX && sourceEl) {
                FX.burstAtElement(sourceEl, 'sparkle', { count: 16 });
                FX.floatAtElement(sourceEl, `+1 ${meta.name} (+${res.xpEarned} XP)`, { color: res.quality === 'gold' ? '#fde047' : '#86efac' });
            }
            announceLevelUp(res);
            showToast(`Collected ${meta.name}! (+${res.xpEarned} XP)`);
            renderAll();
            triggerHostRoomAction('collect', meta.name);
            return true;
        }
        sound.playError();
        if (res.reason) showToast(res.reason);
        return false;
    }

    function executeAnimalFeed(penId, animalId, feedId, sourceEl, nowMs) {
        const res = LOGIC.feedAnimal(farm, penId, animalId, feedId, nowMs, CAT);
        if (res.ok) {
            ui.confirmRareFeedKey = null;
            commitFarm();
            sound.playAction('farm_animal');
            const isFavOrMilled = res.isMilled || res.isFavorite;
            if (FX && sourceEl) {
                FX.burstAtElement(sourceEl, res.matured || isFavOrMilled ? 'sparkle' : 'plant', { count: res.matured ? 20 : (isFavOrMilled ? 14 : 10) });
                FX.floatAtElement(sourceEl, res.matured ? 'Grew up! 🎉' : `+${res.bondGain} ♥`, { color: res.matured ? '#fde047' : '#f472b6' });
            }
            const tierNote = res.isMilled ? ' · Milled fast boost!' : (res.isFavorite ? ' · Favorite crop!' : '');
            showToast(res.matured ? `🎉 Your animal grew up into an adult! (+${res.bondGain} Bond)` : `Fed! (+${res.bondGain} Animal Bond${tierNote})`);
            renderAll();
            if (isFavOrMilled) triggerHabitatBurst(animalId, 2600);
            triggerHostRoomAction('feed', res.matured ? 'grown animal' : 'animal');
        } else {
            sound.playError();
            if (res.reason) showToast(res.reason);
            triggerHostRoomAction('error_hint');
        }
    }

    function toggleRanchTool(toolId) {
        if (!toolId) {
            ui.activeRanchTool = null;
            hideRanchToolCursor();
            VIEWS.renderRoomView(getCtx(), Date.now());
            return;
        }
        const nextTool = ui.activeRanchTool === toolId ? null : toolId;
        ui.activeRanchTool = nextTool;
        if (nextTool) {
            ui.selectedAnimalId = null;
            ui.confirmRareFeedKey = null;
            const penId = ui.activeRoom && ui.activeRoom.targetId;
            const spCfg = penId && CAT.LIVESTOCK_CONFIG && CAT.LIVESTOCK_CONFIG.SPECIES && CAT.LIVESTOCK_CONFIG.SPECIES[penId];
            if (els.ranchToolCursor && spCfg && spCfg.ranchTool) {
                els.ranchToolCursor.textContent = spCfg.ranchTool.icon || '🪣';
            }
        } else {
            hideRanchToolCursor();
        }
        VIEWS.renderRoomView(getCtx(), Date.now());
    }

    if (els.roomBody) {
        els.roomBody.addEventListener('click', (e) => {
            const nowMs = Date.now();

            // Cross-room navigation shortcuts (Farm Shop, Animal Pens, Barn -> Plant)
            const goShopBtn = e.target.closest('[data-go-shop]');
            if (goShopBtn) {
                ui.shopTab = goShopBtn.dataset.goShop === 'animals' ? 'animals' : 'seeds';
                roomRouter.openRoom('farm_shop');
                return;
            }
            const goPenBtn = e.target.closest('[data-go-pen]');
            if (goPenBtn) {
                roomRouter.openRoom(`pen_${goPenBtn.dataset.goPen}`);
                return;
            }
            const plantFromBarnBtn = e.target.closest('[data-plant-seed-from-barn]');
            if (plantFromBarnBtn) {
                ui.quickSeedId = plantFromBarnBtn.dataset.plantSeedFromBarn;
                ui.activeHandTool = 'seeds';
                roomRouter.closeRoom();
                return;
            }

            const buyHayBtn = e.target.closest('[data-buy-hay]');
            if (buyHayBtn) {
                const qty = Number(buyHayBtn.dataset.buyHay) || 1;
                const res = LOGIC.buyHay(farm, qty, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('coin');
                    if (FX) {
                        FX.burstAtElement(buyHayBtn, 'sparkle', { count: 8 });
                        FX.floatAtElement(buyHayBtn, `+${qty} Hay`, { color: '#fde68a' });
                    }
                    showToast(`Bought ×${qty} Hay for your cows!`);
                    renderAll();
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                }
                return;
            }

            // Farm Shop Room actions
            const buySeedBtn = e.target.closest('[data-buy-seed]');
            if (buySeedBtn) {
                const cropId = buySeedBtn.dataset.buySeed;
                const qty = Number(buySeedBtn.dataset.buyQty) || 1;
                const res = LOGIC.buySeeds(farm, cropId, qty, nowMs, CAT);
                if (res.ok) {
                    const crop = CAT.CROP_MAP[cropId];
                    if (!farm.seeds[ui.quickSeedId]) ui.quickSeedId = cropId;
                    commitFarm();
                    sound.playAction('coin');
                    if (FX) {
                        FX.burstAtElement(buySeedBtn, 'sparkle', { count: 10 });
                        FX.floatAtElement(buySeedBtn, `+${qty} ${crop ? crop.name : ''} Seeds`, { color: '#86efac' });
                    }
                    showToast(`Bought ×${qty} ${crop ? crop.name : cropId} Seeds!`);
                    renderAll();
                    triggerHostRoomAction('buy', crop ? crop.name : cropId);
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const shopUnlockExotic = e.target.closest('[data-shop-unlock-exotic]');
            if (shopUnlockExotic) {
                const cropId = shopUnlockExotic.dataset.shopUnlockExotic;
                if (spendStarsAndCommit(() => LOGIC.unlockExoticCrop(farm, cropId, currentStars, nowMs, CAT))) {
                    sound.playAction('farm_levelup');
                    showToast(`Unlocked ${CAT.CROP_MAP[cropId].name} Seeds!`);
                    if (FX) FX.burstAtElement(shopUnlockExotic, 'confetti', { count: 22 });
                    renderAll();
                    triggerHostRoomAction('unlock', CAT.CROP_MAP[cropId].name);
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            if (e.target.closest('[data-claim-emergency-seeds]')) {
                const res = LOGIC.claimEmergencySeeds(farm, nowMs, CAT);
                if (res.ok) {
                    ui.quickSeedId = res.cropId;
                    commitFarm();
                    sound.playAction('farm_levelup');
                    showToast(`Sunny Rosa gifted +${res.qty} Wheat Seeds!`);
                    renderAll();
                    triggerHostRoomAction('buy', 'Wheat Seeds');
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const shopBuyAnimal = e.target.closest('[data-shop-buy-animal]');
            if (shopBuyAnimal) {
                const penId = shopBuyAnimal.dataset.shopBuyAnimal;
                const spec = CAT.ANIMAL_MAP[penId];
                const res = LOGIC.buyAnimal(farm, penId, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_animal');
                    if (FX) {
                        FX.burstAtElement(shopBuyAnimal, 'confetti', { count: 18 });
                        FX.floatAtElement(shopBuyAnimal, `+1 ${spec.animalName}!`, { color: '#fef08a' });
                    }
                    showToast(`Bought a ${spec.animalName} for ${spec.name}!`);
                    renderAll();
                    triggerHostRoomAction('buy', spec.animalName);
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                    triggerHostRoomAction('error_hint');
                }
                return;
            }

            // Animal Pen Room actions
            const buyPenBtn = e.target.closest('[data-buy-pen]');
            if (buyPenBtn) {
                const penId = buyPenBtn.dataset.buyPen;
                const spec = CAT.ANIMAL_MAP[penId];
                if (spendStarsAndCommit(() => LOGIC.buyAnimalPen(farm, penId, currentStars, nowMs, CAT))) {
                    sound.playAction('farm_animal');
                    showToast(`Built ${spec.name}!`);
                    if (FX) FX.burstAtElement(buyPenBtn, 'confetti', { count: 22 });
                    renderAll();
                    syncHabitatLoop();
                    triggerHostRoomAction('unlock', spec.name);
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const ranchToolBtn = e.target.closest('[data-ranch-tool]');
            if (ranchToolBtn) {
                sound.playClick();
                toggleRanchTool(ranchToolBtn.dataset.ranchTool);
                return;
            }
            const renameBtn = e.target.closest('[data-rename-animal]');
            if (renameBtn) {
                const [penId, animalId, currentName] = String(renameBtn.dataset.renameAnimal || '').split('|');
                const nextName = window.prompt('Give your animal a friendly name (max 18 letters):', currentName || '');
                if (nextName !== null) {
                    const res = LOGIC.renameAnimal(farm, penId, animalId, nextName, nowMs, CAT);
                    if (res.ok) {
                        commitFarm();
                        sound.playAction('click');
                        showToast(`Renamed to ${res.name}!`);
                        renderAll();
                    } else if (res.reason) {
                        showToast(res.reason);
                    }
                }
                return;
            }
            const selectAnimalBtn = e.target.closest('[data-select-animal]');
            if (selectAnimalBtn) {
                const nextId = selectAnimalBtn.dataset.selectAnimal || null;
                const scene = ui.activeRoom;
                const penId = scene && scene.archetype === 'animal' ? scene.targetId : null;
                const spCfg = penId && CAT.LIVESTOCK_CONFIG.SPECIES && CAT.LIVESTOCK_CONFIG.SPECIES[penId];
                // When Ranch Tool (e.g., Milk Pail) is equipped on a tool-mode habitat, tapping animal harvests or nudges
                if (ui.activeRanchTool && spCfg && spCfg.collectMode === 'tool' && selectAnimalBtn.classList.contains('habitat-animal')) {
                    const list = LOGIC.ensureLivestockList(farm, penId, nowMs, CAT);
                    const targetAnimal = list.find((a) => a && a.id === nextId);
                    if (targetAnimal && targetAnimal.readyQuality) {
                        collectAnimalWithFeedback(penId, nextId, selectAnimalBtn, nowMs);
                    } else if (targetAnimal) {
                        sound.playClick();
                        const spec = CAT.ANIMAL_MAP[penId];
                        const prodName = (spec && spec.productName) || 'Milk';
                        showToast(`${targetAnimal.name} has no ${prodName} ready right now — tap ${spCfg.ranchTool ? spCfg.ranchTool.label : 'tool'} again to care!`);
                    }
                    return;
                }
                ui.confirmRareFeedKey = null;
                ui.selectedAnimalId = (ui.selectedAnimalId === nextId) ? null : nextId;
                sound.playClick();
                renderAll();
                return;
            }
            if (e.target.closest('[data-close-animal-popover]')) {
                ui.selectedAnimalId = null;
                ui.confirmRareFeedKey = null;
                sound.playClick();
                renderAll();
                return;
            }
            const feedPillBtn = e.target.closest('[data-feed-pill]');
            if (feedPillBtn) {
                const [penId, animalId, feedId] = String(feedPillBtn.dataset.feedPill || '').split('|');
                const isRare = feedPillBtn.dataset.rareFeed === '1';
                const rareKey = `${animalId}|${feedId}`;
                if (isRare && ui.confirmRareFeedKey !== rareKey) {
                    ui.confirmRareFeedKey = rareKey;
                    sound.playClick();
                    const meta = (CAT.ITEM_MAP && CAT.ITEM_MAP[feedId]) || { name: feedId };
                    showToast(`Tap ${meta.name} once more to confirm feeding a Rare crop!`);
                    VIEWS.renderRoomView(getCtx(), nowMs);
                    return;
                }
                executeAnimalFeed(penId, animalId, feedId, feedPillBtn, nowMs);
                return;
            }
            const waterAnimalBtn = e.target.closest('[data-water-animal]');
            if (waterAnimalBtn) {
                const [penId, animalId] = String(waterAnimalBtn.dataset.waterAnimal || '').split('|');
                const res = LOGIC.waterAnimal(farm, penId, animalId, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_water');
                    if (FX) {
                        FX.burstAtElement(waterAnimalBtn, 'sparkle', { count: 8 });
                        FX.floatAtElement(waterAnimalBtn, `+${res.bondGain} ♥`, { color: '#7dd3fc' });
                    }
                    showToast(`Fresh water given! (+${res.bondGain} Animal Bond)`);
                    renderAll();
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                }
                return;
            }
            const petAnimalBtn = e.target.closest('[data-pet-animal]');
            if (petAnimalBtn) {
                const [penId, animalId] = String(petAnimalBtn.dataset.petAnimal || '').split('|');
                const res = LOGIC.petAnimal(farm, penId, animalId, nowMs, CAT);
                if (res.ok) {
                    sound.playAction('farm_animal');
                    if (res.cosmetic) {
                        if (FX) {
                            FX.burstAtElement(petAnimalBtn, 'sparkle', { count: 10 });
                            FX.floatAtElement(petAnimalBtn, '💖 Happy!', { color: '#fb7185' });
                        }
                        showToast('Happy pet! (Already earned daily Animal Bond today)');
                    } else {
                        commitFarm();
                        if (FX) {
                            FX.burstAtElement(petAnimalBtn, 'sparkle', { count: 12 });
                            FX.floatAtElement(petAnimalBtn, `💖 +${res.bondGain}`, { color: '#fb7185' });
                        }
                        showToast(`Petted happily! (+${res.bondGain} Animal Bond)`);
                        renderAll();
                    }
                    triggerHabitatBurst(animalId, 1600);
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                }
                return;
            }
            const collectAnimalBtn = e.target.closest('[data-collect-animal]');
            if (collectAnimalBtn) {
                const key = String(collectAnimalBtn.dataset.collectAnimal || '');
                if (habitatState.justSweptKeys && habitatState.justSweptKeys.has(key)) {
                    habitatState.justSweptKeys.delete(key);
                    return;
                }
                const [penId, animalId] = key.split('|');
                collectAnimalWithFeedback(penId, animalId, collectAnimalBtn, nowMs);
                return;
            }
            const collectPenBtn = e.target.closest('[data-room-collect-pen]');
            if (collectPenBtn) {
                const penId = collectPenBtn.dataset.roomCollectPen;
                const spec = CAT.ANIMAL_MAP[penId];
                const res = LOGIC.collectAnimalPen(farm, penId, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_animal');
                    if (FX) {
                        FX.burstAtElement(collectPenBtn, 'sparkle', { count: 18 });
                        FX.floatAtElement(collectPenBtn, `+${res.qty} ${spec.productName} (+${res.xpEarned} XP)`, { color: '#86efac' });
                    }
                    announceLevelUp(res);
                    renderAll();
                    triggerHostRoomAction('collect', spec.productName);
                }
                return;
            }
            const feedPenBtn = e.target.closest('[data-room-feed-pen]');
            if (feedPenBtn) {
                const penId = feedPenBtn.dataset.roomFeedPen;
                const spec = CAT.ANIMAL_MAP[penId];
                if (applyActionResult(LOGIC.feedAnimalPen(farm, penId, nowMs, CAT), 'farm_animal', `Fed ${spec.name}!`)) {
                    if (FX) FX.burstAtElement(feedPenBtn, 'plant', { count: 12 });
                    triggerHostRoomAction('feed', spec.name);
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            if (e.target.closest('[data-go-feed-mill]')) {
                roomRouter.openRoom('ws_feed_mill');
                return;
            }
            const penFert = e.target.closest('[data-pen-fert]');
            if (penFert) {
                if (applyActionResult(LOGIC.fertilizeAnimalPen(farm, penFert.dataset.penFert, nowMs, CAT), 'farm_fertilize')) {
                    triggerHostRoomAction('fertilize');
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const penInst = e.target.closest('[data-pen-instant]');
            if (penInst) {
                if (spendStarsAndCommit(() => LOGIC.instantFinishAnimalPen(farm, penInst.dataset.penInstant, nowMs, currentStars, CAT))) {
                    sound.playAction('farm_animal');
                    renderAll();
                    triggerHostRoomAction('fertilize');
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }

            // Workshop Room actions
            const buyWsBtn = e.target.closest('[data-buy-ws]');
            if (buyWsBtn) {
                const wsId = buyWsBtn.dataset.buyWs;
                if (applyActionResult(LOGIC.buyWorkshop(farm, wsId, nowMs, CAT), 'farm_craft', `Built ${CAT.WORKSHOP_MAP[wsId].name}!`)) {
                    triggerHostRoomAction('unlock', CAT.WORKSHOP_MAP[wsId].name);
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const collectWsBtn = e.target.closest('[data-collect-ws]');
            if (collectWsBtn) {
                const res = LOGIC.collectWorkshopTray(farm, collectWsBtn.dataset.collectWs, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_craft');
                    if (FX) {
                        FX.burstAtElement(collectWsBtn, 'sparkle', { count: 16 });
                        FX.floatAtElement(collectWsBtn, `+${res.collectedCount} Crafted (+${res.xpEarned} XP)`, { color: '#86efac' });
                    }
                    announceLevelUp(res);
                    renderAll();
                    triggerHostRoomAction('collect', 'crafted goods');
                }
                return;
            }
            const slotWsBtn = e.target.closest('[data-slot-ws]');
            if (slotWsBtn) {
                const res = spendStarsAndCommit(() => LOGIC.upgradeWorkshopSlot(farm, slotWsBtn.dataset.slotWs, currentStars, nowMs, CAT));
                if (res) {
                    sound.playAction('farm_craft');
                    showToast(`Expanded queue to ${res.slots} slots!`);
                    renderAll();
                    triggerHostRoomAction('buy', 'workshop slot');
                }
                return;
            }
            const fertWsBtn = e.target.closest('[data-fert-ws]');
            if (fertWsBtn) {
                if (applyActionResult(LOGIC.fertilizeWorkshop(farm, fertWsBtn.dataset.fertWs, nowMs, CAT), 'farm_fertilize')) {
                    triggerHostRoomAction('fertilize');
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const instWsBtn = e.target.closest('[data-instant-ws]');
            if (instWsBtn) {
                if (spendStarsAndCommit(() => LOGIC.instantFinishWorkshop(farm, instWsBtn.dataset.instantWs, nowMs, currentStars, CAT))) {
                    sound.playAction('farm_craft');
                    renderAll();
                    triggerHostRoomAction('fertilize');
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const craftBtn = e.target.closest('[data-craft-recipe]');
            if (craftBtn) {
                const recipe = CAT.RECIPE_MAP[craftBtn.dataset.craftRecipe];
                if (recipe && applyActionResult(LOGIC.queueCraft(farm, recipe.workshopId, recipe.id, nowMs, CAT), 'farm_craft')) {
                    if (FX) {
                        FX.react(craftBtn, 'squish');
                        FX.burstAtElement(craftBtn, 'dust', { count: 8 });
                    }
                    triggerHostRoomAction('craft', recipe.name);
                } else {
                    triggerHostRoomAction('error_hint');
                }
                return;
            }

            // Storage Barn Room actions
            const barnSelectBtn = e.target.closest('[data-barn-select]');
            if (barnSelectBtn) {
                sound.playClick();
                selectBarnItem(barnSelectBtn.dataset.barnSelect, nowMs);
                return;
            }
            const stepBtn = e.target.closest('[data-sell-step]');
            if (stepBtn) {
                const delta = Number(stepBtn.dataset.sellStep) || 0;
                ui.barnSellQty = (Number(ui.barnSellQty) || 1) + delta;
                sound.playClick();
                VIEWS.renderRoomView(getCtx(), nowMs);
                return;
            }
            const factBtn = e.target.closest('[data-fact-id]');
            if (factBtn) {
                MODALS.showFactTooltip(getCtx(), factBtn.dataset.factId);
                sound.playClick();
                return;
            }
            const sellBtn = e.target.closest('[data-sell-item]');
            if (sellBtn) {
                const itemId = sellBtn.dataset.sellItem;
                const res = LOGIC.sellFromBarn(farm, itemId, Number(sellBtn.dataset.sellQty) || 1, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('coin');
                    ui.barnSellQty = 1;
                    if (!farm.barn || !farm.barn[itemId]) {
                        sound.stopSpeech();
                    }
                    if (FX) {
                        FX.burstAtElement(sellBtn, 'sparkle', { count: 10 });
                        FX.floatAtElement(sellBtn, `+${res.coinsEarned} 🪙`, { color: '#fef08a' });
                        if (els.coinsPill) {
                            FX.flyToTarget(sellBtn, els.coinsPill, { iconSrc: VIEWS.assetUrl('icon-coin.png'), count: 2 });
                        }
                    } else {
                        spawnFloat(sellBtn, `+${res.coinsEarned} 🪙`, 'coin');
                    }
                    renderAll();
                    const soldMeta = CAT.ITEM_MAP && CAT.ITEM_MAP[itemId];
                    triggerHostRoomAction('sell', soldMeta ? soldMeta.name : itemId);
                }
                return;
            }

            // Order Board Room actions
            const deliverBtn = e.target.closest('[data-deliver-order]');
            if (deliverBtn) {
                const idx = Number(deliverBtn.dataset.deliverOrder);
                const res = LOGIC.fulfillOrder(farm, idx, nowMs, PROFILE.getLocalDateKey(new Date(nowMs)), CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_harvest');
                    if (FX) {
                        FX.burstAtElement(deliverBtn, 'confetti', { count: 22 });
                        FX.floatAtElement(deliverBtn, `+${res.coinsEarned} 🪙 · +${res.xpEarned} XP`, { color: '#fef08a' });
                        if (els.coinsPill) {
                            FX.flyToTarget(deliverBtn, els.coinsPill, { iconSrc: VIEWS.assetUrl('icon-coin.png'), count: 4 });
                        }
                        if (els.levelBadge) FX.react(els.levelBadge, 'pop');
                    }
                    announceLevelUp(res);
                    renderAll();
                    triggerHostRoomAction('fulfill_order');
                } else {
                    sound.playError();
                    if (res.reason) showToast(res.reason);
                    triggerHostRoomAction('error_hint');
                }
                return;
            }
            const discardBtn = e.target.closest('[data-discard-order]');
            if (discardBtn) {
                const res = LOGIC.discardOrder(farm, Number(discardBtn.dataset.discardOrder), nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playClick();
                    showToast('Order skipped — new request in 15m.');
                    renderAll();
                }
            }
        });
        els.roomBody.addEventListener('contextmenu', (e) => {
            if (ui.activeRanchTool) {
                e.preventDefault();
                sound.playClick();
                toggleRanchTool(null);
            }
        });

        els.roomBody.addEventListener('pointerdown', (e) => {
            if (e.button && e.button !== 0) return;
            const stage = e.target.closest('[data-habitat-stage]');
            if (!stage || stage.dataset.collectMode !== 'ground_drop') return;
            if (e.target.closest('[data-habitat-popover]') || e.target.closest('[data-habitat-dock]')) return;
            habitatState.sweepActive = true;
            habitatState.sweptKeys.clear();
            habitatState.sweepOriginX = e.clientX;
            habitatState.sweepOriginY = e.clientY;
        });

        els.roomBody.addEventListener('pointermove', (e) => {
            if (ui.activeRanchTool && els.ranchToolCursor && e.pointerType !== 'touch' && !isMotionReduced()) {
                const roomRect = els.roomView ? els.roomView.getBoundingClientRect() : null;
                if (roomRect) {
                    els.ranchToolCursor.style.left = `${Math.round(e.clientX - roomRect.left + 14)}px`;
                    els.ranchToolCursor.style.top = `${Math.round(e.clientY - roomRect.top + 12)}px`;
                    els.ranchToolCursor.classList.remove('hidden');
                }
            }
            if (!habitatState.sweepActive) return;
            const movedDist = Math.hypot(e.clientX - habitatState.sweepOriginX, e.clientY - habitatState.sweepOriginY);
            if (movedDist < 8) return;
            const hit = document.elementFromPoint(e.clientX, e.clientY);
            const dropBtn = hit && hit.closest ? hit.closest('[data-ground-drop]') : null;
            if (!dropBtn) return;
            const key = String(dropBtn.dataset.groundDrop || '');
            if (!key || habitatState.sweptKeys.has(key)) return;
            habitatState.sweptKeys.add(key);
            habitatState.justSweptKeys.add(key);
            const [penId, animalId] = key.split('|');
            collectAnimalWithFeedback(penId, animalId, dropBtn, Date.now());
        });

        els.roomBody.addEventListener('pointerleave', () => {
            hideRanchToolCursor();
        });
    }

    if (els.npcHostCol && npcEngine && npcUI) {
        els.npcHostCol.addEventListener('click', (e) => {
            const hireLeoBtn = e.target.closest('[data-hire-leo]');
            if (hireLeoBtn) {
                handleHireLeo(hireLeoBtn, Date.now());
                return;
            }
            if (e.target.closest('[data-go-feed-mill]')) {
                roomRouter.openRoom('ws_feed_mill');
                return;
            }
            const hostShopBtn = e.target.closest('[data-go-shop]');
            if (hostShopBtn) {
                ui.shopTab = hostShopBtn.dataset.goShop === 'animals' ? 'animals' : 'seeds';
                roomRouter.openRoom('farm_shop');
                return;
            }
            if (e.target.closest('[data-npc-go-yard]')) {
                roomRouter.closeRoom();
                return;
            }
            const hostId = npcUI.getCurrentHostId();
            if (!hostId) return;
            if (e.target.closest('[data-npc-hear]')) {
                npcUI.speakCurrentLine();
                return;
            }
            if (e.target.closest('[data-npc-toggle-gift]')) {
                sound.playClick();
                npcUI.toggleGiftPicker(els.npcHostCol, farm, npcEngine);
                return;
            }
            if (e.target.closest('[data-npc-close-gift]')) {
                sound.playClick();
                npcUI.toggleGiftPicker(els.npcHostCol, farm, npcEngine, false);
                return;
            }
            const giveBtn = e.target.closest('[data-npc-give-gift]');
            if (giveBtn) {
                const itemId = giveBtn.dataset.npcGiveGift;
                const res = npcEngine.giveGift(farm, hostId, itemId, { playerName: getActivePlayerName() });
                npcUI.toggleGiftPicker(els.npcHostCol, farm, npcEngine, false);
                if (res && res.ok) {
                    roomRouter.recordRoomAction();
                    commitFarm();
                    sound.playAction('coin');
                    announceHeartUp(res);
                    renderAll();
                    npcUI.renderHostColumn(els.npcHostCol, farm, npcEngine, {
                        hostId,
                        host: NPC_DB.HOSTS[hostId],
                        expr: res.expr,
                        text: res.text,
                        locked: false
                    }, true, buildHostRoomContext(ui.activeRoom, Date.now()));
                } else if (res && res.reason) {
                    sound.playError();
                    showToast(res.reason);
                }
                return;
            }
            if (e.target.closest('[data-npc-chat]')) {
                roomRouter.recordRoomAction();
                const chatRes = npcEngine.chatWithHost(farm, hostId, { playerName: getActivePlayerName() });
                if (chatRes) {
                    if (chatRes.heartUp > 0) commitFarm();
                    announceHeartUp(chatRes);
                    npcUI.renderHostColumn(els.npcHostCol, farm, npcEngine, chatRes, true, buildHostRoomContext(ui.activeRoom, Date.now()));
                }
            }
        });
    }

    if (els.btnMailbox && els.mailboxModal && npcEngine && npcUI) {
        els.btnMailbox.addEventListener('click', () => {
            closeAllModals();
            npcUI.renderMailboxModal(els.mailboxBody, farm, npcEngine);
            els.mailboxModal.classList.remove('hidden');
            sound.playClick();
        });
    }

    if (els.mailboxBody && npcEngine && npcUI) {
        els.mailboxBody.addEventListener('click', (e) => {
            if (e.target.closest('[data-claim-holiday-card]')) {
                const res = npcEngine.claimHolidayCard(farm);
                if (res && res.ok) {
                    commitFarm();
                    sound.playAction('farm_levelup');
                    showToast('🎉 Holiday gift claimed! Check your Farm Coins & Fertilizer!');
                    npcUI.renderMailboxModal(els.mailboxBody, farm, npcEngine);
                    renderAll();
                }
                return;
            }
            if (e.target.closest('[data-claim-friend-letter]')) {
                const res = npcEngine.claimFriendLetter(farm);
                if (res && res.ok) {
                    commitFarm();
                    sound.playAction('coin');
                    showToast('💌 Friend Letter gift claimed!');
                    npcUI.renderMailboxModal(els.mailboxBody, farm, npcEngine);
                    renderAll();
                }
            }
        });
    }

    if (els.almanacFilters) {
        els.almanacFilters.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-almanac-filter]');
            if (!btn) return;
            ui.almanacFilter = btn.dataset.almanacFilter;
            els.almanacFilters.querySelectorAll('.barn-filter').forEach((b) => b.classList.toggle('active', b === btn));
            sound.stopSpeech();
            sound.playClick();
            VIEWS.renderAlmanac(getCtx());
        });
    }

    if (els.factTooltipSpeak) {
        els.factTooltipSpeak.addEventListener('click', () => {
            if (ui.activeFact) sound.speak(`${ui.activeFact.title}. ${ui.activeFact.text}`, true);
        });
    }

    if (els.factTooltipClose) {
        els.factTooltipClose.addEventListener('click', () => {
            MODALS.hideFactTooltip(getCtx());
            sound.playClick();
        });
    }

    if (els.btnExitVisit) {
        els.btnExitVisit.addEventListener('click', exitNeighborVisit);
    }

    MODALS.bindModalEvents({
        getCtx,
        commitFarm,
        spendStarsAndCommit,
        applyActionResult,
        showToast,
        spawnFloat,
        spawnWaterSplash,
        announceLevelUp,
        renderAll,
        openRoom: (sceneId) => roomRouter.openRoom(sceneId),
        closeAllModals,
        enterNeighborVisit,
        setActiveHandTool,
        bouncePlot: (idx) => { if (isoYard) isoYard.bouncePlot(idx); }
    });

    document.addEventListener('click', (e) => {
        const speakBtn = e.target.closest('[data-speak-fact]');
        if (speakBtn) {
            if (speakBtn.dataset.speakFact) sound.speak(speakBtn.dataset.speakFact, true);
            return;
        }
        if (e.target.closest('[data-close-modal]') || (e.target.classList && e.target.classList.contains('farm-modal-backdrop'))) {
            closeAllModals();
            sound.playClick();
        }
    });

    // ---- Keyboard Navigation (Tab, Arrow keys, Enter/Space, Esc) ----
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!els.decorModal.classList.contains('hidden') && ui.selectedDecorId) {
                e.preventDefault();
                e.stopPropagation();
                ui.selectedDecorId = null;
                MODALS.renderDecorModal(getCtx());
                return;
            }
            if (hasOpenModal()) {
                e.preventDefault();
                e.stopPropagation();
                closeAllModals();
                return;
            }
            if (els.factTooltip && !els.factTooltip.classList.contains('hidden')) {
                e.preventDefault();
                e.stopPropagation();
                MODALS.hideFactTooltip(getCtx());
                return;
            }
            if (ui.scienceNoteOpen) {
                e.preventDefault();
                e.stopPropagation();
                ui.scienceNoteOpen = false;
                sound.stopSpeech();
                sound.playClick();
                VIEWS.renderRoomView(getCtx(), Date.now());
                return;
            }
            if (ui.activeRanchTool) {
                e.preventDefault();
                e.stopPropagation();
                sound.playClick();
                toggleRanchTool(null);
                return;
            }
            if (ui.selectedAnimalId) {
                e.preventDefault();
                e.stopPropagation();
                ui.selectedAnimalId = null;
                ui.confirmRareFeedKey = null;
                renderAll();
                return;
            }
            if (roomRouter.handleEscape()) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            if (ui.activeHandTool) {
                e.preventDefault();
                e.stopPropagation();
                setActiveHandTool(null);
                sound.playClick();
            }
            return;
        }

        const active = document.activeElement;
        if (!active) return;

        if ((e.key === 'Enter' || e.key === ' ') && active.dataset && active.dataset.factId) {
            e.preventDefault();
            e.stopPropagation();
            MODALS.showFactTooltip(getCtx(), active.dataset.factId);
            sound.playClick();
            return;
        }

        if (!els.decorModal.classList.contains('hidden') && active.dataset && active.dataset.decorSlot !== undefined) {
            const sIdx = Number(active.dataset.decorSlot);
            let nextSlot = null;
            if (e.key === 'ArrowRight') nextSlot = (sIdx + 1) % 8;
            else if (e.key === 'ArrowLeft') nextSlot = (sIdx + 7) % 8;
            else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') nextSlot = (sIdx + 4) % 8;
            if (nextSlot !== null) {
                e.preventDefault();
                const target = els.decorBody.querySelector(`[data-decor-slot="${nextSlot}"]`);
                if (target) target.focus();
            }
            return;
        }

        if (!hasOpenModal() && ui.activeRoom && ui.activeRoom.archetype === 'barn' && active.dataset && active.dataset.barnSelect) {
            const crates = Array.from(els.roomBody.querySelectorAll('[data-barn-select]'));
            const curIdx = crates.indexOf(active);
            if (curIdx !== -1) {
                let nextIdx = null;
                if (e.key === 'ArrowRight') nextIdx = (curIdx + 1) % crates.length;
                else if (e.key === 'ArrowLeft') nextIdx = (curIdx - 1 + crates.length) % crates.length;
                else if (e.key === 'ArrowDown') nextIdx = Math.min(crates.length - 1, curIdx + 4);
                else if (e.key === 'ArrowUp') nextIdx = Math.max(0, curIdx - 4);
                if (nextIdx !== null && nextIdx !== curIdx) {
                    e.preventDefault();
                    const nextCrate = crates[nextIdx];
                    selectBarnItem(nextCrate.dataset.barnSelect, Date.now());
                    const restored = els.roomBody.querySelector(`[data-barn-select="${ui.barnSelectedId}"]`);
                    if (restored) restored.focus({ preventScroll: true });
                }
            }
            return;
        }

        if (!hasOpenModal() && ui.activeRoom && ui.activeRoom.archetype === 'animal' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const tag = active.tagName ? active.tagName.toLowerCase() : '';
            if (e.key === '1' && tag !== 'input' && tag !== 'textarea') {
                const penId = ui.activeRoom.targetId;
                const pen = farm && farm.animals && farm.animals[penId];
                const spCfg = CAT.LIVESTOCK_CONFIG && CAT.LIVESTOCK_CONFIG.SPECIES && CAT.LIVESTOCK_CONFIG.SPECIES[penId];
                if (pen && pen.unlocked && spCfg && spCfg.collectMode === 'tool' && spCfg.ranchTool) {
                    e.preventDefault();
                    sound.playClick();
                    toggleRanchTool(spCfg.ranchTool.id);
                    return;
                }
            }
        }

        if (hasOpenModal() || ui.activeRoom) return;

        if (!ui.visitingNeighborId && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const keyToolMap = { '1': 'hoe', '2': 'seeds', '3': 'water', '4': 'sickle' };
            if (keyToolMap[e.key]) {
                e.preventDefault();
                const targetTool = keyToolMap[e.key];
                sound.playClick();
                setActiveHandTool(ui.activeHandTool === targetTool ? null : targetTool);
                return;
            }
        }

        if (active.dataset && active.dataset.plotIdx !== undefined) {
            const idx = Number(active.dataset.plotIdx);
            let nextIdx = null;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % 18;
            else if (e.key === 'ArrowLeft') nextIdx = (idx + 17) % 18;
            else if (e.key === 'ArrowDown') nextIdx = (idx + 6) % 18;
            else if (e.key === 'ArrowUp') nextIdx = (idx + 12) % 18;
            if (nextIdx !== null) {
                e.preventDefault();
                const target = els.plotsGrid.querySelector(`[data-plot-idx="${nextIdx}"]`);
                if (target) target.focus();
            }
        }
    }, true);

    // ---- Lunchbox Popover (Farm Energy, FARM-10) ----
    if (els.energyBtn && els.lunchboxPopover) {
        els.energyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isHidden = els.lunchboxPopover.classList.contains('hidden');
            closeAllModals();
            if (isHidden) {
                openLunchbox();
            }
            sound.playClick();
        });
    }
    if (els.lunchboxClose) {
        els.lunchboxClose.addEventListener('click', () => {
            closeLunchbox();
            sound.playClick();
        });
    }
    if (els.lunchboxBody) {
        els.lunchboxBody.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-eat-item]');
            if (!btn) return;
            const itemId = btn.dataset.eatItem;
            const res = LOGIC.eatBarnItem(farm, itemId, Date.now(), CAT);
            if (!res.ok) {
                sound.playClick();
                showToast(res.reason || "Can't eat that right now.");
                return;
            }
            commitFarm();
            sound.playAction('farm_harvest');
            const capMsg = res.tempCapAdded > 0 ? ` & +${res.tempCapAdded} Max Today` : '';
            showToast(`Yum! ${res.name} restored +${res.energyRestored} ⚡${capMsg}!`);
            if (els.energyBtn) spawnFloat(els.energyBtn, `+${res.energyRestored} ⚡`, 'xp');
            renderAll();
        });
    }
    window.addEventListener('pointerup', () => {
        ui.dragLowEnergyNotified = false;
        habitatState.sweepActive = false;
        habitatState.sweptKeys.clear();
        if (habitatState.justSweptKeys.size > 0) {
            setTimeout(() => { habitatState.justSweptKeys.clear(); }, 0);
        }
    });
    window.addEventListener('pointercancel', () => {
        ui.dragLowEnergyNotified = false;
        habitatState.sweepActive = false;
        habitatState.sweptKeys.clear();
        habitatState.justSweptKeys.clear();
    });

    // ---- Audio Toggles ----
    if (els.soundToggle) {
        els.soundToggle.addEventListener('click', () => {
            sound.soundEnabled = !sound.soundEnabled;
            sound.saveAudioPrefs();
            sound.syncAudioButtons();
            if (sound.soundEnabled) sound.playClick();
        });
    }
    if (els.bgmToggle) {
        els.bgmToggle.addEventListener('click', () => {
            if (sound.bgmEnabled && sound.bgmController && sound.bgmController.autoplayBlocked) {
                sound.init();
                sound.bgmController.start();
                sound.syncAudioButtons();
                return;
            }
            sound.bgmEnabled = !sound.bgmEnabled;
            if (sound.bgmEnabled) {
                sound.init();
                if (!ui.isPaused && sound.bgmController) sound.bgmController.start();
            } else if (sound.bgmController) {
                sound.bgmController.stop();
            }
            sound.saveAudioPrefs();
            sound.syncAudioButtons();
        });
    }

    // ---- ArcadeShell Lifecycle & Clean Teardown ----
    let lastActiveEventTickMs = Date.now();

    function runActivePlotEventStep() {
        if (ui.isPaused || ui.visitingNeighborId || document.visibilityState !== 'visible') {
            lastActiveEventTickMs = Date.now();
            return;
        }
        const nowMs = Date.now();
        const deltaMs = Math.max(0, nowMs - lastActiveEventTickMs);
        lastActiveEventTickMs = nowMs;

        const clearXp = (CAT.PLOT_EVENT_CONFIG && CAT.PLOT_EVENT_CONFIG.CLEAR_XP) || 5;
        const rollRes = LOGIC.rollPlotEvents(farm, nowMs, Math.random, CAT);
        if (rollRes && rollRes.spawned && rollRes.spawned.length > 0) {
            commitFarm();
            const first = rollRes.spawned[0];
            const evSpec = LOGIC.getPlotEventSpec(first.type, CAT);
            showToast(`${evSpec ? evSpec.name : 'Plot Event'} spotted on Plot #${first.plotIndex + 1}! Tap to clear (+${clearXp} XP).`);
        }

        const tickRes = LOGIC.tickActivePlotEvents(farm, deltaMs, nowMs, CAT);
        if (tickRes && (tickRes.withered.length > 0 || tickRes.degraded.length > 0)) {
            commitFarm();
            sound.playClick();
            if (tickRes.withered.length > 0) {
                showToast('Oh no! A neglected crop withered into stubble. Use the Hoe to clear and replant!');
            } else {
                const deg = tickRes.degraded[0];
                const evSpec = deg ? LOGIC.getPlotEventSpec(deg.type, CAT) : null;
                showToast(`${evSpec ? evSpec.name : 'A Plot Event'} nibbled 1 harvest off your regrowing crop!`);
            }
        }
    }

    function getLivestockReadySignature(penId) {
        const pen = farm && farm.animals && farm.animals[penId];
        if (!pen || !pen.unlocked || !Array.isArray(pen.list)) return '';
        return pen.list.map((a) => `${a.id}:${a.readyQuality || ''}:${a.readyAt > 0 ? 1 : 0}`).join(',');
    }

    function startTicker() {
        if (ui.tickerId !== null) return;
        lastActiveEventTickMs = Date.now();
        ui.tickerId = shell.setInterval(() => {
            if (!ui.isPaused) {
                runActivePlotEventStep();
                const inOpenHabitat = Boolean(
                    ui.activeRoom
                    && ui.activeRoom.archetype === 'animal'
                    && LOGIC.isLivestockPen(ui.activeRoom.targetId, CAT)
                    && farm && farm.animals && farm.animals[ui.activeRoom.targetId]
                    && farm.animals[ui.activeRoom.targetId].unlocked
                );
                if (inOpenHabitat) {
                    const penId = ui.activeRoom.targetId;
                    const beforeSig = getLivestockReadySignature(penId);
                    const nowMs = Date.now();
                    LOGIC.tickFarm(farm, nowMs, CAT);
                    const afterSig = getLivestockReadySignature(penId);
                    const sel = ui.selectedAnimalId
                        && farm.animals[penId].list
                        && farm.animals[penId].list.find((a) => a && a.id === ui.selectedAnimalId);
                    const selProducing = Boolean(sel && (Number(sel.readyAt) || 0) > nowMs);
                    if (beforeSig !== afterSig) {
                        renderAll();
                        syncHostColumnContext();
                    } else {
                        renderAll({ skipRoomView: true });
                        if (selProducing && els.roomBody) {
                            const lbl = els.roomBody.querySelector('.livestock-feed-label');
                            if (lbl) lbl.textContent = `Producing · Ready in ${VIEWS.formatDuration(sel.readyAt - nowMs)}`;
                        }
                    }
                } else {
                    renderAll();
                }
            }
        }, 1000);
    }

    function teardown() {
        ui.isPaused = true;
        ui.dragLowEnergyNotified = false;
        commitFarm();
        closeLunchbox();
        if (ui.tickerId !== null) {
            shell.clearTimer(ui.tickerId);
            ui.tickerId = null;
        }
        if (ui.toastTimer) {
            shell.clearTimer(ui.toastTimer);
            ui.toastTimer = null;
        }
        clearToolPulse();
        stopHabitatLoop();
        resetHabitatTransientUi();
        if (npcUI) npcUI.cleanup();
        if (sound.bgmController) sound.bgmController.stop();
        sound.stopSpeech();
        if (isoYard) isoYard.pause();
        if (FX) FX.clear();
    }

    const shell = window.ArcadeShell.create({
        gameId: 'arcade-farm',
        sound,
        elements: { hubBtn: els.hubBtn },
        onPause: teardown,
        onResume: () => {
            ui.isPaused = false;
            if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();
            if (isoYard && !ui.activeRoom) isoYard.resume();
            if (FX) FX.resume();
            startTicker();
            renderAll();
            syncHabitatLoop();
        },
        onReturnToMenu: teardown,
        onHubExit: teardown
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            commitFarm();
            if (ui.tickerId !== null) {
                shell.clearTimer(ui.tickerId);
                ui.tickerId = null;
            }
            sound.stopSpeech();
        } else {
            lastActiveEventTickMs = Date.now();
            if (!ui.isPaused) startTicker();
        }
    });

    // ---- Living Habitat roaming controller (Room View only) ----
    const habitatState = {
        timerId: null,
        lastTick: 0,
        bursts: {},
        sweepActive: false,
        sweepOriginX: 0,
        sweepOriginY: 0,
        sweptKeys: new Set(),
        justSweptKeys: new Set()
    };

    function prefersReducedMotion() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function isMotionReduced() {
        if (FX && typeof FX.getMode === 'function') {
            return FX.getMode() === 'performance';
        }
        if (document.documentElement && document.documentElement.getAttribute('data-graphics') === 'rich') {
            return false;
        }
        if (document.documentElement && document.documentElement.getAttribute('data-graphics') === 'performance') {
            return true;
        }
        return prefersReducedMotion();
    }

    function stopHabitatLoop() {
        if (habitatState.timerId) {
            clearInterval(habitatState.timerId);
            habitatState.timerId = null;
        }
        habitatState.lastTick = 0;
        habitatState.sweepActive = false;
        habitatState.sweptKeys.clear();
        habitatState.justSweptKeys.clear();
    }

    function triggerHabitatBurst(animalId, durationMs = 2000) {
        if (!animalId) return;
        habitatState.bursts[animalId] = Date.now() + durationMs;
        const pos = ui.habitatPositions[animalId];
        if (pos) {
            pos.behavior = 'run';
            pos.stateUntil = Date.now() + durationMs;
        }
    }

    function randomPointInTrapezoid(spCfg) {
        const trap = spCfg && spCfg.trapezoid;
        if (trap) {
            const y = trap.minY + Math.random() * (trap.maxY - trap.minY);
            const proj = VIEWS.projectHabitatPoint(spCfg, 50, y);
            const x = proj.rowMinX + Math.random() * (proj.rowMaxX - proj.rowMinX);
            return { x, y };
        }
        const b = (spCfg && spCfg.bounds) || { minX: 18, maxX: 78, minY: 48, maxY: 84 };
        return {
            x: b.minX + Math.random() * (b.maxX - b.minX),
            y: b.minY + Math.random() * (b.maxY - b.minY)
        };
    }

    function ensureHabitatEntry(a, idx, spCfg, nowMs) {
        if (!ui.habitatPositions[a.id]) {
            const slots = VIEWS.DEFAULT_HABITAT_SLOTS || [{ x: 34, y: 74 }, { x: 52, y: 62 }, { x: 68, y: 76 }];
            const s = slots[idx % slots.length];
            const proj = VIEWS.projectHabitatPoint(spCfg, s.x, s.y);
            ui.habitatPositions[a.id] = {
                x: proj.x,
                y: proj.y,
                tx: proj.x,
                ty: proj.y,
                facing: idx % 2 === 1 ? 'left' : 'right',
                behavior: (!a.readyQuality && a.fedToday && a.pettedToday) ? 'rest' : 'walk',
                stateUntil: nowMs + 2500 + (idx * 900)
            };
        }
        return ui.habitatPositions[a.id];
    }

    function tickHabitat() {
        const scene = ui.activeRoom;
        if (!scene || scene.archetype !== 'animal' || !LOGIC.isLivestockPen(scene.targetId, CAT) || ui.isPaused) {
            stopHabitatLoop();
            return;
        }
        if (isMotionReduced()) {
            hideRanchToolCursor();
            return;
        }
        const stage = els.roomBody ? els.roomBody.querySelector('[data-habitat-stage]') : null;
        if (!stage) return;
        const penId = scene.targetId;
        const spCfg = CAT.LIVESTOCK_CONFIG.SPECIES[penId];
        const collectMode = (spCfg && spCfg.collectMode) || 'ground_drop';
        const nowMs = Date.now();
        const dt = Math.min(0.25, Math.max(0.016, habitatState.lastTick ? (nowMs - habitatState.lastTick) / 1000 : 0.08));
        habitatState.lastTick = nowMs;
        const list = LOGIC.ensureLivestockList(farm, penId, nowMs, CAT);

        list.forEach((a, idx) => {
            const p = ensureHabitatEntry(a, idx, spCfg, nowMs);
            const el = stage.querySelector(`[data-habitat-animal="${a.id}"]`);
            if (!el) return;
            if (ui.selectedAnimalId === a.id) {
                el.dataset.behavior = 'paused';
                return;
            }
            const isBurst = (habitatState.bursts[a.id] || 0) > nowMs;
            if (isBurst) {
                p.behavior = 'run';
            } else if (nowMs >= p.stateUntil) {
                const preferRest = !a.readyQuality && a.fedToday && a.pettedToday;
                const r = Math.random();
                if (preferRest && r < 0.55) p.behavior = 'rest';
                else if (r < 0.22) p.behavior = 'run';
                else if (r < 0.36 && !a.readyQuality) p.behavior = 'rest';
                else p.behavior = 'walk';
                p.stateUntil = nowMs + (p.behavior === 'run' ? 2200 + Math.random() * 1600 : (p.behavior === 'rest' ? 4200 + Math.random() * 3500 : 3500 + Math.random() * 3500));
                if (p.behavior !== 'rest') {
                    const nextPt = randomPointInTrapezoid(spCfg);
                    p.tx = nextPt.x;
                    p.ty = nextPt.y;
                }
            }

            if (p.behavior === 'walk' || p.behavior === 'run') {
                const dx = p.tx - p.x;
                const dy = p.ty - p.y;
                const dist = Math.hypot(dx, dy);
                const speed = p.behavior === 'run' ? 18 : 7.5;
                if (dist > 1.2) {
                    const step = Math.min(dist, speed * dt);
                    const proj = VIEWS.projectHabitatPoint(spCfg, p.x + (dx / dist) * step, p.y + (dy / dist) * step);
                    p.x = proj.x;
                    p.y = proj.y;
                    if (Math.abs(dx) > 0.2) p.facing = dx < 0 ? 'left' : 'right';
                } else {
                    const nextPt = randomPointInTrapezoid(spCfg);
                    p.tx = nextPt.x;
                    p.ty = nextPt.y;
                }
            }

            const proj = VIEWS.projectHabitatPoint(spCfg, p.x, p.y);
            p.x = proj.x;
            p.y = proj.y;
            el.style.left = `${proj.x.toFixed(2)}%`;
            el.style.top = `${proj.y.toFixed(2)}%`;
            el.style.zIndex = String(proj.zIndex);
            el.style.setProperty('--depth-scale', String(proj.depthScale));
            el.dataset.depthScale = String(proj.depthScale);
            el.dataset.depthZ = String(proj.zIndex);
            el.dataset.facing = p.facing;
            el.dataset.behavior = p.behavior;

            // Maintain at most ONE calm overhead cue during live roaming (ready tool > rest zzz > hungry idle)
            const isReadyTool = Boolean(a.readyQuality) && collectMode === 'tool';
            const isHungryIdle = !a.readyQuality && !a.fedToday && !((Number(a.readyAt) || 0) > nowMs);
            if (!isReadyTool) {
                const desiredCue = p.behavior === 'rest' ? 'rest' : (isHungryIdle ? 'hungry' : '');
                const existingCue = el.querySelector('[data-animal-cue]');
                const existingType = existingCue ? existingCue.dataset.animalCue : '';
                if (existingType !== desiredCue) {
                    if (existingCue) existingCue.remove();
                    if (desiredCue === 'rest') {
                        const span = document.createElement('span');
                        span.className = 'habitat-cue habitat-zzz is-rest';
                        span.dataset.animalCue = 'rest';
                        span.setAttribute('aria-hidden', 'true');
                        span.textContent = 'zzz';
                        el.insertBefore(span, el.firstChild);
                    } else if (desiredCue === 'hungry') {
                        const span = document.createElement('span');
                        span.className = 'habitat-cue is-hungry';
                        span.dataset.animalCue = 'hungry';
                        span.setAttribute('aria-hidden', 'true');
                        span.textContent = '🌾';
                        el.insertBefore(span, el.firstChild);
                    }
                }
            }
        });
    }

    function syncHabitatLoop() {
        const scene = ui.activeRoom;
        if (!scene || scene.archetype !== 'animal' || !LOGIC.isLivestockPen(scene.targetId, CAT) || isMotionReduced()) {
            stopHabitatLoop();
            return;
        }
        if (!habitatState.timerId) {
            habitatState.lastTick = Date.now();
            habitatState.timerId = setInterval(tickHabitat, 80);
        }
    }

    window.addEventListener('beforeunload', () => {
        stopHabitatLoop();
        shell.clearAllTimers();
        teardown();
        if (isoYard) isoYard.destroy();
    });

    // ---- Boot ----
    if (window.ArcadeDiagnostics && typeof window.ArcadeDiagnostics.logEvent === 'function') {
        window.ArcadeDiagnostics.logEvent('funnel', 'farm_visit', {
            level: Number(farm && farm.level) || 1,
            coins: Number(farm && farm.coins) || 0
        }, { gameId: 'arcade-farm' });
    }
    if (FX && els.graphicsToggle) {
        FX.bindToggle(els.graphicsToggle, { richLabel: '✨ FX', perfLabel: '⚡ Low' });
        if (typeof FX.onModeChange === 'function') {
            FX.onModeChange(() => syncHabitatLoop());
        }
    }
    if (ISO_YARD && els.isoCanvas) {
        isoYard = ISO_YARD.create({
            canvas: els.isoCanvas,
            cursorEl: $('#hand-tool-cursor'),
            dockEl: els.handToolDock,
            hasOpenModal,
            onUnequipTool() {
                if (ui.activeHandTool) {
                    setActiveHandTool(null);
                    sound.playClick();
                }
            },
            CAT,
            VIEWS,
            ROUTER,
            onPlotActivate(idx, opts) {
                try {
                    handlePlotClick(idx, els.isoCanvas, opts);
                } catch (err) {
                    if (window.ArcadeDiagnostics && typeof window.ArcadeDiagnostics.logError === 'function') {
                        window.ArcadeDiagnostics.logError('farm_plot_activate_error', err, { plotIdx: idx });
                    }
                    throw err;
                }
            },
            onLandmarkActivate(hit) {
                try {
                    roomRouter.activateLandmark(hit.kind, hit.targetId, { isReadyBubble: hit.isReadyBubble });
                } catch (err) {
                    if (window.ArcadeDiagnostics && typeof window.ArcadeDiagnostics.logError === 'function') {
                        window.ArcadeDiagnostics.logError('farm_landmark_activate_error', err, { kind: hit && hit.kind });
                    }
                    throw err;
                }
            },
            onLandmarkHover(hit) {
                if (!hit || !els.yardStatus) return;
                if (hit.kind === 'decor') {
                    els.yardStatus.textContent = `Scenic Decor Spot #${hit.slotIdx + 1} — click to place or swap decor`;
                } else if (hit.isReadyBubble && LOGIC.hasTool(farm, 'ranchBell')) {
                    els.yardStatus.textContent = `${hit.landmark.label} Ready! Click bubble to collect in 1 tap (Ranch Bell)`;
                } else if (hit.kind === 'animal' && farm.animals && farm.animals[hit.targetId] && !farm.animals[hit.targetId].unlocked) {
                    const spec = CAT.ANIMAL_MAP[hit.targetId];
                    const cost = spec.starCost > 0 ? `${spec.starCost} ⭐` : `${spec.coinCost} Farm Coins`;
                    els.yardStatus.textContent = `${spec.name} (Construction Lot · Lv ${spec.unlockLv} · ${cost}) — click to build`;
                } else if (hit.kind === 'workshop' && farm.workshops && farm.workshops[hit.targetId] && !farm.workshops[hit.targetId].unlocked) {
                    const spec = CAT.WORKSHOP_MAP[hit.targetId];
                    els.yardStatus.textContent = `${spec.name} (Locked · Lv ${spec.unlockLv} · ${spec.coinCost} Farm Coins) — click to build`;
                } else {
                    els.yardStatus.textContent = `Click to enter ${hit.landmark.label}`;
                }
            },
            onNeighborChoreActivate(choreIdx, pt) {
                handleNeighborCanvasChore(choreIdx, pt);
            },
            onPlotHover(idx) {
                if (idx < 0 || !farm || !farm.plots[idx]) return;
                const p = farm.plots[idx];
                const tier = CAT.SOIL_TIERS[p.soilTier] || CAT.SOIL_TIERS[0];
                if (!p.unlocked) {
                    els.yardStatus.textContent = `Plot ${idx + 1} locked — click to open Upgrades`;
                } else if (!p.cropId) {
                    if (p.soilState === 'stubble') {
                        els.yardStatus.textContent = `Crop stubble (${tier.name}) — use Hoe (1) to clear & till`;
                    } else if (p.soilState !== 'tilled') {
                        els.yardStatus.textContent = `Untilled ${tier.name} — use Hoe (1) to till`;
                    } else {
                        const seed = CAT.CROP_MAP[ui.quickSeedId] || CAT.CROPS[0];
                        els.yardStatus.textContent = `Tilled ${tier.name} — use Seeds (2) to plant ${seed.name}`;
                    }
                } else if (p.plotEvent && p.plotEvent.type) {
                    const evSpec = LOGIC.getPlotEventSpec(p.plotEvent.type, CAT);
                    const evRem = Math.max(0, Number(p.plotEvent.remainingMs) || 0);
                    const evCost = (CAT.ENERGY_CONFIG && CAT.ENERGY_CONFIG.COSTS && CAT.ENERGY_CONFIG.COSTS.clearEvent) || 1;
                    const evXp = (CAT.PLOT_EVENT_CONFIG && CAT.PLOT_EVENT_CONFIG.CLEAR_XP) || 5;
                    els.yardStatus.textContent = `${evSpec ? evSpec.name : 'Plot Event'} (${VIEWS.formatDuration(evRem)} left) — click to clear (${evCost} Energy -> +${evXp} XP)!`;
                } else {
                    const crop = CAT.CROP_MAP[p.cropId];
                    const rem = Math.max(0, p.readyAt - Date.now());
                    els.yardStatus.textContent = rem === 0
                        ? `${crop.name} Ready! Use Sickle (4) to harvest`
                        : `${crop.name} (${VIEWS.formatDuration(rem)}${p.watered ? ', watered' : ', dry'}) — ${p.watered ? 'click for Fertilizer / Instant' : 'use Watering Can (3) or inspect'}`;
                }
            }
        });
    }
    loadState();
    runActivePlotEventStep();
    sound.syncAudioButtons();
    sound.armAutoStart(() => !ui.isPaused);
    renderAll();
    startTicker();
})();
