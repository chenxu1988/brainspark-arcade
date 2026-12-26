(function (global) {
    'use strict';

    const EMOTE_MAP = Object.freeze({
        neutral: '🙂',
        happy: '😊',
        excited: '✨',
        thinking: '💭'
    });

    function escapeHtml(str) {
        return String(str === null || str === undefined ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function assetUrl(file) {
        return `../../assets/farm/${file}`;
    }

    function create(options) {
        const opts = options || {};
        const sound = opts.sound || null;
        const getPlayerName = typeof opts.getPlayerName === 'function' ? opts.getPlayerName : () => 'friend';

        let farewellTimerId = null;
        let emoteTimerId = null;
        let gestureTimerId = null;
        let giftPickerOpen = false;
        let currentSpeechText = '';
        let currentHostId = null;
        let currentExpr = 'neutral';
        let currentLocked = false;
        let currentRoomState = 'idle';
        let currentRoomCtx = null;
        let blipCtx = null;

        function playBlip(host) {
            if (!host || !host.blip) return;
            if (sound && typeof sound.isSoundEnabled === 'function' && !sound.isSoundEnabled()) return;
            try {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                if (!AudioCtx) return;
                if (!blipCtx) blipCtx = new AudioCtx();
                if (blipCtx.state === 'suspended') blipCtx.resume().catch(() => {});
                const now = blipCtx.currentTime;
                const osc = blipCtx.createOscillator();
                const gain = blipCtx.createGain();
                const jitter = 1 + ((Math.random() * 2 - 1) * (host.blip.pitchJitter || 0.04));
                osc.type = host.blip.wave || 'triangle';
                osc.frequency.setValueAtTime((host.blip.freq || 420) * jitter, now);
                osc.frequency.exponentialRampToValueAtTime((host.blip.freq || 420) * jitter * 1.12, now + 0.055);
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(0.055, now + 0.012);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
                osc.connect(gain);
                gain.connect(blipCtx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } catch (_err) {
                // Silent fallback if Web Audio unavailable
            }
        }

        function stopSpeechSafe() {
            if (sound && typeof sound.stopSpeech === 'function') {
                sound.stopSpeech();
            } else if (global.ArcadeAudio && typeof global.ArcadeAudio.stopSpeech === 'function') {
                global.ArcadeAudio.stopSpeech();
            }
        }

        function speakCurrentLine() {
            if (!currentSpeechText) return;
            try {
                if (global.speechSynthesis && global.speechSynthesis.speaking) {
                    stopSpeechSafe();
                    return;
                }
            } catch (_err) {
                // ignore
            }
            if (sound && typeof sound.speak === 'function') {
                sound.speak(currentSpeechText);
            } else if (global.ArcadeAudio && typeof global.ArcadeAudio.speak === 'function') {
                global.ArcadeAudio.speak(currentSpeechText);
            }
        }

        function clearFarewellToast() {
            if (farewellTimerId) {
                clearTimeout(farewellTimerId);
                farewellTimerId = null;
            }
            const toast = document.getElementById('npc-farewell-toast');
            if (toast) {
                toast.classList.add('hidden');
                toast.classList.remove('is-visible');
            }
        }

        function clearTimers() {
            if (emoteTimerId) {
                clearTimeout(emoteTimerId);
                emoteTimerId = null;
            }
            if (gestureTimerId) {
                clearTimeout(gestureTimerId);
                gestureTimerId = null;
            }
        }

        function renderHeartsHtml(heartInfo) {
            const h = heartInfo ? heartInfo.heart : 0;
            let out = '';
            for (let i = 1; i <= 5; i++) {
                out += `<span class="npc-heart ${i <= h ? 'is-filled' : ''}" aria-hidden="true">${i <= h ? '♥' : '♡'}</span>`;
            }
            return out;
        }

        function renderGiftPickerHtml(farm, hostId, engine) {
            if (!giftPickerOpen || currentLocked) return '';
            const inv = engine.getGiftableInventory(farm);
            const host = engine.getHost(hostId);
            const f = farm && farm.npcs && farm.npcs.friendship && farm.npcs.friendship[hostId];
            const discovered = new Set((f && f.discoveredPrefs) || []);
            const cravingId = engine.getWeeklyCraving(farm, hostId);

            const itemsHtml = inv.length > 0
                ? inv.map((it) => {
                    let tag = '';
                    if (cravingId && it.id === cravingId && !(f && f.weeklyCravingDone)) {
                        tag = '<span class="npc-gift-tag craving" title="Weekly Craving (+30)">✨</span>';
                    } else if (host && discovered.has(it.id) && host.preferences.favorites.includes(it.id)) {
                        tag = '<span class="npc-gift-tag fav" title="Favorite (+20)">❤️</span>';
                    } else if (host && discovered.has(it.id) && host.preferences.notMyThing.includes(it.id)) {
                        tag = '<span class="npc-gift-tag nmt" title="Not My Thing">😅</span>';
                    }
                    return `
                        <button type="button" class="npc-gift-item-btn" data-npc-give-gift="${escapeHtml(it.id)}">
                            <img src="${assetUrl(it.sprite)}" alt="" class="npc-gift-sprite">
                            <span class="npc-gift-name">${escapeHtml(it.name)}</span>
                            <span class="npc-gift-qty">×${it.qty}</span>
                            ${tag}
                        </button>
                    `;
                }).join('')
                : '<p class="npc-gift-empty">Harvest crops or craft treats in your Storage Barn to share a gift!</p>';

            return `
                <div class="npc-gift-picker" role="dialog" aria-label="Choose a gift">
                    <div class="npc-gift-picker-head">
                        <span>🎁 Share a Gift (1/day)</span>
                        <button type="button" class="npc-gift-close" data-npc-close-gift="1" aria-label="Close Gift Picker">✕</button>
                    </div>
                    <div class="npc-gift-picker-list">${itemsHtml}</div>
                </div>
            `;
        }

        function renderSupplyChipsHtml(roomId, roomState, locked) {
            if (locked || roomState !== 'needsSupply') return '';
            const chips = [];
            if (roomId && roomId.startsWith('pen_')) {
                chips.push('<button type="button" class="npc-supply-chip" data-go-feed-mill="1">⚙️ Feed Mill →</button>');
                chips.push('<button type="button" class="npc-supply-chip" data-go-shop="seeds">🛒 Farm Shop →</button>');
            } else if (roomId === 'order_board' || roomId === 'storage_barn') {
                chips.push('<button type="button" class="npc-supply-chip" data-go-shop="seeds">🛒 Farm Shop →</button>');
            } else if (roomId === 'farm_shop') {
                chips.push('<button type="button" class="npc-supply-chip" data-npc-go-yard="1">🌾 Farm Yard →</button>');
            }
            if (chips.length === 0) return '';
            return `<div class="npc-supply-chips" data-npc-supply-chips="1">${chips.join('')}</div>`;
        }

        function renderRanchShiftDockHtml(hostId, locked, roomCtx) {
            if (locked || hostId !== 'leo' || !roomCtx || !roomCtx.ranchShift) return '';
            const rs = roomCtx.ranchShift;
            const btnLabel = rs.active
                ? 'Run Leo Shift (0 🪙)'
                : (rs.hasBell ? 'Call Leo Shift (FREE)' : `Hire Ranch Shift (${rs.costCoins} 🪙)`);
            const subLabel = rs.active
                ? 'Ranch Chore Shift active today (0 ⚡)'
                : (rs.hasBell ? 'Free with Ranch Bell · 0 ⚡' : 'Auto-feed, water & pet all pens (0 ⚡)');
            return `
                <div class="npc-ranch-shift-dock" data-npc-ranch-shift="1">
                    <span class="npc-shift-caption">${escapeHtml(subLabel)}</span>
                    <button type="button" class="npc-shift-btn ${rs.hasBell ? 'is-bell' : ''}" data-hire-leo="1" ${rs.canHire ? '' : 'disabled'}>
                        🤠 ${escapeHtml(btnLabel)}
                    </button>
                </div>
            `;
        }

        function renderHostColumn(container, farm, engine, result, playAudio, roomCtx) {
            if (!container || !result || !result.host) return;
            const host = result.host;
            const hostId = result.hostId;
            const expr = result.expr || 'neutral';
            const locked = Boolean(result.locked);
            const heartInfo = engine.getHostHeartInfo(farm, hostId);
            const f = farm && farm.npcs && farm.npcs.friendship && farm.npcs.friendship[hostId];
            const todayKey = global.ArcadeFarmNpcEngine.getLocalDateKey(new Date());
            const giftedToday = Boolean(f && f.lastGiftDate === todayKey);

            if (roomCtx !== undefined) currentRoomCtx = roomCtx;
            const activeRoomId = (currentRoomCtx && currentRoomCtx.roomId) || (host.rooms && host.rooms[0]) || '';
            const resolvedState = result.roomState !== undefined
                ? result.roomState
                : (typeof engine.detectRoomState === 'function' ? engine.detectRoomState(farm, activeRoomId) : 'idle');

            currentHostId = hostId;
            currentExpr = expr;
            currentSpeechText = result.text || '';
            currentLocked = locked;
            currentRoomState = resolvedState;

            const flairClass = heartInfo.heart >= 5
                ? 'flair-best-friend'
                : (heartInfo.heart >= 3 ? 'flair-gold-ribbon' : '');
            const flairBadge = heartInfo.heart >= 5
                ? '<span class="npc-crest-badge" title="Best Friend Crest">👑</span>'
                : (heartInfo.heart >= 3 ? '<span class="npc-ribbon-badge" title="Close Friend Ribbon">🎀</span>' : '');
            const bustFile = (host.assets && host.assets[expr]) || host.assets.neutral;
            const showEmote = expr === 'happy' || expr === 'excited' || expr === 'thinking';
            const emote = showEmote ? (EMOTE_MAP[expr] || '') : '';
            const emoteClasses = showEmote
                ? `npc-emote-badge npc-emote-${escapeHtml(expr)} is-pop`
                : `npc-emote-badge npc-emote-${escapeHtml(expr)} hidden`;

            container.innerHTML = `
                <div class="npc-host-stage ${flairClass}">
                    <div class="npc-bust-wrap">
                        <span id="npc-emote-badge" class="${emoteClasses}" data-emote-expr="${escapeHtml(expr)}" aria-hidden="true"${showEmote ? '' : ' hidden'}>${emote}</span>
                        <button type="button" class="npc-bust-btn" data-npc-chat="1" aria-label="Chat with ${escapeHtml(host.name)}">
                            <img id="npc-bust-img" src="${assetUrl(bustFile)}" alt="${escapeHtml(host.name)}" class="npc-bust-img npc-expr-${escapeHtml(expr)}">
                        </button>
                    </div>
                    <div class="npc-dialogue-box">
                        <div class="npc-nameplate-row">
                            <span class="npc-nameplate">${flairBadge}${escapeHtml(host.name)}</span>
                            <span class="npc-hearts-row" aria-label="${heartInfo.heart} of 5 hearts">${renderHeartsHtml(heartInfo)}</span>
                        </div>
                        <div class="npc-role-row">
                            <span class="npc-role-label">${escapeHtml(host.role)}</span>
                            ${!locked ? `<span class="npc-heart-bar" title="${heartInfo.points} / ${heartInfo.nextThreshold} friendship"><span class="npc-heart-bar-fill" style="width:${heartInfo.pct}%"></span></span>` : '<span class="npc-locked-chip">Preview</span>'}
                        </div>
                        <p id="npc-dialogue-text" class="npc-dialogue-text" aria-live="polite">${escapeHtml(currentSpeechText)}</p>
                        ${renderSupplyChipsHtml(activeRoomId, currentRoomState, locked)}
                        ${renderRanchShiftDockHtml(hostId, locked, currentRoomCtx)}
                        <div class="npc-dialogue-actions">
                            <button type="button" class="npc-act-btn" data-npc-chat="1" title="Chat with ${escapeHtml(host.name)}">💬 Chat</button>
                            ${!locked ? `<button type="button" class="npc-act-btn ${giftedToday ? 'is-done' : ''}" data-npc-toggle-gift="1" ${giftedToday ? 'disabled' : ''}>${giftedToday ? 'Gifted ✓' : '🎁 Gift'}</button>` : ''}
                            <button type="button" class="npc-act-btn npc-hear-btn" data-npc-hear="1" aria-label="Read dialogue aloud" title="Hear dialogue">🔊 Hear</button>
                        </div>
                        ${renderGiftPickerHtml(farm, hostId, engine)}
                    </div>
                </div>
            `;

            clearTimers();
            const bustImg = container.querySelector('#npc-bust-img');
            if (bustImg) {
                bustImg.classList.add('is-swapping');
                gestureTimerId = setTimeout(() => {
                    bustImg.classList.remove('is-swapping');
                }, 320);
            }
            if (showEmote) {
                emoteTimerId = setTimeout(() => {
                    const badge = container.querySelector('#npc-emote-badge');
                    if (badge) badge.classList.remove('is-pop');
                }, 900);
            }

            if (playAudio) {
                playBlip(host);
            }
        }

        function refreshHostHeartsAndPicker(container, farm, engine) {
            if (!container || !currentHostId) return;
            const host = engine.getHost(currentHostId);
            if (!host) return;
            renderHostColumn(container, farm, engine, {
                hostId: currentHostId,
                host,
                expr: currentExpr,
                text: currentSpeechText,
                locked: currentLocked,
                roomState: currentRoomState
            }, false, currentRoomCtx);
        }

        function syncRoomContext(container, farm, engine, roomCtx) {
            if (!container || !currentHostId) return;
            const host = engine.getHost(currentHostId);
            if (!host) return;
            currentRoomCtx = roomCtx;
            const activeRoomId = (roomCtx && roomCtx.roomId) || (host.rooms && host.rooms[0]) || '';
            const nextLocked = typeof engine.isRoomUnlocked === 'function'
                ? !engine.isRoomUnlocked(farm, activeRoomId)
                : currentLocked;
            const nextState = !nextLocked && typeof engine.detectRoomState === 'function'
                ? engine.detectRoomState(farm, activeRoomId)
                : 'idle';
            renderHostColumn(container, farm, engine, {
                hostId: currentHostId,
                host,
                expr: currentExpr,
                text: currentSpeechText,
                locked: nextLocked,
                roomState: nextState
            }, false, roomCtx);
        }

        function toggleGiftPicker(container, farm, engine, forceState) {
            giftPickerOpen = typeof forceState === 'boolean' ? forceState : !giftPickerOpen;
            refreshHostHeartsAndPicker(container, farm, engine);
        }

        function showFarewellToast(goodbye) {
            clearFarewellToast();
            if (!goodbye || !goodbye.host || !goodbye.text) return;
            const toast = document.getElementById('npc-farewell-toast');
            if (!toast) return;
            const bustFile = goodbye.host.assets[goodbye.expr] || goodbye.host.assets.happy;
            toast.innerHTML = `
                <img src="${assetUrl(bustFile)}" alt="" class="npc-farewell-avatar">
                <div class="npc-farewell-copy">
                    <strong>${escapeHtml(goodbye.host.name)}</strong>
                    <span>${escapeHtml(goodbye.text)}</span>
                </div>
            `;
            toast.classList.remove('hidden');
            requestAnimationFrame(() => toast.classList.add('is-visible'));
            farewellTimerId = setTimeout(() => {
                clearFarewellToast();
            }, 2450);
        }

        function renderMailboxModal(container, farm, engine) {
            if (!container || !farm || !farm.npcs) return;
            const mb = farm.npcs.mailbox || {};
            const npcsDb = global.ArcadeDB && global.ArcadeDB.FARM_NPCS;
            const playerName = getPlayerName();

            const cards = [];
            if (mb.holidayCard && npcsDb && npcsDb.HOLIDAYS[mb.holidayCard.holidayId]) {
                const hol = npcsDb.HOLIDAYS[mb.holidayCard.holidayId];
                const g = mb.holidayCard.gift || {};
                const giftParts = [];
                if (g.coins) giftParts.push(`🪙 +${g.coins} Farm Coins`);
                if (g.fertilizer) giftParts.push(`🌱 +${g.fertilizer} Fertilizer`);
                if (g.seedId && g.seedQty) giftParts.push(`🌾 +${g.seedQty} ${engine.getItemDisplayName(g.seedId)} Seeds`);
                const text = engine.interpolate(hol.postcard, { player: playerName });
                cards.push(`
                    <article class="mailbox-card is-holiday">
                        <div class="mailbox-card-head">
                            <span class="mailbox-tag">🎉 Seasonal Holiday</span>
                            <strong>${escapeHtml(hol.name)}</strong>
                        </div>
                        <p class="mailbox-card-text">${escapeHtml(text)}</p>
                        <div class="mailbox-card-foot">
                            <span class="mailbox-gift-summary">${escapeHtml(giftParts.join(' · '))}</span>
                            <button type="button" class="btn-primary-farm" data-claim-holiday-card="1">Open Gift</button>
                        </div>
                    </article>
                `);
            }

            if (mb.friendLetter && npcsDb && npcsDb.HOSTS[mb.friendLetter.hostId]) {
                const host = npcsDb.HOSTS[mb.friendLetter.hostId];
                const letters = (npcsDb.DIALOGUE[host.id] && npcsDb.DIALOGUE[host.id].letters) || [];
                const tpl = letters.find((l) => l.id === mb.friendLetter.templateId) || letters[0];
                const safeLetterPlayer = typeof engine.resolvePlayerName === 'function'
                    ? engine.resolvePlayerName(host.id, playerName)
                    : playerName;
                const text = engine.interpolate(tpl ? tpl.text : 'Thinking of you, {player}!', { player: safeLetterPlayer });
                const g = mb.friendLetter.gift || {};
                let giftText = '🪙 +15 Farm Coins';
                if (g.type === 'seeds') giftText = `🌾 +${g.amount || 2} ${engine.getItemDisplayName(g.seedId || 'wheat')} Seeds`;
                else if (g.type === 'fertilizer') giftText = `🌱 +${g.amount || 1} Fertilizer`;
                else if (g.type === 'coins') giftText = `🪙 +${g.amount || 15} Farm Coins`;

                cards.push(`
                    <article class="mailbox-card is-friend">
                        <div class="mailbox-card-head">
                            <img src="${assetUrl(host.assets.happy)}" alt="" class="mailbox-host-avatar">
                            <div>
                                <span class="mailbox-tag">💌 Friend Letter</span>
                                <strong>${escapeHtml(host.name)}</strong>
                            </div>
                        </div>
                        <p class="mailbox-card-text">${escapeHtml(text)}</p>
                        <div class="mailbox-card-foot">
                            <span class="mailbox-gift-summary">${escapeHtml(giftText)}</span>
                            <button type="button" class="btn-primary-farm" data-claim-friend-letter="1">Claim Gift</button>
                        </div>
                    </article>
                `);
            }

            if (cards.length === 0) {
                container.innerHTML = `
                    <div class="mailbox-empty">
                        <p><strong>No new mail right now!</strong></p>
                        <p>Reach <strong>Heart 2</strong> with any Room Host to receive Friend Letters with care gifts, and watch for special <strong>Seasonal Holiday</strong> postcards all year round!</p>
                    </div>
                `;
            } else {
                container.innerHTML = `<div class="mailbox-cards-grid">${cards.join('')}</div>`;
            }
        }

        function renderAlmanacFriendsHtml(farm, engine) {
            const list = engine.getAlmanacFriendsSummary(farm);
            return list.map((item) => {
                const favChips = item.favorites.map((f) =>
                    `<span class="friend-pref-chip ${f.known ? 'is-fav' : 'is-unknown'}">${f.known ? `❤️ ${escapeHtml(f.name)}` : '❤️ ???'}</span>`
                ).join('');
                const nmtChips = item.notMyThing
                    .filter((f) => f.known)
                    .map((f) => `<span class="friend-pref-chip is-nmt">😅 ${escapeHtml(f.name)}</span>`)
                    .join('');
                const cravingHtml = item.weeklyCraving
                    ? `<div class="friend-craving-line">✨ Weekly Craving: <strong>${escapeHtml(item.weeklyCraving.name)}</strong> ${item.weeklyCraving.done ? '(Done ✓)' : '(+30 pts)'}</div>`
                    : '<div class="friend-craving-line is-muted">Reach Heart 1 to reveal Weekly Cravings!</div>';
                const factHtml = item.almanacFact
                    ? `<p class="friend-fact-line"><strong>${escapeHtml(item.almanacFact.title)}:</strong> ${escapeHtml(item.almanacFact.text)}</p>`
                    : '';
                return `
                    <article class="almanac-card almanac-friend-card">
                        <img src="${assetUrl(item.asset)}" alt="${escapeHtml(item.name)}" class="almanac-friend-img">
                        <div class="almanac-card-body">
                            <div class="almanac-card-head">
                                <span class="almanac-card-title">${escapeHtml(item.name)}</span>
                                <span class="npc-hearts-row">${renderHeartsHtml(item.heartInfo)}</span>
                            </div>
                            <span class="friend-role-sub">${escapeHtml(item.role)} · ${item.heartInfo.points}/${item.heartInfo.nextThreshold} pts</span>
                            <div class="friend-prefs-row">${favChips}${nmtChips}</div>
                            ${cravingHtml}
                            ${factHtml}
                        </div>
                    </article>
                `;
            }).join('');
        }

        function cleanup() {
            stopSpeechSafe();
            clearTimers();
            clearFarewellToast();
            giftPickerOpen = false;
            currentRoomCtx = null;
        }

        return {
            renderHostColumn,
            refreshHostHeartsAndPicker,
            syncRoomContext,
            toggleGiftPicker,
            showFarewellToast,
            clearFarewellToast,
            renderMailboxModal,
            renderAlmanacFriendsHtml,
            speakCurrentLine,
            stopSpeechSafe,
            cleanup,
            getCurrentHostId: () => currentHostId
        };
    }

    global.ArcadeFarmNpcUI = Object.freeze({ create });
})(typeof window !== 'undefined' ? window : globalThis);
