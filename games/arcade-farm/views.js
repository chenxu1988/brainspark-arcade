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

        if (els.energyBtn && els.energyVal && typeof LOGIC.ensureEnergyDay === 'function') {
            const eState = LOGIC.ensureEnergyDay(farm, Date.now(), CAT);
            const eMax = LOGIC.getMaxEnergy(farm, CAT);
            const cfg = CAT.ENERGY_CONFIG || {};
            const mealLimit = cfg.DAILY_MEAL_LIMIT || 3;
            const drinkLimit = cfg.DAILY_DRINK_LIMIT || 2;
            els.energyVal.textContent = `${eState.current}/${eMax}`;
            const isLow = eMax > 0 && (eState.current / eMax) < 0.2;
            els.energyBtn.classList.toggle('low-energy', isLow);
            els.energyBtn.title = `Farm Energy: ${eState.current}/${eMax} (Meals ${eState.mealsUsed}/${mealLimit}, Drinks ${eState.drinksUsed}/${drinkLimit}) — click to open Lunchbox`;
        }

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

        if (els.badgeMailbox) {
            const mb = (farm && farm.npcs && farm.npcs.mailbox) || {};
            const unread = (mb.friendLetter ? 1 : 0) + (mb.holidayCard ? 1 : 0);
            if (unread > 0) {
                els.badgeMailbox.textContent = String(unread);
                els.badgeMailbox.classList.remove('hidden');
            } else {
                els.badgeMailbox.classList.add('hidden');
            }
        }
    }

    function renderToolbar(ctx, nowMs) {
        const { farm, ui, els, CAT, LOGIC } = ctx;
        const ownedSeeds = (farm && farm.seeds && typeof farm.seeds === 'object') ? farm.seeds : {};
        let seed = CAT.CROP_MAP[ui.quickSeedId] || CAT.CROPS[0];
        if ((Number(ownedSeeds[seed.id]) || 0) <= 0) {
            const firstOwned = CAT.CROPS.find((c) => (Number(ownedSeeds[c.id]) || 0) > 0);
            if (firstOwned) {
                seed = firstOwned;
                ui.quickSeedId = firstOwned.id;
            }
        }
        const activeSeedQty = Number(ownedSeeds[seed.id]) || 0;
        const totalOwnedSeeds = LOGIC.countOwnedSeeds(farm);
        if (els.dockSeedImg) els.dockSeedImg.src = assetUrl(seed.sprite);
        if (els.dockSeedName) {
            els.dockSeedName.textContent = totalOwnedSeeds > 0
                ? `${seed.name} ×${activeSeedQty}`
                : '0 Seeds';
        }

        if (els.handToolDock) {
            els.handToolDock.classList.toggle('hidden', Boolean(ui.visitingNeighborId));
            const toolBtns = els.handToolDock.querySelectorAll('[data-hand-tool]');
            toolBtns.forEach((btn) => {
                const isActive = ui.activeHandTool === btn.dataset.handTool;
                btn.classList.toggle('active', isActive);
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            });
        }

        let readyCount = 0;
        let unwateredCount = 0;
        let untilledCount = 0;
        let stubbleCount = 0;
        let tilledCount = 0;
        farm.plots.forEach((p) => {
            if (!p || !p.unlocked) return;
            if (!p.cropId) {
                if (p.soilState === 'tilled') tilledCount++;
                else if (p.soilState === 'stubble') stubbleCount++;
                else untilledCount++;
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

        if (ui.activeHandTool === 'hoe') {
            els.yardStatus.textContent = 'Hoe active — click or drag over untilled soil or stubble to till.';
        } else if (ui.activeHandTool === 'seeds') {
            els.yardStatus.textContent = activeSeedQty > 0
                ? `Seeds (${seed.name} ×${activeSeedQty}) active — click or drag over tilled plots to plant.`
                : 'No seeds in stock! Visit the Farm Shop (bottom-right) to buy seeds.';
        } else if (ui.activeHandTool === 'water') {
            els.yardStatus.textContent = 'Watering Can active — click or drag over dry growing crops (-10% time).';
        } else if (ui.activeHandTool === 'sickle') {
            els.yardStatus.textContent = 'Sickle active — click or drag over ripe crops to harvest.';
        } else if (readyCount > 0) {
            els.yardStatus.textContent = `${readyCount} crop${readyCount === 1 ? '' : 's'} ready! Equip Sickle (4) to harvest.`;
        } else if (stubbleCount > 0 || untilledCount > 0) {
            els.yardStatus.textContent = 'Equip Hoe (1) to till soil or clear stubble, or click any building to enter.';
        } else if (tilledCount > 0) {
            els.yardStatus.textContent = totalOwnedSeeds > 0
                ? `Equip Seeds (2) to plant ${seed.name} (×${activeSeedQty}), or click any building to enter.`
                : 'Out of seeds! Visit Farm Shop to buy seeds before planting.';
        } else if (unwateredCount > 0) {
            els.yardStatus.textContent = 'Equip Watering Can (3) to water crops (-10% time), or click a crop to inspect.';
        } else {
            els.yardStatus.textContent = 'All plots growing! Click any crop to inspect, or visit a building.';
        }
    }

    function renderPlots(ctx, nowMs) {
        const { farm, els, CAT, LOGIC, hasOpenModal } = ctx;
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
                    ? `Plot ${idx + 1}, ${crop.name} ready to harvest with Sickle`
                    : `Plot ${idx + 1}, ${crop.name} growing (${plot.watered ? 'watered' : 'dry'}), ${formatDuration(Math.max(0, plot.readyAt - nowMs))} remaining`;
                if (plot.plotEvent && plot.plotEvent.type) {
                    const evSpec = (LOGIC && typeof LOGIC.getPlotEventSpec === 'function')
                        ? LOGIC.getPlotEventSpec(plot.plotEvent.type, CAT)
                        : (CAT.PLOT_EVENT_CONFIG && CAT.PLOT_EVENT_CONFIG.TYPE_MAP && CAT.PLOT_EVENT_CONFIG.TYPE_MAP[plot.plotEvent.type]);
                    const evRem = formatDuration(Math.max(0, Number(plot.plotEvent.remainingMs) || 0));
                    ariaLabel += `. Active ${evSpec ? evSpec.name : 'Plot Event'} (${evRem} left). Press Enter to clear.`;
                }
            } else if (plot.soilState === 'stubble') {
                ariaLabel = `Plot ${idx + 1}, ${tier.name}, crop stubble. Use Hoe to clear and till.`;
            } else if (plot.soilState === 'tilled') {
                ariaLabel = `Plot ${idx + 1}, ${tier.name}, tilled soil. Use Seeds to plant.`;
            } else {
                ariaLabel = `Plot ${idx + 1}, ${tier.name}, untilled soil. Use Hoe to till.`;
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
        const totalSeeds = ctx.LOGIC ? ctx.LOGIC.countOwnedSeeds(farm) : 0;
        const totalBarn = Object.values(farm.barn || {}).reduce((s, n) => s + (Number(n) || 0), 0) + totalSeeds;
        items.push({ kind: 'barn', targetId: 'storage_barn', label: `Storage Barn, ${totalBarn} items. Enter Storage Barn Room View.` });

        const orderSlots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
        const readyOrders = orderSlots.filter((s) => canFulfillOrder(farm, s)).length;
        items.push({ kind: 'orders', targetId: 'order_board', label: `Order Board, ${readyOrders} orders ready to deliver. Enter Order Board Room View.` });

        items.push({ kind: 'shop', targetId: 'farm_shop', label: `Farm Shop, ${totalSeeds} seeds owned. Buy Seeds and Animals in Farm Shop Room View.` });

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

    const DEFAULT_HABITAT_SLOTS = Object.freeze([
        Object.freeze({ x: 34, y: 74 }),
        Object.freeze({ x: 52, y: 62 }),
        Object.freeze({ x: 68, y: 76 })
    ]);

    function projectHabitatPoint(spCfg, rawX, rawY) {
        const trap = spCfg && spCfg.trapezoid;
        if (trap) {
            const minY = Number(trap.minY) || 48;
            const maxY = Math.max(minY + 1, Number(trap.maxY) || 84);
            const y = Math.max(minY, Math.min(maxY, Number(rawY) || ((minY + maxY) / 2)));
            const t = Math.max(0, Math.min(1, (y - minY) / (maxY - minY)));
            const rowMinX = trap.topMinX + (trap.botMinX - trap.topMinX) * t;
            const rowMaxX = trap.topMaxX + (trap.botMaxX - trap.topMaxX) * t;
            const x = Math.max(rowMinX, Math.min(rowMaxX, Number(rawX) || ((rowMinX + rowMaxX) / 2)));
            const depthScale = Number((0.84 + 0.24 * t).toFixed(3));
            const zIndex = 10 + Math.round(y);
            return { x, y, t, rowMinX, rowMaxX, depthScale, zIndex };
        }
        const b = (spCfg && spCfg.bounds) || { minX: 18, maxX: 78, minY: 48, maxY: 84 };
        const y = Math.max(b.minY, Math.min(b.maxY, Number(rawY) || 64));
        const x = Math.max(b.minX, Math.min(b.maxX, Number(rawX) || 50));
        const t = Math.max(0, Math.min(1, (y - b.minY) / Math.max(1, b.maxY - b.minY)));
        return {
            x,
            y,
            t,
            rowMinX: b.minX,
            rowMaxX: b.maxX,
            depthScale: Number((0.84 + 0.24 * t).toFixed(3)),
            zIndex: 10 + Math.round(y)
        };
    }

    function getFeedSourceHint(opt, CAT) {
        if (opt.isMilled) return 'Feed Mill';
        if (CAT && CAT.FORAGE_MAP && CAT.FORAGE_MAP[opt.id]) {
            return opt.id === 'hay' ? 'Farm Shop' : 'Harvest Crop';
        }
        return 'Farm Shop';
    }

    function renderAnimalRoom(ctx, spec, nowMs) {
        const { farm, currentStars, els, CAT, LOGIC } = ctx;
        const pen = farm.animals[spec.id];
        const isUnlockedLivestock = Boolean(
            pen && pen.unlocked && LOGIC && typeof LOGIC.isLivestockPen === 'function' && LOGIC.isLivestockPen(spec.id, CAT)
        );
        if (els.roomView) {
            els.roomView.classList.toggle('is-open-habitat', isUnlockedLivestock);
        }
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
                <div class="room-stage-frame room-stage-centered">
                    <div class="room-locked-card">
                        <img src="${assetUrl(spec.idleSprite)}" alt="${escapeHtml(spec.name)}" class="room-locked-sprite">
                        <h2>Build ${escapeHtml(spec.name)}</h2>
                        <p class="room-locked-desc">Unlocks at <strong>Farm Level ${spec.unlockLv}</strong> · Cost: <strong>${escapeHtml(priceText)}</strong></p>
                        <p class="room-locked-note">Builds an empty habitat for ${escapeHtml(spec.animalName)}s (produces <strong>${escapeHtml(spec.productName)}</strong> every ${formatDuration(spec.cycleMs)}). Buy your first ${escapeHtml(spec.animalName)} in the Farm Shop!</p>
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
                </div>
            `;
            return;
        }

        // Open-Floor Living Habitat UI (chicken, cow, golden_duck); Bee Apiary stays nectar-fed below
        if (isUnlockedLivestock) {
            const list = LOGIC.ensureLivestockList(farm, spec.id, nowMs, CAT);
            const spCfg = CAT.LIVESTOCK_CONFIG.SPECIES[spec.id];
            const collectMode = spCfg.collectMode || 'ground_drop';
            const ranchTool = collectMode === 'tool' ? spCfg.ranchTool : null;
            const uiState = ctx.ui || {};
            const scienceOpen = Boolean(uiState.scienceNoteOpen);

            if (spec.fact) {
                els.roomHeaderExtra.innerHTML = `
                    <div class="habitat-science-wrap">
                        <button type="button" class="toolbar-btn habitat-science-toggle ${scienceOpen ? 'is-open' : ''}"
                                data-toggle-science-note="1"
                                aria-expanded="${scienceOpen ? 'true' : 'false'}"
                                title="California Science Note">
                            ℹ️ Science Note
                        </button>
                        <button type="button" class="toolbar-btn fact-speak-btn"
                                data-speak-fact="${escapeHtml(`${spec.name}. ${spec.fact}`)}"
                                aria-label="Read ${escapeHtml(spec.name)} science note aloud"
                                title="Read science note aloud">🔊</button>
                        <div class="habitat-science-popover ${scienceOpen ? '' : 'hidden'}" data-science-popover="1" role="region" aria-label="${escapeHtml(spec.name)} California Science Note">
                            <p><strong>California Science Note:</strong> ${escapeHtml(spec.fact)}</p>
                        </div>
                    </div>
                `;
            }

            const feedOpts = typeof LOGIC.getFeedOptionsForSpecies === 'function'
                ? LOGIC.getFeedOptionsForSpecies(farm, spec.id, CAT)
                : [spCfg.milledFeed, ...spCfg.rawFeeds].map((fid) => ({
                    id: fid,
                    name: (CAT.ITEM_MAP[fid] && CAT.ITEM_MAP[fid].name) || fid,
                    qty: Math.floor((farm.barn && Number(farm.barn[fid])) || 0),
                    tier: fid === spCfg.milledFeed ? 'milled' : 'favorite',
                    isMilled: fid === spCfg.milledFeed,
                    isFavorite: fid !== spCfg.milledFeed,
                    isRare: false,
                    bondGain: fid === spCfg.milledFeed ? 8 : 6
                }));
            const visibleFeedOpts = feedOpts.filter((o) => o.isMilled || o.isFavorite || o.qty > 0);
            const selectedAnimalId = uiState.selectedAnimalId || null;
            const selectedAnimal = list.find((a) => a.id === selectedAnimalId) || null;
            const positions = uiState.habitatPositions || {};
            const defaultSlots = DEFAULT_HABITAT_SLOTS;

            if (list.length === 0) {
                els.roomBody.innerHTML = `
                    <div class="habitat-open-layout is-empty">
                        <div class="habitat-stage is-open-floor is-empty ${spCfg.effect === 'ripple' ? 'is-pond' : ''}" data-habitat-stage="1" data-habitat-pen="${spec.id}" data-habitat-effect="${spCfg.effect || 'dust'}">
                            <div class="habitat-welcome-float">
                                <p class="habitat-welcome-text">This <strong>${escapeHtml(spec.name)}</strong> is ready for its first <strong>${escapeHtml(spCfg.babyName)}</strong>!</p>
                                <button type="button" class="btn-primary-farm" data-go-shop="animals">
                                    Adopt ${escapeHtml(spCfg.babyName)} in Farm Shop →
                                </button>
                            </div>
                        </div>
                    </div>
                `;
                return;
            }

            const projectedMap = {};
            const spritesHtml = list.map((a, idx) => {
                const isBaby = a.stage === 'baby';
                const isReadyA = Boolean(a.readyQuality);
                const isSelected = Boolean(selectedAnimal && selectedAnimal.id === a.id);
                const isProducingA = (Number(a.readyAt) || 0) > nowMs;
                const spriteFile = isBaby
                    ? (spCfg.babySprite || spec.idleSprite)
                    : (spCfg.adultSprite || spec.idleSprite);
                const pos = positions[a.id] || {
                    x: defaultSlots[idx % defaultSlots.length].x,
                    y: defaultSlots[idx % defaultSlots.length].y,
                    facing: idx % 2 === 1 ? 'left' : 'right',
                    behavior: (!isReadyA && a.fedToday && a.pettedToday) ? 'rest' : 'walk'
                };
                const behavior = isSelected ? 'paused' : (pos.behavior || 'walk');
                const proj = projectHabitatPoint(spCfg, pos.x, pos.y);
                projectedMap[a.id] = proj;
                const qualityLabel = a.readyQuality === 'gold' ? 'Gold' : (a.readyQuality === 'silver' ? 'Silver' : 'Normal');

                // At most ONE calm, non-punitive overhead cue (ready tool > rest zzz > hungry idle)
                let cueHtml = '';
                if (isReadyA && collectMode === 'tool') {
                    const toolIcon = (ranchTool && ranchTool.icon) || '🪣';
                    cueHtml = `<span class="habitat-ready-ring" aria-hidden="true"></span><span class="habitat-cue habitat-ready-badge is-ready" data-animal-cue="ready" aria-hidden="true">${escapeHtml(toolIcon)}</span>`;
                } else if (behavior === 'rest') {
                    cueHtml = '<span class="habitat-cue habitat-zzz is-rest" data-animal-cue="rest" aria-hidden="true">zzz</span>';
                } else if (!isReadyA && !a.fedToday && !isProducingA) {
                    cueHtml = '<span class="habitat-cue is-hungry" data-animal-cue="hungry" aria-hidden="true">🌾</span>';
                }

                const zVal = isSelected ? 115 : proj.zIndex;
                return `
                    <button type="button"
                            class="habitat-animal ${isBaby ? 'is-baby' : 'is-adult'} ${isReadyA && collectMode === 'tool' ? 'is-ready' : ''} ${isSelected ? 'is-selected' : ''}"
                            style="left: ${proj.x.toFixed(2)}%; top: ${proj.y.toFixed(2)}%; z-index: ${zVal}; --depth-scale: ${proj.depthScale};"
                            data-select-animal="${escapeHtml(a.id)}"
                            data-habitat-animal="${escapeHtml(a.id)}"
                            data-habitat-sprite="${escapeHtml(spriteFile)}"
                            data-depth-scale="${proj.depthScale}"
                            data-depth-z="${proj.zIndex}"
                            data-stage="${isBaby ? 'baby' : 'adult'}"
                            data-facing="${pos.facing === 'left' ? 'left' : 'right'}"
                            data-behavior="${behavior}"
                            data-ready="${isReadyA ? '1' : '0'}"
                            aria-label="${escapeHtml(a.name)} (${escapeHtml(isBaby ? spCfg.babyName : spec.animalName)})${isReadyA && collectMode === 'tool' ? `, ${qualityLabel} ${escapeHtml(spec.productName)} ready to ${(ranchTool && ranchTool.actionVerb ? ranchTool.actionVerb.toLowerCase() : 'collect')}` : ''}. Click to care.">
                        ${cueHtml}
                        <span class="habitat-animal-shadow" aria-hidden="true"></span>
                        <img src="${assetUrl(spriteFile)}" alt="" class="habitat-animal-sprite">
                        <span class="habitat-nameplate">${escapeHtml(a.name)}</span>
                    </button>
                `;
            }).join('');

            const groundDropsHtml = collectMode === 'ground_drop'
                ? list.map((a, idx) => {
                    if (!a.readyQuality) return '';
                    const dropSlots = spCfg.dropSlots || defaultSlots;
                    const slot = dropSlots[idx % dropSlots.length] || { x: 46, y: 68 };
                    const qualityLabel = a.readyQuality === 'gold' ? 'Gold' : (a.readyQuality === 'silver' ? 'Silver' : 'Normal');
                    const dropZ = 9 + Math.round(slot.y);
                    return `
                        <button type="button"
                                class="habitat-ground-drop is-${escapeHtml(a.readyQuality)}"
                                style="left: ${Number(slot.x).toFixed(2)}%; top: ${Number(slot.y).toFixed(2)}%; z-index: ${dropZ};"
                                data-ground-drop="${escapeHtml(spec.id)}|${escapeHtml(a.id)}"
                                data-collect-animal="${escapeHtml(spec.id)}|${escapeHtml(a.id)}"
                                data-quality="${escapeHtml(a.readyQuality)}"
                                aria-label="Pick up ${escapeHtml(a.name)}'s ${qualityLabel} ${escapeHtml(spec.productName)}">
                            <span class="ground-drop-glow" aria-hidden="true"></span>
                            <img src="${assetUrl(spec.productSprite)}" alt="" class="ground-drop-sprite">
                            <span class="ground-drop-badge" aria-hidden="true">${a.readyQuality === 'gold' ? '★ Gold' : (a.readyQuality === 'silver' ? '✦ Silver' : 'Egg')}</span>
                        </button>
                    `;
                }).join('')
                : '';

            let popoverHtml = '';
            if (selectedAnimal) {
                const a = selectedAnimal;
                const isBaby = a.stage === 'baby';
                const hearts = LOGIC.getBondHearts(a.bond, CAT);
                const heartStr = '♥'.repeat(hearts) + '♡'.repeat(Math.max(0, 5 - hearts));
                const qTier = LOGIC.getQualityForBond(a.bond, CAT);
                const remA = Math.max(0, (Number(a.readyAt) || 0) - nowMs);
                const isProd = remA > 0;
                const isReadyA = Boolean(a.readyQuality);
                const spriteFile = isBaby
                    ? (spCfg.babySprite || spec.idleSprite)
                    : (spCfg.adultSprite || spec.idleSprite);
                const qualityLabel = a.readyQuality === 'gold' ? 'Gold' : (a.readyQuality === 'silver' ? 'Silver' : 'Normal');
                const anchorProj = projectedMap[a.id] || projectHabitatPoint(spCfg, 50, 68);
                const side = anchorProj.x <= 52 ? 'right' : 'left';
                const popLeft = side === 'right'
                    ? Math.min(60, Math.max(8, anchorProj.x + 9))
                    : Math.max(4, Math.min(58, anchorProj.x - 36));
                const popTop = Math.max(6, Math.min(44, anchorProj.y - 38));

                const canFeedNow = !a.fedToday && !isProd && !(a.stage === 'adult' && isReadyA);
                const feedPillsHtml = visibleFeedOpts.map((o) => {
                    const itemMeta = (CAT.ITEM_MAP && CAT.ITEM_MAP[o.id]) || {};
                    const itemSprite = itemMeta.sprite || 'crop-wheat.png';
                    const tierBadge = o.isMilled
                        ? '★ Fastest · Best Bond'
                        : (o.isFavorite ? '♥ Favorite' : (o.isRare ? '(Rare)' : 'Crop'));
                    if (o.qty <= 0) {
                        const hint = getFeedSourceHint(o, CAT);
                        return `
                            <div class="feed-pill is-${escapeHtml(o.tier)} is-empty" data-empty-feed="${escapeHtml(o.id)}" title="${escapeHtml(o.name)} — get more at ${escapeHtml(hint)}">
                                <img src="${assetUrl(itemSprite)}" alt="" class="feed-pill-icon">
                                <span class="feed-pill-copy">
                                    <span class="feed-pill-name">${escapeHtml(o.name)} <small>×0</small></span>
                                    <span class="feed-pill-hint">${escapeHtml(tierBadge)} · ${escapeHtml(hint)}</span>
                                </span>
                            </div>
                        `;
                    }
                    const rareKey = `${a.id}|${o.id}`;
                    const isArmed = Boolean(o.isRare && uiState.confirmRareFeedKey === rareKey);
                    return `
                        <button type="button"
                                class="feed-pill is-${escapeHtml(o.tier)} ${o.isRare ? 'is-rare' : ''} ${isArmed ? 'is-confirming' : ''}"
                                data-feed-pill="${escapeHtml(spec.id)}|${escapeHtml(a.id)}|${escapeHtml(o.id)}"
                                data-rare-feed="${o.isRare ? '1' : '0'}"
                                data-rare-armed="${isArmed ? '1' : '0'}"
                                ${canFeedNow ? '' : 'disabled'}>
                            <img src="${assetUrl(itemSprite)}" alt="" class="feed-pill-icon">
                            <span class="feed-pill-copy">
                                <span class="feed-pill-name">${escapeHtml(o.name)} <small>×${o.qty}</small></span>
                                <span class="feed-pill-tag">${isArmed ? 'Tap again to feed (Rare)' : escapeHtml(tierBadge)}</span>
                            </span>
                        </button>
                    `;
                }).join('');

                let collectBlockHtml = '';
                if (isReadyA && collectMode === 'tool') {
                    const verb = (ranchTool && ranchTool.actionVerb) || 'Collect';
                    const icon = (ranchTool && ranchTool.icon) || '🪣';
                    collectBlockHtml = `
                        <button type="button" class="btn-primary-farm livestock-collect-btn" data-collect-animal="${escapeHtml(spec.id)}|${escapeHtml(a.id)}">
                            <span aria-hidden="true">${escapeHtml(icon)}</span>
                            ${escapeHtml(verb)} ${escapeHtml(a.name)} (${qualityLabel} ${escapeHtml(spec.productName)})
                        </button>
                    `;
                } else if (isReadyA && collectMode === 'ground_drop') {
                    collectBlockHtml = `
                        <div class="habitat-floor-egg-note">
                            <span>🥚 ${qualityLabel} ${escapeHtml(spec.productName)} waiting on the floor!</span>
                            <button type="button" class="btn-secondary-farm btn-compact-collect" data-collect-animal="${escapeHtml(spec.id)}|${escapeHtml(a.id)}">Pick up</button>
                        </div>
                    `;
                }

                let feedStatusLabel = 'Feed today (1 ⚡):';
                if (a.stage === 'adult' && isReadyA) {
                    feedStatusLabel = collectMode === 'tool' && ranchTool
                        ? `${ranchTool.actionVerb} ${a.name} before feeding!`
                        : `Pick up ${a.name}'s ${spec.productName} before feeding!`;
                } else if (a.fedToday) {
                    feedStatusLabel = '✓ Fed today';
                } else if (isProd) {
                    feedStatusLabel = `Producing · Ready in ${formatDuration(remA)}`;
                }

                popoverHtml = `
                    <aside class="habitat-popover room-card ${isBaby ? 'is-baby' : 'is-adult'} ${isReadyA ? 'is-ready' : ''}"
                           style="left: max(8px, min(${popLeft.toFixed(1)}%, calc(100% - 316px))); top: ${popTop.toFixed(1)}%;"
                           data-habitat-popover="${escapeHtml(a.id)}"
                           data-popover-side="${side}"
                           role="dialog"
                           aria-label="Care for ${escapeHtml(a.name)}">
                        <button type="button" class="habitat-popover-close" data-close-animal-popover="1" aria-label="Close care panel">×</button>
                        <div class="livestock-head">
                            <div class="livestock-sprite-wrap">
                                <img src="${assetUrl(spriteFile)}" alt="${escapeHtml(a.name)}" class="livestock-sprite ${isBaby ? 'is-baby-scale' : ''}">
                            </div>
                            <div class="livestock-meta">
                                <div class="livestock-name-row">
                                    <h3>${escapeHtml(a.name)}</h3>
                                    <button type="button" class="livestock-rename-btn" data-rename-animal="${spec.id}|${escapeHtml(a.id)}|${escapeHtml(a.name)}" title="Rename ${escapeHtml(a.name)}" aria-label="Rename ${escapeHtml(a.name)}">✏️</button>
                                </div>
                                <div class="livestock-stage-row">
                                    ${isBaby
                                        ? `<span class="stage-pill is-baby">${escapeHtml(spCfg.babyName)} · Day ${a.growthDays}/${spCfg.growthDays}</span>`
                                        : `<span class="stage-pill is-adult">${escapeHtml(spec.animalName)} · ${qTier.toUpperCase()}</span>`}
                                </div>
                                <div class="livestock-bond-row" title="Animal Bond: ${a.bond}/100">
                                    <span class="bond-hearts">${heartStr}</span>
                                    <span class="bond-pts">${a.bond}/100</span>
                                </div>
                            </div>
                        </div>
                        ${collectBlockHtml}
                        <div class="livestock-chores">
                            <div class="livestock-feed-section">
                                <span class="livestock-feed-label">${escapeHtml(feedStatusLabel)}</span>
                                <div class="livestock-feed-strip" data-feed-strip="${escapeHtml(a.id)}" role="group" aria-label="Feed choices for ${escapeHtml(a.name)}">
                                    ${feedPillsHtml}
                                </div>
                            </div>
                            <div class="livestock-care-pair">
                                <button type="button" class="chore-chip ${a.wateredToday ? 'is-done' : ''}" data-water-animal="${spec.id}|${escapeHtml(a.id)}" ${a.wateredToday ? 'disabled' : ''}>
                                    ${a.wateredToday ? '✓ Watered' : '💧 Water'}
                                </button>
                                <button type="button" class="chore-chip ${a.pettedToday ? 'is-done is-cosmetic-pet' : ''}" data-pet-animal="${spec.id}|${escapeHtml(a.id)}">
                                    ${a.pettedToday ? '💖 Pet Again' : '💖 Pet'}
                                </button>
                            </div>
                        </div>
                    </aside>
                `;
            }

            const readyToolCount = collectMode === 'tool' ? list.filter((a) => Boolean(a.readyQuality)).length : 0;
            const isToolEquipped = Boolean(ranchTool && uiState.activeRanchTool === ranchTool.id);
            const ranchToolHtml = ranchTool
                ? `
                    <button type="button"
                            class="ranch-tool-btn ${isToolEquipped ? 'is-active' : ''} ${readyToolCount > 0 ? 'has-ready' : ''}"
                            data-ranch-tool="${escapeHtml(ranchTool.id)}"
                            aria-pressed="${isToolEquipped ? 'true' : 'false'}"
                            title="${escapeHtml(ranchTool.label)} (1) — Tap ready ${escapeHtml(spec.animalName)} to ${escapeHtml(ranchTool.actionVerb.toLowerCase())}">
                        <span class="tool-key-badge" aria-hidden="true">1</span>
                        <span class="ranch-tool-icon" aria-hidden="true">${escapeHtml(ranchTool.icon)}</span>
                        <span class="ranch-tool-label">${escapeHtml(ranchTool.label)}</span>
                        ${readyToolCount > 0 ? `<span class="ranch-tool-ready-count">${readyToolCount}</span>` : ''}
                    </button>
                `
                : '';

            const rosterHtml = `
                <div class="habitat-roster-strip" data-habitat-roster="1" role="group" aria-label="Animals in ${escapeHtml(spec.name)}">
                    ${list.map((a) => {
                        const isBaby = a.stage === 'baby';
                        const isReadyA = Boolean(a.readyQuality);
                        const isDone = a.fedToday && a.pettedToday && a.wateredToday;
                        const isSelected = Boolean(selectedAnimal && selectedAnimal.id === a.id);
                        const spriteFile = isBaby
                            ? (spCfg.babySprite || spec.idleSprite)
                            : (spCfg.adultSprite || spec.idleSprite);
                        const stageLabel = isBaby ? spCfg.babyName : spec.animalName;
                        const toolReadyBadge = (isReadyA && collectMode === 'tool' && ranchTool)
                            ? `<span class="habitat-roster-ready" title="${escapeHtml(ranchTool.actionVerb)} ready" aria-label="${escapeHtml(ranchTool.actionVerb)} ready">${escapeHtml(ranchTool.icon)}</span>`
                            : '';
                        return `
                            <button type="button"
                                    class="habitat-roster-chip ${isSelected ? 'is-selected' : ''} ${isReadyA ? 'is-ready' : (isDone ? 'is-done' : '')}"
                                    data-select-animal="${escapeHtml(a.id)}">
                                <img src="${assetUrl(spriteFile)}" alt="" class="habitat-roster-icon ${isBaby ? 'is-baby-scale' : ''}">
                                <span class="habitat-roster-copy">
                                    <span class="habitat-roster-name">${escapeHtml(a.name)}</span>
                                    <span class="habitat-roster-stage">${escapeHtml(stageLabel)}</span>
                                </span>
                                ${toolReadyBadge}
                                <span class="habitat-roster-pips" aria-label="Fed: ${a.fedToday ? 'yes' : 'no'}, Watered: ${a.wateredToday ? 'yes' : 'no'}, Petted: ${a.pettedToday ? 'yes' : 'no'}">
                                    <span class="care-pip ${a.fedToday ? 'is-done' : ''}" aria-hidden="true">🌾</span>
                                    <span class="care-pip ${a.wateredToday ? 'is-done' : ''}" aria-hidden="true">💧</span>
                                    <span class="care-pip ${a.pettedToday ? 'is-done' : ''}" aria-hidden="true">💖</span>
                                </span>
                            </button>
                        `;
                    }).join('')}
                </div>
            `;

            els.roomBody.innerHTML = `
                <div class="habitat-open-layout">
                    <div class="habitat-stage is-open-floor ${spCfg.effect === 'ripple' ? 'is-pond' : ''} ${isToolEquipped ? 'is-ranch-tool-active' : ''}"
                         data-habitat-stage="1"
                         data-habitat-pen="${spec.id}"
                         data-collect-mode="${escapeHtml(collectMode)}"
                         data-habitat-effect="${spCfg.effect || 'dust'}">
                        ${groundDropsHtml}
                        ${spritesHtml}
                        ${popoverHtml}
                    </div>
                    <div class="habitat-bottom-dock" data-habitat-dock="1">
                        ${ranchToolHtml}
                        ${rosterHtml}
                        <div class="habitat-dock-actions">
                            ${list.length < spec.maxCount ? `<button type="button" class="btn-secondary-farm btn-dock-nav" data-go-shop="animals">+ ${escapeHtml(spCfg.babyName)}</button>` : ''}
                            <button type="button" class="btn-secondary-farm btn-dock-nav" data-go-feed-mill="1">Feed Mill →</button>
                        </div>
                    </div>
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

        let primaryActionHtml = '';
        if (pen.count <= 0) {
            primaryActionHtml = `
                <div class="room-feed-row">
                    <div class="room-timer-banner">
                        <span>This ${escapeHtml(spec.name)} is built and ready for its first <strong>${escapeHtml(spec.animalName)}</strong>!</span>
                    </div>
                    <button type="button" class="btn-primary-farm room-big-btn" data-go-shop="animals">
                        Go to Farm Shop (Buy ${escapeHtml(spec.animalName)}) →
                    </button>
                </div>
            `;
        } else if (isReady) {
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
            <div class="room-stage-frame">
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
                                <span>${pen.count === 0 ? `Buy your first ${escapeHtml(spec.animalName)} in the Farm Shop:` : `Expand herd for more ${escapeHtml(spec.productName)} per feeding:`}</span>
                                <button type="button" class="btn-primary-farm" data-go-shop="animals">
                                    Buy ${escapeHtml(spec.animalName)} in Farm Shop (${spec.extraAnimalCoinCost} 🪙) →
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
                <div class="room-stage-frame room-stage-centered">
                    <div class="room-locked-card">
                        <img src="${assetUrl(spec.sprite)}" alt="${escapeHtml(spec.name)}" class="room-locked-sprite">
                        <h2>Build ${escapeHtml(spec.name)}</h2>
                        <p class="room-locked-desc">Unlocks at <strong>Farm Level ${spec.unlockLv}</strong> · Cost: <strong>${spec.coinCost} Farm Coins</strong></p>
                        <button type="button" class="btn-primary-farm room-big-btn" data-buy-ws="${spec.id}" ${canLevel && canAfford ? '' : 'disabled'}>
                            Build ${escapeHtml(spec.name)} (${spec.coinCost} Farm Coins)
                        </button>
                    </div>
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
            <div class="room-stage-frame">
                <div class="room-two-col">
                    <div class="room-card">${leftHtml}</div>
                    <div class="room-card">
                        <h3>Recipes</h3>
                        <div class="recipe-list">${recipesHtml}</div>
                    </div>
                </div>
            </div>
        `;
    }

    const BARN_CATEGORY_META = [
        { key: 'all', label: 'All', emptyHint: 'Buy seeds in the Farm Shop or harvest crops & goods to fill your Storage Barn!' },
        { key: 'seed', label: 'Seeds', emptyHint: 'Visit the Farm Shop to stock up on Seeds for planting.' },
        { key: 'crop', label: 'Crops', emptyHint: 'Plant and harvest crops in your Farm Yard to store them here.' },
        { key: 'animal', label: 'Animals', emptyHint: 'Unlock Chicken Coop at Farm Lv 2 to store animal goods.' },
        { key: 'crafted', label: 'Crafted', emptyHint: 'Unlock Dairy at Farm Lv 4 or Bakery at Farm Lv 6 to craft goods.' },
        { key: 'feed', label: 'Feed', emptyHint: 'Unlock Feed Mill at Farm Lv 2 to craft animal feed.' }
    ];

    function buildBarnViewModel(farm, ui, CAT) {
        const safeFarm = farm || {};
        const safeUi = ui || {};
        const itemMap = (CAT && CAT.ITEM_MAP) || {};
        const cropMap = (CAT && CAT.CROP_MAP) || {};
        const activeFilter = BARN_CATEGORY_META.some((c) => c.key === safeUi.barnFilter) ? safeUi.barnFilter : 'all';

        const orderNeeds = {};
        let readyOrderCount = 0;
        const slots = (safeFarm.orders && Array.isArray(safeFarm.orders.slots)) ? safeFarm.orders.slots : [];
        slots.forEach((slot) => {
            if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) return;
            if (canFulfillOrder(safeFarm, slot)) readyOrderCount++;
            slot.items.forEach((req) => {
                if (!req || !req.id) return;
                const needQty = Math.max(0, Number(req.qty) || 0);
                if (needQty <= 0) return;
                orderNeeds[req.id] = (orderNeeds[req.id] || 0) + needQty;
            });
        });

        const seedEntries = Object.entries(safeFarm.seeds || {})
            .filter(([, qty]) => Number(qty) > 0)
            .map(([cropId, qty]) => {
                const crop = cropMap[cropId];
                if (!crop) return null;
                return {
                    id: `seed:${cropId}`,
                    cropId,
                    isSeed: true,
                    qty: Number(qty),
                    meta: {
                        id: `seed:${cropId}`,
                        name: `${crop.name} Seeds`,
                        kind: 'seed',
                        baseSell: 0,
                        seedCost: crop.seedCost,
                        sprite: crop.sprite,
                        fact: crop.fact
                    },
                    orderNeed: 0,
                    spareQty: 0,
                    isOrderProtected: false
                };
            })
            .filter(Boolean);

        const barnEntries = Object.entries(safeFarm.barn || {})
            .filter(([, qty]) => Number(qty) > 0)
            .map(([id, qty]) => {
                const meta = itemMap[id];
                if (!meta) return null;
                const count = Number(qty);
                const orderNeed = orderNeeds[id] || 0;
                const spareQty = Math.max(0, count - orderNeed);
                return {
                    id,
                    cropId: null,
                    isSeed: false,
                    qty: count,
                    meta,
                    orderNeed,
                    spareQty,
                    isOrderProtected: orderNeed > 0
                };
            })
            .filter(Boolean);

        const entries = [...barnEntries, ...seedEntries];

        const totalQty = entries.reduce((sum, e) => sum + e.qty, 0);
        const tabs = BARN_CATEGORY_META.map((cat) => {
            const count = cat.key === 'all'
                ? entries.length
                : entries.filter((e) => e.meta.kind === cat.key).length;
            return {
                key: cat.key,
                label: cat.label,
                count,
                dimmed: count === 0,
                active: activeFilter === cat.key
            };
        });

        const items = activeFilter === 'all'
            ? entries
            : entries.filter((e) => e.meta.kind === activeFilter);

        let selected = null;
        if (items.length > 0) {
            selected = items.find((e) => e.id === safeUi.barnSelectedId) || items[0];
        }

        const rawSellQty = Math.floor(Number(safeUi.barnSellQty));
        const sellQty = (selected && !selected.isSeed)
            ? Math.min(selected.qty, Math.max(1, Number.isFinite(rawSellQty) && rawSellQty > 0 ? rawSellQty : 1))
            : 0;
        const sellPayout = (selected && !selected.isSeed) ? sellQty * (Number(selected.meta.baseSell) || 0) : 0;

        const catMeta = BARN_CATEGORY_META.find((c) => c.key === activeFilter) || BARN_CATEGORY_META[0];
        return {
            filter: activeFilter,
            totalQty,
            distinctCount: entries.length,
            readyOrderCount,
            tabs,
            items,
            selected,
            sellQty,
            sellPayout,
            emptyHint: catMeta.emptyHint
        };
    }

    function renderBarnRoom(ctx) {
        const { farm, ui, els, CAT } = ctx;
        const vm = buildBarnViewModel(farm, ui, CAT);
        ui.barnSelectedId = vm.selected ? vm.selected.id : null;
        ui.barnSellQty = vm.sellQty;

        els.roomTitle.textContent = 'Storage Barn';
        els.roomSubtitle.textContent = `${vm.totalQty} total item${vm.totalQty === 1 ? '' : 's'} · ${vm.distinctCount} type${vm.distinctCount === 1 ? '' : 's'} stored`;

        const orderShortcutHtml = vm.readyOrderCount > 0
            ? `<button type="button" class="room-shortcut-btn" data-go-orders="1" title="Open Order Board to deliver ready orders">📋 Order Ready (${vm.readyOrderCount}) → Order Board</button>`
            : '';

        els.roomHeaderExtra.innerHTML = `
            <div class="barn-filters" role="group" aria-label="Storage Barn Filter">
                ${vm.tabs.map((tab) => `
                    <button type="button" class="barn-filter ${tab.active ? 'active' : ''} ${tab.dimmed ? 'is-empty' : ''}" data-filter="${tab.key}" aria-pressed="${tab.active ? 'true' : 'false'}">${escapeHtml(tab.label)} (${tab.count})</button>
                `).join('')}
            </div>
            ${orderShortcutHtml}
        `;

        if (vm.items.length === 0) {
            els.roomBody.innerHTML = `
                <div class="room-stage-frame room-stage-centered">
                    <div class="room-card barn-empty-card">
                        <h2>No ${escapeHtml(vm.tabs.find((t) => t.key === vm.filter)?.label || 'Items')} Stored Yet</h2>
                        <p class="barn-empty-hint">${escapeHtml(vm.emptyHint)}</p>
                        ${vm.filter === 'seed' ? '<button type="button" class="btn-primary-farm" data-go-shop="seeds">Visit Farm Shop →</button>' : ''}
                    </div>
                </div>
            `;
            return;
        }

        const minSlots = 12;
        const emptyCount = Math.max(0, minSlots - vm.items.length);
        const filledCratesHtml = vm.items.map((item) => {
            const isSelected = vm.selected && vm.selected.id === item.id;
            const qTier = (item.meta && (item.meta.quality === 'silver' || item.meta.quality === 'gold')) ? item.meta.quality : '';
            const qPip = qTier ? `<span class="barn-quality-pip is-${qTier}">${qTier === 'gold' ? '★ Gold' : '◆ Silver'}</span>` : '';
            return `
                <button type="button" class="barn-crate${isSelected ? ' is-selected' : ''}${qTier ? ` is-quality-${qTier}` : ''}" data-barn-select="${item.id}" role="option" aria-selected="${isSelected ? 'true' : 'false'}">
                    ${item.orderNeed > 0 ? `<span class="barn-order-pip" title="Needed for Order Board (${item.orderNeed})">📋</span>` : ''}
                    ${qPip}
                    <img src="${assetUrl(item.meta.sprite)}" alt="${escapeHtml(item.meta.name)}" class="barn-crate-img">
                    <span class="barn-crate-name">${escapeHtml(item.meta.name)}</span>
                    <span class="barn-qty-badge">×${item.qty}</span>
                </button>
            `;
        }).join('');

        let emptyCratesHtml = '';
        for (let i = 0; i < emptyCount; i++) {
            emptyCratesHtml += `
                <div class="barn-crate barn-crate-empty" aria-hidden="true">
                    <span class="barn-crate-empty-label">${i === 0 ? 'Harvest crops to fill!' : 'Empty Crate'}</span>
                </div>
            `;
        }

        const sel = vm.selected;
        const allPayout = sel.qty * (Number(sel.meta.baseSell) || 0);
        const sparePayout = sel.spareQty * (Number(sel.meta.baseSell) || 0);
        const orderStatusHtml = sel.isSeed
            ? `
                <div class="barn-order-status is-clear">
                    <span>🌱 Plant-Only Seeds — Not Sellable</span>
                    <span class="barn-order-sub">Equip Seeds (2) in the Farm Yard to plant on tilled soil.</span>
                </div>
            `
            : (sel.isOrderProtected
                ? `
                    <div class="barn-order-status is-needed">
                        <span>📋 Needed for Order Board: <strong>${sel.orderNeed}</strong></span>
                        <span class="barn-order-sub">${sel.spareQty > 0 ? `Spare above orders: ${sel.spareQty}` : 'Keep for active orders!'}</span>
                    </div>
                `
                : `
                    <div class="barn-order-status is-clear">
                        <span>Not needed by active orders — safe to sell!</span>
                    </div>
                `);

        const sellOrPlantControlsHtml = sel.isSeed
            ? `
                <div class="barn-sell-controls">
                    <div class="barn-quick-sell-row">
                        <button type="button" class="btn-primary-farm" data-plant-seed-from-barn="${escapeHtml(sel.cropId)}">
                            Plant in Farm Yard
                        </button>
                        <button type="button" class="btn-secondary-farm" data-go-shop="seeds">
                            Buy More in Farm Shop →
                        </button>
                    </div>
                </div>
            `
            : `
                <div class="barn-sell-controls">
                    <div class="barn-stepper-row">
                        <button type="button" class="barn-step-btn" data-sell-step="-1" aria-label="Decrease sell quantity" ${vm.sellQty <= 1 ? 'disabled' : ''}>−</button>
                        <span class="barn-step-qty" aria-live="polite">${vm.sellQty}</span>
                        <button type="button" class="barn-step-btn" data-sell-step="1" aria-label="Increase sell quantity" ${vm.sellQty >= sel.qty ? 'disabled' : ''}>+</button>
                        <button type="button" class="btn-primary-farm barn-sell-primary" data-sell-item="${sel.id}" data-sell-qty="${vm.sellQty}" data-sell-role="stepper">
                            Sell ${vm.sellQty} (+${vm.sellPayout} 🪙)
                        </button>
                    </div>
                    <div class="barn-quick-sell-row">
                        ${sel.isOrderProtected && sel.spareQty > 0 ? `
                            <button type="button" class="btn-secondary-farm barn-spare-btn" data-sell-item="${sel.id}" data-sell-qty="${sel.spareQty}" data-sell-role="spare">
                                Sell Spare (${sel.spareQty}) · +${sparePayout} 🪙
                            </button>
                        ` : ''}
                        <button type="button" class="${sel.isOrderProtected ? 'barn-sell-all-guard is-order-guarded' : 'btn-secondary-farm barn-sell-all-btn'}" data-sell-item="${sel.id}" data-sell-qty="${sel.qty}" data-sell-role="all">
                            ${sel.isOrderProtected ? `Sell All (${sel.qty}) · Needed for Order` : `Sell All (${sel.qty}) · +${allPayout} 🪙`}
                        </button>
                    </div>
                </div>
            `;

        const factHtml = sel.meta.fact
            ? `
                <div class="barn-ledger-fact">
                    <div class="barn-ledger-fact-head">
                        <span>California Farm Almanac</span>
                        <button type="button" class="btn-secondary-farm fact-speak-btn" data-speak-fact="${escapeHtml(`${sel.meta.name}. ${sel.meta.fact}`)}" aria-label="Read ${escapeHtml(sel.meta.name)} science fact aloud" title="Read aloud">🔊</button>
                    </div>
                    <p>${escapeHtml(sel.meta.fact)}</p>
                </div>
            `
            : '';

        els.roomBody.innerHTML = `
            <div class="room-stage-frame">
                <div class="barn-master-detail">
                    <div class="barn-crate-panel">
                        <div class="barn-crate-grid" role="listbox" aria-label="Storage Barn Crates">
                            ${filledCratesHtml}
                            ${emptyCratesHtml}
                        </div>
                    </div>
                    <aside class="barn-detail-ledger" aria-label="Selected Item Sell and Info Ledger">
                        <div class="barn-ledger-hero">
                            <img src="${assetUrl(sel.meta.sprite)}" alt="${escapeHtml(sel.meta.name)}" class="barn-ledger-img">
                            <div class="barn-ledger-meta">
                                <h2>${escapeHtml(sel.meta.name)}</h2>
                                <div class="barn-ledger-stats">
                                    <span class="barn-stat-pill">In Barn: <strong>×${sel.qty}</strong></span>
                                    ${sel.isSeed
                                        ? `<span class="barn-stat-pill">Shop Price: <strong>${sel.meta.seedCost} 🪙</strong></span>`
                                        : `<span class="barn-stat-pill">Value: <strong>${sel.meta.baseSell} 🪙</strong> each</span>`
                                    }
                                </div>
                            </div>
                        </div>
                        ${orderStatusHtml}
                        ${sellOrPlantControlsHtml}
                        ${factHtml}
                    </aside>
                </div>
            </div>
        `;
    }

    const DEFAULT_ORDER_CUSTOMERS = Object.freeze(['rosa', 'leo', 'gus', 'mei']);
    const FALLBACK_CUSTOMER_META = Object.freeze({
        rosa: { name: 'Sunny Rosa', flavor: 'Stocking my sunny market stand!' },
        leo: { name: 'Ranger Leo', flavor: 'Packing trail snacks for the meadow crew!' },
        gus: { name: 'Miller Gus', flavor: 'Need fresh stock for my workshop batch!' },
        mei: { name: 'Chef Mei', flavor: 'Baking a special treat in the kitchen!' }
    });

    function hashString32(str) {
        const s = String(str || '');
        let h = 0;
        for (let i = 0; i < s.length; i++) {
            h = ((h * 31) + s.charCodeAt(i)) >>> 0;
        }
        return h;
    }

    function resolveOrderCustomer(slot, idx) {
        const npcs = window.ArcadeDB && window.ArcadeDB.FARM_NPCS;
        const validIds = (npcs && Array.isArray(npcs.ORDER_CUSTOMER_IDS) && npcs.ORDER_CUSTOMER_IDS.length > 0)
            ? npcs.ORDER_CUSTOMER_IDS
            : DEFAULT_ORDER_CUSTOMERS;
        const seedKey = (slot && slot.id) ? String(slot.id) : `slot_${idx}`;
        const h = hashString32(seedKey);
        const rawId = slot && slot.customerId ? String(slot.customerId) : '';
        const id = validIds.includes(rawId) ? rawId : validIds[h % validIds.length];
        const host = npcs && npcs.HOSTS && npcs.HOSTS[id];
        const lines = npcs && npcs.ORDER_FLAVOR_LINES && npcs.ORDER_FLAVOR_LINES[id];
        const fallback = FALLBACK_CUSTOMER_META[id] || FALLBACK_CUSTOMER_META.rosa;
        const portrait = (host && host.assets && host.assets.happy) || `npc-${id}-happy.png`;
        const flavor = (Array.isArray(lines) && lines.length > 0)
            ? lines[h % lines.length]
            : fallback.flavor;
        return {
            id,
            name: (host && host.name) || fallback.name,
            portrait,
            flavor
        };
    }

    function renderOrdersRoom(ctx, nowMs) {
        const { farm, els, CAT, LOGIC } = ctx;
        const slots = (farm.orders && Array.isArray(farm.orders.slots)) ? farm.orders.slots : [];
        const unlockedCount = (LOGIC && typeof LOGIC.getOrderSlotCount === 'function')
            ? LOGIC.getOrderSlotCount(farm.level)
            : (farm.level >= 8 ? 4 : (farm.level >= 4 ? 3 : 2));
        const dailySpecialDone = Boolean(farm.orders && farm.orders.dailySpecialDone);
        const cooldownMins = Math.max(1, Math.round(((CAT.CONSTANTS && CAT.CONSTANTS.ORDER_DISCARD_COOLDOWN_MS) || 900000) / 60000));

        els.roomTitle.textContent = 'Order Board';
        els.roomSubtitle.textContent = '1.3× Coins · 2× XP';
        els.roomHeaderExtra.innerHTML = dailySpecialDone
            ? '<span class="order-special-status is-done" data-daily-special-status="done">★ Daily Special: Done ✓</span>'
            : '<span class="order-special-status is-active" data-daily-special-status="active">★ Daily Special: Active</span>';

        const cards = [];
        for (let idx = 0; idx < 4; idx++) {
            if (idx >= unlockedCount) {
                const unlockLv = idx === 2 ? 4 : 8;
                cards.push(`
                    <div class="order-card room-order-card is-locked-slot" data-locked-order-slot="${idx}" aria-label="Order slot ${idx + 1}, unlocks at Farm Level ${unlockLv}">
                        <span class="order-lock-icon" aria-hidden="true">🔒</span>
                        <strong class="order-lock-title">Unlocks Lv ${unlockLv}</strong>
                        <span class="order-lock-sub">Level up your farm to pin more orders</span>
                    </div>
                `);
                continue;
            }

            const slot = slots[idx];
            if (!slot || !Array.isArray(slot.items) || slot.items.length === 0) {
                const rem = slot && slot.refreshReadyAt > nowMs ? formatDuration(slot.refreshReadyAt - nowMs) : 'Soon';
                cards.push(`
                    <div class="order-card cooling room-order-card">
                        <strong class="order-cooling-title">New Order Arriving</strong>
                        <span class="order-cooling-sub">Fresh request in ${escapeHtml(rem)}</span>
                    </div>
                `);
                continue;
            }

            const customer = resolveOrderCustomer(slot, idx);
            let ready = true;
            const itemsHtml = slot.items.map((req) => {
                const meta = CAT.ITEM_MAP[req.id] || { name: req.id, sprite: 'crop-wheat.png' };
                const have = (LOGIC && typeof LOGIC.getAvailableQualityTotal === 'function')
                    ? LOGIC.getAvailableQualityTotal(farm, req.id, CAT)
                    : ((farm.barn && Number(farm.barn[req.id])) || 0);
                const met = have >= req.qty;
                if (!met) ready = false;
                return `
                    <span class="order-item-chip ${met ? 'met is-met' : 'is-short'}">
                        <img src="${assetUrl(meta.sprite)}" alt="${escapeHtml(meta.name)}">
                        <span class="order-item-name">${escapeHtml(meta.name)}</span>
                        <span class="order-item-count">${have}/${req.qty}${met ? ' ✓' : ''}</span>
                    </span>
                `;
            }).join('');

            cards.push(`
                <article class="order-card room-order-card ${slot.isDailySpecial ? 'special' : ''} ${ready ? 'is-ready' : ''}" data-order-customer="${escapeHtml(customer.id)}">
                    <div class="order-head">
                        <div class="order-customer">
                            <img src="${assetUrl(customer.portrait)}" alt="${escapeHtml(customer.name)}" class="order-customer-portrait">
                            <div class="order-customer-meta">
                                <div class="order-customer-row">
                                    <strong class="order-customer-name">${escapeHtml(customer.name)}</strong>
                                    ${slot.isDailySpecial ? '<span class="order-special-badge">★ Daily Special</span>' : ''}
                                </div>
                                <p class="order-flavor-line">${escapeHtml(customer.flavor)}</p>
                            </div>
                        </div>
                        <span class="order-rewards" title="Order Rewards">
                            <span class="order-coin-chip">
                                <img src="${assetUrl('icon-coin.png')}" alt="">
                                <span>+${slot.rewardCoins}</span>
                            </span>
                            <span class="order-xp-chip">+${slot.rewardXp} XP</span>
                        </span>
                    </div>
                    <div class="order-items">${itemsHtml}</div>
                    <div class="order-actions">
                        <button type="button" class="btn-primary-farm order-deliver-btn ${ready ? 'is-ready' : 'is-unready'}" data-deliver-order="${idx}" ${ready ? '' : 'disabled'}>
                            ${ready ? 'Deliver Order' : 'Need Items'}
                        </button>
                        <button type="button" class="btn-secondary-farm order-skip-btn" data-discard-order="${idx}" title="Skip this order (new request in ${cooldownMins}m)">
                            Skip (${cooldownMins}m)
                        </button>
                    </div>
                </article>
            `);
        }

        els.roomBody.innerHTML = `<div class="room-orders-board"><div class="room-orders-grid">${cards.join('')}</div></div>`;
    }

    function renderShopRoom(ctx) {
        const { farm, currentStars, ui, els, CAT, LOGIC } = ctx;
        const activeTab = ui.shopTab === 'animals' ? 'animals' : 'seeds';
        ui.shopTab = activeTab;
        const ownedSeeds = (farm && farm.seeds && typeof farm.seeds === 'object') ? farm.seeds : {};
        const totalOwnedSeeds = LOGIC ? LOGIC.countOwnedSeeds(farm) : 0;

        els.roomTitle.textContent = 'Farm Shop';
        els.roomSubtitle.textContent = activeTab === 'animals'
            ? 'Buy livestock for your unlocked Animal Pens'
            : `Stock up on Seeds (×1 or ×5 packs) · ${totalOwnedSeeds} seed${totalOwnedSeeds === 1 ? '' : 's'} in Storage Barn`;

        els.roomHeaderExtra.innerHTML = `
            <div class="barn-filters" role="tablist" aria-label="Farm Shop Tabs">
                <button type="button" class="barn-filter ${activeTab === 'seeds' ? 'active' : ''}" data-shop-tab="seeds" role="tab" aria-selected="${activeTab === 'seeds' ? 'true' : 'false'}">Seeds</button>
                <button type="button" class="barn-filter ${activeTab === 'animals' ? 'active' : ''}" data-shop-tab="animals" role="tab" aria-selected="${activeTab === 'animals' ? 'true' : 'false'}">Animals</button>
            </div>
            <button type="button" class="room-shortcut-btn" data-go-barn="seed" title="View owned seeds in Storage Barn">Storage Barn →</button>
        `;

        if (activeTab === 'animals') {
            const cardsHtml = CAT.ANIMALS.map((spec) => {
                const pen = farm.animals && farm.animals[spec.id];
                const unlocked = Boolean(pen && pen.unlocked);
                const count = unlocked ? (Number(pen.count) || 0) : 0;
                const isFull = unlocked && count >= spec.maxCount;
                const canBuy = unlocked && !isFull && farm.coins >= spec.extraAnimalCoinCost;

                let actionHtml = '';
                if (!unlocked) {
                    const penCost = spec.starCost > 0 ? `${spec.starCost} ⭐` : `${spec.coinCost} 🪙`;
                    actionHtml = `
                        <div class="shop-lock-note">Build ${escapeHtml(spec.name)} first (Lv ${spec.unlockLv} · ${escapeHtml(penCost)})</div>
                        <button type="button" class="btn-secondary-farm" data-go-pen="${spec.id}">Go to ${escapeHtml(spec.name)} →</button>
                    `;
                } else if (isFull) {
                    actionHtml = `
                        <span class="order-tag">Pen Full (${count}/${spec.maxCount})</span>
                        <button type="button" class="btn-secondary-farm" data-go-pen="${spec.id}">Visit ${escapeHtml(spec.name)} →</button>
                    `;
                } else {
                    actionHtml = `
                        <div class="shop-buy-row">
                            <button type="button" class="btn-primary-farm" data-shop-buy-animal="${spec.id}" ${canBuy ? '' : 'disabled'}>
                                Buy ${escapeHtml(spec.animalName)} (${spec.extraAnimalCoinCost} 🪙)
                            </button>
                            <button type="button" class="btn-secondary-farm" data-go-pen="${spec.id}">Visit Pen →</button>
                        </div>
                    `;
                }

                return `
                    <article class="room-card shop-item-card ${unlocked ? '' : 'is-locked'}">
                        <div class="shop-card-head">
                            <img src="${assetUrl(spec.readySprite)}" alt="${escapeHtml(spec.animalName)}" class="shop-card-img">
                            <div class="shop-card-info">
                                <h3>${escapeHtml(spec.animalName)}</h3>
                                <div class="shop-card-sub">${escapeHtml(spec.name)} · <strong>${count}/${spec.maxCount}</strong> owned</div>
                                <div class="shop-card-meta">Produces ${escapeHtml(spec.productName)} (${spec.productSell} 🪙) every ${formatDuration(spec.cycleMs)}</div>
                            </div>
                            <button type="button" class="info-fact-btn" data-fact-id="${spec.id}" aria-label="Science fact about ${escapeHtml(spec.name)}" title="California Science Fact">i</button>
                        </div>
                        <div class="shop-card-actions">${actionHtml}</div>
                    </article>
                `;
            }).join('');

            const haySpec = CAT.FORAGE_MAP && CAT.FORAGE_MAP.hay;
            const hayOwned = (farm.barn && Number(farm.barn.hay)) || 0;
            const hayCardHtml = haySpec ? `
                <article class="room-card shop-item-card shop-hay-card">
                    <div class="shop-card-head">
                        <img src="${assetUrl(haySpec.sprite)}" alt="Hay" class="shop-card-img">
                        <div class="shop-card-info">
                            <div class="shop-title-row">
                                <h3>Hay Forage</h3>
                                <span class="shop-owned-pill ${hayOwned > 0 ? 'has-stock' : ''}">Owned: ×${hayOwned}</span>
                            </div>
                            <div class="shop-card-meta">Raw cow forage · +4 Animal Bond (also collect Wheat Straw &amp; Corn Stover free from harvests!)</div>
                        </div>
                    </div>
                    <div class="shop-card-actions">
                        <div class="shop-buy-row">
                            <button type="button" class="btn-primary-farm" data-buy-hay="1" ${farm.coins >= haySpec.shopCost ? '' : 'disabled'}>Buy ×1 (${haySpec.shopCost} 🪙)</button>
                            <button type="button" class="btn-secondary-farm" data-buy-hay="5" ${farm.coins >= haySpec.shopCost * 5 ? '' : 'disabled'}>Buy ×5 (${haySpec.shopCost * 5} 🪙)</button>
                        </div>
                    </div>
                </article>
            ` : '';

            els.roomBody.innerHTML = `
                <div class="room-stage-frame">
                    <div class="shop-animals-grid">${cardsHtml}${hayCardHtml}</div>
                </div>
            `;
            return;
        }

        const showEmergencyGift = Boolean(LOGIC && typeof LOGIC.canClaimEmergencySeeds === 'function' && LOGIC.canClaimEmergencySeeds(farm, CAT));
        const emergencyHtml = showEmergencyGift
            ? `
                <div class="shop-emergency-banner" role="region" aria-label="Neighbor Seed Gift">
                    <div>
                        <strong>Need a fresh start?</strong> Sunny Rosa sent a free <strong>Neighbor Seed Gift (+3 Wheat Seeds)</strong>! Play any learning game to earn more Farm Coins.
                    </div>
                    <button type="button" class="btn-primary-farm" data-claim-emergency-seeds="1">
                        Claim +3 Free Wheat Seeds
                    </button>
                </div>
            `
            : '';

        const unlockedExotics = new Set((farm.unlocks && farm.unlocks.crops) || []);
        const seedsHtml = CAT.CROPS.map((crop) => {
            const lvOk = farm.level >= crop.unlockLv;
            const exoticUnlocked = !crop.exotic || unlockedExotics.has(crop.id);
            const qty = Number(ownedSeeds[crop.id]) || 0;
            const cost1 = crop.seedCost;
            const cost5 = crop.seedCost * 5;

            let actionsHtml = '';
            if (!lvOk) {
                actionsHtml = `<span class="shop-lock-note">Unlocks at Farm Lv ${crop.unlockLv}</span>`;
            } else if (crop.exotic && !exoticUnlocked) {
                actionsHtml = `
                    <button type="button" class="btn-star-farm" data-shop-unlock-exotic="${crop.id}" ${currentStars >= crop.starUnlock ? '' : 'disabled'}>
                        Unlock Exotic (${crop.starUnlock} ⭐)
                    </button>
                `;
            } else {
                actionsHtml = `
                    <div class="shop-buy-row">
                        <button type="button" class="btn-primary-farm" data-buy-seed="${crop.id}" data-buy-qty="1" ${farm.coins >= cost1 ? '' : 'disabled'}>
                            Buy ×1 (${cost1} 🪙)
                        </button>
                        <button type="button" class="btn-secondary-farm" data-buy-seed="${crop.id}" data-buy-qty="5" ${farm.coins >= cost5 ? '' : 'disabled'}>
                            Buy ×5 (${cost5} 🪙)
                        </button>
                    </div>
                `;
            }

            const tagHtml = crop.exotic
                ? '<span class="seed-tag">Gold Soil</span>'
                : (crop.harvests > 1 ? `<span class="seed-tag">${crop.harvests}× Regrow</span>` : '');

            return `
                <article class="room-card shop-item-card ${!lvOk ? 'is-locked' : ''}">
                    <div class="shop-card-head">
                        <img src="${assetUrl(crop.sprite)}" alt="${escapeHtml(crop.name)}" class="shop-card-img">
                        <div class="shop-card-info">
                            <div class="shop-title-row">
                                <h3>${escapeHtml(crop.name)}</h3>
                                <span class="shop-owned-pill ${qty > 0 ? 'has-stock' : ''}">Owned: ×${qty}</span>
                            </div>
                            <div class="shop-card-meta">${formatDuration(crop.growthMs)} · Sells ${crop.baseSell} 🪙 · +${crop.baseXp} XP ${tagHtml}</div>
                        </div>
                        <button type="button" class="info-fact-btn" data-fact-id="${crop.id}" aria-label="Science fact about ${escapeHtml(crop.name)}" title="California Science Fact">i</button>
                    </div>
                    <div class="shop-card-actions">${actionsHtml}</div>
                </article>
            `;
        }).join('');

        els.roomBody.innerHTML = `
            <div class="room-stage-frame shop-stage-frame">
                ${emergencyHtml}
                <div class="shop-seeds-grid">${seedsHtml}</div>
            </div>
        `;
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
        els.roomView.setAttribute('data-room-archetype', scene.archetype || '');
        if (scene.archetype !== 'animal') {
            els.roomView.classList.remove('is-open-habitat');
        }
        if (els.roomBg && scene.bg) {
            els.roomBg.style.backgroundImage = `url('${assetUrl(scene.bg)}')`;
        }

        // Preserve keyboard focus across 1-second ticker refreshes inside Room View
        let focusSelector = null;
        const activeEl = document.activeElement;
        if (activeEl && els.roomView.contains(activeEl) && (typeof ctx.hasOpenModal !== 'function' || !ctx.hasOpenModal())) {
            const attrs = [
                'data-filter', 'data-go-orders', 'data-go-shop', 'data-go-barn', 'data-go-pen',
                'data-shop-tab', 'data-buy-seed', 'data-shop-buy-animal', 'data-shop-unlock-exotic', 'data-claim-emergency-seeds',
                'data-plant-seed-from-barn', 'data-barn-select', 'data-sell-step', 'data-sell-role',
                'data-deliver-order', 'data-discard-order', 'data-craft-recipe', 'data-sell-item',
                'data-room-collect-pen', 'data-room-feed-pen', 'data-buy-pen', 'data-buy-ws',
                'data-collect-ws', 'data-slot-ws', 'data-fert-ws', 'data-instant-ws',
                'data-pen-fert', 'data-pen-instant', 'data-pen-add', 'data-speak-fact',
                'data-select-animal', 'data-ground-drop', 'data-ranch-tool', 'data-feed-pill', 'data-toggle-science-note'
            ];
            for (let i = 0; i < attrs.length; i++) {
                const val = activeEl.getAttribute(attrs[i]);
                if (val !== null) {
                    const escaped = String(val).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
                    focusSelector = `[${attrs[i]}="${escaped}"]`;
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
        } else if (scene.archetype === 'shop') {
            renderShopRoom(ctx);
        }

        if (focusSelector) {
            const restored = els.roomView.querySelector(focusSelector);
            if (restored && !restored.disabled) restored.focus({ preventScroll: true });
        }
    }

    function renderAlmanac(ctx) {
        const { farm, ui, els, CAT, LOGIC, npcEngine, npcUI } = ctx;
        if (!els.almanacList) return;
        if (ui.almanacFilter === 'Friends' && npcEngine && npcUI) {
            els.almanacList.innerHTML = npcUI.renderAlmanacFriendsHtml(farm, npcEngine);
            return;
        }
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

    function renderLunchbox(ctx) {
        const { farm, els, CAT, LOGIC } = ctx;
        if (!els.lunchboxBody || typeof LOGIC.ensureEnergyDay !== 'function') return;
        const eState = LOGIC.ensureEnergyDay(farm, Date.now(), CAT);
        const eMax = LOGIC.getMaxEnergy(farm, CAT);
        const cfg = CAT.ENERGY_CONFIG || {};
        const mealLimit = cfg.DAILY_MEAL_LIMIT || 3;
        const drinkLimit = cfg.DAILY_DRINK_LIMIT || 2;
        const pct = eMax > 0 ? Math.min(100, Math.round((eState.current / eMax) * 100)) : 0;
        const isLow = eMax > 0 && (eState.current / eMax) < 0.2;
        const mealsFull = eState.mealsUsed >= mealLimit;
        const drinksFull = eState.drinksUsed >= drinkLimit;
        const edibles = LOGIC.getEdibleBarnItems(farm, CAT);

        const capNote = eState.tempCapBonus > 0 ? ` (+${eState.tempCapBonus} Feast Cap)` : '';
        const listHtml = edibles.length > 0
            ? `<div class="lunchbox-list">${edibles.map((item) => {
                const isMeal = item.category === 'meal';
                const catFull = isMeal ? mealsFull : drinksFull;
                const actionLabel = isMeal ? 'Eat' : 'Drink';
                const capBadge = item.tempCapBonus > 0 ? ` · +${item.tempCapBonus} Max Today` : '';
                return `
                    <div class="lunchbox-item">
                        <img src="${assetUrl(item.sprite)}" alt="${escapeHtml(item.name)}">
                        <div class="lunchbox-item-info">
                            <span class="lunchbox-item-name">${escapeHtml(item.name)} ×${item.qty}</span>
                            <span class="lunchbox-item-meta">${isMeal ? '🍽️ Meal' : '🥤 Drink'} · +${item.energyRestore} ⚡${capBadge}</span>
                        </div>
                        <button type="button" class="lunchbox-eat-btn" data-eat-item="${escapeHtml(item.id)}" ${catFull ? 'aria-disabled="true"' : ''}>${actionLabel}</button>
                    </div>
                `;
            }).join('')}</div>`
            : `<div class="lunchbox-empty">
                <p>No snacks in your Storage Barn yet! Harvest Carrots, Tomatoes, Strawberries, or craft treats in Dairy, Bakery &amp; Juice Press.</p>
                <a href="../../index.html" class="lunchbox-empty-link">🎮 Play a Learning Game (+15 ⚡)</a>
            </div>`;

        els.lunchboxBody.innerHTML = `
            <div class="lunchbox-meter-wrap">
                <div class="lunchbox-meter-top">
                    <span>⚡ Energy: ${eState.current} / ${eMax}${capNote}</span>
                    <span>${pct}%</span>
                </div>
                <div class="lunchbox-bar-track">
                    <div class="lunchbox-bar-fill${isLow ? ' low-energy' : ''}" style="width:${pct}%"></div>
                </div>
            </div>
            <div class="lunchbox-caps">
                <span class="lunchbox-cap-chip${mealsFull ? ' is-full' : ''}">🍽️ Meals: ${eState.mealsUsed}/${mealLimit}</span>
                <span class="lunchbox-cap-chip${drinksFull ? ' is-full' : ''}">🥤 Drinks: ${eState.drinksUsed}/${drinkLimit}</span>
            </div>
            ${listHtml}
            <div class="lunchbox-tip">Play any learning game for <strong>+15 ⚡</strong>, or rest until tomorrow for a full refill!</div>
        `;
    }

    window.ArcadeFarmViews = {
        ASSET_BASE,
        assetUrl,
        escapeHtml,
        formatDuration,
        DEFAULT_HABITAT_SLOTS,
        projectHabitatPoint,
        getCropStageSprite,
        canFulfillOrder,
        buildBarnViewModel,
        renderHud,
        renderLunchbox,
        renderToolbar,
        renderPlots,
        renderLandmarksA11y,
        renderRoomView,
        renderAlmanac
    };
})();
