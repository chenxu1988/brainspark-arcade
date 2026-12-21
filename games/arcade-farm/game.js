(function () {
    'use strict';

    const CAT = window.ArcadeDB && window.ArcadeDB.FARM_CATALOG;
    const LOGIC = window.FarmLogic;
    const PROFILE = window.ArcadeProfile;
    const AUDIO = window.ArcadeAudio;
    const SHELL = window.ArcadeShell;
    const VIEWS = window.ArcadeFarmViews;
    const MODALS = window.ArcadeFarmModals;

    if (!CAT || !LOGIC || !PROFILE || !AUDIO || !SHELL || !VIEWS || !MODALS) {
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
        activeTab: 'orders',
        activeWorkshop: 'feed_mill',
        barnFilter: 'all',
        almanacFilter: 'all',
        quickSeedId: 'wheat',
        seedTargetPlotIdx: null,
        activePopover: null, // { type: 'plot'|'animal', id }
        upgradesTab: 'plots',
        activeNeighbor: 'rosa',
        decorTab: 'decor',
        selectedDecorId: null,
        activeFact: null,
        isPaused: false,
        toastTimer: null,
        tickerId: null
    };

    const $ = (sel) => document.querySelector(sel);
    const els = {
        hubBtn: $('#hub-btn'),
        bgmToggle: $('#bgm-toggle'),
        soundToggle: $('#sound-toggle'),
        themeLabel: $('#farm-theme-label'),
        backdrop: $('#ranch-backdrop'),
        levelBadge: $('#hud-level-badge'),
        xpTrack: $('#hud-xp-track'),
        xpFill: $('#hud-xp-fill'),
        xpLabel: $('#hud-xp-label'),
        starsPill: $('#hud-stars'),
        coinsVal: $('#hud-coins-val'),
        fertPill: $('#hud-fert'),
        fertVal: $('#hud-fert-val'),
        btnUpgrades: $('#btn-upgrades'),
        btnNeighbors: $('#btn-neighbors'),
        badgeNeighbors: $('#badge-neighbors'),
        btnDecor: $('#btn-decor'),
        btnQuickSeed: $('#btn-quick-seed'),
        quickSeedImg: $('#quick-seed-img'),
        quickSeedName: $('#quick-seed-name'),
        btnHarvestAll: $('#btn-harvest-all'),
        harvestAllCount: $('#harvest-all-count'),
        btnWaterAll: $('#btn-water-all'),
        waterAllCount: $('#water-all-count'),
        yardStatus: $('#yard-status-chip'),
        scenicDecorLayer: $('#scenic-decor-layer'),
        plotsGrid: $('#plots-grid'),
        animalsRow: $('#animals-row'),
        workbenchTabs: $('#workbench-tabs'),
        badgeOrders: $('#badge-orders'),
        badgeCraft: $('#badge-craft'),
        badgeBarn: $('#badge-barn'),
        ordersList: $('#orders-list'),
        workshopPills: $('#workshop-pills'),
        workshopStage: $('#workshop-stage'),
        barnFilters: $('#barn-filters'),
        barnList: $('#barn-list'),
        almanacFilters: $('#almanac-filters'),
        almanacList: $('#almanac-list'),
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

    function loadState() {
        const profile = PROFILE.loadProfile();
        currentStars = Number(profile.stars) || 0;
        farm = PROFILE.getFarmState();
        const now = Date.now();
        LOGIC.tickFarm(farm, now, CAT);
        LOGIC.refreshOrders(farm, now, PROFILE.getLocalDateKey(new Date(now)), CAT);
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
        }
    }

    function hasOpenModal() {
        return !els.seedPopover.classList.contains('hidden')
            || !els.actionPopover.classList.contains('hidden')
            || !els.upgradesModal.classList.contains('hidden')
            || !els.neighborsModal.classList.contains('hidden')
            || !els.decorModal.classList.contains('hidden');
    }

    function closeAllModals() {
        els.seedPopover.classList.add('hidden');
        els.actionPopover.classList.add('hidden');
        els.upgradesModal.classList.add('hidden');
        els.neighborsModal.classList.add('hidden');
        els.decorModal.classList.add('hidden');
        ui.seedTargetPlotIdx = null;
        ui.activePopover = null;
        ui.selectedDecorId = null;
        sound.stopSpeech();
    }

    function getCtx() {
        return { farm, currentStars, ui, els, CAT, LOGIC, PROFILE, sound, hasOpenModal, closeAllModals };
    }

    function renderAll() {
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        LOGIC.refreshOrders(farm, nowMs, PROFILE.getLocalDateKey(new Date(nowMs)), CAT);
        const ctx = getCtx();
        VIEWS.renderHud(ctx);
        VIEWS.renderToolbar(ctx, nowMs);
        VIEWS.renderYardDecor(ctx);
        VIEWS.renderPlots(ctx, nowMs);
        VIEWS.renderAnimals(ctx, nowMs);
        VIEWS.renderOrders(ctx, nowMs);
        VIEWS.renderWorkshops(ctx, nowMs);
        VIEWS.renderBarn(ctx);
        VIEWS.renderAlmanac(ctx);
        if (!els.actionPopover.classList.contains('hidden')) {
            MODALS.renderActionPopover(ctx, nowMs);
        }
        if (!els.neighborsModal.classList.contains('hidden')) {
            MODALS.renderNeighborsModal(ctx);
        }
    }

    function switchWorkbenchTab(tabName) {
        ui.activeTab = tabName;
        sound.stopSpeech();
        els.workbenchTabs.querySelectorAll('.wb-tab').forEach((btn) => {
            const active = btn.dataset.tab === tabName;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        document.querySelectorAll('.wb-panel').forEach((panel) => {
            const active = panel.id === `panel-${tabName}`;
            panel.classList.toggle('active', active);
            panel.hidden = !active;
        });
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

    function handlePlotClick(plotIdx, btnEl) {
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        const plot = farm.plots[plotIdx];
        if (!plot) return;

        if (!plot.unlocked) {
            ui.upgradesTab = 'plots';
            MODALS.renderUpgradesModal(getCtx());
            els.upgradesModal.classList.remove('hidden');
            sound.playClick();
            return;
        }

        if (!plot.cropId) {
            const res = LOGIC.plantCrop(farm, plotIdx, ui.quickSeedId, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_plant');
                spawnFloat(btnEl, `-${res.costCoins} Farm Coins`, 'coin');
                renderAll();
            } else {
                ui.seedTargetPlotIdx = plotIdx;
                MODALS.renderSeedModal(getCtx());
                els.seedPopover.classList.remove('hidden');
                sound.playClick();
            }
            return;
        }

        if (nowMs >= plot.readyAt) {
            const res = LOGIC.harvestPlot(farm, plotIdx, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_harvest');
                const crop = CAT.CROP_MAP[res.cropId];
                spawnFloat(
                    btnEl,
                    res.soilBonusCoins > 0
                        ? `+${res.soilBonusCoins} Farm Coins Soil Bonus!`
                        : `+1 ${crop.name} (+${res.xpEarned} XP)`,
                    res.soilBonusCoins > 0 ? 'coin' : 'xp'
                );
                announceLevelUp(res);
                renderAll();
            }
            return;
        }

        ui.activePopover = { type: 'plot', id: plotIdx };
        MODALS.renderActionPopover(getCtx(), nowMs);
        els.actionPopover.classList.remove('hidden');
        sound.playClick();
    }

    function handleHarvestAll() {
        const nowMs = Date.now();
        let harvested = 0;
        let totalBonus = 0;
        let lastLevelRes = null;
        farm.plots.forEach((plot, idx) => {
            if (plot && plot.unlocked && plot.cropId && nowMs >= plot.readyAt) {
                const res = LOGIC.harvestPlot(farm, idx, nowMs, CAT);
                if (res.ok) {
                    harvested++;
                    totalBonus += res.soilBonusCoins || 0;
                    if (res.leveledUp) lastLevelRes = res;
                }
            }
        });
        if (harvested > 0) {
            commitFarm();
            sound.playAction('farm_harvest');
            showToast(totalBonus > 0
                ? `Harvested ${harvested} crops! (+${totalBonus} Soil Bonus Farm Coins)`
                : `Harvested ${harvested} crop${harvested === 1 ? '' : 's'} into Barn!`);
            if (lastLevelRes) announceLevelUp(lastLevelRes);
            renderAll();
        }
    }

    function handleWaterAll() {
        const nowMs = Date.now();
        const wateredIndices = [];
        farm.plots.forEach((plot, idx) => {
            if (plot && plot.unlocked && plot.cropId && !plot.watered && plot.readyAt > nowMs) {
                const res = LOGIC.waterPlot(farm, idx, nowMs, CAT);
                if (res.ok) wateredIndices.push(idx);
            }
        });
        if (wateredIndices.length > 0) {
            commitFarm();
            sound.playAction('farm_water');
            showToast(`Watered ${wateredIndices.length} plot${wateredIndices.length === 1 ? '' : 's'} (-10% growth time)!`);
            renderAll();
            wateredIndices.forEach((idx) => {
                const tile = els.plotsGrid.querySelector(`[data-plot-idx="${idx}"]`);
                if (tile) spawnWaterSplash(tile);
            });
        }
    }

    function handleAnimalClick(penId, btnEl) {
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        const spec = CAT.ANIMAL_MAP[penId];
        const pen = farm.animals[penId];
        if (!spec || !pen) return;

        if (!pen.unlocked) {
            if (spendStarsAndCommit(() => LOGIC.buyAnimalPen(farm, penId, currentStars, nowMs, CAT))) {
                sound.playAction('farm_animal');
                showToast(`Built ${spec.name}!`);
                renderAll();
            }
            return;
        }

        if (pen.readyCount > 0) {
            const res = LOGIC.collectAnimalPen(farm, penId, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_animal');
                spawnFloat(btnEl, `+${res.qty} ${spec.productName} (+${res.xpEarned} XP)`, 'xp');
                announceLevelUp(res);
                renderAll();
            }
            return;
        }

        if (pen.readyAt > nowMs) {
            ui.activePopover = { type: 'animal', id: penId };
            MODALS.renderActionPopover(getCtx(), nowMs);
            els.actionPopover.classList.remove('hidden');
            sound.playClick();
            return;
        }

        const feedRes = LOGIC.feedAnimalPen(farm, penId, nowMs, CAT);
        if (feedRes.ok) {
            commitFarm();
            sound.playAction('farm_animal');
            spawnFloat(btnEl, `Fed ${spec.name}!`, 'xp');
            renderAll();
        } else {
            ui.activePopover = { type: 'animal', id: penId };
            MODALS.renderActionPopover(getCtx(), nowMs);
            els.actionPopover.classList.remove('hidden');
            sound.playClick();
        }
    }

    // ---- Event Wiring ----

    els.btnQuickSeed.addEventListener('click', () => {
        ui.seedTargetPlotIdx = null;
        MODALS.renderSeedModal(getCtx());
        els.seedPopover.classList.remove('hidden');
        sound.playClick();
    });

    els.btnHarvestAll.addEventListener('click', handleHarvestAll);
    els.btnWaterAll.addEventListener('click', handleWaterAll);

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

    if (els.scenicDecorLayer) {
        els.scenicDecorLayer.addEventListener('click', (e) => {
            const slotBtn = e.target.closest('[data-yard-decor-slot]');
            if (!slotBtn) return;
            ui.decorTab = 'decor';
            ui.selectedDecorId = null;
            MODALS.renderDecorModal(getCtx());
            els.decorModal.classList.remove('hidden');
            sound.playClick();
            const target = els.decorBody.querySelector(`[data-decor-slot="${slotBtn.dataset.yardDecorSlot}"]`);
            if (target) target.focus();
        });
    }

    els.plotsGrid.addEventListener('click', (e) => {
        const tile = e.target.closest('[data-plot-idx]');
        if (tile) handlePlotClick(Number(tile.dataset.plotIdx), tile);
    });

    els.animalsRow.addEventListener('click', (e) => {
        const factBtn = e.target.closest('[data-fact-id]');
        if (factBtn) {
            e.stopPropagation();
            MODALS.showFactTooltip(getCtx(), factBtn.dataset.factId);
            sound.playClick();
            return;
        }
        const card = e.target.closest('[data-pen-id]');
        if (card) handleAnimalClick(card.dataset.penId, card);
    });

    els.workbenchTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('.wb-tab');
        if (!tab || !tab.dataset.tab) return;
        switchWorkbenchTab(tab.dataset.tab);
        sound.playClick();
    });

    els.ordersList.addEventListener('click', (e) => {
        const deliverBtn = e.target.closest('[data-deliver-order]');
        if (deliverBtn) {
            const idx = Number(deliverBtn.dataset.deliverOrder);
            const nowMs = Date.now();
            const res = LOGIC.fulfillOrder(farm, idx, nowMs, PROFILE.getLocalDateKey(new Date(nowMs)), CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_harvest');
                spawnFloat(deliverBtn, `+${res.coinsEarned} Farm Coins · +${res.xpEarned} XP`, 'coin');
                announceLevelUp(res);
                renderAll();
            }
            return;
        }
        const discardBtn = e.target.closest('[data-discard-order]');
        if (discardBtn) {
            const res = LOGIC.discardOrder(farm, Number(discardBtn.dataset.discardOrder), Date.now(), CAT);
            if (res.ok) {
                commitFarm();
                sound.playClick();
                showToast('Order discarded — new request in 15m.');
                renderAll();
            }
        }
    });

    els.workshopPills.addEventListener('click', (e) => {
        const pill = e.target.closest('[data-ws-select]');
        if (!pill) return;
        ui.activeWorkshop = pill.dataset.wsSelect;
        sound.playClick();
        VIEWS.renderWorkshops(getCtx(), Date.now());
    });

    els.workshopStage.addEventListener('click', (e) => {
        const nowMs = Date.now();
        const buyBtn = e.target.closest('[data-buy-ws]');
        if (buyBtn) {
            const wsId = buyBtn.dataset.buyWs;
            applyActionResult(LOGIC.buyWorkshop(farm, wsId, nowMs, CAT), 'farm_craft', `Built ${CAT.WORKSHOP_MAP[wsId].name}!`);
            return;
        }
        const collectBtn = e.target.closest('[data-collect-ws]');
        if (collectBtn) {
            const res = LOGIC.collectWorkshopTray(farm, collectBtn.dataset.collectWs, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_craft');
                spawnFloat(collectBtn, `+${res.collectedCount} Crafted (+${res.xpEarned} XP)`, 'xp');
                announceLevelUp(res);
                renderAll();
            }
            return;
        }
        const slotBtn = e.target.closest('[data-slot-ws]');
        if (slotBtn) {
            const res = spendStarsAndCommit(() => LOGIC.upgradeWorkshopSlot(farm, slotBtn.dataset.slotWs, currentStars, nowMs, CAT));
            if (res) {
                sound.playAction('farm_craft');
                showToast(`Expanded queue to ${res.slots} slots!`);
                renderAll();
            }
            return;
        }
        const fertBtn = e.target.closest('[data-fert-ws]');
        if (fertBtn) {
            applyActionResult(LOGIC.fertilizeWorkshop(farm, fertBtn.dataset.fertWs, nowMs, CAT), 'farm_fertilize');
            return;
        }
        const instBtn = e.target.closest('[data-instant-ws]');
        if (instBtn) {
            if (spendStarsAndCommit(() => LOGIC.instantFinishWorkshop(farm, instBtn.dataset.instantWs, nowMs, currentStars, CAT))) {
                sound.playAction('farm_craft');
                renderAll();
            }
            return;
        }
        const craftBtn = e.target.closest('[data-craft-recipe]');
        if (craftBtn) {
            const recipe = CAT.RECIPE_MAP[craftBtn.dataset.craftRecipe];
            if (recipe) applyActionResult(LOGIC.queueCraft(farm, recipe.workshopId, recipe.id, nowMs, CAT), 'farm_craft');
        }
    });

    els.barnFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        ui.barnFilter = btn.dataset.filter;
        els.barnFilters.querySelectorAll('.barn-filter').forEach((b) => b.classList.toggle('active', b === btn));
        sound.playClick();
        VIEWS.renderBarn(getCtx());
    });

    els.barnList.addEventListener('click', (e) => {
        const factBtn = e.target.closest('[data-fact-id]');
        if (factBtn) {
            MODALS.showFactTooltip(getCtx(), factBtn.dataset.factId);
            sound.playClick();
            return;
        }
        const btn = e.target.closest('[data-sell-item]');
        if (!btn) return;
        const res = LOGIC.sellFromBarn(farm, btn.dataset.sellItem, Number(btn.dataset.sellQty) || 1, Date.now(), CAT);
        if (res.ok) {
            commitFarm();
            sound.playAction('coin');
            spawnFloat(btn, `+${res.coinsEarned} Farm Coins`, 'coin');
            renderAll();
        }
    });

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
        switchWorkbenchTab,
        closeAllModals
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

        if (hasOpenModal()) return;

        if (active.dataset && active.dataset.yardDecorSlot !== undefined) {
            const sIdx = Number(active.dataset.yardDecorSlot);
            let target = null;
            if (e.key === 'ArrowRight') target = els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${(sIdx + 1) % 8}"]`);
            else if (e.key === 'ArrowLeft') target = els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${(sIdx + 7) % 8}"]`);
            else if (e.key === 'ArrowDown') target = els.plotsGrid.querySelector(`[data-plot-idx="${Math.min(5, Math.floor(sIdx * 6 / 8))}"]`);
            if (target) {
                e.preventDefault();
                target.focus();
            }
            return;
        }

        if (active.dataset && active.dataset.plotIdx !== undefined) {
            const idx = Number(active.dataset.plotIdx);
            let nextIdx = null;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % 18;
            else if (e.key === 'ArrowLeft') nextIdx = (idx + 17) % 18;
            else if (e.key === 'ArrowDown') {
                if (idx >= 12) {
                    const penEl = els.animalsRow.querySelector(`[data-pen-idx="${Math.min(3, Math.floor((idx - 12) * 4 / 6))}"]`);
                    if (penEl) {
                        e.preventDefault();
                        penEl.focus();
                    }
                    return;
                }
                nextIdx = idx + 6;
            } else if (e.key === 'ArrowUp') {
                if (idx < 6) {
                    const slotEl = els.scenicDecorLayer && els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${Math.min(7, Math.floor(idx * 8 / 6))}"]`);
                    if (slotEl) {
                        e.preventDefault();
                        slotEl.focus();
                    }
                    return;
                }
                nextIdx = idx - 6;
            }
            if (nextIdx !== null) {
                e.preventDefault();
                const target = els.plotsGrid.querySelector(`[data-plot-idx="${nextIdx}"]`);
                if (target) target.focus();
            }
            return;
        }

        if (active.dataset && active.dataset.penIdx !== undefined) {
            const pIdx = Number(active.dataset.penIdx);
            let target = null;
            if (e.key === 'ArrowRight') target = els.animalsRow.querySelector(`[data-pen-idx="${(pIdx + 1) % 4}"]`);
            else if (e.key === 'ArrowLeft') target = els.animalsRow.querySelector(`[data-pen-idx="${(pIdx + 3) % 4}"]`);
            else if (e.key === 'ArrowUp') target = els.plotsGrid.querySelector(`[data-plot-idx="${12 + Math.min(5, Math.floor(pIdx * 6 / 4))}"]`);
            if (target) {
                e.preventDefault();
                target.focus();
            }
            return;
        }

        if (active.classList && active.classList.contains('wb-tab')) {
            const tabs = Array.from(els.workbenchTabs.querySelectorAll('.wb-tab'));
            const cur = tabs.indexOf(active);
            if (cur >= 0 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
                e.preventDefault();
                const next = tabs[(cur + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
                if (next) {
                    switchWorkbenchTab(next.dataset.tab);
                    next.focus();
                }
            }
        }
    }, true);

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
    function startTicker() {
        if (ui.tickerId !== null) return;
        ui.tickerId = shell.setInterval(() => {
            if (!ui.isPaused) renderAll();
        }, 1000);
    }

    function teardown() {
        ui.isPaused = true;
        if (ui.tickerId !== null) {
            shell.clearTimer(ui.tickerId);
            ui.tickerId = null;
        }
        if (ui.toastTimer) {
            shell.clearTimer(ui.toastTimer);
            ui.toastTimer = null;
        }
        if (sound.bgmController) sound.bgmController.stop();
        sound.stopSpeech();
    }

    const shell = window.ArcadeShell.create({
        gameId: 'arcade-farm',
        sound,
        elements: { hubBtn: els.hubBtn },
        onPause: teardown,
        onResume: () => {
            ui.isPaused = false;
            if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();
            startTicker();
            renderAll();
        },
        onReturnToMenu: teardown,
        onHubExit: teardown
    });

    window.addEventListener('beforeunload', () => {
        shell.clearAllTimers();
        teardown();
    });

    // ---- Boot ----
    loadState();
    sound.syncAudioButtons();
    sound.armAutoStart(() => !ui.isPaused);
    renderAll();
    startTicker();
})();
