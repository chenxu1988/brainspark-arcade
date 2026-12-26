(function () {
    'use strict';

    const WAVE_SECONDS = 30;
    const MAX_HP = 100;
    const DAMAGE_PER_UNIT = 10;
    const WRONG_COOLDOWN_MS = 1000;

    const TOPIC_LABELS = {
        geo: '🗺️ GEOGRAPHY & MAPS',
        history: '📜 HISTORY & LANDMARKS',
        civics: '🏛️ CIVICS & GOVERNMENT'
    };
    const CASTLE_SKILL_IDS = ['social_history_civics', 'social_geography'];

    function getCastleSkillId(q) {
        return (q && q.topic === 'geo') ? 'social_geography' : 'social_history_civics';
    }

    const TRACKS = {
        march: {
            src: '../../assets/audio/bgm-castle.mp3',
            volume: 0.28,
            bpm: 132,
            lead: ['G4', 'B4', 'D5', 'G5', 'Fs5', 'D5', 'B4', 'D5', 'E5', 'C5', 'A4', 'C5', 'D5', 'B4', 'G4', '-'],
            bass: ['G2', 'G2', 'D3', 'D3', 'C3', 'C3', 'G2', 'D3']
        }
    };

    const sound = window.ArcadeAudio
        ? new window.ArcadeAudio.BaseSoundManager(TRACKS, 'march')
        : { init() {}, playClick() {}, playError() {}, playSuccess() {}, playVictory() {}, playDefeat() {}, playStreak() {}, playFanfare() {}, playTone() {}, speak() {}, stopSpeech() {}, armAutoStart() {}, soundEnabled: true, bgmEnabled: true, voiceEnabled: true };
    if (sound.armAutoStart) sound.armAutoStart(() => !state.paused);

    const els = {
        waveVal: document.getElementById('wave-val'),
        timerVal: document.getElementById('timer-val'),
        scoreVal: document.getElementById('score-val'),
        accVal: document.getElementById('acc-val'),
        playerHpBar: document.getElementById('player-hp-bar'),
        playerHpText: document.getElementById('player-hp-text'),
        enemyHpBar: document.getElementById('enemy-hp-bar'),
        enemyHpText: document.getElementById('enemy-hp-text'),
        playerCastle: document.getElementById('player-castle'),
        enemyCastle: document.getElementById('enemy-castle'),
        knightCount: document.getElementById('knight-count'),
        raiderCount: document.getElementById('raider-count'),
        knightSquad: document.getElementById('knight-squad'),
        raiderSquad: document.getElementById('raider-squad'),
        clashSpark: document.getElementById('clash-spark'),
        waveBanner: document.getElementById('wave-banner'),
        qTopic: document.getElementById('q-topic'),
        cooldownPill: document.getElementById('cooldown-pill'),
        qPrompt: document.getElementById('q-prompt'),
        qChoices: document.getElementById('q-choices'),
        qFeedback: document.getElementById('q-feedback'),
        startScreen: document.getElementById('start-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        endScreen: document.getElementById('end-screen'),
        topicSelect: document.getElementById('topic-select'),
        gradeSelect: document.getElementById('grade-select'),
        bestBanner: document.getElementById('siege-best-banner'),
        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        endWaves: document.getElementById('end-waves'),
        endScore: document.getElementById('end-score'),
        endAcc: document.getElementById('end-acc'),
        endStars: document.getElementById('end-stars'),
        endMissedWrap: document.getElementById('end-missed-wrap'),
        endMissedList: document.getElementById('end-missed-list'),
        battlefield: document.querySelector('.battlefield'),
        commandPanel: document.querySelector('.command-panel')
    };

    const FX = window.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle');
        if (els.battlefield) FX.ambientLayer(els.battlefield, 'stars');
    }

    const state = {
        running: false,
        paused: false,
        resolving: false,
        cooldown: false,
        wave: 1,
        timeLeft: WAVE_SECONDS,
        playerHp: MAX_HP,
        enemyHp: MAX_HP,
        knights: 0,
        raiders: 0,
        raiderInterval: 7,
        raiderCountdown: 7,
        score: 0,
        correct: 0,
        attempts: 0,
        allFiltered: [],
        pool: [],
        retryQueue: [],
        masteredPrompts: new Set(),
        currentQ: null,
        missed: [],
        skillBreakdown: {},
        fastTrackG5Tier: false,
        practiceMissedMode: false,
        timerId: null,
        runToken: 0
    };

    const pendingSteps = new Map();

    function scheduleStep(name, delayMs, fn) {
        const existing = pendingSteps.get(name);
        if (existing && existing.id) {
            clearTimeout(existing.id);
        }
        const token = state.runToken;
        const entry = {
            delayMs,
            remainingMs: delayMs,
            startedAt: Date.now(),
            fn,
            id: null
        };
        entry.id = setTimeout(() => {
            pendingSteps.delete(name);
            if (token !== state.runToken || !state.running || state.paused) return;
            fn();
        }, delayMs);
        pendingSteps.set(name, entry);
    }

    function clearAllSteps() {
        pendingSteps.forEach(entry => {
            if (entry.id) clearTimeout(entry.id);
        });
        pendingSteps.clear();
    }

    function pauseSteps() {
        const now = Date.now();
        pendingSteps.forEach(entry => {
            if (entry.id) {
                clearTimeout(entry.id);
                entry.id = null;
                entry.remainingMs = Math.max(80, entry.remainingMs - (now - entry.startedAt));
            }
        });
    }

    function resumeSteps() {
        const entries = Array.from(pendingSteps.entries());
        entries.forEach(([name, entry]) => {
            if (!entry.id) {
                scheduleStep(name, entry.remainingMs, entry.fn);
            }
        });
    }

    function shuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function updateBestBanner() {
        if (!window.ArcadeProfile) return;
        const p = window.ArcadeProfile.loadProfile();
        const stats = p.games.castle_siege || { bestScore: 0, bestAcc: 0 };
        els.bestBanner.innerText = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    }

    function formatShortPrompt(prompt) {
        const clean = String(prompt || '').trim();
        if (clean.length <= 45) return clean;
        return clean.slice(0, 42).trimEnd() + '…';
    }

    function formatMissedItem(m) {
        return `${formatShortPrompt(m.prompt)} — ${m.answer}`;
    }

    function matchesMissedEntry(q, entry) {
        const shortP = formatShortPrompt(q.prompt).toLowerCase();
        const fullP = String(q.prompt || '').trim().toLowerCase();
        const ans = String(q.answer || '').trim().toLowerCase();
        const eKey = String(entry.key || '').trim().toLowerCase();
        const eAns = String(entry.answer || '').trim().toLowerCase();
        const eItem = String(entry.item || '').trim().toLowerCase();
        if (eKey && (eKey === shortP || eKey === fullP)) return true;
        if (eAns && eAns === ans && (!eKey || fullP.startsWith(eKey.replace(/…$/, '')))) return true;
        if (!eAns && eItem === ans) return true;
        return false;
    }

    function updatePracticeMissedBanner() {
        window.ArcadeShell.renderPracticeBanner({
            gameId: 'castle_siege',
            active: state.practiceMissedMode,
            hideWhenEmpty: true,
            createIfMissing: true,
            anchorEl: els.bestBanner,
            parentEl: els.startScreen,
            formatText: (n) => `🎯 Practice Missed Questions (${n} queued)`
        });
    }

    function getCastleStandard(q, grade) {
        if (q && typeof q.standard === 'string' && q.standard.trim()) return q.standard.trim();
        const g = Number(grade) || 3;
        if (g === 3) return (q && q.topic === 'geo') ? 'HSS.3.1' : 'HSS.3.4';
        if (g === 4) return (q && q.topic === 'geo') ? 'HSS.4.1' : 'HSS.4.3';
        return (q && q.topic === 'civics') ? 'HSS.5.7' : 'HSS.5.5';
    }

    function recordCastleOutcome(q, isCorrect) {
        if (!q) return;
        const g = Number(els.gradeSelect ? els.gradeSelect.value : 3) || 3;
        const sid = getCastleSkillId(q);
        const std = getCastleStandard(q, g);
        if (!state.standardBreakdown) state.standardBreakdown = {};
        if (!state.scheduleUpdates) state.scheduleUpdates = [];
        if (std) {
            if (!state.standardBreakdown[std]) state.standardBreakdown[std] = { correct: 0, total: 0 };
            state.standardBreakdown[std].total += 1;
            if (isCorrect) state.standardBreakdown[std].correct += 1;
        }
        const itemKey = q.templateId || q.id || q.key || formatShortPrompt(q.prompt);
        if (itemKey) {
            state.scheduleUpdates.push({
                key: `castle_siege:g${g}:${itemKey}`,
                gameId: 'castle_siege',
                grade: g,
                standard: std,
                skillId: sid,
                correct: Boolean(isCorrect)
            });
        }
    }

    function buildPool() {
        const grade = Number(els.gradeSelect.value);
        const topic = els.topicSelect.value;
        const staticBank = (window.ArcadeDB && window.ArcadeDB.historyBank) || [];
        const expanded = (window.ArcadeDB && typeof window.ArcadeDB.expandHistoryTemplates === 'function')
            ? window.ArcadeDB.expandHistoryTemplates(grade, 8, (Date.now() & 0xffff) + grade)
            : [];
        const bank = [...staticBank, ...expanded];
        let filtered = bank.filter(q => q.grade === grade && (topic === 'mixed' || q.topic === topic));
        if (filtered.length === 0) {
            filtered = bank.filter(q => q.grade === grade);
        }
        let prioritized = [];
        if (state.practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems) {
            const missedEntries = window.ArcadeProfile.getMissedItems('castle_siege');
            if (missedEntries.length > 0) {
                const seen = new Set();
                bank.forEach(q => {
                    if (!seen.has(q.prompt) && missedEntries.some(entry => matchesMissedEntry(q, entry))) {
                        seen.add(q.prompt);
                        prioritized.push(q);
                    }
                });
            }
        }
        const priorityPrompts = new Set(prioritized.map(q => q.prompt));
        const rest = filtered.filter(q => !priorityPrompts.has(q.prompt));
        state.allFiltered = [...prioritized, ...rest];
        if (window.ArcadeShell && typeof window.ArcadeShell.buildPacedQueue === 'function') {
            const sessionCount = Math.min(20, state.allFiltered.length);
            const paced = window.ArcadeShell.buildPacedQueue({
                gameId: 'castle_siege',
                grade,
                count: sessionCount,
                missedItems: prioritized,
                freshItems: rest.map(q => ({ ...q, skillId: q.skillId || getCastleSkillId(q) })),
                skillIds: CASTLE_SKILL_IDS,
                practiceMode: state.practiceMissedMode,
                resolveKey: (q) => q.templateId || q.id || q.key || formatShortPrompt(q.prompt)
            });
            const pacedPrompts = new Set(paced.map(q => q.prompt));
            const remaining = shuffle(state.allFiltered.filter(q => !pacedPrompts.has(q.prompt)));
            const front = state.practiceMissedMode ? paced : shuffle(paced);
            state.pool = front.length > 0 ? [...front, ...remaining] : [...shuffle(prioritized), ...shuffle(rest)];
        } else {
            state.pool = [...shuffle(prioritized), ...shuffle(rest)];
        }
        state.retryQueue = [];
        state.masteredPrompts = new Set();
        state.standardBreakdown = {};
        state.scheduleUpdates = [];
    }

    function nextQuestion() {
        state.retryQueue.forEach(item => { item.wait--; });
        const dueIdx = state.retryQueue.findIndex(item => item.wait <= 0);
        let q = null;
        let isBoost = false;

        if (dueIdx !== -1) {
            q = state.retryQueue.splice(dueIdx, 1)[0].q;
        } else {
            const grade = Number(els.gradeSelect.value);
            const topic = els.topicSelect.value;
            const bank = (window.ArcadeDB && window.ArcadeDB.historyBank) || [];
            if (state.pool.length === 0) {
                const unmastered = state.allFiltered.filter(item => !state.masteredPrompts.has(item.prompt));
                if (unmastered.length > 0) {
                    state.pool = shuffle(unmastered);
                } else {
                    state.masteredPrompts.clear();
                    state.pool = shuffle(state.allFiltered);
                }
            }
            if (topic === 'mixed' && window.ArcadeProfile && typeof window.ArcadeProfile.pickWeightedSkill === 'function' && state.pool.length > 1) {
                const targetSkill = window.ArcadeProfile.pickWeightedSkill(CASTLE_SKILL_IDS) || 'social_history_civics';
                const idx = state.pool.findIndex(item => getCastleSkillId(item) === targetSkill);
                q = idx >= 0 ? state.pool.splice(idx, 1)[0] : state.pool.shift();
            } else {
                q = state.pool.shift();
            }
            if (q && !state.practiceMissedMode) {
                const sid = getCastleSkillId(q);
                const ft = window.ArcadeShell.isSkillFastTracked(sid, grade);
                if (ft && (grade === 3 || grade === 4) && Math.random() < 0.5) {
                    const nextPool = bank.filter(item => item.grade === (grade + 1) && getCastleSkillId(item) === sid);
                    if (nextPool.length > 0) {
                        q = nextPool[Math.floor(Math.random() * nextPool.length)];
                        isBoost = true;
                    }
                } else if (ft && grade === 5) {
                    isBoost = true;
                }
            }
        }

        if (!q) return;
        state.currentQ = {
            ...q,
            isFastTrack: isBoost,
            shuffledChoices: shuffle(q.choices)
        };
        renderQuestion();
    }

    function renderQuestion() {
        const q = state.currentQ;
        if (!q) return;
        els.qTopic.innerText = TOPIC_LABELS[q.topic] || 'SOCIAL STUDIES';
        els.qPrompt.innerText = q.prompt;
        window.ArcadeShell.updateFastTrackHud(Boolean(q.isFastTrack || state.fastTrackG5Tier));
        els.qChoices.innerHTML = '';

        q.shuffledChoices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.dataset.choice = choice;
            btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${choice}</span>`;
            btn.addEventListener('click', () => handleAnswer(choice, btn));
            els.qChoices.appendChild(btn);
        });

        if (sound.voiceEnabled && sound.speak) {
            sound.speak(q.prompt);
        }
    }

    function setChoicesDisabled(disabled) {
        els.qChoices.querySelectorAll('.choice-btn').forEach(btn => {
            btn.disabled = disabled;
        });
    }

    function updateHUD() {
        els.waveVal.innerText = state.wave;
        els.timerVal.innerText = `${state.timeLeft}s`;
        els.scoreVal.innerText = state.score;
        const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100);
        els.accVal.innerText = `${acc}%`;

        els.playerHpBar.style.width = `${Math.max(0, state.playerHp)}%`;
        els.playerHpText.innerText = `${Math.max(0, state.playerHp)} / ${MAX_HP} HP`;
        els.enemyHpBar.style.width = `${Math.max(0, state.enemyHp)}%`;
        els.enemyHpText.innerText = `${Math.max(0, state.enemyHp)} / ${MAX_HP} HP`;

        els.knightCount.innerText = state.knights;
        els.raiderCount.innerText = state.raiders;
    }

    function renderSquad(container, count, icon) {
        container.innerHTML = '';
        for (let i = 0; i < count; i++) {
            const span = document.createElement('span');
            span.className = 'unit-icon';
            span.innerText = icon;
            container.appendChild(span);
        }
    }

    function appendKnight() {
        const img = document.createElement('img');
        img.src = '../../assets/castle-knight.png';
        img.alt = 'Knight';
        img.className = 'unit-img';
        els.knightSquad.appendChild(img);
    }

    function appendRaider() {
        const img = document.createElement('img');
        img.src = '../../assets/castle-raider.png';
        img.alt = 'Raider';
        img.className = 'unit-img';
        els.raiderSquad.appendChild(img);
    }

    function handleAnswer(choice, btnEl) {
        if (!state.running || state.paused || state.resolving || state.cooldown || !state.currentQ) return;

        state.attempts++;
        const q = state.currentQ;

        if (choice === q.answer) {
            recordCastleOutcome(q, true);
            if (!state.practiceMissedMode) {
                const sid = getCastleSkillId(q);
                if (!state.skillBreakdown[sid]) state.skillBreakdown[sid] = { correct: 0, total: 0 };
                state.skillBreakdown[sid].total += 1;
                state.skillBreakdown[sid].correct += 1;
            }
            state.correct++;
            state.knights++;
            state.score += 100;
            state.masteredPrompts.add(q.prompt);
            if (window.ArcadeProfile && window.ArcadeProfile.clearMissedItem) {
                window.ArcadeProfile.clearMissedItem('castle_siege', formatShortPrompt(q.prompt));
                window.ArcadeProfile.clearMissedItem('castle_siege', q.answer);
            }
            btnEl.classList.add('correct');
            if (FX) {
                FX.react(btnEl, 'pop');
                FX.burstAtElement(btnEl, 'sparkle');
                FX.floatAtElement(btnEl, '+100');
                FX.flyToTarget(btnEl, els.scoreVal, { icon: '⭐', count: 2 });
            }
            els.qFeedback.className = 'q-feedback ok';
            els.qFeedback.innerText = `⚔️ Knight summoned! ${q.explain}`;
            appendKnight();
            if (sound.playAction) sound.playAction('summon');
            else sound.playSuccess();
            updateHUD();
            setChoicesDisabled(true);
            scheduleStep('advance', 350, () => {
                if (state.running && !state.resolving) {
                    nextQuestion();
                }
            });
        } else {
            recordCastleOutcome(q, false);
            if (!state.practiceMissedMode) {
                const sid = getCastleSkillId(q);
                if (!state.skillBreakdown[sid]) state.skillBreakdown[sid] = { correct: 0, total: 0 };
                state.skillBreakdown[sid].total += 1;
            }
            btnEl.classList.add('wrong');
            if (FX && els.commandPanel) FX.react(els.commandPanel, 'shake');
            els.qFeedback.className = 'q-feedback err';
            els.qFeedback.innerText = `❌ Answer: ${q.answer} — ${q.explain}`;
            sound.playError();
            if (!state.missed.some(m => m.prompt === q.prompt)) {
                state.missed.push({ prompt: q.prompt, answer: q.answer, explain: q.explain });
            }
            if (!state.fastTrackG5Tier && !state.retryQueue.some(item => item.q.prompt === q.prompt)) {
                state.retryQueue.push({ q, wait: 2 });
            }
            updateHUD();

            state.cooldown = true;
            setChoicesDisabled(true);
            els.cooldownPill.classList.remove('hidden');
            scheduleStep('cooldown', WRONG_COOLDOWN_MS, () => {
                state.cooldown = false;
                els.cooldownPill.classList.add('hidden');
                if (state.running && !state.resolving) {
                    nextQuestion();
                }
            });
        }
    }

    function startWave() {
        state.resolving = false;
        state.cooldown = false;
        state.knights = 0;
        state.raiders = 0;
        state.raiderInterval = Math.max(3.5, (7.5 - state.wave * 0.5) - (state.fastTrackG5Tier ? 1 : 0));
        state.raiderCountdown = state.raiderInterval;
        state.timeLeft = WAVE_SECONDS;

        els.knightSquad.classList.remove('marching');
        els.raiderSquad.classList.remove('marching');
        els.clashSpark.classList.remove('active');
        els.cooldownPill.classList.add('hidden');
        els.waveBanner.innerText = `WAVE ${state.wave} — OUTRACE THE RAIDERS!`;
        els.qFeedback.innerText = '';

        renderSquad(els.knightSquad, 0, '⚔️');
        renderSquad(els.raiderSquad, 0, '👺');
        updateHUD();
        nextQuestion();
    }

    function resolveWave() {
        state.resolving = true;
        setChoicesDisabled(true);
        els.waveBanner.innerText = '🎺 HORN BLOWS — CLASH!';

        // March troops to center
        els.knightSquad.classList.add('marching');
        els.raiderSquad.classList.add('marching');

        scheduleStep('clash', 650, () => {
            if (!state.running) return;
            els.clashSpark.classList.add('active');
            if (sound.playAction) sound.playAction('clash');
            else sound.playTone(180, 0.18, 'sawtooth', 0.2, 70);

            const diff = state.knights - state.raiders;
            if (FX && els.clashSpark) {
                FX.burstAtElement(els.clashSpark, 'dust');
            }
            if (diff > 0) {
                const dmg = diff * DAMAGE_PER_UNIT;
                state.enemyHp = Math.max(0, state.enemyHp - dmg);
                state.score += diff * 50;
                els.waveBanner.innerText = `⚔️ VICTORY! +${dmg} DMG TO RAIDER KEEP!`;
                els.enemyCastle.classList.add('hit');
                if (FX) {
                    FX.burstAtElement(els.enemyCastle, 'sparkle', { colors: ['#f97316', '#fbbf24', '#ef4444'] });
                    FX.react(els.enemyHpBar, 'hud-bump');
                }
                if (sound.playAction) sound.playAction('castle_hit');
                sound.playFanfare([523.25, 659.25, 783.99], 0.09);
            } else if (diff < 0) {
                const dmg = Math.abs(diff) * DAMAGE_PER_UNIT;
                state.playerHp = Math.max(0, state.playerHp - dmg);
                els.waveBanner.innerText = `🐉 RAIDERS BREACH! -${dmg} HP TO YOUR CASTLE!`;
                els.playerCastle.classList.add('hit');
                if (FX) {
                    FX.burstAtElement(els.playerCastle, 'sparkle', { colors: ['#f97316', '#fbbf24', '#ef4444'] });
                    FX.react(els.playerHpBar, 'hud-bump');
                }
                if (sound.playAction) sound.playAction('castle_hit');
                sound.playError();
            } else {
                els.waveBanner.innerText = '🛡️ STALEMATE! SHIELDS HELD (0 DMG)!';
                sound.playClick();
            }

            updateHUD();

            scheduleStep('postClash', 1400, () => {
                els.enemyCastle.classList.remove('hit');
                els.playerCastle.classList.remove('hit');
                els.clashSpark.classList.remove('active');
                if (!state.running) return;

                if (state.enemyHp <= 0 || state.playerHp <= 0) {
                    finishSiege(state.enemyHp <= 0);
                } else {
                    state.wave++;
                    startWave();
                }
            });
        });
    }

    function finishSiege(victory) {
        state.running = false;
        state.paused = false;
        state.runToken++;
        clearAllSteps();
        clearInterval(state.timerId);
        state.timerId = null;
        els.enemyCastle.classList.remove('hit');
        els.playerCastle.classList.remove('hit');
        els.clashSpark.classList.remove('active');
        els.knightSquad.classList.remove('marching');
        els.raiderSquad.classList.remove('marching');
        els.cooldownPill.classList.add('hidden');
        if (sound.bgmController) sound.bgmController.stop();
        if (sound.stopSpeech) sound.stopSpeech();

        const acc = state.attempts === 0 ? 0 : Math.round((state.correct / state.attempts) * 100);
        if (victory) {
            state.score += 300;
            sound.playVictory();
            if (FX) FX.burstAtElement(els.playerCastle || els.scoreVal, 'confetti');
        } else {
            sound.playDefeat();
        }

        let starsEarned = 0;
        let sessionRes = null;
        if (window.ArcadeProfile) {
            const hasBreakdown = !state.practiceMissedMode && Object.keys(state.skillBreakdown).length > 0;
            const hasStdBreakdown = state.standardBreakdown && Object.keys(state.standardBreakdown).length > 0;
            const res = window.ArcadeProfile.recordSession({
                gameId: 'castle_siege',
                grade: els.gradeSelect ? els.gradeSelect.value : '3',
                accuracy: acc,
                score: state.score,
                missedItems: state.missed.map(m => ({
                    item: formatMissedItem(m),
                    key: formatShortPrompt(m.prompt),
                    answer: m.answer
                })),
                bossDefeated: victory,
                badgeId: victory ? 'castle_hero' : null,
                completed: victory,
                attempts: state.attempts,
                skillBreakdown: hasBreakdown ? state.skillBreakdown : null,
                standardBreakdown: hasStdBreakdown ? state.standardBreakdown : null,
                scheduleUpdates: (state.scheduleUpdates && state.scheduleUpdates.length > 0) ? state.scheduleUpdates : null
            });
            starsEarned = res.starsEarned || 0;
            sessionRes = res;
        }
        state.skillBreakdown = {};
        state.standardBreakdown = {};
        state.scheduleUpdates = [];
        state.fastTrackG5Tier = false;
        window.ArcadeShell.updateFastTrackHud(false);

        els.endTitle.innerText = victory ? '🏆 CASTLE VICTORY!' : '🛡️ KEEP FELL!';
        els.endTitle.style.color = victory ? '#4ade80' : '#f87171';
        els.endSubtitle.innerText = victory
            ? `You crushed the Raider Keep in ${state.wave} waves!`
            : `The Raiders broke through on Wave ${state.wave}. Rally your Knights and try again!`;
        els.endWaves.innerText = state.wave;
        els.endScore.innerText = state.score;
        els.endAcc.innerText = `${acc}%`;
        els.endStars.innerText = `+${starsEarned} ⭐`;

        if (state.missed.length > 0) {
            els.endMissedWrap.classList.remove('hidden');
            els.endMissedList.innerHTML = '';
            state.missed.forEach(m => {
                const row = document.createElement('div');
                row.title = m.explain || '';
                const strong = document.createElement('strong');
                strong.textContent = m.answer;
                row.appendChild(document.createTextNode(`• ${formatShortPrompt(m.prompt)} — `));
                row.appendChild(strong);
                els.endMissedList.appendChild(row);
            });
        } else {
            els.endMissedWrap.classList.add('hidden');
        }

        shell.end({ victory });
        shell.renderFarmRewardBar(sessionRes || {});
    }

    function tick() {
        if (!state.running || state.paused || state.resolving) return;
        state.timeLeft--;
        if (state.timeLeft > 0) {
            state.raiderCountdown--;
            if (state.raiderCountdown <= 0) {
                state.raiders++;
                state.raiderCountdown += state.raiderInterval;
                appendRaider();
                sound.playTone(130, 0.08, 'triangle', 0.12, 95);
            }
        }
        updateHUD();
        if (state.timeLeft <= 0) {
            resolveWave();
        }
    }

    function startGame() {
        sound.init();
        if (sound.playGameStart) sound.playGameStart('horn');
        if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();
        if (window.ArcadeProfile && els.playerCastle) {
            const eq = window.ArcadeProfile.loadProfile().equipped.castle;
            els.playerCastle.style.boxShadow = '';
            els.playerCastle.style.filter = eq === 'castle_dragon'
                ? 'drop-shadow(0 0 12px rgba(255, 87, 34, 0.9))'
                : eq === 'castle_paladin'
                    ? 'drop-shadow(0 0 12px rgba(255, 224, 130, 0.9))'
                    : eq === 'castle_sovereign'
                        ? 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.95))'
                        : '';
            const crestMap = {
                castle_dragon: {
                    label: 'Dragon Banner',
                    border: 'rgba(255, 87, 34, 0.8)',
                    color: '#fed7aa',
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">'
                        + '<path d="M12.5 2C14.5 6 19 8.2 19 13.2a7 7 0 0 1-14 0c0-2.6 1.5-5.1 3.5-6.7-.2 2 .8 3.2 2 3.6-1-3.2.4-6.3 2-8.1z" fill="#ff5722" stroke="#fef08a" stroke-width="1.3" stroke-linejoin="round"/>'
                        + '<path d="M12 11.5c1.8 1.6 2.8 3.1 2.8 4.8a2.8 2.8 0 0 1-5.6 0c0-1.7 1-3.2 2.8-4.8z" fill="#fde047"/>'
                        + '</svg>'
                },
                castle_paladin: {
                    label: 'Paladin Crest',
                    border: 'rgba(251, 191, 36, 0.75)',
                    color: '#fde68a',
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">'
                        + '<path d="M12 2.5L4.5 5.8v5.5c0 4.8 3.2 8.8 7.5 10.2 4.3-1.4 7.5-5.4 7.5-10.2V5.8L12 2.5z" fill="#1e3a8a" stroke="#e2e8f0" stroke-width="1.8" stroke-linejoin="round"/>'
                        + '<path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/>'
                        + '</svg>'
                },
                castle_sovereign: {
                    label: 'Sovereign Keep Banner',
                    border: 'rgba(250, 204, 21, 0.9)',
                    color: '#fef08a',
                    svg: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">'
                        + '<path d="M3 17.5L4.8 7.5l4.7 4.2L12 5.5l2.5 6.2 4.7-4.2 1.8 10H3z" fill="#facc15" stroke="#92400e" stroke-width="1.4" stroke-linejoin="round"/>'
                        + '<rect x="3.5" y="18" width="17" height="2.6" rx="1" fill="#eab308" stroke="#92400e" stroke-width="1.2"/>'
                        + '<circle cx="12" cy="14" r="1.4" fill="#a855f7"/>'
                        + '</svg>'
                }
            };
            let badge = els.playerCastle.parentElement && els.playerCastle.parentElement.querySelector('.castle-crest-badge');
            const crest = crestMap[eq];
            if (crest) {
                if (!badge && els.playerCastle.parentElement) {
                    badge = document.createElement('div');
                    badge.className = 'castle-crest-badge';
                    els.playerCastle.insertAdjacentElement('afterend', badge);
                }
                if (badge) {
                    badge.innerHTML = `${crest.svg}<span>${crest.label}</span>`;
                    badge.style.borderColor = crest.border;
                    badge.style.color = crest.color;
                }
            } else if (badge) {
                badge.remove();
            }
        }

        state.runToken++;
        clearAllSteps();
        els.enemyCastle.classList.remove('hit');
        els.playerCastle.classList.remove('hit');
        els.clashSpark.classList.remove('active');
        els.knightSquad.classList.remove('marching');
        els.raiderSquad.classList.remove('marching');
        els.cooldownPill.classList.add('hidden');
        state.running = true;
        state.paused = false;
        state.wave = 1;
        state.playerHp = MAX_HP;
        state.enemyHp = MAX_HP;
        state.score = 0;
        state.correct = 0;
        state.attempts = 0;
        state.missed = [];
        state.skillBreakdown = {};
        const startG = Number(els.gradeSelect ? els.gradeSelect.value : 3);
        state.fastTrackG5Tier = !state.practiceMissedMode && startG === 5 && CASTLE_SKILL_IDS.some(id => window.ArcadeShell.isSkillFastTracked(id, 5));
        window.ArcadeShell.updateFastTrackHud(state.fastTrackG5Tier);

        buildPool();

        state.timerId = shell.setInterval(tick, 1000);
        startWave();
    }

    function returnToMenu() {
        state.running = false;
        state.paused = false;
        state.runToken++;
        clearAllSteps();
        state.timerId = null;
        els.enemyCastle.classList.remove('hit');
        els.playerCastle.classList.remove('hit');
        els.clashSpark.classList.remove('active');
        els.knightSquad.classList.remove('marching');
        els.raiderSquad.classList.remove('marching');
        els.cooldownPill.classList.add('hidden');
        if (sound.bgmController) sound.bgmController.stop();
        if (sound.stopSpeech) sound.stopSpeech();
        state.skillBreakdown = {};
        state.fastTrackG5Tier = false;
        window.ArcadeShell.updateFastTrackHud(false);
        updateBestBanner();
        updatePracticeMissedBanner();
    }

    const shell = window.ArcadeShell.create({
        gameId: 'castle_siege',
        modalMode: 'active',
        sound,
        elements: {
            menuScreen: els.startScreen,
            pauseModal: els.pauseScreen,
            endModal: els.endScreen,
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn'),
            pauseBtn: document.getElementById('hud-pause-btn'),
            resumeBtn: document.getElementById('resume-btn'),
            pauseMenuBtn: document.getElementById('pause-menu-btn'),
            endMenuBtn: document.getElementById('end-menu-btn'),
            hubBtn: document.querySelector('header a[href="../../index.html"]'),
            gradeSelect: els.gradeSelect
        },
        onStart() { startGame(); },
        onRestart() { startGame(); },
        onPause() {
            state.paused = true;
            state.timerId = null;
            pauseSteps();
            if (sound.bgmController) sound.bgmController.stop();
        },
        onResume() {
            state.paused = false;
            resumeSteps();
            state.timerId = shell.setInterval(tick, 1000);
            if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();
        },
        onReturnToMenu() { returnToMenu(); },
        onChoiceKey(idx) {
            if (!state.running || state.paused || state.resolving || state.cooldown) return;
            const buttons = els.qChoices.querySelectorAll('.choice-btn');
            if (buttons[idx] && !buttons[idx].disabled) {
                buttons[idx].click();
            }
        }
    });

    // Controls
    els.qPrompt.addEventListener('click', () => {
        if (state.currentQ && sound.speak) sound.speak(state.currentQ.prompt, true);
    });

    const voiceBtn = document.getElementById('voice-toggle');
    voiceBtn.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        voiceBtn.classList.toggle('active', sound.voiceEnabled);
        voiceBtn.innerText = sound.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
        if (!sound.voiceEnabled && sound.stopSpeech) sound.stopSpeech();
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    const bgmBtn = document.getElementById('bgm-toggle');
    bgmBtn.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        bgmBtn.classList.toggle('active', sound.bgmEnabled);
        bgmBtn.innerText = sound.bgmEnabled ? '🎵 Music: On' : '🎵 Music: Off';
        if (sound.bgmEnabled && state.running && !state.paused && sound.bgmController) sound.bgmController.start();
        else if (!sound.bgmEnabled && sound.bgmController) sound.bgmController.stop();
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    const soundBtn = document.getElementById('sound-toggle');
    soundBtn.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        soundBtn.classList.toggle('active', sound.soundEnabled);
        soundBtn.innerText = sound.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    state.practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
    updateBestBanner();
    updatePracticeMissedBanner();
})();
