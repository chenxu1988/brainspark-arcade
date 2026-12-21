(function () {
    'use strict';

    const ASSET_BASE = '../../assets/farm/';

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

    function getCropStageSprite(plot, crop, nowMs) {
        if (nowMs >= plot.readyAt) return crop.sprite;
        const duration = Math.max(1, Number(plot.durationMs) || crop.growthMs);
        const elapsed = Math.max(0, duration - Math.max(0, plot.readyAt - nowMs));
        const pct = elapsed / duration;
        if (pct < 0.25) return 'crop-stage-seed.png';
        if (pct < 0.55) return 'crop-stage-sprout.png';
        return crop.leafySprite || 'crop-stage-sprout.png';
    }

    function canFulfillOrder(farm, slot) {
        if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) return false;
        return slot.items.every((req) => ((farm.barn && Number(farm.barn[req.id])) || 0) >= req.qty);
    }

    function renderHud(ctx) {
        const { farm, currentStars, els, CAT, LOGIC, PROFILE } = ctx;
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

    function renderYardDecor(ctx) {
        const { farm, els, CAT, hasOpenModal } = ctx;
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

    function renderToolbar(ctx, nowMs) {
        const { farm, ui, els, CAT } = ctx;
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

    function renderPlots(ctx, nowMs) {
        const { farm, els, CAT, hasOpenModal } = ctx;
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

    function renderAnimals(ctx, nowMs) {
        const { farm, els, CAT, hasOpenModal } = ctx;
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

    function renderOrders(ctx, nowMs) {
        const { farm, els, CAT } = ctx;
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
            const ready = canFulfillOrder(farm, slot);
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

    function renderWorkshops(ctx, nowMs) {
        const { farm, currentStars, ui, els, CAT, LOGIC } = ctx;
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

    function renderBarn(ctx) {
        const { farm, ui, els, CAT } = ctx;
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

    function renderAlmanac(ctx) {
        const { ui, els, CAT, LOGIC } = ctx;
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

    window.ArcadeFarmViews = {
        ASSET_BASE,
        assetUrl,
        escapeHtml,
        formatDuration,
        getCropStageSprite,
        canFulfillOrder,
        renderHud,
        renderYardDecor,
        renderToolbar,
        renderPlots,
        renderAnimals,
        renderOrders,
        renderWorkshops,
        renderBarn,
        renderAlmanac
    };
})();
