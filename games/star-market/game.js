(function () {
    'use strict';

    const TOTAL_ORDERS = 10;
    const TIMED_SECONDS = 180;
    const GAME_ID = 'star_market';

    const TRACKS = {
        market: {
            src: '../../assets/audio/bgm-astro.mp3',
            volume: 0.25,
            bpm: 120,
            lead: ['E5', 'G5', 'A5', 'G5', 'E5', 'C5', 'D5', '-', 'G5', 'A5', 'B5', 'A5', 'G5', 'E5', 'D5', '-'],
            bass: ['C3', 'C3', 'A2', 'A2', 'F2', 'F2', 'G2', 'G2']
        }
    };

    const sound = window.ArcadeAudio
        ? new window.ArcadeAudio.BaseSoundManager(TRACKS, 'market')
        : {
            init() {}, playClick() {}, playError() {}, playSuccess() {}, playVictory() {}, playDefeat() {},
            playStreak() {}, playFanfare() {}, playGameStart() {}, speak() {}, stopSpeech() {},
            saveAudioPrefs() {}, armAutoStart() {}, bgmController: { start() {}, stop() {} },
            soundEnabled: true, bgmEnabled: true, voiceEnabled: true
        };

    const STAR_MARKET_SKILL_IDS = ['math_place_value', 'math_word_problems'];
    const TOPIC_TO_SKILL = {
        place_value: 'math_place_value',
        word_problem: 'math_word_problems'
    };
    const SKILL_TO_TOPIC = {
        math_place_value: 'place_value',
        math_word_problems: 'word_problem'
    };

    const els = {
        menuScreen: document.getElementById('menu-screen'),
        pauseModal: document.getElementById('pause-modal'),
        endModal: document.getElementById('end-modal'),
        startBtn: document.getElementById('start-btn'),
        restartBtn: document.getElementById('restart-btn'),
        pauseBtn: document.getElementById('pause-btn'),
        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        endMenuBtn: document.getElementById('end-menu-btn'),
        endPlayAgainBtn: document.getElementById('end-play-again-btn'),
        practiceDrillBtn: document.getElementById('practice-drill-btn'),
        gradeButtons: Array.from(document.querySelectorAll('.grade-btn')),
        topicButtons: Array.from(document.querySelectorAll('.topic-btn')),
        modeChillBtn: document.getElementById('mode-chill-btn'),
        modeTimedBtn: document.getElementById('mode-timed-btn'),
        hudGrade: document.getElementById('hud-grade'),
        hudMode: document.getElementById('hud-mode'),
        hudTimer: document.getElementById('hud-timer'),
        hudScore: document.getElementById('hud-score'),
        hudAcc: document.getElementById('hud-acc'),
        shiftSegments: document.getElementById('shift-segments'),
        shiftMeterText: document.getElementById('shift-meter-text'),
        orderBadge: document.getElementById('order-badge'),
        orderCounter: document.getElementById('order-counter'),
        stepPill: document.getElementById('step-pill'),
        retryPill: document.getElementById('retry-pill'),
        orderPrompt: document.getElementById('order-prompt'),
        speakBtn: document.getElementById('speak-btn'),
        stepPrompt: document.getElementById('step-prompt'),
        orderVisual: document.getElementById('order-visual'),
        hintBanner: document.getElementById('hint-banner'),
        choicesGrid: document.getElementById('choices-grid'),
        numpadDock: document.getElementById('numpad-dock'),
        answerDisplay: document.getElementById('answer-display'),
        backspaceBtn: document.getElementById('backspace-btn'),
        clearNumBtn: document.getElementById('clear-num-btn'),
        submitNumBtn: document.getElementById('submit-num-btn'),
        decimalKeyBtn: document.getElementById('decimal-key-btn'),
        numpadKeys: Array.from(document.querySelectorAll('.numpad-btn[data-key]')),
        feedbackBar: document.getElementById('feedback-bar'),
        nextActionRow: document.getElementById('next-action-row'),
        nextOrderBtn: document.getElementById('next-order-btn'),
        practiceBanner: document.getElementById('practice-missed-banner'),
        bestBanner: document.getElementById('best-banner'),
        endMedal: document.getElementById('end-medal'),
        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        endCleared: document.getElementById('end-cleared'),
        endScore: document.getElementById('end-score'),
        endAcc: document.getElementById('end-acc'),
        endStars: document.getElementById('end-stars'),
        endMissedWrap: document.getElementById('end-missed-wrap'),
        endMissedList: document.getElementById('end-missed-list'),
        voiceToggle: document.getElementById('voice-toggle'),
        bgmToggle: document.getElementById('bgm-toggle'),
        soundToggle: document.getElementById('sound-toggle'),
        fastTrackHudBadge: document.getElementById('fast-track-hud-badge'),
        marketStage: document.querySelector('.market-stage')
    };

    const FX = window.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle');
        FX.ambientLayer('game-root', 'stars');
    }

    const state = {
        topic: 'mixed',
        pace: 'chill',
        orders: [],
        outcomes: [],
        orderIndex: 0,
        stepIndex: 0,
        step1Solved: false,
        stepRetryUsed: false,
        orderMissed: false,
        waitingNext: false,
        inputLocked: false,
        pendingTransition: null,
        timerHandle: null,
        numericBuffer: '',
        score: 0,
        streak: 0,
        correctOrders: 0,
        attemptedOrders: 0,
        missedThisRun: [],
        skillBreakdown: {},
        scheduleUpdates: [],
        fastTrackG5Tier: false,
        isPracticeDrill: false,
        timeLeftSec: TIMED_SECONDS
    };

    function getBank() {
        return window.ArcadeDB && window.ArcadeDB.starMarket;
    }

    function currentOrder() {
        return state.orders[state.orderIndex] || null;
    }

    function currentStepTarget() {
        const order = currentOrder();
        if (!order) return null;
        return order.mode === 'twostep' ? order.steps[state.stepIndex] : order;
    }

    function getOrderSpeechText(order) {
        if (!order) return '';
        return order.mode === 'twostep' && state.stepIndex === 1
            ? order.steps[1].prompt
            : (order.speechText || order.prompt);
    }

    function startBgmIfEnabled() {
        if (sound && sound.bgmEnabled && sound.bgmController && typeof sound.bgmController.start === 'function') {
            sound.bgmController.start();
        }
    }

    function stopBgmNow() {
        if (sound && sound.bgmController && typeof sound.bgmController.stop === 'function') {
            sound.bgmController.stop();
        }
    }

    function stopAllSpeech() {
        if (sound && typeof sound.stopSpeech === 'function') sound.stopSpeech();
    }

    function speakPrompt(text) {
        if (!text || !sound || !sound.voiceEnabled) return;
        stopAllSpeech();
        if (typeof sound.speak === 'function') sound.speak(text);
    }

    const shell = window.ArcadeShell.create({
        gameId: GAME_ID,
        modalMode: 'hidden',
        elements: {
            menuScreen: els.menuScreen,
            pauseModal: els.pauseModal,
            endModal: els.endModal,
            practiceBanner: els.practiceBanner
        },
        onGradeChange(grade) {
            syncGradeButtons(grade);
            updateMenuStats();
        },
        onPause() {
            stopAllSpeech();
            stopBgmNow();
            state.timerHandle = null;
        },
        onResume() {
            startBgmIfEnabled();
            if (state.pace === 'timed' && !state.isPracticeDrill) startShiftTimer();
            if (state.pendingTransition === 'step2') {
                state.pendingTransition = null;
                renderOrder(true);
            } else if (state.pendingTransition === 'nextOrder') {
                state.pendingTransition = null;
                advanceToNextOrder();
            }
        },
        onReturnToMenu() {
            stopAllSpeech();
            stopBgmNow();
            state.timerHandle = null;
            state.pendingTransition = null;
            state.inputLocked = false;
            state.waitingNext = false;
            state.numericBuffer = '';
            state.skillBreakdown = {};
            state.scheduleUpdates = [];
            state.fastTrackG5Tier = false;
            window.ArcadeShell.updateFastTrackHud(false, els.fastTrackHudBadge);
            updateMenuStats();
        }
    });

    if (sound.armAutoStart) {
        sound.armAutoStart(() => shell.getState() === 'PLAYING');
    }

    function syncAudioButtons() {
        if (els.voiceToggle) {
            els.voiceToggle.textContent = sound.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
            els.voiceToggle.classList.toggle('active', Boolean(sound.voiceEnabled));
        }
        if (els.bgmToggle) {
            els.bgmToggle.textContent = sound.bgmEnabled ? '🎵 Music: On' : '🎵 Music: Off';
            els.bgmToggle.classList.toggle('active', Boolean(sound.bgmEnabled));
        }
        if (els.soundToggle) {
            els.soundToggle.textContent = sound.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
            els.soundToggle.classList.toggle('active', Boolean(sound.soundEnabled));
        }
    }

    function syncGradeButtons(grade) {
        els.gradeButtons.forEach((btn) => {
            btn.classList.toggle('active', Number(btn.dataset.grade) === Number(grade));
        });
        if (els.hudGrade) els.hudGrade.textContent = `Grade ${grade}`;
    }

    function syncTopicButtons() {
        els.topicButtons.forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.topic === state.topic);
        });
    }

    function syncPaceButtons() {
        if (els.modeChillBtn) els.modeChillBtn.classList.toggle('active', state.pace === 'chill');
        if (els.modeTimedBtn) els.modeTimedBtn.classList.toggle('active', state.pace === 'timed');
    }

    function updateMenuStats() {
        if (window.ArcadeProfile && typeof window.ArcadeProfile.loadProfile === 'function') {
            const p = window.ArcadeProfile.loadProfile();
            const g = p && p.games && p.games[GAME_ID] ? p.games[GAME_ID] : {};
            const bestScore = g.bestScore || 0;
            const bestAcc = g.bestAcc || 0;
            if (els.bestBanner) els.bestBanner.textContent = `BEST: ${bestScore} PTS | ${bestAcc}% ACC`;
        }
        shell.updatePracticeBanner({ gameId: GAME_ID });
    }

    function updateHud() {
        const acc = state.attemptedOrders > 0
            ? Math.round((state.correctOrders / state.attemptedOrders) * 100)
            : 100;
        els.hudScore.textContent = `⚡ ${state.score} PTS`;
        els.hudAcc.textContent = `🎯 ${acc}%`;
        els.hudMode.textContent = state.isPracticeDrill
            ? '🎯 Practice Drill'
            : (state.pace === 'timed' ? '⏱️ Timed' : '🌿 Chill');
        if (state.pace === 'timed' && !state.isPracticeDrill) {
            els.hudTimer.classList.remove('hidden');
            els.hudTimer.textContent = `⏱ ${state.timeLeftSec}s`;
        } else {
            els.hudTimer.classList.add('hidden');
        }
    }

    function renderShiftMeter() {
        const total = state.orders.length || TOTAL_ORDERS;
        const done = state.outcomes.filter(Boolean).length;
        els.shiftMeterText.textContent = `${done} / ${total}`;
        els.shiftSegments.setAttribute('aria-valuemax', String(total));
        els.shiftSegments.setAttribute('aria-valuenow', String(done));
        els.shiftSegments.style.gridTemplateColumns = `repeat(${total}, 1fr)`;
        els.shiftSegments.innerHTML = '';
        for (let i = 0; i < total; i++) {
            const seg = document.createElement('div');
            seg.className = 'shift-seg';
            if (state.outcomes[i] === 'pass') seg.classList.add('pass');
            else if (state.outcomes[i] === 'miss') seg.classList.add('miss');
            else if (i === state.orderIndex) seg.classList.add('current');
            els.shiftSegments.appendChild(seg);
            if (FX && i === state.orderIndex && (state.outcomes[i] === 'pass' || state.outcomes[i] === 'miss')) {
                FX.react(seg, 'pop');
            }
        }
    }

    function renderVisual(order) {
        els.orderVisual.innerHTML = '';
        const v = order.visual;
        if (!v) return;

        let cap = null;
        if (v.caption) {
            cap = document.createElement('div');
            cap.className = 'visual-caption';
            cap.textContent = v.caption;
        }

        if (v.type === 'place_value_chart') {
            const chart = document.createElement('div');
            chart.className = 'pv-chart';
            v.columns.forEach((col) => {
                const box = document.createElement('button');
                box.type = 'button';
                box.className = 'pv-col' + (col.highlight ? ' highlight' : '');
                const lbl = document.createElement('div');
                lbl.className = 'pv-col-label';
                lbl.textContent = col.label;
                const dig = document.createElement('div');
                dig.className = 'pv-col-digit';
                dig.textContent = col.digit;
                box.appendChild(lbl);
                box.appendChild(dig);
                box.addEventListener('click', () => {
                    if (sound.playClick) sound.playClick();
                    chart.querySelectorAll('.pv-col').forEach((el) => el.classList.remove('highlight'));
                    box.classList.add('highlight');
                    if (cap) cap.textContent = `Inspecting ${col.label}: ${col.digit}`;
                });
                chart.appendChild(box);
            });
            els.orderVisual.appendChild(chart);
        } else if (v.type === 'decimal_grid') {
            const grid = document.createElement('div');
            grid.className = 'dec-grid';
            grid.setAttribute('aria-label', `${v.shaded} out of 100 shaded`);
            let countedTenths = 0;
            for (let i = 0; i < 100; i++) {
                const cell = document.createElement('div');
                cell.className = 'dec-cell' + (i < v.shaded ? ' shaded' : '');
                cell.addEventListener('click', () => {
                    const row = Math.floor(i / 10) + 1;
                    countedTenths = row;
                    if (cap) cap.textContent = `Row ${countedTenths} = ${countedTenths * 10} hundredths (${v.caption})`;
                });
                grid.appendChild(cell);
            }
            els.orderVisual.appendChild(grid);
        } else if (v.type === 'compare_cards') {
            const row = document.createElement('div');
            row.className = 'compare-row';
            const left = document.createElement('div');
            left.className = 'compare-card';
            left.textContent = v.left;
            const vs = document.createElement('div');
            vs.className = 'compare-vs';
            vs.textContent = '?';
            const right = document.createElement('div');
            right.className = 'compare-card';
            right.textContent = v.right;
            row.appendChild(left);
            row.appendChild(vs);
            row.appendChild(right);
            els.orderVisual.appendChild(row);
        } else if (v.type === 'bar_model') {
            const model = document.createElement('div');
            model.className = 'bar-model';

            const makeBarRow = (stepTagText, leftText, rightText, boxStateClass) => {
                const row = document.createElement('div');
                row.className = 'bar-row';
                const tag = document.createElement('span');
                tag.className = 'bar-step-tag';
                tag.textContent = stepTagText;
                const box = document.createElement('div');
                box.className = 'bar-box' + (boxStateClass ? ` ${boxStateClass}` : '');
                const leftSpan = document.createElement('span');
                leftSpan.textContent = leftText;
                const rightSpan = document.createElement('span');
                rightSpan.textContent = rightText;
                box.appendChild(leftSpan);
                box.appendChild(rightSpan);
                row.appendChild(tag);
                row.appendChild(box);
                return row;
            };

            model.appendChild(makeBarRow(
                'Step 1',
                v.step1Label,
                state.step1Solved ? v.step1Answer : '?',
                state.step1Solved ? 'solved' : 'active'
            ));
            model.appendChild(makeBarRow(
                'Step 2',
                `${state.step1Solved ? v.step1Answer : 'Step 1'} ${v.step2Op}`,
                `${v.finalLabel}: ?`,
                state.step1Solved ? 'active' : ''
            ));
            els.orderVisual.appendChild(model);
        }

        if (cap) els.orderVisual.appendChild(cap);
    }

    function updateNumericDisplay() {
        els.answerDisplay.textContent = state.numericBuffer || '_';
    }

    function appendNumericChar(ch) {
        if (shell.getState() !== 'PLAYING' || state.inputLocked || state.waitingNext) return;
        const order = currentOrder();
        if (ch === '.' && (state.numericBuffer.includes('.') || (order && order.grade === 3))) return;
        if (state.numericBuffer.length >= 10) return;
        state.numericBuffer += ch;
        updateNumericDisplay();
    }

    function backspaceNumeric() {
        if (shell.getState() !== 'PLAYING' || state.inputLocked || state.waitingNext) return;
        state.numericBuffer = state.numericBuffer.slice(0, -1);
        updateNumericDisplay();
    }

    function submitNumeric() {
        if (shell.getState() !== 'PLAYING' || state.inputLocked || state.waitingNext) return;
        if (state.numericBuffer) handleAnswerSubmit(state.numericBuffer, null);
    }

    function renderInputs() {
        const target = currentStepTarget();
        if (!target) return;
        const order = currentOrder();

        if (target.inputType === 'choice') {
            els.choicesGrid.classList.remove('hidden');
            els.numpadDock.classList.add('hidden');
            els.choicesGrid.innerHTML = '';
            target.choices.forEach((choice, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-btn';
                btn.dataset.choice = choice;
                const keySpan = document.createElement('span');
                keySpan.className = 'choice-key';
                keySpan.textContent = String(idx + 1);
                const valSpan = document.createElement('span');
                valSpan.textContent = choice;
                btn.appendChild(keySpan);
                btn.appendChild(valSpan);
                btn.addEventListener('click', () => handleAnswerSubmit(choice, btn));
                els.choicesGrid.appendChild(btn);
            });
        } else {
            els.choicesGrid.classList.add('hidden');
            els.numpadDock.classList.remove('hidden');
            if (els.decimalKeyBtn) {
                els.decimalKeyBtn.disabled = order.grade === 3;
                els.decimalKeyBtn.style.opacity = order.grade === 3 ? '0.35' : '1';
            }
            state.numericBuffer = '';
            updateNumericDisplay();
        }
    }

    function renderOrder(readAloud) {
        const order = currentOrder();
        if (!order) {
            finishShift(true);
            return;
        }
        state.inputLocked = false;
        state.waitingNext = false;
        state.pendingTransition = null;
        els.nextActionRow.classList.add('hidden');
        els.feedbackBar.textContent = '';
        els.feedbackBar.className = 'feedback-bar';
        els.hintBanner.classList.add('hidden');
        els.retryPill.classList.add('hidden');

        els.orderBadge.textContent = order.badge || 'STAR MARKET';
        els.orderCounter.textContent = `Order ${state.orderIndex + 1} of ${state.orders.length}`;
        els.orderPrompt.textContent = order.prompt;
        window.ArcadeShell.updateFastTrackHud(Boolean(order.isFastTrack), els.fastTrackHudBadge);

        if (order.mode === 'twostep') {
            els.stepPill.classList.remove('hidden');
            els.stepPill.textContent = `Step ${state.stepIndex + 1} of 2`;
            els.stepPrompt.classList.remove('hidden');
            els.stepPrompt.textContent = order.steps[state.stepIndex].prompt;
        } else {
            els.stepPill.classList.add('hidden');
            els.stepPrompt.classList.add('hidden');
        }

        renderVisual(order);
        renderInputs();
        renderShiftMeter();
        updateHud();

        if (readAloud) {
            speakPrompt(getOrderSpeechText(order));
        }
    }

    function completeOrder(passed) {
        const order = currentOrder();
        state.attemptedOrders++;
        if (!state.isPracticeDrill && order) {
            const skillId = TOPIC_TO_SKILL[order.topic] || 'math_place_value';
            if (!state.skillBreakdown[skillId]) state.skillBreakdown[skillId] = { correct: 0, total: 0 };
            state.skillBreakdown[skillId].total += 1;
            if (passed) state.skillBreakdown[skillId].correct += 1;
            if (order.key) {
                const g = Number(shell.grade) || 3;
                state.scheduleUpdates.push({
                    key: `star_market:g${g}:${order.key}`,
                    gameId: GAME_ID,
                    grade: g,
                    standard: order.standard || '',
                    skillId,
                    correct: Boolean(passed)
                });
            }
        }
        if (passed) {
            state.correctOrders++;
            state.streak++;
            const bonus = state.streak >= 3 ? 30 : 0;
            state.score += 100 + bonus;
            state.outcomes[state.orderIndex] = 'pass';
            if (window.ArcadeProfile && typeof window.ArcadeProfile.clearMissedItem === 'function') {
                window.ArcadeProfile.clearMissedItem(GAME_ID, order.key);
            }
            if (state.streak > 0 && state.streak % 3 === 0 && sound.playStreak) {
                sound.playStreak();
            } else if (sound.playSuccess) {
                sound.playSuccess();
            }
        } else {
            state.streak = 0;
            state.outcomes[state.orderIndex] = 'miss';
            state.missedThisRun.push({
                item: order.prompt.slice(0, 72),
                key: order.key,
                answer: String(order.answer),
                meta: order.meta
            });
            if (sound.playError) sound.playError();
            if (FX && els.marketStage) FX.react(els.marketStage, 'shake');
        }
        renderShiftMeter();
        updateHud();
    }

    function advanceToNextOrder() {
        stopAllSpeech();
        state.orderIndex++;
        state.stepIndex = 0;
        state.step1Solved = false;
        state.stepRetryUsed = false;
        state.orderMissed = false;
        state.waitingNext = false;
        state.inputLocked = false;
        state.pendingTransition = null;
        if (state.orderIndex >= state.orders.length) {
            finishShift(true);
        } else {
            renderOrder(true);
        }
    }

    function handleAnswerSubmit(rawValue, clickedBtn) {
        if (shell.getState() !== 'PLAYING' || state.inputLocked || state.waitingNext) return;
        const order = currentOrder();
        const target = currentStepTarget();
        const bank = getBank();
        if (!order || !target || !bank) return;

        const isCorrect = bank.checkAnswer(target, rawValue);

        if (isCorrect) {
            if (clickedBtn) clickedBtn.classList.add('correct');
            if (order.mode === 'twostep' && state.stepIndex === 0) {
                state.step1Solved = true;
                state.stepIndex = 1;
                state.stepRetryUsed = false;
                state.inputLocked = true;
                state.pendingTransition = 'step2';
                if (sound.playSuccess) sound.playSuccess();
                els.feedbackBar.textContent = `✅ Step 1 complete (${target.answer})! Now solve Step 2.`;
                els.feedbackBar.className = 'feedback-bar ok';
                renderVisual(order);
                if (FX) {
                    const barModel = els.orderVisual.querySelector('.bar-model');
                    if (barModel) {
                        FX.react(barModel, 'glow');
                        FX.burstAtElement(barModel, 'sparkle');
                    }
                }
                shell.setTimeout(() => {
                    if (shell.getState() !== 'PLAYING') return;
                    state.pendingTransition = null;
                    renderOrder(true);
                }, 850);
                return;
            }

            state.inputLocked = true;
            state.pendingTransition = 'nextOrder';
            completeOrder(!state.orderMissed);
            if (FX && !state.orderMissed) {
                const anchor = clickedBtn || els.submitNumBtn || els.orderVisual;
                const earned = state.streak >= 3 ? 130 : 100;
                FX.react(anchor, 'pop');
                FX.burstAtElement(anchor, 'sparkle');
                FX.floatAtElement(anchor, `+${earned}`);
                FX.flyToTarget(anchor, els.hudScore, { icon: '⭐', count: 2 });
                if (state.streak >= 3) {
                    FX.burstAtElement(els.hudScore, 'star');
                    FX.floatAtElement(els.hudScore, `🔥 ${state.streak}x!`);
                }
            }
            els.feedbackBar.textContent = `✅ ${order.explain}`;
            els.feedbackBar.className = 'feedback-bar ok';
            shell.setTimeout(() => {
                if (shell.getState() !== 'PLAYING') return;
                state.pendingTransition = null;
                advanceToNextOrder();
            }, 1150);
            return;
        }

        // Wrong answer handling
        if (clickedBtn) {
            clickedBtn.classList.add('wrong');
            clickedBtn.disabled = true;
        }
        if (sound.playError) sound.playError();
        if (FX && els.marketStage) FX.react(els.marketStage, 'shake');

        if (!state.stepRetryUsed && !order.isFastTrackG5) {
            state.stepRetryUsed = true;
            els.retryPill.classList.remove('hidden');
            els.hintBanner.textContent = `💡 Hint: ${target.hint}`;
            els.hintBanner.classList.remove('hidden');
            els.feedbackBar.textContent = 'Not quite! Check the hint and try one more time.';
            els.feedbackBar.className = 'feedback-bar err';
            state.numericBuffer = '';
            updateNumericDisplay();
            return;
        }

        // Second miss on this step -> reveal and proceed
        state.orderMissed = true;

        if (order.mode === 'twostep' && state.stepIndex === 0) {
            state.step1Solved = true;
            state.stepIndex = 1;
            state.stepRetryUsed = false;
            state.inputLocked = true;
            state.pendingTransition = 'step2';
            els.feedbackBar.textContent = `Step 1 answer: ${target.answer}. Let's use it to solve Step 2!`;
            els.feedbackBar.className = 'feedback-bar err';
            renderVisual(order);
            shell.setTimeout(() => {
                if (shell.getState() !== 'PLAYING') return;
                state.pendingTransition = null;
                renderOrder(true);
            }, 1500);
            return;
        }

        // Final step missed -> show full explanation + Next Order control (PLAT-8)
        state.waitingNext = true;
        completeOrder(false);
        els.feedbackBar.textContent = `Answer: ${order.answer}. ${order.explain}`;
        els.feedbackBar.className = 'feedback-bar err';
        els.nextActionRow.classList.remove('hidden');
    }

    function startShiftTimer() {
        if (state.timerHandle) {
            shell.clearTimer(state.timerHandle);
            state.timerHandle = null;
        }
        state.timerHandle = shell.setInterval(() => {
            if (shell.getState() !== 'PLAYING') return;
            state.timeLeftSec = Math.max(0, state.timeLeftSec - 1);
            updateHud();
            if (state.timeLeftSec <= 0) {
                finishShift(false);
            }
        }, 1000);
    }

    let grade6MarketSpec = null;

    function generateGrade6MarketOrder(spec, seed) {
        const gSpec = (spec && spec.generatorSpec) || {};
        const items = Array.isArray(gSpec.items) && gSpec.items.length > 0
            ? gSpec.items
            : [{ name: 'Solar Panels', icon: '☀️', unitPrices: [8, 10, 12] }];
        const discounts = Array.isArray(gSpec.discounts) && gSpec.discounts.length > 0 ? gSpec.discounts : [10, 20, 25];
        const idx = Math.abs(seed) % items.length;
        const item = items[idx];
        const price = item.unitPrices[Math.abs(seed >> 3) % item.unitPrices.length] || 10;
        const qty = 3 + (Math.abs(seed >> 5) % 5);
        const subtotal = price * qty;

        if (seed % 2 === 0) {
            const disc = discounts[Math.abs(seed >> 2) % discounts.length];
            const savings = Math.round((subtotal * disc) / 100);
            const finalTotal = subtotal - savings;
            const choices = Array.from(new Set([finalTotal, finalTotal + 2, Math.max(1, finalTotal - 2), subtotal])).slice(0, 4);
            while (choices.length < 4) choices.push(finalTotal + choices.length * 3);
            return {
                key: `g6_disc_${seed}`,
                grade: 6,
                topic: 'word_problem',
                skillId: 'math_word_problems',
                standard: (gSpec.standards && gSpec.standards.percent_discount) || 'CCSS.MATH.CONTENT.6.RP.A.3.C',
                customer: 'Captain Nova',
                icon: item.icon || '🛸',
                itemName: item.name,
                step1Prompt: `${qty} ${item.name} cost $${price} each, with a ${disc}% discount. What is the subtotal BEFORE discount?`,
                step1Answer: String(subtotal),
                step1Choices: [String(subtotal), String(subtotal + price), String(Math.max(1, subtotal - price)), String(price + qty)],
                step2Prompt: `Now apply the ${disc}% discount (-$${savings}). What is the final total?`,
                step2Answer: String(finalTotal),
                step2Choices: choices.map(String),
                hint: `Multiply ${qty} × $${price} = $${subtotal}, then subtract ${disc}% ($${savings}).`,
                isFastTrack: true
            };
        }

        const unitRate = price;
        const packTotal = unitRate * qty;
        const wantQty = qty + 2;
        const wantTotal = unitRate * wantQty;
        return {
            key: `g6_rate_${seed}`,
            grade: 6,
            topic: 'place_value',
            skillId: 'math_place_value',
            standard: (gSpec.standards && gSpec.standards.unit_rate) || 'CCSS.MATH.CONTENT.6.RP.A.2',
            customer: 'Trader Vega',
            icon: item.icon || '🔋',
            itemName: item.name,
            step1Prompt: `A pack of ${qty} ${item.name} costs $${packTotal}. What is the unit rate ($ per item)?`,
            step1Answer: String(unitRate),
            step1Choices: [String(unitRate), String(unitRate + 1), String(Math.max(1, unitRate - 1)), String(qty)],
            step2Prompt: `At $${unitRate} each, how much do ${wantQty} ${item.name} cost?`,
            step2Answer: String(wantTotal),
            step2Choices: [String(wantTotal), String(wantTotal + unitRate), String(Math.max(1, wantTotal - unitRate)), String(packTotal)],
            hint: `Divide $${packTotal} ÷ ${qty} = $${unitRate} per item, then multiply by ${wantQty}.`,
            isFastTrack: true
        };
    }

    function startShift(options) {
        const opts = options && typeof options === 'object' ? options : {};
        const grade = shell.grade;
        const wantG6 = window.ArcadeShell.shouldLoadGrade6Bank({
            grade,
            skillIds: STAR_MARKET_SKILL_IDS,
            practiceMode: Boolean(opts.practiceOrders)
        });
        if (wantG6 && !grade6MarketSpec) {
            shell.loadGrade6Bank('grade6_star_market', {
                isValid: (bankData) => Boolean(bankData && bankData.generatorSpec),
                onReady: (bankData) => { grade6MarketSpec = bankData; },
                onFallback: () => { if (grade === 6) shell.setGrade(5); },
                onDone: () => startShiftNow(opts)
            });
            return;
        }
        if (grade === 6 && !grade6MarketSpec) {
            shell.setGrade(5);
        }
        startShiftNow(opts);
    }

    function startShiftNow(opts) {
        const bank = getBank();
        if (!bank) return;

        shell.clearAllTimers();
        sound.init();
        if (sound.playGameStart) sound.playGameStart();

        const grade = shell.grade;
        state.isPracticeDrill = Boolean(opts.practiceOrders);
        state.orderIndex = 0;
        state.stepIndex = 0;
        state.step1Solved = false;
        state.stepRetryUsed = false;
        state.orderMissed = false;
        state.waitingNext = false;
        state.inputLocked = false;
        state.pendingTransition = null;
        state.timerHandle = null;
        state.numericBuffer = '';
        state.score = 0;
        state.streak = 0;
        state.correctOrders = 0;
        state.attemptedOrders = 0;
        state.missedThisRun = [];
        state.skillBreakdown = {};
        state.scheduleUpdates = [];
        const activeSkillIds = state.topic === 'mixed'
            ? STAR_MARKET_SKILL_IDS
            : [TOPIC_TO_SKILL[state.topic] || 'math_place_value'];
        state.fastTrackG5Tier = !state.isPracticeDrill && grade === 5 &&
            activeSkillIds.every(id => window.ArcadeShell.isSkillFastTracked(id, '5'));
        state.timeLeftSec = state.fastTrackG5Tier ? 120 : TIMED_SECONDS;

        if (opts.practiceOrders && opts.practiceOrders.length > 0) {
            state.orders = opts.practiceOrders;
        } else {
            const isSmartReview = window.ArcadeProfile && typeof window.ArcadeProfile.getPracticeParam === 'function'
                && window.ArcadeProfile.getPracticeParam();
            const missedEntries = isSmartReview && window.ArcadeProfile.getMissedItems
                ? window.ArcadeProfile.getMissedItems(GAME_ID)
                : [];
            const orders = [];
            const seenKeys = new Set();
            const baseSeed = (Date.now() ^ (grade * 131)) >>> 0;

            for (const entry of missedEntries) {
                if (orders.length >= TOTAL_ORDERS) break;
                if (!entry || !entry.meta) continue;
                const rebuilt = bank.reconstruct(entry.meta);
                if (!rebuilt || rebuilt.grade !== grade) continue;
                if (state.topic !== 'mixed' && rebuilt.topic !== state.topic) continue;
                if (seenKeys.has(rebuilt.key)) continue;
                rebuilt.isMissedReview = true;
                orders.push(rebuilt);
                seenKeys.add(rebuilt.key);
            }

            let offset = 0;
            while (orders.length < TOTAL_ORDERS) {
                const idx = orders.length;
                let slotTopic = state.topic;
                if (slotTopic === 'mixed') {
                    if (window.ArcadeProfile && typeof window.ArcadeProfile.pickWeightedSkill === 'function') {
                        const pickedSkill = window.ArcadeProfile.pickWeightedSkill(STAR_MARKET_SKILL_IDS);
                        slotTopic = SKILL_TO_TOPIC[pickedSkill] || (idx % 2 === 0 ? 'place_value' : 'word_problem');
                    } else {
                        slotTopic = idx % 2 === 0 ? 'place_value' : 'word_problem';
                    }
                }
                const skillId = TOPIC_TO_SKILL[slotTopic] || 'math_place_value';
                const ftSkill = window.ArcadeShell.isSkillFastTracked(skillId, String(grade));
                const itemSeed = ((baseSeed + idx * 997 + offset * 313) >>> 0) || 1;
                offset++;

                let order = null;
                let boosted = false;
                if (grade === 6 && grade6MarketSpec) {
                    order = generateGrade6MarketOrder(grade6MarketSpec, itemSeed);
                    boosted = true;
                } else if (grade === 5 && ftSkill) {
                    if (window.ArcadeShell.hasGrade6Entitlement() && grade6MarketSpec && Math.random() < 0.5) {
                        order = generateGrade6MarketOrder(grade6MarketSpec, itemSeed);
                    } else {
                        const tpl = slotTopic === 'word_problem' ? 'wp_g5_decimal_twostep' : 'pv_g5_decimal_ops';
                        order = bank.reconstruct({ templateId: tpl, seed: itemSeed });
                    }
                    boosted = true;
                } else if ((grade === 3 || grade === 4) && ftSkill && Math.random() < 0.5) {
                    const nextGrade = grade + 1;
                    order = bank.generateOrder(nextGrade, slotTopic, itemSeed);
                    if (order) order.grade = nextGrade;
                    boosted = true;
                } else {
                    order = bank.generateOrder(grade, slotTopic, itemSeed);
                }

                if (!order || seenKeys.has(order.key)) continue;
                if (boosted) order.isFastTrack = true;
                if (grade === 5 && ftSkill) order.isFastTrackG5 = true;
                orders.push(order);
                seenKeys.add(order.key);
            }
            state.orders = orders;
        }
        state.outcomes = new Array(state.orders.length).fill(null);

        shell.start();
        startBgmIfEnabled();
        if (state.pace === 'timed' && !state.isPracticeDrill) {
            startShiftTimer();
        }
        renderOrder(true);
    }

    function finishShift(completed) {
        shell.clearAllTimers();
        state.timerHandle = null;
        state.pendingTransition = null;
        stopAllSpeech();
        stopBgmNow();

        const total = state.orders.length || TOTAL_ORDERS;
        const acc = state.attemptedOrders > 0
            ? Math.round((state.correctOrders / state.attemptedOrders) * 100)
            : 0;

        let starsEarned = 0;
        let sessionRes = null;
        if (!state.isPracticeDrill && window.ArcadeProfile && typeof window.ArcadeProfile.recordSession === 'function') {
            const hasBreakdown = Object.keys(state.skillBreakdown).length > 0;
            const result = window.ArcadeProfile.recordSession({
                gameId: GAME_ID,
                grade: String(shell.grade),
                score: state.score,
                accuracy: acc,
                completed: Boolean(completed),
                attempts: state.attemptedOrders,
                badgeId: completed && state.attemptedOrders > 0 ? 'market_captain' : null,
                missedItems: state.missedThisRun,
                masteryThresholds: { bronze: 60, silver: 75, gold: 90 },
                skillBreakdown: hasBreakdown ? state.skillBreakdown : null,
                scheduleUpdates: state.scheduleUpdates.length > 0 ? state.scheduleUpdates : null
            });
            starsEarned = result && typeof result.starsEarned === 'number' ? result.starsEarned : 0;
            sessionRes = result;
        }
        state.skillBreakdown = {};
        state.scheduleUpdates = [];
        state.fastTrackG5Tier = false;
        window.ArcadeShell.updateFastTrackHud(false, els.fastTrackHudBadge);

        if (state.isPracticeDrill) {
            els.endMedal.textContent = '🎯';
            els.endTitle.textContent = 'PRACTICE DRILL COMPLETE!';
            els.endSubtitle.textContent = 'Uncredited review complete — great job sharpening those missed orders!';
            if (sound.playVictory) sound.playVictory();
            if (FX) FX.burstAtElement(els.endMedal || els.hudScore, 'confetti');
        } else if (!completed) {
            els.endMedal.textContent = '⏱️';
            els.endTitle.textContent = "SHIFT TIME'S UP!";
            els.endSubtitle.textContent = 'The trading bay closed before all 10 orders finished. Try again or switch to Chill Mode!';
            if (sound.playDefeat) sound.playDefeat();
        } else {
            els.endMedal.textContent = acc >= 90 ? '🥇' : (acc >= 75 ? '🥈' : '🥉');
            els.endTitle.textContent = 'SHIFT COMPLETE!';
            els.endSubtitle.textContent = acc >= 90
                ? 'Outstanding Star Market Captain! Cargo ledger balanced!'
                : 'Solid shift! Review any missed orders below to level up.';
            if (sound.playVictory) sound.playVictory();
            if (FX) FX.burstAtElement(els.endMedal || els.hudScore, 'confetti');
        }

        els.endCleared.textContent = `${state.correctOrders}/${total}`;
        els.endScore.textContent = String(state.score);
        els.endAcc.textContent = `${acc}%`;
        els.endStars.textContent = starsEarned > 0 ? '⭐'.repeat(starsEarned) : '—';

        if (state.missedThisRun.length > 0) {
            els.endMissedWrap.classList.remove('hidden');
            els.endMissedList.innerHTML = '';
            state.missedThisRun.forEach((m) => {
                const row = document.createElement('div');
                row.textContent = `• ${m.item} → Answer: ${m.answer}`;
                els.endMissedList.appendChild(row);
            });
            els.practiceDrillBtn.classList.remove('hidden');
        } else {
            els.endMissedWrap.classList.add('hidden');
            els.practiceDrillBtn.classList.add('hidden');
        }

        shell.end();
        shell.renderFarmRewardBar(state.isPracticeDrill ? { isPracticeDrill: true } : (sessionRes || {}));
    }

    // Event wiring
    const gradeRow = document.querySelector('.grade-btn-row');
    if (window.ArcadeShell.mountGrade6Option(gradeRow, { value: '6', label: 'Grade 6+', className: 'arcade-tab grade-btn' })) {
        els.gradeButtons = Array.from(document.querySelectorAll('.grade-btn'));
    }
    els.gradeButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (sound.playClick) sound.playClick();
            shell.setGrade(Number(btn.dataset.grade));
        });
    });

    els.topicButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            if (sound.playClick) sound.playClick();
            state.topic = btn.dataset.topic;
            syncTopicButtons();
        });
    });

    if (els.modeChillBtn) {
        els.modeChillBtn.addEventListener('click', () => {
            if (sound.playClick) sound.playClick();
            state.pace = 'chill';
            syncPaceButtons();
        });
    }
    if (els.modeTimedBtn) {
        els.modeTimedBtn.addEventListener('click', () => {
            if (sound.playClick) sound.playClick();
            state.pace = 'timed';
            syncPaceButtons();
        });
    }

    els.startBtn.addEventListener('click', () => startShift());
    els.pauseBtn.addEventListener('click', () => shell.togglePause());
    els.resumeBtn.addEventListener('click', () => shell.resume());
    els.restartBtn.addEventListener('click', () => startShift());
    els.pauseMenuBtn.addEventListener('click', () => shell.returnToMenu());
    els.endMenuBtn.addEventListener('click', () => shell.returnToMenu());
    els.endPlayAgainBtn.addEventListener('click', () => startShift());
    els.nextOrderBtn.addEventListener('click', () => advanceToNextOrder());

    els.practiceDrillBtn.addEventListener('click', () => {
        const bank = getBank();
        if (!bank) return;
        const rebuilt = state.missedThisRun
            .map((m) => bank.reconstruct(m.meta))
            .filter(Boolean);
        if (rebuilt.length > 0) {
            startShift({ practiceOrders: rebuilt });
        }
    });

    const replaySpeech = () => speakPrompt(getOrderSpeechText(currentOrder()));
    els.speakBtn.addEventListener('click', replaySpeech);
    els.orderPrompt.addEventListener('click', replaySpeech);

    els.numpadKeys.forEach((btn) => {
        btn.addEventListener('click', () => appendNumericChar(btn.dataset.key));
    });
    els.backspaceBtn.addEventListener('click', backspaceNumeric);
    els.clearNumBtn.addEventListener('click', () => {
        if (shell.getState() !== 'PLAYING' || state.inputLocked || state.waitingNext) return;
        state.numericBuffer = '';
        updateNumericDisplay();
    });
    els.submitNumBtn.addEventListener('click', submitNumeric);

    els.voiceToggle.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        if (!sound.voiceEnabled) stopAllSpeech();
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
        syncAudioButtons();
    });

    els.bgmToggle.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        if (sound.bgmEnabled && shell.getState() === 'PLAYING') startBgmIfEnabled();
        else stopBgmNow();
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
        syncAudioButtons();
    });

    els.soundToggle.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
        syncAudioButtons();
    });

    document.addEventListener('keydown', (e) => {
        if (shell.getState() !== 'PLAYING') return;
        if (state.waitingNext) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                advanceToNextOrder();
            }
            return;
        }
        const target = currentStepTarget();
        if (!target || state.inputLocked) return;

        if (target.inputType === 'choice') {
            if (e.key >= '1' && e.key <= '4') {
                const idx = Number(e.key) - 1;
                const btns = els.choicesGrid.querySelectorAll('.choice-btn');
                if (btns[idx] && !btns[idx].disabled) {
                    e.preventDefault();
                    btns[idx].click();
                }
            }
            return;
        }

        if (/^[0-9]$/.test(e.key) || e.key === '.') {
            e.preventDefault();
            appendNumericChar(e.key);
        } else if (e.key === 'Backspace') {
            e.preventDefault();
            backspaceNumeric();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            submitNumeric();
        }
    });

    // Initial boot
    syncAudioButtons();
    syncGradeButtons(shell.grade);
    syncTopicButtons();
    syncPaceButtons();
    updateMenuStats();
})();
