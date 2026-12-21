(function () {
    'use strict';

    const CAT = window.ArcadeDB && window.ArcadeDB.FARM_CATALOG;
    const LOGIC = window.FarmLogic;
    const PROFILE = window.ArcadeProfile;
    const AUDIO = window.ArcadeAudio;
    const SHELL = window.ArcadeShell;

    if (!CAT || !LOGIC || !PROFILE || !AUDIO || !SHELL) {
        return;
    }

    const ASSET_BASE = '../../assets/farm/';

    const FARM_BGM_TRACKS = {
        farm: {
            src: '../../assets/audio/bgm-fraction.mp3',
            volume: 0.22,
            bpm: 108,
            drums: false,
            leadType: 'triangle',
            bassType: 'sine',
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

    function assetUrl(file) {
        return `${ASSET_BASE}${file}`;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function formatDuration(ms) {
        const totalSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
        if (totalSec <= 0) return 'Ready!';
        const hrs = Math.floor(totalSec / 3600);
        const mins = Math.floor((totalSec % 3600) / 60);
        const secs = totalSec % 60;
        if (hrs > 0) return `${hrs}h ${mins}m`;
        if (mins > 0) return `${mins}m ${String(secs).padStart(2, '0')}s`;
        return `${secs}s`;
    }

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
        el.innerHTML = `<img src="${assetUrl('fx-water-drop.png')}" alt="" class="water-splash-drop">`;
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

    function hideFactTooltip() {
        ui.activeFact = null;
        if (els.factTooltip) els.factTooltip.classList.add('hidden');
        sound.stopSpeech();
    }

    function showFactTooltip(itemId) {
        const fact = LOGIC.getItemFact(itemId, CAT);
        if (!fact || !els.factTooltip) return;
        ui.activeFact = fact;
        sound.stopSpeech();
        els.factTooltipImg.src = assetUrl(fact.sprite);
        els.factTooltipImg.alt = fact.title;
        els.factTooltipTitle.textContent = fact.title;
        els.factTooltipCat.textContent = fact.category;
        els.factTooltipText.textContent = fact.text;
        els.factTooltip.classList.remove('hidden');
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

    function getCropStageSprite(plot, crop, nowMs) {
        if (nowMs >= plot.readyAt) return crop.sprite;
        const duration = Math.max(1, Number(plot.durationMs) || crop.growthMs);
        const elapsed = Math.max(0, duration - Math.max(0, plot.readyAt - nowMs));
        const pct = elapsed / duration;
        if (pct < 0.25) return 'crop-stage-seed.png';
        if (pct < 0.55) return 'crop-stage-sprout.png';
        return crop.leafySprite || 'crop-stage-sprout.png';
    }

    function renderHud() {
        const lv = Math.max(1, Number(farm.level) || 1);
        const xp = Math.max(0, Number(farm.xp) || 0);
        const curThreshold = CAT.LEVEL_THRESHOLDS[lv - 1] || 0;
        const nextThreshold = CAT.LEVEL_THRESHOLDS[lv] || curThreshold;
        const isMax = lv >= CAT.LEVEL_THRESHOLDS.length;
        const pct = isMax ? 100 : Math.min(100, Math.max(0, Math.round(((xp - curThreshold) / Math.max(1, nextThreshold - curThreshold)) * 100)));

        els.levelBadge.textContent = `Lv ${lv}`;
        els.xpFill.style.width = `${pct}%`;
        els.xpTrack.setAttribute('aria-valuenow', String(pct));
        els.xpLabel.textContent = isMax ? `MAX (${xp} XP)` : `${xp - curThreshold} / ${nextThreshold - curThreshold} XP`;

        els.starsPill.textContent = `⭐ ${currentStars}`;
        els.coinsVal.textContent = String(farm.coins || 0);

        const fertCount = Number(farm.fertilizer) || 0;
        if (fertCount > 0) {
            els.fertPill.classList.remove('hidden');
            els.fertVal.textContent = String(fertCount);
        } else {
            els.fertPill.classList.add('hidden');
        }

        const themeId = (farm.decor && farm.decor.theme) || 'valley';
        const theme = CAT.THEME_MAP[themeId] || CAT.BACKDROP_THEMES[0];
        if (theme) {
            els.themeLabel.textContent = theme.name;
            els.backdrop.style.backgroundImage = `url('${assetUrl(theme.sprite)}')`;
        }

        const today = PROFILE.getLocalDateKey(new Date());
        const nStatus = LOGIC.getNeighborStatus(farm, today, CAT);
        if (els.badgeNeighbors) {
            if (nStatus.totalRemaining > 0) {
                els.badgeNeighbors.textContent = String(nStatus.totalRemaining);
                els.badgeNeighbors.classList.remove('hidden');
            } else {
                els.badgeNeighbors.classList.add('hidden');
            }
        }
    }

    function renderYardDecor() {
        if (!els.scenicDecorLayer) return;
        const slots = (farm.decor && Array.isArray(farm.decor.slots))
            ? farm.decor.slots
            : Array(CAT.CONSTANTS.DECOR_SLOTS).fill(null);

        const focusedSlot = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.yardDecorSlot;
        els.scenicDecorLayer.innerHTML = slots.map((decorId, idx) => {
            const item = decorId ? CAT.DECOR_MAP[decorId] : null;
            if (item) {
                return `
                    <button type="button" class="yard-decor-slot filled" data-yard-decor-slot="${idx}"
                            title="${escapeHtml(item.name)} (Slot ${idx + 1} — click to customize)"
                            aria-label="Scenic Slot ${idx + 1}: ${escapeHtml(item.name)}. Activate to open Decor drawer.">
                        <img src="${assetUrl(item.sprite)}" alt="${escapeHtml(item.name)}">
                    </button>
                `;
            }
            return `
                <button type="button" class="yard-decor-slot" data-yard-decor-slot="${idx}"
                        title="Scenic Decor Slot ${idx + 1} (empty)"
                        aria-label="Scenic Slot ${idx + 1}, empty. Activate to place decor.">
                    <span class="yard-decor-plus" aria-hidden="true">+</span>
                </button>
            `;
        }).join('');

        if (focusedSlot !== undefined && focusedSlot !== null && !hasOpenModal()) {
            const nextBtn = els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${focusedSlot}"]`);
            if (nextBtn) nextBtn.focus({ preventScroll: true });
        }
    }

    function renderToolbar(nowMs) {
        const seed = CAT.CROP_MAP[ui.quickSeedId] || CAT.CROPS[0];
        els.quickSeedImg.src = assetUrl(seed.sprite);
        els.quickSeedName.textContent = `${seed.name} (${seed.seedCost})`;

        let readyCount = 0;
        let unwateredCount = 0;
        let emptyCount = 0;
        farm.plots.forEach((p) => {
            if (!p || !p.unlocked) return;
            if (!p.cropId) {
                emptyCount++;
            } else if (nowMs >= p.readyAt) {
                readyCount++;
            } else if (!p.watered) {
                unwateredCount++;
            }
        });

        els.harvestAllCount.textContent = String(readyCount);
        els.btnHarvestAll.disabled = readyCount === 0;

        els.waterAllCount.textContent = String(unwateredCount);
        els.btnWaterAll.disabled = unwateredCount === 0;

        if (readyCount > 0) {
            els.yardStatus.textContent = `${readyCount} crop${readyCount === 1 ? '' : 's'} ready to harvest!`;
        } else if (emptyCount > 0) {
            els.yardStatus.textContent = `Click any empty plot to plant ${seed.name}`;
        } else {
            els.yardStatus.textContent = 'All plots growing! Water or visit Orders.';
        }
    }

    function renderPlots(nowMs) {
        const frag = document.createDocumentFragment();
        farm.plots.forEach((plot, idx) => {
            const spec = CAT.PLOTS[idx];
            const tier = CAT.SOIL_TIERS[plot.soilTier] || CAT.SOIL_TIERS[0];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.plotIdx = String(idx);
            btn.setAttribute('role', 'gridcell');

            let stateClass = 'empty';
            let badgeText = `+ ${tier.name.split(' ')[0]}`;
            let cropHtml = '';
            let waterHtml = '';
            let progressHtml = '';
            let ariaLabel = `Plot ${idx + 1}, ${tier.name}`;

            if (!plot.unlocked) {
                stateClass = 'locked';
                const costText = spec.starCost > 0 ? `${spec.starCost} ⭐` : `${spec.coinCost} Farm Coins`;
                badgeText = `Lv ${spec.unlockLv} · ${costText}`;
                ariaLabel = `Plot ${idx + 1}, locked, unlocks at Farm Level ${spec.unlockLv} for ${costText}`;
            } else if (plot.cropId) {
                const crop = CAT.CROP_MAP[plot.cropId];
                const isReady = nowMs >= plot.readyAt;
                stateClass = isReady ? 'ready' : 'growing';
                const spriteFile = getCropStageSprite(plot, crop, nowMs);
                cropHtml = `<img src="${assetUrl(spriteFile)}" alt="${escapeHtml(crop.name)}" class="plot-crop-img">`;
                if (isReady) {
                    badgeText = `Harvest ${crop.name}`;
                    ariaLabel = `Plot ${idx + 1}, ${crop.name} ready to harvest`;
                } else {
                    const rem = Math.max(0, plot.readyAt - nowMs);
                    const pct = Math.min(100, Math.max(4, Math.round((1 - rem / Math.max(1, plot.durationMs)) * 100)));
                    badgeText = formatDuration(rem);
                    progressHtml = `<div class="plot-progress"><div class="plot-progress-fill" style="width:${pct}%"></div></div>`;
                    if (plot.watered) {
                        waterHtml = `<img src="${assetUrl('fx-water-drop.png')}" alt="Watered" class="plot-water-fx">`;
                    }
                    ariaLabel = `Plot ${idx + 1}, ${crop.name} growing, ${badgeText} remaining`;
                }
            } else {
                ariaLabel = `Plot ${idx + 1}, ${tier.name}, empty. Activate to plant.`;
            }

            const tierBadge = plot.unlocked && tier.tier > 0
                ? `<span class="plot-tier-dot tier-${tier.tier}">${escapeHtml(tier.id)}</span>`
                : '';

            btn.className = `plot-tile ${stateClass}`;
            btn.setAttribute('aria-label', ariaLabel);
            btn.innerHTML = `
                ${tierBadge}
                <img src="${assetUrl(tier.sprite)}" alt="" class="plot-soil-img">
                ${cropHtml}
                ${waterHtml}
                ${progressHtml}
                <span class="plot-badge">${escapeHtml(badgeText)}</span>
            `;
            frag.appendChild(btn);
        });

        const focusedIdx = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.plotIdx;
        els.plotsGrid.innerHTML = '';
        els.plotsGrid.appendChild(frag);
        if (focusedIdx !== undefined && focusedIdx !== null && !hasOpenModal()) {
            const nextBtn = els.plotsGrid.querySelector(`[data-plot-idx="${focusedIdx}"]`);
            if (nextBtn) nextBtn.focus({ preventScroll: true });
        }
    }

    function renderAnimals(nowMs) {
        const frag = document.createDocumentFragment();
        CAT.ANIMALS.forEach((spec, idx) => {
            const pen = farm.animals[spec.id];
            const wrap = document.createElement('div');
            wrap.className = 'animal-card-wrap';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.penId = spec.id;
            btn.dataset.penIdx = String(idx);

            let stateClass = 'idle';
            let statusHtml = '';
            let sprite = spec.idleSprite;
            let countPill = '';
            let ariaLabel = spec.name;

            if (!pen || !pen.unlocked) {
                stateClass = 'locked';
                const cost = spec.starCost > 0 ? `${spec.starCost} ⭐` : `${spec.coinCost} Farm Coins`;
                statusHtml = `Lv ${spec.unlockLv} · ${cost}`;
                ariaLabel = `${spec.name}, locked, unlocks at Farm Level ${spec.unlockLv} for ${cost}`;
            } else {
                countPill = `<span class="animal-count-pill">${pen.count}/${spec.maxCount}</span>`;
                if (pen.readyCount > 0) {
                    stateClass = 'ready';
                    sprite = spec.readySprite;
                    statusHtml = `<img src="${assetUrl(spec.productSprite)}" alt=""> Collect ×${pen.readyCount}`;
                    ariaLabel = `${spec.name}, ${pen.readyCount} ${spec.productName} ready to collect`;
                } else if (pen.readyAt > nowMs) {
                    stateClass = 'active';
                    statusHtml = formatDuration(pen.readyAt - nowMs);
                    ariaLabel = `${spec.name}, producing, ${statusHtml} remaining`;
                } else {
                    const feedRecipe = CAT.RECIPE_MAP[spec.feedId];
                    const haveFeed = (farm.barn && Number(farm.barn[spec.feedId])) || 0;
                    const needFeed = Math.max(1, pen.count);
                    const feedSprite = feedRecipe ? feedRecipe.sprite : 'feed-chicken.png';
                    statusHtml = `<img src="${assetUrl(feedSprite)}" alt=""> Feed (${haveFeed}/${needFeed})`;
                    ariaLabel = `${spec.name}, idle, ${haveFeed} of ${needFeed} feed ready`;
                }
            }

            btn.className = `animal-card ${stateClass}`;
            btn.setAttribute('aria-label', ariaLabel);
            btn.innerHTML = `
                ${countPill}
                <img src="${assetUrl(sprite)}" alt="${escapeHtml(spec.name)}" class="animal-pen-img">
                <span class="animal-name">${escapeHtml(spec.name)}</span>
                <span class="animal-status">${statusHtml}</span>
            `;
            const infoBtn = document.createElement('button');
            infoBtn.type = 'button';
            infoBtn.className = 'info-fact-btn';
            infoBtn.dataset.factId = spec.id;
            infoBtn.setAttribute('aria-label', `Science fact about ${spec.name}`);
            infoBtn.title = 'California Science Fact';
            infoBtn.textContent = 'i';

            wrap.appendChild(btn);
            wrap.appendChild(infoBtn);
            frag.appendChild(wrap);
        });

        const focusedPen = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.penId;
        els.animalsRow.innerHTML = '';
        els.animalsRow.appendChild(frag);
        if (focusedPen && !hasOpenModal()) {
            const nextBtn = els.animalsRow.querySelector(`[data-pen-id="${focusedPen}"]`);
            if (nextBtn) nextBtn.focus({ preventScroll: true });
        }
    }

    function canFulfillOrder(slot) {
        if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) return false;
        return slot.items.every((req) => ((farm.barn && Number(farm.barn[req.id])) || 0) >= req.qty);
    }

    function renderOrders(nowMs) {
        const slots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
        let readyOrders = 0;
        const html = slots.map((slot, idx) => {
            if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) {
                const rem = slot && slot.refreshReadyAt > nowMs ? formatDuration(slot.refreshReadyAt - nowMs) : 'Soon';
                return `
                    <div class="order-card cooling">
                        <strong>New Order Arriving</strong>
                        <span>Fresh request in ${escapeHtml(rem)}</span>
                    </div>
                `;
            }
            const ready = canFulfillOrder(slot);
            if (ready) readyOrders++;
            const itemsHtml = slot.items.map((req) => {
                const meta = CAT.ITEM_MAP[req.id] || { name: req.id, sprite: 'crop-wheat.png' };
                const have = (farm.barn && Number(farm.barn[req.id])) || 0;
                const met = have >= req.qty;
                return `
                    <span class="order-item-chip ${met ? 'met' : ''}">
                        <img src="${assetUrl(meta.sprite)}" alt="${escapeHtml(meta.name)}">
                        <span>${escapeHtml(meta.name)} ${have}/${req.qty}</span>
                    </span>
                `;
            }).join('');

            return `
                <article class="order-card ${slot.isDailySpecial ? 'special' : ''}">
                    <div class="order-head">
                        <span class="order-tag">${slot.isDailySpecial ? 'Daily Special (1.5×)' : `Order #${idx + 1}`}</span>
                        <span class="order-rewards">
                            <img src="${assetUrl('icon-coin.png')}" alt="">
                            <span>+${slot.rewardCoins}</span>
                            <span class="order-xp-chip">+${slot.rewardXp} XP</span>
                        </span>
                    </div>
                    <div class="order-items">${itemsHtml}</div>
                    <div class="order-actions">
                        <button type="button" class="btn-primary-farm" data-deliver-order="${idx}" ${ready ? '' : 'disabled'}>
                            Deliver
                        </button>
                        <button type="button" class="btn-secondary-farm" data-discard-order="${idx}" title="Free discard (15m refresh)">
                            Discard
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        els.ordersList.innerHTML = html || '<div class="empty-state">Plant and harvest crops to unlock orders!</div>';
        if (readyOrders > 0) {
            els.badgeOrders.textContent = String(readyOrders);
            els.badgeOrders.classList.remove('hidden');
        } else {
            els.badgeOrders.classList.add('hidden');
        }
    }

    function renderWorkshops(nowMs) {
        let totalTray = 0;
        els.workshopPills.innerHTML = CAT.WORKSHOPS.map((wsSpec) => {
            const ws = farm.workshops[wsSpec.id];
            const trayCount = ws && ws.unlocked && Array.isArray(ws.readyTray) ? ws.readyTray.length : 0;
            totalTray += trayCount;
            const active = ui.activeWorkshop === wsSpec.id;
            const locked = !ws || !ws.unlocked;
            return `
                <button type="button" class="ws-pill ${active ? 'active' : ''} ${locked ? 'locked' : ''}"
                        data-ws-select="${wsSpec.id}" role="tab" aria-selected="${active ? 'true' : 'false'}">
                    ${trayCount > 0 ? `<span class="ws-pill-badge">${trayCount}</span>` : ''}
                    <img src="${assetUrl(wsSpec.sprite)}" alt="">
                    <span>${escapeHtml(wsSpec.name.split(' ')[0])}</span>
                </button>
            `;
        }).join('');

        if (totalTray > 0) {
            els.badgeCraft.textContent = String(totalTray);
            els.badgeCraft.classList.remove('hidden');
        } else {
            els.badgeCraft.classList.add('hidden');
        }

        const spec = CAT.WORKSHOP_MAP[ui.activeWorkshop] || CAT.WORKSHOPS[0];
        const ws = farm.workshops[spec.id];
        if (!ws || !ws.unlocked) {
            const canLevel = farm.level >= spec.unlockLv;
            const canAfford = farm.coins >= spec.coinCost;
            els.workshopStage.innerHTML = `
                <div class="ws-locked-card">
                    <img src="${assetUrl(spec.sprite)}" alt="${escapeHtml(spec.name)}">
                    <strong>${escapeHtml(spec.name)}</strong>
                    <span>Unlocks at Farm Lv ${spec.unlockLv} · ${spec.coinCost} Farm Coins</span>
                    <button type="button" class="btn-primary-farm" data-buy-ws="${spec.id}" ${canLevel && canAfford ? '' : 'disabled'}>
                        Build ${escapeHtml(spec.name)} (${spec.coinCost})
                    </button>
                </div>
            `;
            return;
        }

        let stageHtml = '';
        if (ws.readyTray.length > 0) {
            const icons = ws.readyTray.map((entry) => {
                const rec = CAT.RECIPE_MAP[entry.recipeId];
                return rec ? `<img src="${assetUrl(rec.sprite)}" alt="${escapeHtml(rec.name)}" title="${escapeHtml(rec.name)}">` : '';
            }).join('');
            stageHtml += `
                <div class="ws-tray-banner">
                    <div class="ws-tray-icons">${icons}</div>
                    <button type="button" class="btn-primary-farm" data-collect-ws="${spec.id}">
                        Collect (${ws.readyTray.length})
                    </button>
                </div>
            `;
        }

        const nextSlotCost = ws.slots < CAT.CONSTANTS.MAX_WORKSHOP_SLOTS
            ? CAT.WORKSHOP_SLOT_STAR_COSTS[ws.slots - CAT.CONSTANTS.BASE_WORKSHOP_SLOTS]
            : null;
        const queueChips = ws.queue.map((item, idx) => {
            const rec = CAT.RECIPE_MAP[item.recipeId];
            const rem = idx === 0 ? formatDuration(item.readyAt - nowMs) : 'Queued';
            return `
                <span class="ws-slot-chip ${idx === 0 ? 'active' : ''}">
                    <img src="${assetUrl(rec ? rec.sprite : 'crop-wheat.png')}" alt="">
                    <span>${escapeHtml(rem)}</span>
                </span>
            `;
        }).join('');

        let queueActionHtml = '';
        if (ws.queue.length > 0) {
            const headRem = Math.max(0, ws.queue[0].readyAt - nowMs);
            const starCost = LOGIC.getStarInstantCost(headRem);
            const fertLabel = farm.fertilizer > 0 ? 'Free Fert -15m' : `Fert -15m (${CAT.CONSTANTS.FERTILIZER_COIN_COST})`;
            queueActionHtml = `
                <div class="ws-queue-actions">
                    <button type="button" class="btn-secondary-farm" data-fert-ws="${spec.id}" ${ws.fertilized ? 'disabled' : ''}>
                        ${escapeHtml(fertLabel)}
                    </button>
                    <button type="button" class="btn-star-farm" data-instant-ws="${spec.id}" ${currentStars >= starCost ? '' : 'disabled'}>
                        Instant (${starCost} ⭐)
                    </button>
                </div>
            `;
        }

        stageHtml += `
            <div class="ws-queue-box">
                <div class="ws-queue-head">
                    <span>${escapeHtml(spec.name)} Queue (${ws.queue.length}/${ws.slots})</span>
                    ${nextSlotCost ? `<button type="button" class="btn-star-farm" data-slot-ws="${spec.id}" ${currentStars >= nextSlotCost ? '' : 'disabled'}>+Slot (${nextSlotCost} ⭐)</button>` : '<span>Max Slots</span>'}
                </div>
                <div class="ws-queue-slots">
                    ${queueChips || '<span class="section-mini-hint">Queue empty — pick a recipe below</span>'}
                </div>
                ${queueActionHtml}
            </div>
        `;

        const recipes = CAT.RECIPES.filter((r) => r.workshopId === spec.id);
        const queueFull = ws.queue.length >= ws.slots;
        const recipesHtml = recipes.map((rec) => {
            const lvOk = farm.level >= rec.unlockLv;
            let hasAll = true;
            const ingHtml = Object.keys(rec.inputs).map((inId) => {
                const need = rec.inputs[inId];
                const have = (farm.barn && Number(farm.barn[inId])) || 0;
                if (have < need) hasAll = false;
                const meta = CAT.ITEM_MAP[inId] || { name: inId };
                return `<span class="${have >= need ? 'ing-ok' : 'ing-miss'}">${escapeHtml(meta.name)} ${have}/${need}</span>`;
            }).join('');
            const canCraft = lvOk && hasAll && !queueFull;
            return `
                <div class="recipe-row">
                    <img src="${assetUrl(rec.sprite)}" alt="${escapeHtml(rec.name)}" class="recipe-out-img">
                    <div class="recipe-info">
                        <div class="recipe-title">${escapeHtml(rec.name)} ${rec.yieldQty > 1 ? `×${rec.yieldQty}` : ''}</div>
                        <div class="recipe-meta">
                            <span>${formatDuration(rec.craftMs)}</span>
                            ${lvOk ? ingHtml : `<span class="ing-miss">Unlocks Lv ${rec.unlockLv}</span>`}
                        </div>
                    </div>
                    <button type="button" class="btn-primary-farm" data-craft-recipe="${rec.id}" ${canCraft ? '' : 'disabled'}>
                        Craft
                    </button>
                </div>
            `;
        }).join('');

        stageHtml += `<div class="recipe-list">${recipesHtml}</div>`;
        els.workshopStage.innerHTML = stageHtml;
    }

    function renderBarn() {
        const entries = Object.entries(farm.barn || {})
            .filter(([, qty]) => Number(qty) > 0)
            .map(([id, qty]) => ({ id, qty: Number(qty), meta: CAT.ITEM_MAP[id] }))
            .filter((item) => item.meta);

        const totalQty = entries.reduce((sum, e) => sum + e.qty, 0);
        els.badgeBarn.textContent = String(totalQty);

        const filtered = ui.barnFilter === 'all'
            ? entries
            : entries.filter((e) => e.meta.kind === ui.barnFilter);

        if (filtered.length === 0) {
            els.barnList.innerHTML = '<div class="empty-state">No items in this Barn category yet. Harvest crops or collect products!</div>';
            return;
        }

        els.barnList.innerHTML = filtered.map((item) => `
            <div class="barn-row">
                <img src="${assetUrl(item.meta.sprite)}" alt="${escapeHtml(item.meta.name)}">
                <div class="barn-row-info">
                    <div class="barn-row-name">${escapeHtml(item.meta.name)} ×${item.qty}</div>
                    <div class="barn-row-sub">Direct Sell: ${item.meta.baseSell} Farm Coins each</div>
                </div>
                ${item.meta.fact ? `<button type="button" class="info-fact-btn" data-fact-id="${item.id}" aria-label="Science fact about ${escapeHtml(item.meta.name)}" title="Science Fact">i</button>` : ''}
                <div class="barn-sell-btns">
                    <button type="button" class="btn-secondary-farm" data-sell-item="${item.id}" data-sell-qty="1">Sell 1</button>
                    <button type="button" class="btn-primary-farm" data-sell-item="${item.id}" data-sell-qty="${item.qty}">Sell All</button>
                </div>
            </div>
        `).join('');
    }

    function renderAlmanac() {
        if (!els.almanacList) return;
        const entries = LOGIC.getAlmanacEntries(ui.almanacFilter, CAT);
        els.almanacList.innerHTML = entries.map((entry) => `
            <article class="almanac-card">
                <img src="${assetUrl(entry.sprite)}" alt="${escapeHtml(entry.title)}">
                <div class="almanac-card-body">
                    <div class="almanac-card-head">
                        <span class="almanac-card-title">${escapeHtml(entry.title)}</span>
                        <span class="fact-cat-chip">${escapeHtml(entry.category)}</span>
                    </div>
                    <p class="almanac-card-text">${escapeHtml(entry.text)}</p>
                </div>
                <button type="button" class="btn-secondary-farm fact-speak-btn"
                        data-speak-fact="${escapeHtml(`${entry.title}. ${entry.text}`)}"
                        aria-label="Read ${escapeHtml(entry.title)} science fact aloud"
                        title="Read aloud">🔊</button>
            </article>
        `).join('');
    }

    function renderNeighborsModal() {
        if (!els.neighborTabs || !els.neighborsBody) return;
        const today = PROFILE.getLocalDateKey(new Date());
        const status = LOGIC.getNeighborStatus(farm, today, CAT);

        els.neighborTabs.innerHTML = CAT.NEIGHBORS.map((n, idx) => {
            const st = status.neighbors[idx];
            const active = ui.activeNeighbor === n.id;
            const label = st.unlocked
                ? `${n.name} (${st.doneCount}/${st.totalChores})`
                : `${n.name} (Lv ${n.unlockLv})`;
            return `
                <button type="button" class="upg-tab ${active ? 'active' : ''}"
                        data-neighbor-tab="${n.id}" role="tab" aria-selected="${active ? 'true' : 'false'}">
                    ${escapeHtml(label)}
                </button>
            `;
        }).join('');

        const neighbor = CAT.NEIGHBOR_MAP[ui.activeNeighbor] || CAT.NEIGHBORS[0];
        const st = status.neighbors.find((x) => x.id === neighbor.id) || status.neighbors[0];

        let choresHtml = '';
        if (!st.unlocked) {
            choresHtml = `
                <div class="empty-state">
                    <strong>${escapeHtml(neighbor.name)} unlocks at Farm Level ${neighbor.unlockLv}!</strong><br>
                    Keep harvesting crops and delivering orders to visit ${escapeHtml(neighbor.title)}.
                </div>
            `;
        } else {
            choresHtml = `
                <div class="neighbor-bonus-bar ${st.allDone ? 'complete' : ''}">
                    <span>Daily Chores: ${st.doneCount} / ${st.totalChores} (+${CAT.CONSTANTS.NEIGHBOR_CHORE_COINS} Farm Coins &amp; +${CAT.CONSTANTS.NEIGHBOR_CHORE_XP} XP each)</span>
                    <span>${st.allDone ? '✓ Free Fertilizer Earned!' : '3/3 = +1 Free Fertilizer'}</span>
                </div>
                <div class="neighbor-chores-list">
                    ${neighbor.chores.map((chore, idx) => {
                        const isDone = st.done[idx];
                        return `
                            <div class="chore-row ${isDone ? 'done' : ''}">
                                <img src="${assetUrl(chore.icon)}" alt="">
                                <div class="chore-info">
                                    <div class="chore-title">${escapeHtml(chore.label)}</div>
                                    <div class="chore-sub">${isDone ? escapeHtml(chore.doneText) : `+${CAT.CONSTANTS.NEIGHBOR_CHORE_COINS} Farm Coins · +${CAT.CONSTANTS.NEIGHBOR_CHORE_XP} Farm XP · Zero stealing`}</div>
                                </div>
                                ${isDone
                                    ? '<span class="order-tag">✓ Helped</span>'
                                    : `<button type="button" class="btn-primary-farm" data-neighbor-id="${neighbor.id}" data-chore-index="${idx}">Help!</button>`
                                }
                            </div>
                        `;
                    }).join('')}
                </div>
                <div class="wb-panel-intro">
                    Friendly daily visits reset at local midnight (${escapeHtml(today)}).
                </div>
            `;
        }

        els.neighborsBody.innerHTML = `
            <div class="neighbor-hero" style="background-image:url('${assetUrl(neighbor.backdrop)}')">
                <img src="${assetUrl(neighbor.portrait)}" alt="${escapeHtml(neighbor.name)}" class="neighbor-portrait">
                <div class="neighbor-hero-info">
                    <span class="neighbor-hero-title">${escapeHtml(neighbor.name)}</span>
                    <span class="neighbor-hero-sub">${escapeHtml(neighbor.title)} · Unlocks Lv ${neighbor.unlockLv}</span>
                    <p class="neighbor-greeting">"${escapeHtml(neighbor.greeting)}"</p>
                </div>
            </div>
            ${choresHtml}
        `;
    }

    function renderDecorModal() {
        if (!els.decorBody) return;
        document.querySelectorAll('[data-decor-tab]').forEach((btn) => {
            const active = btn.dataset.decorTab === ui.decorTab;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        if (ui.decorTab === 'themes') {
            const unlockedSet = new Set((farm.decor && farm.decor.unlockedThemes) || ['valley']);
            const activeTheme = (farm.decor && farm.decor.theme) || 'valley';
            els.decorBody.innerHTML = `
                <div class="themes-grid">
                    ${CAT.BACKDROP_THEMES.map((theme) => {
                        const isActive = activeTheme === theme.id;
                        const isOwned = unlockedSet.has(theme.id) || theme.starCost === 0;
                        let actionHtml = '<span class="order-tag">Active</span>';
                        if (!isActive && isOwned) {
                            actionHtml = `<button type="button" class="btn-primary-farm" data-equip-theme="${theme.id}">Equip Backdrop</button>`;
                        } else if (!isOwned) {
                            actionHtml = `<button type="button" class="btn-star-farm" data-buy-theme="${theme.id}" ${currentStars >= theme.starCost ? '' : 'disabled'}>Unlock (${theme.starCost} ⭐)</button>`;
                        }
                        return `
                            <article class="theme-card ${isActive ? 'active' : ''}">
                                <div class="theme-preview" style="background-image:url('${assetUrl(theme.sprite)}')"></div>
                                <div class="theme-card-body">
                                    <div class="theme-card-head">
                                        <span class="theme-card-name">${escapeHtml(theme.name)}</span>
                                        ${theme.starCost > 0 ? `<span class="order-tag">${theme.starCost} ⭐</span>` : '<span class="order-tag">Default</span>'}
                                    </div>
                                    <div class="theme-card-desc">${escapeHtml(theme.desc)}</div>
                                    ${actionHtml}
                                </div>
                            </article>
                        `;
                    }).join('')}
                </div>
            `;
            return;
        }

        const slots = (farm.decor && Array.isArray(farm.decor.slots))
            ? farm.decor.slots
            : Array(CAT.CONSTANTS.DECOR_SLOTS).fill(null);
        const ownedSet = new Set((farm.unlocks && farm.unlocks.decor) || []);
        const selectedItem = ui.selectedDecorId ? CAT.DECOR_MAP[ui.selectedDecorId] : null;

        const hintText = selectedItem
            ? `Placing ${selectedItem.name}: click or press Enter on any slot (1–8).`
            : 'Select an owned decor below, then click or press Enter on any slot (1–8). Click a placed slot to remove it.';

        const slotsHtml = slots.map((decorId, idx) => {
            const item = decorId ? CAT.DECOR_MAP[decorId] : null;
            const aria = item
                ? (selectedItem ? `Slot ${idx + 1}: ${item.name}. Press Enter to replace with ${selectedItem.name}.` : `Slot ${idx + 1}: ${item.name}. Press Enter to remove.`)
                : (selectedItem ? `Empty Slot ${idx + 1}. Press Enter to place ${selectedItem.name}.` : `Empty Slot ${idx + 1}. Select a decor item below first.`);
            return `
                <button type="button" class="decor-slot-btn ${item ? 'filled' : ''} ${selectedItem ? 'placing' : ''}"
                        data-decor-slot="${idx}" aria-label="${escapeHtml(aria)}">
                    ${item ? `<img src="${assetUrl(item.sprite)}" alt="${escapeHtml(item.name)}"><span>${escapeHtml(item.name)}</span>` : `<span>＋ Slot ${idx + 1}</span>`}
                </button>
            `;
        }).join('');

        const catalogHtml = CAT.DECOR_ITEMS.map((item) => {
            const isOwned = ownedSet.has(item.id);
            const placedIdx = slots.indexOf(item.id);
            const isSelected = ui.selectedDecorId === item.id;
            const lvOk = farm.level >= item.unlockLv;
            const isStar = item.starCost > 0;
            const affordable = isStar ? currentStars >= item.starCost : farm.coins >= item.coinCost;
            const priceLabel = isStar ? `${item.starCost} ⭐` : `${item.coinCost} Farm Coins`;

            let btnHtml = '';
            if (isOwned) {
                btnHtml = `<button type="button" class="${isSelected ? 'btn-primary-farm' : 'btn-secondary-farm'}" data-select-decor="${item.id}" aria-pressed="${isSelected ? 'true' : 'false'}">${isSelected ? 'Selected' : (placedIdx >= 0 ? `Move (Slot ${placedIdx + 1})` : 'Select to Place')}</button>`;
            } else {
                btnHtml = `<button type="button" class="${isStar ? 'btn-star-farm' : 'btn-primary-farm'}" data-buy-decor="${item.id}" ${lvOk && affordable ? '' : 'disabled'}>Buy (${priceLabel})</button>`;
            }

            return `
                <div class="decor-item-card ${isSelected ? 'selected' : ''}">
                    <img src="${assetUrl(item.sprite)}" alt="${escapeHtml(item.name)}">
                    <span class="decor-item-name">${escapeHtml(item.name)}</span>
                    <span class="decor-item-meta">${isOwned ? (placedIdx >= 0 ? `Placed in Slot ${placedIdx + 1}` : 'Owned · In Storage') : `Lv ${item.unlockLv} · ${isStar ? 'Prestige' : 'Farm Decor'}`}</span>
                    ${btnHtml}
                </div>
            `;
        }).join('');

        els.decorBody.innerHTML = `
            <div class="decor-hint-row">
                <span>${escapeHtml(hintText)}</span>
                ${selectedItem ? '<button type="button" class="btn-secondary-farm" data-cancel-decor-select="1">Cancel</button>' : ''}
            </div>
            <div class="decor-slots-grid" role="grid" aria-label="8 Fixed Scenic Decor Slots">${slotsHtml}</div>
            <div class="decor-catalog-grid">${catalogHtml}</div>
        `;
    }

    function renderSeedModal() {
        const targetPlot = ui.seedTargetPlotIdx !== null ? farm.plots[ui.seedTargetPlotIdx] : null;
        const tier = targetPlot ? (CAT.SOIL_TIERS[targetPlot.soilTier] || CAT.SOIL_TIERS[0]) : CAT.SOIL_TIERS[0];
        els.seedPopoverTitle.textContent = targetPlot
            ? `Plant on Plot #${ui.seedTargetPlotIdx + 1} (${tier.name})`
            : 'Choose Quick-Plant Seed';
        els.seedPopoverSubtitle.textContent = targetPlot
            ? `Growth times reflect ${tier.name}. Click a crop to plant immediately.`
            : 'Pick your active seed for 1-click Quick-Plant on empty plots.';

        const unlockedExotics = new Set((farm.unlocks && farm.unlocks.crops) || []);
        els.seedGrid.innerHTML = CAT.CROPS.map((crop) => {
            const lvOk = farm.level >= crop.unlockLv;
            const exoticUnlocked = !crop.exotic || unlockedExotics.has(crop.id);
            const soilOk = !crop.exotic || !targetPlot || tier.allowsExotic;
            const adjMs = Math.round(crop.growthMs * tier.timeMult);
            const selected = ui.quickSeedId === crop.id;

            let lockNote = '';
            let actionAttr = `data-pick-seed="${crop.id}"`;
            let disabled = false;

            if (!lvOk) {
                lockNote = `Unlocks Lv ${crop.unlockLv}`;
                disabled = true;
            } else if (crop.exotic && !exoticUnlocked) {
                lockNote = `Unlock ${crop.starUnlock} ⭐`;
                actionAttr = `data-unlock-exotic="${crop.id}"`;
                disabled = currentStars < crop.starUnlock;
            } else if (!soilOk) {
                lockNote = 'Requires Gold Soil';
                disabled = true;
            }

            const tagHtml = crop.exotic
                ? '<span class="seed-tag">Gold Soil</span>'
                : (crop.harvests > 1 ? `<span class="seed-tag">${crop.harvests}× Regrow</span>` : '');

            return `
                <div class="seed-card-wrap">
                    <button type="button" class="seed-card ${selected ? 'selected' : ''} ${disabled ? 'locked' : ''}" ${actionAttr} ${disabled ? 'disabled' : ''}>
                        <img src="${assetUrl(crop.sprite)}" alt="${escapeHtml(crop.name)}">
                        <span class="seed-name">${escapeHtml(crop.name)}</span>
                        ${tagHtml}
                        <span class="seed-meta">
                            ${lockNote ? escapeHtml(lockNote) : `${formatDuration(adjMs)} · ${crop.seedCost} Farm Coins<br>Sells ${crop.baseSell} · +${crop.baseXp} XP`}
                        </span>
                    </button>
                    <button type="button" class="info-fact-btn" data-fact-id="${crop.id}" aria-label="Science fact about ${escapeHtml(crop.name)}" title="California Science Fact">i</button>
                </div>
            `;
        }).join('');
    }

    function renderActionPopover(nowMs) {
        if (!ui.activePopover) return;
        if (ui.activePopover.type === 'plot') {
            const idx = ui.activePopover.id;
            const plot = farm.plots[idx];
            if (!plot || !plot.cropId || nowMs >= plot.readyAt) {
                closeAllModals();
                return;
            }
            const crop = CAT.CROP_MAP[plot.cropId];
            const tier = CAT.SOIL_TIERS[plot.soilTier] || CAT.SOIL_TIERS[0];
            const rem = Math.max(0, plot.readyAt - nowMs);
            const starCost = LOGIC.getStarInstantCost(rem);
            const fertLabel = farm.fertilizer > 0
                ? `Use Free Fertilizer (-15m)`
                : `Fertilize -15m (${CAT.CONSTANTS.FERTILIZER_COIN_COST} Farm Coins)`;
            const canFert = !plot.fertilized && (farm.fertilizer > 0 || farm.coins >= CAT.CONSTANTS.FERTILIZER_COIN_COST);

            els.actionPopoverTitle.textContent = `Plot #${idx + 1} · ${crop.name}`;
            els.actionPopoverBody.innerHTML = `
                <div class="action-hero">
                    <img src="${assetUrl(getCropStageSprite(plot, crop, nowMs))}" alt="${escapeHtml(crop.name)}">
                    <div>
                        <strong>${escapeHtml(crop.name)}</strong> (${escapeHtml(tier.name)})<br>
                        <span>Ready in <strong>${escapeHtml(formatDuration(rem))}</strong></span><br>
                        <small>${plot.harvestsLeft > 1 ? `${plot.harvestsLeft} harvests remaining` : 'Single harvest'}</small>
                    </div>
                </div>
                <div class="action-btn-stack">
                    <button type="button" class="btn-secondary-farm" data-pop-water="${idx}" ${plot.watered ? 'disabled' : ''}>
                        <span><img src="${assetUrl('icon-water-can.png')}" alt=""> ${plot.watered ? 'Already Watered' : 'Water (-10% Time)'}</span>
                        <span>Free</span>
                    </button>
                    <button type="button" class="btn-secondary-farm" data-pop-fert="${idx}" ${canFert ? '' : 'disabled'}>
                        <span><img src="${assetUrl('icon-fertilizer.png')}" alt=""> ${plot.fertilized ? 'Already Fertilized' : escapeHtml(fertLabel)}</span>
                        <span>-15m</span>
                    </button>
                    <button type="button" class="btn-star-farm" data-pop-instant="${idx}" ${currentStars >= starCost ? '' : 'disabled'}>
                        <span>Instant Finish</span>
                        <span>${starCost} ⭐</span>
                    </button>
                </div>
                ${crop.fact ? `
                    <div class="popover-fact-box">
                        <p><strong>Science Note:</strong> ${escapeHtml(crop.fact)}</p>
                        <button type="button" class="btn-secondary-farm fact-speak-btn" data-speak-fact="${escapeHtml(`${crop.name}. ${crop.fact}`)}" aria-label="Read ${escapeHtml(crop.name)} science note aloud" title="Read aloud">🔊</button>
                    </div>
                ` : ''}
            `;
        } else if (ui.activePopover.type === 'animal') {
            const penId = ui.activePopover.id;
            const spec = CAT.ANIMAL_MAP[penId];
            const pen = farm.animals[penId];
            if (!spec || !pen || !pen.unlocked) {
                closeAllModals();
                return;
            }
            const rem = Math.max(0, pen.readyAt - nowMs);
            const active = rem > 0;
            const starCost = LOGIC.getStarInstantCost(rem);
            const canFert = active && !pen.fertilized && (farm.fertilizer > 0 || farm.coins >= CAT.CONSTANTS.FERTILIZER_COIN_COST);
            const canAddAnimal = pen.count < spec.maxCount && farm.coins >= spec.extraAnimalCoinCost;

            const feedRecipe = CAT.RECIPE_MAP[spec.feedId];
            const haveFeed = (farm.barn && Number(farm.barn[spec.feedId])) || 0;
            const needFeed = Math.max(1, pen.count);

            els.actionPopoverTitle.textContent = spec.name;
            els.actionPopoverBody.innerHTML = `
                <div class="action-hero">
                    <img src="${assetUrl(spec.idleSprite)}" alt="${escapeHtml(spec.name)}">
                    <div>
                        <strong>${escapeHtml(spec.name)} (${pen.count}/${spec.maxCount})</strong><br>
                        <span>${active ? `Produces ${pen.count} ${spec.productName} in <strong>${formatDuration(rem)}</strong>` : `Need ${needFeed} ${escapeHtml(feedRecipe ? feedRecipe.name : 'Feed')} (have ${haveFeed})`}</span>
                    </div>
                </div>
                <div class="action-btn-stack">
                    ${active ? `
                        <button type="button" class="btn-secondary-farm" data-pen-fert="${penId}" ${canFert ? '' : 'disabled'}>
                            <span><img src="${assetUrl('icon-fertilizer.png')}" alt=""> ${pen.fertilized ? 'Already Fertilized' : 'Fertilize (-15m)'}</span>
                            <span>${farm.fertilizer > 0 ? 'Free' : `${CAT.CONSTANTS.FERTILIZER_COIN_COST} Farm Coins`}</span>
                        </button>
                        <button type="button" class="btn-star-farm" data-pen-instant="${penId}" ${currentStars >= starCost ? '' : 'disabled'}>
                            <span>Instant Finish</span>
                            <span>${starCost} ⭐</span>
                        </button>
                    ` : `
                        <button type="button" class="btn-secondary-farm" data-go-feed-mill="1">
                            <span>Open Feed Mill to Craft ${escapeHtml(feedRecipe ? feedRecipe.name : 'Feed')}</span>
                            <span>Craft</span>
                        </button>
                    `}
                    ${pen.count < spec.maxCount ? `
                        <button type="button" class="btn-primary-farm" data-pen-add="${penId}" ${canAddAnimal ? '' : 'disabled'}>
                            <span>Add Extra ${escapeHtml(spec.animalName)} (${pen.count + 1}/${spec.maxCount})</span>
                            <span>${spec.extraAnimalCoinCost} Farm Coins</span>
                        </button>
                    ` : ''}
                </div>
                ${spec.fact ? `
                    <div class="popover-fact-box">
                        <p><strong>Science Note:</strong> ${escapeHtml(spec.fact)}</p>
                        <button type="button" class="btn-secondary-farm fact-speak-btn" data-speak-fact="${escapeHtml(`${spec.name}. ${spec.fact}`)}" aria-label="Read ${escapeHtml(spec.name)} science note aloud" title="Read aloud">🔊</button>
                    </div>
                ` : ''}
            `;
        }
    }

    function renderUpgradesModal() {
        document.querySelectorAll('.upg-tab').forEach((btn) => {
            const active = btn.dataset.upgTab === ui.upgradesTab;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        if (ui.upgradesTab === 'plots') {
            const locked = CAT.PLOTS.filter((p) => !farm.plots[p.index].unlocked);
            if (locked.length === 0) {
                els.upgradesBody.innerHTML = '<div class="empty-state">All 18 farm plots are unlocked!</div>';
                return;
            }
            els.upgradesBody.innerHTML = locked.map((spec) => {
                const lvOk = farm.level >= spec.unlockLv;
                const isStar = spec.starCost > 0;
                const affordable = isStar ? currentStars >= spec.starCost : farm.coins >= spec.coinCost;
                const priceLabel = isStar ? `${spec.starCost} ⭐` : `${spec.coinCost} Farm Coins`;
                return `
                    <div class="upgrade-row">
                        <img src="${assetUrl('soil-normal.png')}" alt="">
                        <div class="upgrade-info">
                            <div class="upgrade-title">Plot #${spec.index + 1}</div>
                            <div class="upgrade-desc">Requires Farm Lv ${spec.unlockLv} · ${isStar ? 'Star Expansion' : 'Coin Expansion'}</div>
                        </div>
                        <button type="button" class="${isStar ? 'btn-star-farm' : 'btn-primary-farm'}"
                                data-unlock-plot="${spec.index}" ${lvOk && affordable ? '' : 'disabled'}>
                            Unlock (${priceLabel})
                        </button>
                    </div>
                `;
            }).join('');
        } else if (ui.upgradesTab === 'soil') {
            const unlockedPlots = farm.plots
                .map((plot, index) => ({ plot, index }))
                .filter((x) => x.plot.unlocked);
            els.upgradesBody.innerHTML = unlockedPlots.map(({ plot, index }) => {
                const cur = CAT.SOIL_TIERS[plot.soilTier] || CAT.SOIL_TIERS[0];
                const next = CAT.SOIL_TIERS[plot.soilTier + 1];
                if (!next) {
                    return `
                        <div class="upgrade-row">
                            <img src="${assetUrl(cur.sprite)}" alt="${escapeHtml(cur.name)}">
                            <div class="upgrade-info">
                                <div class="upgrade-title">Plot #${index + 1} · ${escapeHtml(cur.name)}</div>
                                <div class="upgrade-desc">Max Tier (-45% time, +60% profit, Exotic crops enabled)</div>
                            </div>
                            <span class="order-tag">MAX</span>
                        </div>
                    `;
                }
                const speedPct = Math.round((1 - next.timeMult) * 100);
                const profitPct = Math.round(next.profitBonusPct * 100);
                return `
                    <div class="upgrade-row">
                        <img src="${assetUrl(next.sprite)}" alt="${escapeHtml(next.name)}">
                        <div class="upgrade-info">
                            <div class="upgrade-title">Plot #${index + 1} → ${escapeHtml(next.name)}</div>
                            <div class="upgrade-desc">-${speedPct}% growth time · +${profitPct}% profit (min +${next.minBonus})${next.allowsExotic ? ' · Exotics' : ''}</div>
                        </div>
                        <button type="button" class="btn-star-farm" data-upgrade-soil="${index}" ${currentStars >= next.starCost ? '' : 'disabled'}>
                            Upgrade (${next.starCost} ⭐)
                        </button>
                    </div>
                `;
            }).join('');
        } else {
            const exotics = CAT.CROPS.filter((c) => c.exotic);
            const owned = new Set((farm.unlocks && farm.unlocks.crops) || []);
            els.upgradesBody.innerHTML = exotics.map((crop) => {
                const isOwned = owned.has(crop.id);
                const lvOk = farm.level >= crop.unlockLv;
                return `
                    <div class="upgrade-row">
                        <img src="${assetUrl(crop.sprite)}" alt="${escapeHtml(crop.name)}">
                        <div class="upgrade-info">
                            <div class="upgrade-title">${escapeHtml(crop.name)} (Gold Soil)</div>
                            <div class="upgrade-desc">Lv ${crop.unlockLv} · ${formatDuration(crop.growthMs)} · Sells ${crop.baseSell} Farm Coins${crop.harvests > 1 ? ` · ${crop.harvests}× Regrow` : ''}</div>
                        </div>
                        ${isOwned
                            ? '<span class="order-tag">Unlocked</span>'
                            : `<button type="button" class="btn-star-farm" data-unlock-exotic="${crop.id}" ${lvOk && currentStars >= crop.starUnlock ? '' : 'disabled'}>Unlock (${crop.starUnlock} ⭐)</button>`
                        }
                    </div>
                `;
            }).join('');
        }
    }

    function renderAll() {
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        LOGIC.refreshOrders(farm, nowMs, PROFILE.getLocalDateKey(new Date(nowMs)), CAT);
        renderHud();
        renderToolbar(nowMs);
        renderYardDecor();
        renderPlots(nowMs);
        renderAnimals(nowMs);
        renderOrders(nowMs);
        renderWorkshops(nowMs);
        renderBarn();
        renderAlmanac();
        if (!els.actionPopover.classList.contains('hidden')) {
            renderActionPopover(nowMs);
        }
        if (!els.neighborsModal.classList.contains('hidden')) {
            renderNeighborsModal();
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

    function handlePlotClick(plotIdx, btnEl) {
        const nowMs = Date.now();
        LOGIC.tickFarm(farm, nowMs, CAT);
        const plot = farm.plots[plotIdx];
        if (!plot) return;

        if (!plot.unlocked) {
            ui.upgradesTab = 'plots';
            renderUpgradesModal();
            els.upgradesModal.classList.remove('hidden');
            sound.playClick();
            return;
        }

        if (!plot.cropId) {
            // Try Quick-Plant with active seed; if incompatible or unaffordable, open Seed Picker
            const res = LOGIC.plantCrop(farm, plotIdx, ui.quickSeedId, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_plant');
                spawnFloat(btnEl, `-${res.costCoins} Farm Coins`, 'coin');
                renderAll();
            } else {
                ui.seedTargetPlotIdx = plotIdx;
                renderSeedModal();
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
                if (res.soilBonusCoins > 0) {
                    spawnFloat(btnEl, `+${res.soilBonusCoins} Farm Coins Soil Bonus!`, 'coin');
                } else {
                    spawnFloat(btnEl, `+1 ${crop.name} (+${res.xpEarned} XP)`, 'xp');
                }
                announceLevelUp(res);
                renderAll();
            }
            return;
        }

        // Growing crop -> open details popover
        ui.activePopover = { type: 'plot', id: plotIdx };
        renderActionPopover(nowMs);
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
            const res = spendStarsAndCommit(() => LOGIC.buyAnimalPen(farm, penId, currentStars, nowMs, CAT));
            if (res) {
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
            renderActionPopover(nowMs);
            els.actionPopover.classList.remove('hidden');
            sound.playClick();
            return;
        }

        // Idle -> try 1-click Feed; if missing feed, open Animal Action Popover (Feed Mill shortcut + Add Animal)
        const feedRes = LOGIC.feedAnimalPen(farm, penId, nowMs, CAT);
        if (feedRes.ok) {
            commitFarm();
            sound.playAction('farm_animal');
            spawnFloat(btnEl, `Fed ${spec.name}!`, 'xp');
            renderAll();
        } else {
            ui.activePopover = { type: 'animal', id: penId };
            renderActionPopover(nowMs);
            els.actionPopover.classList.remove('hidden');
            sound.playClick();
        }
    }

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

    // ---- Event Wiring ----

    els.btnQuickSeed.addEventListener('click', () => {
        ui.seedTargetPlotIdx = null;
        renderSeedModal();
        els.seedPopover.classList.remove('hidden');
        sound.playClick();
    });

    els.btnHarvestAll.addEventListener('click', handleHarvestAll);
    els.btnWaterAll.addEventListener('click', handleWaterAll);

    els.btnUpgrades.addEventListener('click', () => {
        renderUpgradesModal();
        els.upgradesModal.classList.remove('hidden');
        sound.playClick();
    });

    if (els.btnNeighbors) {
        els.btnNeighbors.addEventListener('click', () => {
            renderNeighborsModal();
            els.neighborsModal.classList.remove('hidden');
            sound.playClick();
        });
    }

    if (els.btnDecor) {
        els.btnDecor.addEventListener('click', () => {
            ui.selectedDecorId = null;
            renderDecorModal();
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
            renderDecorModal();
            els.decorModal.classList.remove('hidden');
            sound.playClick();
            const target = els.decorBody.querySelector(`[data-decor-slot="${slotBtn.dataset.yardDecorSlot}"]`);
            if (target) target.focus();
        });
    }

    els.plotsGrid.addEventListener('click', (e) => {
        const tile = e.target.closest('[data-plot-idx]');
        if (!tile) return;
        handlePlotClick(Number(tile.dataset.plotIdx), tile);
    });

    els.animalsRow.addEventListener('click', (e) => {
        const factBtn = e.target.closest('[data-fact-id]');
        if (factBtn) {
            e.stopPropagation();
            showFactTooltip(factBtn.dataset.factId);
            sound.playClick();
            return;
        }
        const card = e.target.closest('[data-pen-id]');
        if (!card) return;
        handleAnimalClick(card.dataset.penId, card);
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
            const idx = Number(discardBtn.dataset.discardOrder);
            const res = LOGIC.discardOrder(farm, idx, Date.now(), CAT);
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
        renderWorkshops(Date.now());
    });

    els.workshopStage.addEventListener('click', (e) => {
        const nowMs = Date.now();
        const buyBtn = e.target.closest('[data-buy-ws]');
        if (buyBtn) {
            const res = LOGIC.buyWorkshop(farm, buyBtn.dataset.buyWs, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_craft');
                showToast(`Built ${CAT.WORKSHOP_MAP[buyBtn.dataset.buyWs].name}!`);
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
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
            const wsId = slotBtn.dataset.slotWs;
            const res = spendStarsAndCommit(() => LOGIC.upgradeWorkshopSlot(farm, wsId, currentStars, nowMs, CAT));
            if (res) {
                sound.playAction('farm_craft');
                showToast(`Expanded queue to ${res.slots} slots!`);
                renderAll();
            }
            return;
        }
        const fertBtn = e.target.closest('[data-fert-ws]');
        if (fertBtn) {
            const res = LOGIC.fertilizeWorkshop(farm, fertBtn.dataset.fertWs, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_fertilize');
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
            return;
        }
        const instBtn = e.target.closest('[data-instant-ws]');
        if (instBtn) {
            const wsId = instBtn.dataset.instantWs;
            const res = spendStarsAndCommit(() => LOGIC.instantFinishWorkshop(farm, wsId, nowMs, currentStars, CAT));
            if (res) {
                sound.playAction('farm_craft');
                renderAll();
            }
            return;
        }
        const craftBtn = e.target.closest('[data-craft-recipe]');
        if (craftBtn) {
            const recipeId = craftBtn.dataset.craftRecipe;
            const recipe = CAT.RECIPE_MAP[recipeId];
            if (!recipe) return;
            const res = LOGIC.queueCraft(farm, recipe.workshopId, recipeId, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_craft');
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
        }
    });

    els.barnFilters.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter]');
        if (!btn) return;
        ui.barnFilter = btn.dataset.filter;
        els.barnFilters.querySelectorAll('.barn-filter').forEach((b) => b.classList.toggle('active', b === btn));
        sound.playClick();
        renderBarn();
    });

    els.barnList.addEventListener('click', (e) => {
        const factBtn = e.target.closest('[data-fact-id]');
        if (factBtn) {
            showFactTooltip(factBtn.dataset.factId);
            sound.playClick();
            return;
        }
        const btn = e.target.closest('[data-sell-item]');
        if (!btn) return;
        const itemId = btn.dataset.sellItem;
        const qty = Number(btn.dataset.sellQty) || 1;
        const res = LOGIC.sellFromBarn(farm, itemId, qty, Date.now(), CAT);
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
            renderAlmanac();
        });
    }

    if (els.factTooltipSpeak) {
        els.factTooltipSpeak.addEventListener('click', () => {
            if (!ui.activeFact) return;
            sound.speak(`${ui.activeFact.title}. ${ui.activeFact.text}`, true);
        });
    }

    if (els.factTooltipClose) {
        els.factTooltipClose.addEventListener('click', () => {
            hideFactTooltip();
            sound.playClick();
        });
    }

    if (els.neighborsModal) {
        els.neighborsModal.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('[data-neighbor-tab]');
            if (tabBtn) {
                ui.activeNeighbor = tabBtn.dataset.neighborTab;
                sound.playClick();
                renderNeighborsModal();
                return;
            }
            const choreBtn = e.target.closest('[data-neighbor-id][data-chore-index]');
            if (choreBtn) {
                const neighborId = choreBtn.dataset.neighborId;
                const choreIdx = Number(choreBtn.dataset.choreIndex);
                const nowMs = Date.now();
                const today = PROFILE.getLocalDateKey(new Date(nowMs));
                const res = LOGIC.doNeighborChore(farm, neighborId, choreIdx, today, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    if (res.freeFertilizer > 0) {
                        sound.playAction('farm_fertilize');
                        spawnFloat(choreBtn, '+1 Free Fertilizer!', 'xp');
                        showToast('3/3 Neighbor Chores done! +1 Free Fertilizer earned!');
                    } else {
                        sound.playAction('farm_water');
                        spawnFloat(choreBtn, `+${res.coinsEarned} Farm Coins · +${res.xpEarned} XP`, 'coin');
                    }
                    announceLevelUp(res);
                    renderNeighborsModal();
                    renderAll();
                } else {
                    sound.playError();
                    showToast(res.reason);
                }
            }
        });
    }

    if (els.decorModal) {
        els.decorModal.addEventListener('click', (e) => {
            const nowMs = Date.now();
            const tabBtn = e.target.closest('[data-decor-tab]');
            if (tabBtn) {
                ui.decorTab = tabBtn.dataset.decorTab;
                ui.selectedDecorId = null;
                sound.playClick();
                renderDecorModal();
                return;
            }
            const cancelBtn = e.target.closest('[data-cancel-decor-select]');
            if (cancelBtn) {
                ui.selectedDecorId = null;
                sound.playClick();
                renderDecorModal();
                return;
            }
            const buyDecorBtn = e.target.closest('[data-buy-decor]');
            if (buyDecorBtn) {
                const decorId = buyDecorBtn.dataset.buyDecor;
                const res = spendStarsAndCommit(() => LOGIC.buyDecor(farm, decorId, currentStars, nowMs, CAT));
                if (res) {
                    ui.selectedDecorId = decorId;
                    sound.playAction('farm_levelup');
                    showToast(`Bought ${CAT.DECOR_MAP[decorId].name}! Pick a slot (1–8) to place it.`);
                    renderDecorModal();
                    renderAll();
                }
                return;
            }
            const selectDecorBtn = e.target.closest('[data-select-decor]');
            if (selectDecorBtn) {
                const decorId = selectDecorBtn.dataset.selectDecor;
                ui.selectedDecorId = ui.selectedDecorId === decorId ? null : decorId;
                sound.playClick();
                renderDecorModal();
                return;
            }
            const slotBtn = e.target.closest('[data-decor-slot]');
            if (slotBtn) {
                const slotIdx = Number(slotBtn.dataset.decorSlot);
                if (ui.selectedDecorId) {
                    const res = LOGIC.placeDecor(farm, slotIdx, ui.selectedDecorId, nowMs, CAT);
                    if (res.ok) {
                        const name = CAT.DECOR_MAP[ui.selectedDecorId].name;
                        ui.selectedDecorId = null;
                        commitFarm();
                        sound.playAction('farm_craft');
                        showToast(`Placed ${name} in Slot ${slotIdx + 1}!`);
                        renderDecorModal();
                        renderAll();
                    }
                } else if (farm.decor && farm.decor.slots && farm.decor.slots[slotIdx]) {
                    const res = LOGIC.removeDecor(farm, slotIdx, nowMs, CAT);
                    if (res.ok) {
                        commitFarm();
                        sound.playClick();
                        showToast(`Removed decor from Slot ${slotIdx + 1}.`);
                        renderDecorModal();
                        renderAll();
                    }
                }
                return;
            }
            const equipThemeBtn = e.target.closest('[data-equip-theme]');
            if (equipThemeBtn) {
                const themeId = equipThemeBtn.dataset.equipTheme;
                const res = LOGIC.equipBackdropTheme(farm, themeId, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    sound.playAction('farm_craft');
                    showToast(`Backdrop switched to ${CAT.THEME_MAP[themeId].name}!`);
                    renderDecorModal();
                    renderAll();
                }
                return;
            }
            const buyThemeBtn = e.target.closest('[data-buy-theme]');
            if (buyThemeBtn) {
                const themeId = buyThemeBtn.dataset.buyTheme;
                const res = spendStarsAndCommit(() => LOGIC.buyBackdropTheme(farm, themeId, currentStars, nowMs, CAT));
                if (res) {
                    sound.playAction('farm_levelup');
                    showToast(`Unlocked ${CAT.THEME_MAP[themeId].name} backdrop!`);
                    renderDecorModal();
                    renderAll();
                }
            }
        });
    }

    els.seedGrid.addEventListener('click', (e) => {
        const factBtn = e.target.closest('[data-fact-id]');
        if (factBtn) {
            e.stopPropagation();
            showFactTooltip(factBtn.dataset.factId);
            sound.playClick();
            return;
        }
        const unlockBtn = e.target.closest('[data-unlock-exotic]');
        if (unlockBtn) {
            const cropId = unlockBtn.dataset.unlockExotic;
            const res = spendStarsAndCommit(() => LOGIC.unlockExoticCrop(farm, cropId, currentStars, Date.now(), CAT));
            if (res) {
                sound.playAction('farm_levelup');
                showToast(`Unlocked ${CAT.CROP_MAP[cropId].name}!`);
                renderSeedModal();
                renderAll();
            }
            return;
        }
        const pickBtn = e.target.closest('[data-pick-seed]');
        if (!pickBtn) return;
        const cropId = pickBtn.dataset.pickSeed;
        ui.quickSeedId = cropId;
        if (ui.seedTargetPlotIdx !== null) {
            const res = LOGIC.plantCrop(farm, ui.seedTargetPlotIdx, cropId, Date.now(), CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_plant');
            } else {
                sound.playError();
                showToast(res.reason);
            }
        } else {
            sound.playClick();
        }
        closeAllModals();
        renderAll();
    });

    els.actionPopoverBody.addEventListener('click', (e) => {
        const nowMs = Date.now();
        const waterBtn = e.target.closest('[data-pop-water]');
        if (waterBtn) {
            const plotIdx = Number(waterBtn.dataset.popWater);
            const res = LOGIC.waterPlot(farm, plotIdx, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_water');
                renderAll();
                const tile = els.plotsGrid.querySelector(`[data-plot-idx="${plotIdx}"]`);
                if (tile) spawnWaterSplash(tile);
            }
            return;
        }
        const fertBtn = e.target.closest('[data-pop-fert]');
        if (fertBtn) {
            const res = LOGIC.fertilizePlot(farm, Number(fertBtn.dataset.popFert), nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_fertilize');
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
            return;
        }
        const instBtn = e.target.closest('[data-pop-instant]');
        if (instBtn) {
            const idx = Number(instBtn.dataset.popInstant);
            const res = spendStarsAndCommit(() => LOGIC.instantFinishPlot(farm, idx, nowMs, currentStars, CAT));
            if (res) {
                sound.playAction('farm_fertilize');
                closeAllModals();
                renderAll();
            }
            return;
        }
        const feedMillBtn = e.target.closest('[data-go-feed-mill]');
        if (feedMillBtn) {
            closeAllModals();
            ui.activeWorkshop = 'feed_mill';
            switchWorkbenchTab('craft');
            renderAll();
            sound.playClick();
            return;
        }
        const penFert = e.target.closest('[data-pen-fert]');
        if (penFert) {
            const res = LOGIC.fertilizeAnimalPen(farm, penFert.dataset.penFert, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_fertilize');
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
            return;
        }
        const penInst = e.target.closest('[data-pen-instant]');
        if (penInst) {
            const penId = penInst.dataset.penInstant;
            const res = spendStarsAndCommit(() => LOGIC.instantFinishAnimalPen(farm, penId, nowMs, currentStars, CAT));
            if (res) {
                sound.playAction('farm_animal');
                closeAllModals();
                renderAll();
            }
            return;
        }
        const penAdd = e.target.closest('[data-pen-add]');
        if (penAdd) {
            const penId = penAdd.dataset.penAdd;
            const res = LOGIC.buyExtraAnimal(farm, penId, nowMs, CAT);
            if (res.ok) {
                commitFarm();
                sound.playAction('farm_animal');
                showToast(`Added another ${CAT.ANIMAL_MAP[penId].animalName}!`);
                renderAll();
            } else {
                sound.playError();
                showToast(res.reason);
            }
        }
    });

    els.upgradesModal.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('[data-upg-tab]');
        if (tabBtn) {
            ui.upgradesTab = tabBtn.dataset.upgTab;
            sound.playClick();
            renderUpgradesModal();
            return;
        }
        const nowMs = Date.now();
        const unlockPlotBtn = e.target.closest('[data-unlock-plot]');
        if (unlockPlotBtn) {
            const idx = Number(unlockPlotBtn.dataset.unlockPlot);
            const res = spendStarsAndCommit(() => LOGIC.unlockPlot(farm, idx, currentStars, nowMs, CAT));
            if (res) {
                sound.playAction('farm_plant');
                showToast(`Unlocked Plot #${idx + 1}!`);
                renderUpgradesModal();
                renderAll();
            }
            return;
        }
        const soilBtn = e.target.closest('[data-upgrade-soil]');
        if (soilBtn) {
            const idx = Number(soilBtn.dataset.upgradeSoil);
            const res = spendStarsAndCommit(() => LOGIC.upgradePlotSoil(farm, idx, currentStars, nowMs, CAT));
            if (res) {
                sound.playAction('farm_fertilize');
                showToast(`Upgraded Plot #${idx + 1} to ${CAT.SOIL_TIERS[res.soilTier].name}!`);
                renderUpgradesModal();
                renderAll();
            }
            return;
        }
        const exoticBtn = e.target.closest('[data-unlock-exotic]');
        if (exoticBtn) {
            const cropId = exoticBtn.dataset.unlockExotic;
            const res = spendStarsAndCommit(() => LOGIC.unlockExoticCrop(farm, cropId, currentStars, nowMs, CAT));
            if (res) {
                sound.playAction('farm_levelup');
                showToast(`Unlocked ${CAT.CROP_MAP[cropId].name}!`);
                renderUpgradesModal();
                renderAll();
            }
        }
    });

    document.addEventListener('click', (e) => {
        const speakBtn = e.target.closest('[data-speak-fact]');
        if (speakBtn) {
            const text = speakBtn.dataset.speakFact;
            if (text) sound.speak(text, true);
            return;
        }
        const closeBtn = e.target.closest('[data-close-modal]');
        if (closeBtn) {
            closeAllModals();
            sound.playClick();
            return;
        }
        if (e.target.classList && e.target.classList.contains('farm-modal-backdrop')) {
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
                renderDecorModal();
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
                hideFactTooltip();
            }
            return;
        }

        const active = document.activeElement;
        if (!active) return;

        // Keyboard activation for span[role="button"].info-fact-btn
        if ((e.key === 'Enter' || e.key === ' ') && active.dataset && active.dataset.factId) {
            e.preventDefault();
            e.stopPropagation();
            showFactTooltip(active.dataset.factId);
            sound.playClick();
            return;
        }

        // Arrow navigation inside Decor Modal 8-slot grid (4x2)
        if (!els.decorModal.classList.contains('hidden') && active.dataset && active.dataset.decorSlot !== undefined) {
            const sIdx = Number(active.dataset.decorSlot);
            let nextSlot = null;
            if (e.key === 'ArrowRight') nextSlot = (sIdx + 1) % 8;
            else if (e.key === 'ArrowLeft') nextSlot = (sIdx + 7) % 8;
            else if (e.key === 'ArrowDown') nextSlot = (sIdx + 4) % 8;
            else if (e.key === 'ArrowUp') nextSlot = (sIdx + 4) % 8;
            if (nextSlot !== null) {
                e.preventDefault();
                const target = els.decorBody.querySelector(`[data-decor-slot="${nextSlot}"]`);
                if (target) target.focus();
            }
            return;
        }

        if (hasOpenModal()) return;

        // Arrow navigation across 8 Farm Yard scenic decor slots
        if (active.dataset && active.dataset.yardDecorSlot !== undefined) {
            const sIdx = Number(active.dataset.yardDecorSlot);
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                const target = els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${(sIdx + 1) % 8}"]`);
                if (target) target.focus();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const target = els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${(sIdx + 7) % 8}"]`);
                if (target) target.focus();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                const plotCol = Math.min(5, Math.floor(sIdx * 6 / 8));
                const target = els.plotsGrid.querySelector(`[data-plot-idx="${plotCol}"]`);
                if (target) target.focus();
            }
            return;
        }

        // Arrow navigation inside 3x6 plot grid
        if (active.dataset && active.dataset.plotIdx !== undefined) {
            const idx = Number(active.dataset.plotIdx);
            let nextIdx = null;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % 18;
            else if (e.key === 'ArrowLeft') nextIdx = (idx + 17) % 18;
            else if (e.key === 'ArrowDown') {
                if (idx >= 12) {
                    const penCol = Math.min(3, Math.floor((idx - 12) * 4 / 6));
                    const penEl = els.animalsRow.querySelector(`[data-pen-idx="${penCol}"]`);
                    if (penEl) {
                        e.preventDefault();
                        penEl.focus();
                    }
                    return;
                }
                nextIdx = idx + 6;
            } else if (e.key === 'ArrowUp') {
                if (idx < 6) {
                    const slotCol = Math.min(7, Math.floor(idx * 8 / 6));
                    const slotEl = els.scenicDecorLayer && els.scenicDecorLayer.querySelector(`[data-yard-decor-slot="${slotCol}"]`);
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

        // Arrow navigation inside 4-pen animal row
        if (active.dataset && active.dataset.penIdx !== undefined) {
            const pIdx = Number(active.dataset.penIdx);
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                const next = els.animalsRow.querySelector(`[data-pen-idx="${(pIdx + 1) % 4}"]`);
                if (next) next.focus();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                const prev = els.animalsRow.querySelector(`[data-pen-idx="${(pIdx + 3) % 4}"]`);
                if (prev) prev.focus();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const plotIdx = 12 + Math.min(5, Math.floor(pIdx * 6 / 4));
                const target = els.plotsGrid.querySelector(`[data-plot-idx="${plotIdx}"]`);
                if (target) target.focus();
            }
            return;
        }

        // Arrow navigation across workbench tabs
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
    function syncAudioButtons() {
        if (els.soundToggle) {
            els.soundToggle.textContent = sound.soundEnabled ? '🔊' : '🔇';
        }
        if (els.bgmToggle) {
            els.bgmToggle.textContent = sound.bgmEnabled ? '🎵' : '🔇';
        }
    }

    if (els.soundToggle) {
        els.soundToggle.addEventListener('click', () => {
            sound.toggleSound();
            syncAudioButtons();
        });
    }
    if (els.bgmToggle) {
        els.bgmToggle.addEventListener('click', () => {
            sound.toggleBGM();
            syncAudioButtons();
        });
    }

    // ---- ArcadeShell Lifecycle & Clean Teardown ----
    function startTicker() {
        if (ui.tickerId !== null) return;
        ui.tickerId = shell.setInterval(() => {
            if (!ui.isPaused) {
                renderAll();
            }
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
        sound.stopBGM();
        sound.stopSpeech();
    }

    const shell = window.ArcadeShell.create({
        gameId: 'arcade-farm',
        sound,
        elements: {
            hubBtn: els.hubBtn
        },
        onPause: teardown,
        onResume: () => {
            ui.isPaused = false;
            if (sound.bgmEnabled) sound.startBGM();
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
    syncAudioButtons();
    sound.armAutoStart(() => !ui.isPaused);
    renderAll();
    startTicker();
})();
