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

    function renderToolbar(ctx, nowMs) {
        const { farm, ui, els, CAT, LOGIC } = ctx;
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

        const hasSprinkler = LOGIC.hasTool(farm, 'sprinkler');
        const hasHarvester = LOGIC.hasTool(farm, 'harvester');
        const sprinklerCost = (CAT.FARM_TOOL_MAP && CAT.FARM_TOOL_MAP.sprinkler && CAT.FARM_TOOL_MAP.sprinkler.starCost) || 40;
        const harvesterCost = (CAT.FARM_TOOL_MAP && CAT.FARM_TOOL_MAP.harvester && CAT.FARM_TOOL_MAP.harvester.starCost) || 60;

        if (hasSprinkler) {
            els.btnWaterAll.classList.remove('locked-tool');
            els.btnWaterAll.disabled = unwateredCount === 0;
            els.waterAllCount.classList.remove('star-lock-chip');
            els.waterAllCount.textContent = String(unwateredCount);
            els.btnWaterAll.title = 'Water all unwatered growing plots (-10% time)';
        } else {
            els.btnWaterAll.classList.add('locked-tool');
            els.btnWaterAll.disabled = false;
            els.waterAllCount.classList.add('star-lock-chip');
            els.waterAllCount.textContent = `${sprinklerCost} ⭐`;
            els.btnWaterAll.title = `Locked: Unlock Irrigation Sprinkler (${sprinklerCost} ⭐) in Upgrades -> Farm Tools`;
        }

        if (hasHarvester) {
            els.btnHarvestAll.classList.remove('locked-tool');
            els.btnHarvestAll.disabled = readyCount === 0;
            els.harvestAllCount.classList.remove('star-lock-chip');
            els.harvestAllCount.textContent = String(readyCount);
            els.btnHarvestAll.title = 'Harvest all ready crops into your Storage Barn';
        } else {
            els.btnHarvestAll.classList.add('locked-tool');
            els.btnHarvestAll.disabled = false;
            els.harvestAllCount.classList.add('star-lock-chip');
            els.harvestAllCount.textContent = `${harvesterCost} ⭐`;
            els.btnHarvestAll.title = `Locked: Unlock Harvest Helper (${harvesterCost} ⭐) in Upgrades -> Farm Tools`;
        }

        if (readyCount > 0) {
            els.yardStatus.textContent = `${readyCount} crop${readyCount === 1 ? '' : 's'} ready to harvest!`;
        } else if (emptyCount > 0) {
            els.yardStatus.textContent = `Click an empty plot to plant ${seed.name}, or click any building to enter.`;
        } else {
            els.yardStatus.textContent = 'All plots growing! Click any Animal Pen, Workshop, Barn, or Order Board.';
        }
    }

    function renderPlots(ctx, nowMs) {
        const { farm, els, CAT, hasOpenModal } = ctx;
        if (!els.plotsGrid) return;
        const frag = document.createDocumentFragment();
        farm.plots.forEach((plot, idx) => {
            const spec = CAT.PLOTS[idx];
            const tier = CAT.SOIL_TIERS[plot.soilTier] || CAT.SOIL_TIERS[0];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.plotIdx = String(idx);
            btn.setAttribute('role', 'gridcell');

            let ariaLabel = `Plot ${idx + 1}, ${tier.name}`;
            if (!plot.unlocked) {
                const costText = spec.starCost > 0 ? `${spec.starCost} Stars` : `${spec.coinCost} Farm Coins`;
                ariaLabel = `Plot ${idx + 1}, locked, unlocks at Farm Level ${spec.unlockLv} for ${costText}`;
            } else if (plot.cropId) {
                const crop = CAT.CROP_MAP[plot.cropId];
                const isReady = nowMs >= plot.readyAt;
                ariaLabel = isReady
                    ? `Plot ${idx + 1}, ${crop.name} ready to harvest`
                    : `Plot ${idx + 1}, ${crop.name} growing, ${formatDuration(Math.max(0, plot.readyAt - nowMs))} remaining`;
            } else {
                ariaLabel = `Plot ${idx + 1}, ${tier.name}, empty. Activate to plant.`;
            }

            btn.setAttribute('aria-label', ariaLabel);
            btn.textContent = ariaLabel;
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

    function renderLandmarksA11y(ctx, nowMs) {
        const { farm, ui, els, CAT, hasOpenModal } = ctx;
        if (!els.yardLandmarksA11y) return;
        if (ui.visitingNeighborId) {
            els.yardLandmarksA11y.innerHTML = '';
            return;
        }
        const items = [];
        const totalBarn = Object.values(farm.barn || {}).reduce((s, n) => s + (Number(n) || 0), 0);
        items.push({ kind: 'barn', targetId: 'storage_barn', label: `Storage Barn, ${totalBarn} items. Enter Storage Barn Room View.` });

        const orderSlots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
        const readyOrders = orderSlots.filter((s) => canFulfillOrder(farm, s)).length;
        items.push({ kind: 'orders', targetId: 'order_board', label: `Order Board, ${readyOrders} orders ready to deliver. Enter Order Board Room View.` });

        CAT.ANIMALS.forEach((spec) => {
            const pen = farm.animals && farm.animals[spec.id];
            let desc;
            if (!pen || !pen.unlocked) {
                const cost = spec.starCost > 0 ? `${spec.starCost} Stars` : `${spec.coinCost} Farm Coins`;
                desc = `${spec.name}, locked construction lot, unlocks at Farm Level ${spec.unlockLv} for ${cost}.`;
            } else if (pen.readyCount > 0) {
                desc = `${spec.name}, ${pen.readyCount} ${spec.productName} ready. Enter Room View.`;
            } else if (pen.readyAt > nowMs) {
                desc = `${spec.name}, producing, ${formatDuration(pen.readyAt - nowMs)} remaining. Enter Room View.`;
            } else {
                desc = `${spec.name}, idle (${pen.count} of ${spec.maxCount}). Enter Room View.`;
            }
            items.push({ kind: 'animal', targetId: spec.id, isReadyBubble: false, label: desc });
            if (pen && pen.unlocked && pen.readyCount > 0 && farm.tools && farm.tools.ranchBell) {
                items.push({
                    kind: 'animal',
                    targetId: spec.id,
                    isReadyBubble: true,
                    label: `Ranch Bell 1-tap collect ${pen.readyCount} ${spec.productName} from ${spec.name}.`
                });
            }
        });

        CAT.WORKSHOPS.forEach((spec) => {
            const ws = farm.workshops && farm.workshops[spec.id];
            let desc;
            if (!ws || !ws.unlocked) {
                desc = `${spec.name}, locked, unlocks at Farm Level ${spec.unlockLv} for ${spec.coinCost} Farm Coins.`;
            } else if (ws.readyTray && ws.readyTray.length > 0) {
                desc = `${spec.name}, ${ws.readyTray.length} crafted items ready. Enter Room View.`;
            } else {
                desc = `${spec.name}, ${ws.queue ? ws.queue.length : 0} of ${ws.slots} crafting slots active. Enter Room View.`;
            }
            items.push({ kind: 'workshop', targetId: spec.id, isReadyBubble: false, label: desc });
            if (ws && ws.unlocked && ws.readyTray && ws.readyTray.length > 0 && farm.tools && farm.tools.ranchBell) {
                items.push({
                    kind: 'workshop',
                    targetId: spec.id,
                    isReadyBubble: true,
                    label: `Ranch Bell 1-tap collect ${ws.readyTray.length} crafted goods from ${spec.name}.`
                });
            }
        });

        const decorSlots = (farm.decor && Array.isArray(farm.decor.slots))
            ? farm.decor.slots
            : Array(CAT.CONSTANTS.DECOR_SLOTS).fill(null);
        decorSlots.forEach((decorId, idx) => {
            const item = decorId && CAT.DECOR_MAP ? CAT.DECOR_MAP[decorId] : null;
            items.push({
                kind: 'decor',
                targetId: String(idx),
                label: item
                    ? `Scenic Decor Spot ${idx + 1}: ${item.name}. Open Decor placement.`
                    : `Scenic Decor Spot ${idx + 1}, empty. Open Decor placement.`
            });
        });

        const focusedKey = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.a11yLandmark;
        els.yardLandmarksA11y.innerHTML = items.map((it) => {
            const key = `${it.kind}:${it.targetId}:${it.isReadyBubble ? 'ready' : 'main'}`;
            return `<button type="button" data-a11y-landmark="${escapeHtml(key)}" data-lm-kind="${escapeHtml(it.kind)}" data-lm-target="${escapeHtml(it.targetId)}" data-lm-ready="${it.isReadyBubble ? '1' : '0'}" aria-label="${escapeHtml(it.label)}">${escapeHtml(it.label)}</button>`;
        }).join('');

        if (focusedKey && !hasOpenModal()) {
            const nextBtn = els.yardLandmarksA11y.querySelector(`[data-a11y-landmark="${focusedKey}"]`);
            if (nextBtn) nextBtn.focus({ preventScroll: true });
        }
    }

    // ---- Illustrated Room View Archetypes ----

    function renderAnimalRoom(ctx, spec, nowMs) {
        const { farm, currentStars, els, CAT, LOGIC } = ctx;
        const pen = farm.animals[spec.id];
        els.roomTitle.textContent = spec.name;
        els.roomSubtitle.textContent = pen && pen.unlocked
            ? `${pen.count} / ${spec.maxCount} ${spec.animalName}s · Produces ${spec.productName}`
            : `Construction Lot · Unlocks at Farm Lv ${spec.unlockLv}`;
        els.roomHeaderExtra.innerHTML = '';

        if (!pen || !pen.unlocked) {
            const isStar = spec.starCost > 0;
            const lvOk = farm.level >= spec.unlockLv;
            const affordable = isStar ? currentStars >= spec.starCost : farm.coins >= spec.coinCost;
            const priceText = isStar ? `${spec.starCost} ⭐` : `${spec.coinCost} Farm Coins`;
            els.roomBody.innerHTML = `
                <div class="room-locked-card">
                    <img src="${assetUrl(spec.idleSprite)}" alt="${escapeHtml(spec.name)}" class="room-locked-sprite">
                    <h2>Build ${escapeHtml(spec.name)}</h2>
                    <p class="room-locked-desc">Unlocks at <strong>Farm Level ${spec.unlockLv}</strong> · Cost: <strong>${escapeHtml(priceText)}</strong></p>
                    <p class="room-locked-note">Raises ${escapeHtml(spec.animalName)}s that produce <strong>${escapeHtml(spec.productName)}</strong> every ${formatDuration(spec.cycleMs)}.</p>
                    <button type="button" class="${isStar ? 'btn-star-farm' : 'btn-primary-farm'} room-big-btn"
                            data-buy-pen="${spec.id}" ${lvOk && affordable ? '' : 'disabled'}>
                        Build ${escapeHtml(spec.name)} (${escapeHtml(priceText)})
                    </button>
                    ${spec.fact ? `
                        <div class="room-fact-card compact">
                            <p><strong>California Science Note:</strong> ${escapeHtml(spec.fact)}</p>
                            <button type="button" class="btn-secondary-farm fact-speak-btn" data-speak-fact="${escapeHtml(`${spec.name}. ${spec.fact}`)}" aria-label="Read ${escapeHtml(spec.name)} science note aloud">🔊</button>
                        </div>
                    ` : ''}
                </div>
            `;
            return;
        }

        const rem = Math.max(0, pen.readyAt - nowMs);
        const isProducing = rem > 0;
        const isReady = pen.readyCount > 0;
        const feedRecipe = CAT.RECIPE_MAP[spec.feedId];
        const haveFeed = (farm.barn && Number(farm.barn[spec.feedId])) || 0;
        const needFeed = Math.max(1, pen.count);
        const hasEnoughFeed = haveFeed >= needFeed;
        const starCost = LOGIC.getStarInstantCost(rem);
        const canFert = isProducing && !pen.fertilized && (farm.fertilizer > 0 || farm.coins >= CAT.CONSTANTS.FERTILIZER_COIN_COST);
        const canAddAnimal = pen.count < spec.maxCount && farm.coins >= spec.extraAnimalCoinCost;

        let primaryActionHtml = '';
        if (isReady) {
            primaryActionHtml = `
                <button type="button" class="btn-primary-farm room-big-btn" data-room-collect-pen="${spec.id}">
                    <img src="${assetUrl(spec.productSprite)}" alt="" class="btn-inline-sprite">
                    Collect ${pen.readyCount} ${escapeHtml(spec.productName)} (+${spec.baseXp * pen.readyCount} XP)
                </button>
            `;
        } else if (isProducing) {
            primaryActionHtml = `
                <div class="room-timer-banner">
                    <span>Producing <strong>${pen.count} ${escapeHtml(spec.productName)}</strong> · Ready in <strong>${formatDuration(rem)}</strong></span>
                </div>
                <div class="room-action-row">
                    <button type="button" class="btn-secondary-farm" data-pen-fert="${spec.id}" ${canFert ? '' : 'disabled'}>
                        ${pen.fertilized ? 'Already Fertilized' : (farm.fertilizer > 0 ? 'Free Fert (-15m)' : `Fert -15m (${CAT.CONSTANTS.FERTILIZER_COIN_COST} 🪙)`)}
                    </button>
                    <button type="button" class="btn-star-farm" data-pen-instant="${spec.id}" ${currentStars >= starCost ? '' : 'disabled'}>
                        Instant Finish (${starCost} ⭐)
                    </button>
                </div>
            `;
        } else {
            primaryActionHtml = `
                <div class="room-feed-row">
                    <button type="button" class="btn-primary-farm room-big-btn" data-room-feed-pen="${spec.id}" ${hasEnoughFeed ? '' : 'disabled'}>
                        <img src="${assetUrl(feedRecipe ? feedRecipe.sprite : 'feed-chicken.png')}" alt="" class="btn-inline-sprite">
                        Feed ${escapeHtml(spec.name)} (${haveFeed}/${needFeed} ${escapeHtml(feedRecipe ? feedRecipe.name : 'Feed')})
                    </button>
                    ${!hasEnoughFeed ? `
                        <button type="button" class="btn-secondary-farm" data-go-feed-mill="1">
                            Go to Feed Mill →
                        </button>
                    ` : ''}
                </div>
            `;
        }

        els.roomBody.innerHTML = `
            <div class="room-two-col">
                <div class="room-card room-pen-main">
                    <div class="room-pen-hero">
                        <img src="${assetUrl(isReady ? spec.readySprite : spec.idleSprite)}" alt="${escapeHtml(spec.name)}" class="room-pen-sprite">
                        <div>
                            <h2>${escapeHtml(spec.name)}</h2>
                            <p class="room-meta-line">Capacity: <strong>${pen.count} / ${spec.maxCount} ${escapeHtml(spec.animalName)}s</strong></p>
                            <p class="room-meta-line">Cycle: ${formatDuration(spec.cycleMs)} · Sells ${spec.productSell} Farm Coins each</p>
                        </div>
                    </div>
                    <div class="room-primary-actions">${primaryActionHtml}</div>
                    ${pen.count < spec.maxCount ? `
                        <div class="room-upgrade-strip">
                            <span>Expand herd for more ${escapeHtml(spec.productName)} per feeding:</span>
                            <button type="button" class="btn-primary-farm" data-pen-add="${spec.id}" ${canAddAnimal ? '' : 'disabled'}>
                                + Add ${escapeHtml(spec.animalName)} (${spec.extraAnimalCoinCost} Farm Coins)
                            </button>
                        </div>
                    ` : '<div class="room-upgrade-strip"><span>Maximum herd capacity reached!</span></div>'}
                </div>

                <div class="room-card room-side-card">
                    <h3>California Science Note</h3>
                    <div class="room-fact-card">
                        <img src="${assetUrl(spec.productSprite)}" alt="${escapeHtml(spec.productName)}" class="room-fact-img">
                        <p>${escapeHtml(spec.fact)}</p>
                    </div>
                    <button type="button" class="btn-secondary-farm" data-speak-fact="${escapeHtml(`${spec.name}. ${spec.fact}`)}">
                        🔊 Listen to Science Fact
                    </button>
                </div>
            </div>
        `;
    }

    function renderWorkshopRoom(ctx, spec, nowMs) {
        const { farm, currentStars, els, CAT, LOGIC } = ctx;
        const ws = farm.workshops[spec.id];
        els.roomTitle.textContent = spec.name;
        els.roomSubtitle.textContent = ws && ws.unlocked
            ? `Queue ${ws.queue.length} / ${ws.slots} · Ready Tray: ${ws.readyTray.length}`
            : `Locked Workshop · Unlocks at Farm Lv ${spec.unlockLv}`;
        els.roomHeaderExtra.innerHTML = '';

        if (!ws || !ws.unlocked) {
            const canLevel = farm.level >= spec.unlockLv;
            const canAfford = farm.coins >= spec.coinCost;
            els.roomBody.innerHTML = `
                <div class="room-locked-card">
                    <img src="${assetUrl(spec.sprite)}" alt="${escapeHtml(spec.name)}" class="room-locked-sprite">
                    <h2>Build ${escapeHtml(spec.name)}</h2>
                    <p class="room-locked-desc">Unlocks at <strong>Farm Level ${spec.unlockLv}</strong> · Cost: <strong>${spec.coinCost} Farm Coins</strong></p>
                    <button type="button" class="btn-primary-farm room-big-btn" data-buy-ws="${spec.id}" ${canLevel && canAfford ? '' : 'disabled'}>
                        Build ${escapeHtml(spec.name)} (${spec.coinCost} Farm Coins)
                    </button>
                </div>
            `;
            return;
        }

        let leftHtml = '';
        if (ws.readyTray.length > 0) {
            const icons = ws.readyTray.map((entry) => {
                const rec = CAT.RECIPE_MAP[entry.recipeId];
                return rec ? `<img src="${assetUrl(rec.sprite)}" alt="${escapeHtml(rec.name)}" title="${escapeHtml(rec.name)}">` : '';
            }).join('');
            leftHtml += `
                <div class="ws-tray-banner">
                    <div class="ws-tray-icons">${icons}</div>
                    <button type="button" class="btn-primary-farm" data-collect-ws="${spec.id}">
                        Collect Ready (${ws.readyTray.length})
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
                    <span>${escapeHtml(rec ? rec.name : '')} · ${escapeHtml(rem)}</span>
                </span>
            `;
        }).join('');

        let queueActionHtml = '';
        if (ws.queue.length > 0) {
            const headRem = Math.max(0, ws.queue[0].readyAt - nowMs);
            const starCost = LOGIC.getStarInstantCost(headRem);
            const fertLabel = farm.fertilizer > 0 ? 'Free Fert -15m' : `Fert -15m (${CAT.CONSTANTS.FERTILIZER_COIN_COST} 🪙)`;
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

        leftHtml += `
            <div class="ws-queue-box">
                <div class="ws-queue-head">
                    <span>Crafting Queue (${ws.queue.length}/${ws.slots})</span>
                    ${nextSlotCost ? `<button type="button" class="btn-star-farm" data-slot-ws="${spec.id}" ${currentStars >= nextSlotCost ? '' : 'disabled'}>+Slot (${nextSlotCost} ⭐)</button>` : '<span class="order-tag">Max Slots</span>'}
                </div>
                <div class="ws-queue-slots">
                    ${queueChips || '<span class="section-mini-hint">Queue empty — pick a recipe on the right!</span>'}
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

        els.roomBody.innerHTML = `
            <div class="room-two-col">
                <div class="room-card">${leftHtml}</div>
                <div class="room-card">
                    <h3>Recipes</h3>
                    <div class="recipe-list">${recipesHtml}</div>
                </div>
            </div>
        `;
    }

    function renderBarnRoom(ctx) {
        const { farm, ui, els, CAT } = ctx;
        const entries = Object.entries(farm.barn || {})
            .filter(([, qty]) => Number(qty) > 0)
            .map(([id, qty]) => ({ id, qty: Number(qty), meta: CAT.ITEM_MAP[id] }))
            .filter((item) => item.meta);

        const totalQty = entries.reduce((sum, e) => sum + e.qty, 0);
        els.roomTitle.textContent = 'Storage Barn';
        els.roomSubtitle.textContent = `${totalQty} total item${totalQty === 1 ? '' : 's'} stored`;

        const filters = [
            ['all', 'All'],
            ['crop', 'Crops'],
            ['animal', 'Animals'],
            ['crafted', 'Crafted'],
            ['feed', 'Feed']
        ];
        els.roomHeaderExtra.innerHTML = `
            <div class="barn-filters" role="group" aria-label="Storage Barn Filter">
                ${filters.map(([key, label]) => `
                    <button type="button" class="barn-filter ${ui.barnFilter === key ? 'active' : ''}" data-filter="${key}">${label}</button>
                `).join('')}
            </div>
        `;

        const filtered = ui.barnFilter === 'all'
            ? entries
            : entries.filter((e) => e.meta.kind === ui.barnFilter);

        if (filtered.length === 0) {
            els.roomBody.innerHTML = '<div class="room-card"><div class="empty-state">No items in this Storage Barn category yet. Harvest crops or collect animal &amp; workshop goods!</div></div>';
            return;
        }

        els.roomBody.innerHTML = `
            <div class="room-barn-grid">
                ${filtered.map((item) => `
                    <div class="barn-row room-barn-card">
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
                `).join('')}
            </div>
        `;
    }

    function renderOrdersRoom(ctx, nowMs) {
        const { farm, els, CAT } = ctx;
        const slots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
        els.roomTitle.textContent = 'Order Board';
        els.roomSubtitle.textContent = 'Deliver unlocked crops & goods for 1.3× Farm Coins & 2× XP (Daily Special: 1.5× Coins & 3× XP)';
        els.roomHeaderExtra.innerHTML = '';

        const cardsHtml = slots.map((slot, idx) => {
            if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) {
                const rem = slot && slot.refreshReadyAt > nowMs ? formatDuration(slot.refreshReadyAt - nowMs) : 'Soon';
                return `
                    <div class="order-card cooling room-order-card">
                        <strong>New Order Arriving</strong>
                        <span>Fresh request in ${escapeHtml(rem)}</span>
                    </div>
                `;
            }
            const ready = canFulfillOrder(farm, slot);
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
                <article class="order-card room-order-card ${slot.isDailySpecial ? 'special' : ''}">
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
                            Deliver Order
                        </button>
                        <button type="button" class="btn-secondary-farm" data-discard-order="${idx}" title="Free discard (15m refresh)">
                            Discard
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        els.roomBody.innerHTML = `<div class="room-orders-grid">${cardsHtml || '<div class="room-card"><div class="empty-state">Plant and harvest crops to unlock orders!</div></div>'}</div>`;
    }

    function renderRoomView(ctx, nowMs) {
        const { ui, els, CAT } = ctx;
        if (!els.roomView || !els.farmYardView) return;
        const scene = ui.activeRoom;
        if (!scene) {
            els.roomView.classList.add('hidden');
            els.farmYardView.classList.remove('hidden');
            return;
        }

        els.farmYardView.classList.add('hidden');
        els.roomView.classList.remove('hidden');
        if (els.roomBg && scene.bg) {
            els.roomBg.style.backgroundImage = `url('${assetUrl(scene.bg)}')`;
        }

        // Preserve keyboard focus across 1-second ticker refreshes inside Room View
        let focusSelector = null;
        const activeEl = document.activeElement;
        if (activeEl && els.roomView.contains(activeEl) && !ctx.hasOpenModal()) {
            const attrs = ['data-filter', 'data-deliver-order', 'data-discard-order', 'data-craft-recipe', 'data-sell-item', 'data-room-collect-pen', 'data-room-feed-pen', 'data-buy-pen', 'data-buy-ws', 'data-collect-ws', 'data-slot-ws', 'data-fert-ws', 'data-instant-ws', 'data-pen-fert', 'data-pen-instant', 'data-pen-add'];
            for (let i = 0; i < attrs.length; i++) {
                const val = activeEl.getAttribute(attrs[i]);
                if (val !== null) {
                    focusSelector = `[${attrs[i]}="${val}"]`;
                    break;
                }
            }
        }

        if (scene.archetype === 'animal') {
            const spec = CAT.ANIMAL_MAP[scene.targetId];
            if (spec) renderAnimalRoom(ctx, spec, nowMs);
        } else if (scene.archetype === 'workshop') {
            const spec = CAT.WORKSHOP_MAP[scene.targetId];
            if (spec) renderWorkshopRoom(ctx, spec, nowMs);
        } else if (scene.archetype === 'barn') {
            renderBarnRoom(ctx);
        } else if (scene.archetype === 'orders') {
            renderOrdersRoom(ctx, nowMs);
        }

        if (focusSelector) {
            const restored = els.roomView.querySelector(focusSelector);
            if (restored && !restored.disabled) restored.focus({ preventScroll: true });
        }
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
        renderToolbar,
        renderPlots,
        renderLandmarksA11y,
        renderRoomView,
        renderAlmanac
    };
})();
