(function () {
    'use strict';

    const VIEWS = window.ArcadeFarmViews;
    if (!VIEWS) return;

    const { assetUrl, escapeHtml, formatDuration, getCropStageSprite } = VIEWS;

    function renderNeighborsModal(ctx) {
        const { farm, ui, els, CAT, LOGIC, PROFILE } = ctx;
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
                ${st.unlocked ? `<button type="button" class="btn-primary-farm" data-visit-neighbor="${neighbor.id}">Visit Farm →</button>` : ''}
            </div>
            ${choresHtml}
        `;
    }

    function renderDecorModal(ctx) {
        const { farm, currentStars, ui, els, CAT } = ctx;
        if (!els.decorBody) return;
        els.decorModal.querySelectorAll('[data-decor-tab]').forEach((btn) => {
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

    function renderSeedModal(ctx) {
        const { farm, ui, els, CAT } = ctx;
        const targetPlot = ui.seedTargetPlotIdx !== null ? farm.plots[ui.seedTargetPlotIdx] : null;
        const tier = targetPlot ? (CAT.SOIL_TIERS[targetPlot.soilTier] || CAT.SOIL_TIERS[0]) : CAT.SOIL_TIERS[0];
        const ownedSeeds = (farm && farm.seeds && typeof farm.seeds === 'object') ? farm.seeds : {};
        const ownedCrops = CAT.CROPS.filter((c) => (Number(ownedSeeds[c.id]) || 0) > 0);

        els.seedPopoverTitle.textContent = targetPlot
            ? `Plant on Plot #${ui.seedTargetPlotIdx + 1} (${tier.name})`
            : 'Choose Active Seed';
        els.seedPopoverSubtitle.textContent = ownedCrops.length > 0
            ? (targetPlot
                ? `Showing owned Seeds in your Storage Barn (${tier.name}). Click a seed to plant.`
                : 'Pick an owned seed from your Storage Barn for the Seeds tool (key 2).')
            : 'You have no Seeds in your Storage Barn right now.';

        if (ownedCrops.length === 0) {
            els.seedGrid.innerHTML = `
                <div class="seed-picker-empty">
                    <p><strong>Out of Seeds!</strong> Visit the <strong>Farm Shop</strong> to buy Seed packs (or claim a free Neighbor Seed Gift if you are out of Farm Coins).</p>
                    <button type="button" class="btn-primary-farm" data-go-shop-from-seed="seeds">
                        Go to Farm Shop →
                    </button>
                </div>
            `;
            return;
        }

        const unlockedExotics = new Set((farm.unlocks && farm.unlocks.crops) || []);
        const cardsHtml = ownedCrops.map((crop) => {
            const qty = Number(ownedSeeds[crop.id]) || 0;
            const lvOk = farm.level >= crop.unlockLv;
            const exoticUnlocked = !crop.exotic || unlockedExotics.has(crop.id);
            const soilOk = !crop.exotic || !targetPlot || tier.allowsExotic;
            const adjMs = Math.round(crop.growthMs * tier.timeMult);
            const selected = ui.quickSeedId === crop.id;

            let lockNote = '';
            let disabled = false;

            if (!lvOk) {
                lockNote = `Unlocks Lv ${crop.unlockLv}`;
                disabled = true;
            } else if (crop.exotic && !exoticUnlocked) {
                lockNote = 'Unlock Exotic in Farm Shop';
                disabled = true;
            } else if (!soilOk) {
                lockNote = 'Requires Gold Soil';
                disabled = true;
            }

            const tagHtml = crop.exotic
                ? '<span class="seed-tag">Gold Soil</span>'
                : (crop.harvests > 1 ? `<span class="seed-tag">${crop.harvests}× Regrow</span>` : '');

            return `
                <div class="seed-card-wrap">
                    <button type="button" class="seed-card ${selected ? 'selected' : ''} ${disabled ? 'locked' : ''}" data-pick-seed="${crop.id}" ${disabled ? 'disabled' : ''}>
                        <img src="${assetUrl(crop.sprite)}" alt="${escapeHtml(crop.name)}">
                        <span class="seed-name">${escapeHtml(crop.name)} <span class="seed-owned-qty">×${qty}</span></span>
                        ${tagHtml}
                        <span class="seed-meta">
                            ${lockNote ? escapeHtml(lockNote) : `${formatDuration(adjMs)} · Sells ${crop.baseSell} 🪙 · +${crop.baseXp} XP`}
                        </span>
                    </button>
                    <button type="button" class="info-fact-btn" data-fact-id="${crop.id}" aria-label="Science fact about ${escapeHtml(crop.name)}" title="California Science Fact">i</button>
                </div>
            `;
        }).join('');

        els.seedGrid.innerHTML = `
            ${cardsHtml}
            <div class="seed-picker-footer">
                <button type="button" class="btn-secondary-farm" data-go-shop-from-seed="seeds">
                    Buy More Seeds in Farm Shop →
                </button>
            </div>
        `;
    }

    function renderActionPopover(ctx, nowMs) {
        const { farm, currentStars, ui, els, CAT, LOGIC, closeAllModals } = ctx;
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
                ? 'Use Free Fertilizer (-15m)'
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

    function renderUpgradesModal(ctx) {
        const { farm, currentStars, ui, els, CAT } = ctx;
        els.upgradesModal.querySelectorAll('[data-upg-tab]').forEach((btn) => {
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
        } else if (ui.upgradesTab === 'tools') {
            const tools = Array.isArray(CAT.FARM_TOOLS) ? CAT.FARM_TOOLS : [];
            const ownedTools = (farm && farm.tools) || {};
            els.upgradesBody.innerHTML = tools.map((tool) => {
                const isOwned = Boolean(ownedTools[tool.id]);
                return `
                    <div class="upgrade-row">
                        <img src="${assetUrl(tool.icon)}" alt="${escapeHtml(tool.name)}">
                        <div class="upgrade-info">
                            <div class="upgrade-title">${escapeHtml(tool.name)}</div>
                            <div class="upgrade-desc">${escapeHtml(tool.desc)}</div>
                        </div>
                        ${isOwned
                            ? '<span class="order-tag">Unlocked</span>'
                            : `<button type="button" class="btn-star-farm" data-buy-tool="${tool.id}" ${currentStars >= tool.starCost ? '' : 'disabled'}>Unlock (${tool.starCost} ⭐)</button>`
                        }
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

    function showFactTooltip(ctx, itemId) {
        const { ui, els, CAT, LOGIC, sound } = ctx;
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

    function hideFactTooltip(ctx) {
        const { ui, els, sound } = ctx;
        ui.activeFact = null;
        if (els.factTooltip) els.factTooltip.classList.add('hidden');
        sound.stopSpeech();
    }

    function bindModalEvents(hooks) {
        const {
            getCtx, commitFarm, spendStarsAndCommit, applyActionResult,
            showToast, spawnFloat, spawnWaterSplash, announceLevelUp,
            renderAll, openRoom, closeAllModals,
            enterNeighborVisit, setActiveHandTool, bouncePlot
        } = hooks;
        const { els } = getCtx();
        const FX = window.ArcadeFX || null;

        if (els.neighborsModal) {
            els.neighborsModal.addEventListener('click', (e) => {
                const ctx = getCtx();
                const { farm, ui, CAT, LOGIC, PROFILE, sound } = ctx;
                const visitBtn = e.target.closest('[data-visit-neighbor]');
                if (visitBtn && typeof enterNeighborVisit === 'function') {
                    sound.playClick();
                    enterNeighborVisit(visitBtn.dataset.visitNeighbor);
                    return;
                }
                const tabBtn = e.target.closest('[data-neighbor-tab]');
                if (tabBtn) {
                    ui.activeNeighbor = tabBtn.dataset.neighborTab;
                    sound.playClick();
                    renderNeighborsModal(getCtx());
                    return;
                }
                const choreBtn = e.target.closest('[data-neighbor-id][data-chore-index]');
                if (!choreBtn) return;
                const nowMs = Date.now();
                const today = PROFILE.getLocalDateKey(new Date(nowMs));
                const res = LOGIC.doNeighborChore(farm, choreBtn.dataset.neighborId, Number(choreBtn.dataset.choreIndex), today, nowMs, CAT);
                if (res.ok) {
                    commitFarm();
                    if (FX) {
                        const portrait = els.neighborsBody.querySelector('.neighbor-portrait');
                        if (portrait) FX.react(portrait, 'wobble');
                        FX.burstAtElement(choreBtn, res.freeFertilizer > 0 ? 'confetti' : 'water', { count: res.freeFertilizer > 0 ? 24 : 14 });
                        if (els.coinsPill) {
                            FX.flyToTarget(choreBtn, els.coinsPill, {
                                iconSrc: assetUrl(res.freeFertilizer > 0 ? 'icon-fertilizer.png' : 'icon-coin.png'),
                                count: res.freeFertilizer > 0 ? 4 : 2
                            });
                        }
                    }
                    if (res.freeFertilizer > 0) {
                        sound.playAction('farm_fertilize');
                        spawnFloat(choreBtn, '+1 Free Fertilizer!', 'xp');
                        showToast('3/3 Neighbor Chores done! +1 Free Fertilizer earned!');
                    } else {
                        sound.playAction('farm_water');
                        spawnFloat(choreBtn, `+${res.coinsEarned} Farm Coins · +${res.xpEarned} XP`, 'coin');
                    }
                    announceLevelUp(res);
                    renderNeighborsModal(getCtx());
                    renderAll();
                } else {
                    sound.playError();
                    showToast(res.reason);
                }
            });
        }

        if (els.decorModal) {
            els.decorModal.addEventListener('click', (e) => {
                const ctx = getCtx();
                const { farm, currentStars, ui, CAT, LOGIC, sound } = ctx;
                const nowMs = Date.now();
                const tabBtn = e.target.closest('[data-decor-tab]');
                if (tabBtn) {
                    ui.decorTab = tabBtn.dataset.decorTab;
                    ui.selectedDecorId = null;
                    sound.playClick();
                    renderDecorModal(getCtx());
                    return;
                }
                if (e.target.closest('[data-cancel-decor-select]')) {
                    ui.selectedDecorId = null;
                    sound.playClick();
                    renderDecorModal(getCtx());
                    return;
                }
                const buyDecorBtn = e.target.closest('[data-buy-decor]');
                if (buyDecorBtn) {
                    const decorId = buyDecorBtn.dataset.buyDecor;
                    if (spendStarsAndCommit(() => LOGIC.buyDecor(farm, decorId, currentStars, nowMs, CAT))) {
                        ui.selectedDecorId = decorId;
                        sound.playAction('farm_levelup');
                        showToast(`Bought ${CAT.DECOR_MAP[decorId].name}! Pick a slot (1–8) to place it.`);
                        renderDecorModal(getCtx());
                        renderAll();
                    }
                    return;
                }
                const selectDecorBtn = e.target.closest('[data-select-decor]');
                if (selectDecorBtn) {
                    const decorId = selectDecorBtn.dataset.selectDecor;
                    ui.selectedDecorId = ui.selectedDecorId === decorId ? null : decorId;
                    sound.playClick();
                    renderDecorModal(getCtx());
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
                            renderDecorModal(getCtx());
                            renderAll();
                        }
                    } else if (farm.decor && farm.decor.slots && farm.decor.slots[slotIdx]) {
                        const res = LOGIC.removeDecor(farm, slotIdx, nowMs, CAT);
                        if (res.ok) {
                            commitFarm();
                            sound.playClick();
                            showToast(`Removed decor from Slot ${slotIdx + 1}.`);
                            renderDecorModal(getCtx());
                            renderAll();
                        }
                    }
                    return;
                }
                const equipThemeBtn = e.target.closest('[data-equip-theme]');
                if (equipThemeBtn) {
                    const themeId = equipThemeBtn.dataset.equipTheme;
                    if (applyActionResult(LOGIC.equipBackdropTheme(farm, themeId, nowMs, CAT), 'farm_craft', `Backdrop switched to ${CAT.THEME_MAP[themeId].name}!`)) {
                        renderDecorModal(getCtx());
                    }
                    return;
                }
                const buyThemeBtn = e.target.closest('[data-buy-theme]');
                if (buyThemeBtn) {
                    const themeId = buyThemeBtn.dataset.buyTheme;
                    if (spendStarsAndCommit(() => LOGIC.buyBackdropTheme(farm, themeId, currentStars, nowMs, CAT))) {
                        sound.playAction('farm_levelup');
                        showToast(`Unlocked ${CAT.THEME_MAP[themeId].name} backdrop!`);
                        renderDecorModal(getCtx());
                        renderAll();
                    }
                }
            });
        }

        els.seedGrid.addEventListener('click', (e) => {
            const ctx = getCtx();
            const { farm, currentStars, ui, CAT, LOGIC, sound } = ctx;
            const shopBtn = e.target.closest('[data-go-shop-from-seed]');
            if (shopBtn) {
                ui.shopTab = shopBtn.dataset.goShopFromSeed === 'animals' ? 'animals' : 'seeds';
                closeAllModals();
                if (typeof openRoom === 'function') openRoom('farm_shop');
                return;
            }
            const factBtn = e.target.closest('[data-fact-id]');
            if (factBtn) {
                e.stopPropagation();
                showFactTooltip(ctx, factBtn.dataset.factId);
                sound.playClick();
                return;
            }
            const unlockBtn = e.target.closest('[data-unlock-exotic]');
            if (unlockBtn) {
                const cropId = unlockBtn.dataset.unlockExotic;
                if (spendStarsAndCommit(() => LOGIC.unlockExoticCrop(farm, cropId, currentStars, Date.now(), CAT))) {
                    sound.playAction('farm_levelup');
                    showToast(`Unlocked ${CAT.CROP_MAP[cropId].name}!`);
                    renderSeedModal(getCtx());
                    renderAll();
                }
                return;
            }
            const pickBtn = e.target.closest('[data-pick-seed]');
            if (!pickBtn) return;
            const cropId = pickBtn.dataset.pickSeed;
            ui.quickSeedId = cropId;
            if (typeof setActiveHandTool === 'function') {
                setActiveHandTool('seeds');
            } else {
                ui.activeHandTool = 'seeds';
            }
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
            const ctx = getCtx();
            const { farm, currentStars, ui, CAT, LOGIC, sound } = ctx;
            const nowMs = Date.now();
            const waterBtn = e.target.closest('[data-pop-water]');
            if (waterBtn) {
                const plotIdx = Number(waterBtn.dataset.popWater);
                if (LOGIC.waterPlot(farm, plotIdx, nowMs, CAT).ok) {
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
                applyActionResult(LOGIC.fertilizePlot(farm, Number(fertBtn.dataset.popFert), nowMs, CAT), 'farm_fertilize');
                return;
            }
            const instBtn = e.target.closest('[data-pop-instant]');
            if (instBtn) {
                if (spendStarsAndCommit(() => LOGIC.instantFinishPlot(farm, Number(instBtn.dataset.popInstant), nowMs, currentStars, CAT))) {
                    sound.playAction('farm_fertilize');
                    closeAllModals();
                    renderAll();
                }
                return;
            }
            if (e.target.closest('[data-go-feed-mill]')) {
                closeAllModals();
                if (typeof openRoom === 'function') openRoom('ws_feed_mill');
                sound.playClick();
                return;
            }
            const penFert = e.target.closest('[data-pen-fert]');
            if (penFert) {
                applyActionResult(LOGIC.fertilizeAnimalPen(farm, penFert.dataset.penFert, nowMs, CAT), 'farm_fertilize');
                return;
            }
            const penInst = e.target.closest('[data-pen-instant]');
            if (penInst) {
                if (spendStarsAndCommit(() => LOGIC.instantFinishAnimalPen(farm, penInst.dataset.penInstant, nowMs, currentStars, CAT))) {
                    sound.playAction('farm_animal');
                    closeAllModals();
                    renderAll();
                }
                return;
            }
            const penAdd = e.target.closest('[data-pen-add]');
            if (penAdd) {
                const penId = penAdd.dataset.penAdd;
                applyActionResult(LOGIC.buyExtraAnimal(farm, penId, nowMs, CAT), 'farm_animal', `Added another ${CAT.ANIMAL_MAP[penId].animalName}!`);
            }
        });

        els.upgradesModal.addEventListener('click', (e) => {
            const ctx = getCtx();
            const { farm, currentStars, ui, CAT, LOGIC, sound } = ctx;
            const tabBtn = e.target.closest('[data-upg-tab]');
            if (tabBtn) {
                ui.upgradesTab = tabBtn.dataset.upgTab;
                sound.playClick();
                renderUpgradesModal(getCtx());
                return;
            }
            const nowMs = Date.now();
            const unlockPlotBtn = e.target.closest('[data-unlock-plot]');
            if (unlockPlotBtn) {
                const idx = Number(unlockPlotBtn.dataset.unlockPlot);
                if (spendStarsAndCommit(() => LOGIC.unlockPlot(farm, idx, currentStars, nowMs, CAT))) {
                    sound.playAction('farm_plant');
                    showToast(`Unlocked Plot #${idx + 1}!`);
                    if (FX) FX.burstAtElement(unlockPlotBtn, 'star', { count: 18 });
                    if (typeof bouncePlot === 'function') bouncePlot(idx);
                    renderUpgradesModal(getCtx());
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
                    if (FX) FX.burstAtElement(soilBtn, 'star', { count: 20 });
                    if (typeof bouncePlot === 'function') bouncePlot(idx);
                    renderUpgradesModal(getCtx());
                    renderAll();
                }
                return;
            }
            const exoticBtn = e.target.closest('[data-unlock-exotic]');
            if (exoticBtn) {
                const cropId = exoticBtn.dataset.unlockExotic;
                if (spendStarsAndCommit(() => LOGIC.unlockExoticCrop(farm, cropId, currentStars, nowMs, CAT))) {
                    sound.playAction('farm_levelup');
                    showToast(`Unlocked ${CAT.CROP_MAP[cropId].name}!`);
                    if (FX) FX.burstAtElement(exoticBtn, 'confetti', { count: 22 });
                    renderUpgradesModal(getCtx());
                    renderAll();
                }
                return;
            }
            const toolBtn = e.target.closest('[data-buy-tool]');
            if (toolBtn) {
                const toolId = toolBtn.dataset.buyTool;
                const tool = CAT.FARM_TOOL_MAP && CAT.FARM_TOOL_MAP[toolId];
                if (spendStarsAndCommit(() => LOGIC.buyFarmTool(farm, toolId, currentStars, nowMs, CAT))) {
                    sound.playAction('farm_levelup');
                    showToast(`Unlocked ${tool ? tool.name : 'Farm Tool'}!`);
                    if (FX) FX.burstAtElement(toolBtn, 'confetti', { count: 26 });
                    renderUpgradesModal(getCtx());
                    renderAll();
                }
            }
        });
    }

    window.ArcadeFarmModals = {
        renderNeighborsModal,
        renderDecorModal,
        renderSeedModal,
        renderActionPopover,
        renderUpgradesModal,
        showFactTooltip,
        hideFactTooltip,
        bindModalEvents
    };
})();
