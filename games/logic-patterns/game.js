(function () {
    'use strict';

    const TOTAL_STATIONS = 10;
    const TIMED_SECONDS = 25;
    const TIMED_SECONDS_FT5 = 18;

    const STATION_LABELS = {
        conveyor: '🔧 SEQUENCE CONVEYOR',
        machine: '🤖 FUNCTION MACHINE',
        matrix: '🔷 SHAPE MATRIX'
    };

    const COLOR_HEX = {
        cyan: '#22d3ee',
        amber: '#fbbf24',
        magenta: '#f472b6',
        emerald: '#4ade80'
    };

    const POLYGON_POINTS = {
        triangle: '20,5 35,33 5,33',
        diamond: '20,4 35,20 20,36 5,20',
        star: '20,4 24.5,14.5 36,15.5 27,23 29.8,34.5 20,28.2 10.2,34.5 13,23 4,15.5 15.5,14.5',
        hex: '20,4 34,12 34,28 20,36 6,28 6,12'
    };

    const TRACKS = {
        factory: {
            src: '../../assets/audio/bgm-logic.mp3',
            volume: 0.26,
            bpm: 124,
            lead: ['C5', 'E5', 'G5', 'E5', 'A4', 'C5', 'E5', '-', 'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', '-'],
            bass: ['C3', 'C3', 'A2', 'A2', 'F2', 'F2', 'G2', 'G2']
        }
    };

    const sound = window.ArcadeAudio
        ? new window.ArcadeAudio.BaseSoundManager(TRACKS, 'factory')
        : {
            init() {}, playClick() {}, playError() {}, playSuccess() {}, playVictory() {}, playDefeat() {},
            playStreak() {}, playFanfare() {}, playGameStart() {}, speak() {}, stopSpeech() {},
            saveAudioPrefs() {}, armAutoStart() {},
            soundEnabled: true, bgmEnabled: true, voiceEnabled: true
        };
    if (sound.armAutoStart) sound.armAutoStart(() => shell ? shell.state !== 'PAUSED' : true);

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
        hubBtn: document.getElementById('hub-btn'),
        gradeButtons: Array.from(document.querySelectorAll('.grade-btn')),
        modeChillBtn: document.getElementById('mode-chill-btn'),
        modeTimedBtn: document.getElementById('mode-timed-btn'),
        hudGrade: document.getElementById('hud-grade'),
        hudMode: document.getElementById('hud-mode'),
        hudTimer: document.getElementById('hud-timer'),
        hudScore: document.getElementById('hud-score'),
        hudAcc: document.getElementById('hud-acc'),
        powerSegments: document.getElementById('power-segments'),
        powerMeterText: document.getElementById('power-meter-text'),
        stationBadge: document.getElementById('station-badge'),
        stationCounter: document.getElementById('station-counter'),
        retryPill: document.getElementById('retry-pill'),
        stationPrompt: document.getElementById('station-prompt'),
        speakBtn: document.getElementById('speak-btn'),
        stationVisual: document.getElementById('station-visual'),
        hintBanner: document.getElementById('hint-banner'),
        choicesGrid: document.getElementById('choices-grid'),
        feedbackBar: document.getElementById('feedback-bar'),
        practiceBanner: document.getElementById('practice-missed-banner'),
        bestBanner: document.getElementById('best-banner'),
        endMedal: document.getElementById('end-medal'),
        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        endPower: document.getElementById('end-power'),
        endScore: document.getElementById('end-score'),
        endAcc: document.getElementById('end-acc'),
        endStars: document.getElementById('end-stars'),
        endMissedWrap: document.getElementById('end-missed-wrap'),
        endMissedList: document.getElementById('end-missed-list'),
        voiceToggle: document.getElementById('voice-toggle'),
        bgmToggle: document.getElementById('bgm-toggle'),
        soundToggle: document.getElementById('sound-toggle'),
        factoryStage: document.querySelector('.factory-stage')
    };

    const FX = window.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle');
        if (els.factoryStage) FX.ambientLayer(els.factoryStage, 'stars');
    }

    const LOGIC_TIER_STANDARDS = { 3: '3.OA.9', 4: '4.OA.5', 5: '5.OA.3' };

    function getLogicStandard(station, grade) {
        if (station && typeof station.standard === 'string' && station.standard.trim()) {
            return station.standard.trim();
        }
        return LOGIC_TIER_STANDARDS[Number(grade)] || '3.OA.9';
    }

    function recordLogicStandard(station, isCorrect) {
        const gNum = Number(shell.grade) || 3;
        const std = getLogicStandard(station, gNum);
        if (!state.standardBreakdown[std]) state.standardBreakdown[std] = { correct: 0, total: 0 };
        state.standardBreakdown[std].total += 1;
        if (isCorrect) state.standardBreakdown[std].correct += 1;
        state.scheduleUpdates.push({
            key: `logic_patterns:g${gNum}:${std}`,
            gameId: 'logic_patterns',
            grade: gNum,
            standard: std,
            skillId: 'math_logic_patterns',
            correct: Boolean(isCorrect)
        });
    }

    const state = {
        mode: 'chill',
        stations: [],
        stationIndex: 0,
        outcomes: [],
        powerCount: 0,
        score: 0,
        correct: 0,
        attempts: 0,
        wrongThisStation: 0,
        locked: false,
        timeLeft: TIMED_SECONDS,
        timerHandle: null,
        missed: [],
        skillBreakdown: {},
        standardBreakdown: {},
        scheduleUpdates: [],
        fastTrackG5Tier: false,
        practiceMissedMode: Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam())
    };

    function createShapeSvg(tile, size = 28) {
        const fill = COLOR_HEX[tile.color] || '#22d3ee';
        const rot = tile.rotation || 0;
        const svgNS = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', String(size));
        svg.setAttribute('height', String(size));
        svg.setAttribute('viewBox', '0 0 40 40');

        const g = document.createElementNS(svgNS, 'g');
        if (rot) g.setAttribute('transform', `rotate(${rot} 20 20)`);

        let shapeEl;
        if (tile.shape === 'circle') {
            shapeEl = document.createElementNS(svgNS, 'circle');
            shapeEl.setAttribute('cx', '20');
            shapeEl.setAttribute('cy', '20');
            shapeEl.setAttribute('r', '14');
        } else if (tile.shape === 'square') {
            shapeEl = document.createElementNS(svgNS, 'rect');
            shapeEl.setAttribute('x', '7');
            shapeEl.setAttribute('y', '7');
            shapeEl.setAttribute('width', '26');
            shapeEl.setAttribute('height', '26');
            shapeEl.setAttribute('rx', '4');
        } else {
            shapeEl = document.createElementNS(svgNS, 'polygon');
            shapeEl.setAttribute('points', POLYGON_POINTS[tile.shape] || POLYGON_POINTS.hex);
        }
        shapeEl.setAttribute('fill', fill);
        shapeEl.setAttribute('stroke', '#ffffff');
        shapeEl.setAttribute('stroke-width', '2');
        g.appendChild(shapeEl);
        svg.appendChild(g);
        return svg;
    }

    function renderTileContent(container, tile, size = 24) {
        const row = document.createElement('div');
        row.className = 'tile-svg-row';
        const count = tile.count || 1;
        const iconSize = count > 2 ? Math.max(16, size - 6) : count === 2 ? Math.max(18, size - 4) : size;
        for (let i = 0; i < count; i++) {
            row.appendChild(createShapeSvg(tile, iconSize));
        }
        container.appendChild(row);
        if (tile.rotation) {
            const rotTag = document.createElement('span');
            rotTag.className = 'tile-rot-tag';
            rotTag.textContent = `${tile.rotation}°`;
            container.appendChild(rotTag);
        }
    }

    function updateMenuBanners() {
        if (window.ArcadeProfile) {
            const prof = window.ArcadeProfile.loadProfile();
            const stats = prof.games.logic_patterns || { bestScore: 0, bestAcc: 0 };
            els.bestBanner.textContent = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
            shell.updatePracticeBanner({
                active: state.practiceMissedMode,
                hideWhenEmpty: true,
                formatText: (n) => `🎯 Smart Review Mode (${n} missed pattern${n === 1 ? '' : 's'} queued)`
            });
        }
    }

    function renderPowerMeter() {
        els.powerSegments.innerHTML = '';
        els.powerSegments.setAttribute('aria-valuenow', String(state.powerCount));
        els.powerMeterText.textContent = `${state.powerCount} / ${TOTAL_STATIONS}`;
        for (let i = 0; i < TOTAL_STATIONS; i++) {
            const seg = document.createElement('div');
            seg.className = 'power-seg';
            if (state.outcomes[i] === 'ok') seg.classList.add('lit');
            else if (state.outcomes[i] === 'miss') seg.classList.add('missed');
            else if (i === state.stationIndex && shell.getState() === 'PLAYING') seg.classList.add('current');
            els.powerSegments.appendChild(seg);
        }
    }

    function updateHUD() {
        els.hudGrade.textContent = `Grade ${shell.grade}`;
        els.hudMode.textContent = state.mode === 'timed' ? '⚡ Timed' : '🌿 Chill';
        els.hudTimer.classList.toggle('hidden', state.mode !== 'timed');
        els.hudTimer.textContent = `⏱ ${state.timeLeft}s`;
        els.hudScore.textContent = `⚡ ${state.score} PTS`;
        const acc = state.attempts === 0 ? 100 : Math.round((state.correct / state.attempts) * 100);
        els.hudAcc.textContent = `🎯 ${acc}%`;
        renderPowerMeter();
    }

    function clearStationTimer() {
        if (state.timerHandle) {
            shell.clearTimer(state.timerHandle);
            state.timerHandle = null;
        }
    }

    function armStationTimer() {
        clearStationTimer();
        if (state.mode !== 'timed' || shell.getState() !== 'PLAYING' || state.locked) return;
        state.timerHandle = shell.setInterval(() => {
            if (shell.getState() !== 'PLAYING' || state.locked) return;
            state.timeLeft--;
            els.hudTimer.textContent = `⏱ ${Math.max(0, state.timeLeft)}s`;
            if (state.timeLeft <= 0) {
                handleTimeout();
            }
        }, 1000);
    }

    function renderVisual(station, showHint) {
        els.stationVisual.innerHTML = '';

        if (station.station === 'conveyor') {
            const wrap = document.createElement('div');
            wrap.className = 'conveyor-wrap';

            const arcRow = document.createElement('div');
            arcRow.className = 'delta-arc-row';
            if (showHint && Array.isArray(station.deltas)) {
                station.deltas.forEach(d => {
                    const chip = document.createElement('span');
                    chip.className = 'delta-arc';
                    chip.textContent = `⤴ ${d}`;
                    arcRow.appendChild(chip);
                });
            }
            wrap.appendChild(arcRow);

            const belt = document.createElement('div');
            belt.className = 'conveyor-belt';
            (station.sequence || []).forEach((val, idx) => {
                if (idx > 0) {
                    const arrow = document.createElement('span');
                    arrow.className = 'belt-arrow';
                    arrow.textContent = '→';
                    belt.appendChild(arrow);
                }
                const crate = document.createElement('div');
                crate.className = `crate-slot${idx === station.missingIndex ? ' missing' : ''}`;
                crate.textContent = val;
                belt.appendChild(crate);
            });
            wrap.appendChild(belt);
            els.stationVisual.appendChild(wrap);
            return;
        }

        if (station.station === 'machine') {
            const wrap = document.createElement('div');
            wrap.className = 'machine-wrap';
            const table = document.createElement('div');
            table.className = 'machine-table';

            (station.pairs || []).forEach(pair => {
                const pipe = document.createElement('div');
                pipe.className = 'io-pipe';
                const inEl = document.createElement('span');
                inEl.className = 'io-box io-in';
                inEl.textContent = `IN ${pair.in}`;
                const core = document.createElement('span');
                core.className = 'io-core';
                if (showHint && station.mode === 'predict_out') {
                    core.textContent = `[ ${station.rule} ]`;
                } else if (showHint && station.mode === 'find_rule') {
                    const diff = Number(pair.out) - Number(pair.in);
                    const diffLabel = Number.isFinite(diff) ? (diff >= 0 ? `Δ +${diff}` : `Δ ${diff}`) : 'Δ ?';
                    core.textContent = `[ ${diffLabel} ]`;
                } else {
                    core.textContent = '[ ? ]';
                }
                const outEl = document.createElement('span');
                outEl.className = 'io-box io-out';
                outEl.textContent = `OUT ${pair.out}`;
                pipe.append(inEl, core, outEl);
                table.appendChild(pipe);
            });

            if (station.mode === 'predict_out' && station.targetIn !== null && station.targetIn !== undefined) {
                const targetPipe = document.createElement('div');
                targetPipe.className = 'io-pipe target-pipe';
                const inEl = document.createElement('span');
                inEl.className = 'io-box io-in';
                inEl.textContent = `IN ${station.targetIn}`;
                const core = document.createElement('span');
                core.className = 'io-core';
                core.textContent = showHint ? `[ ${station.rule} ]` : '[ ? ]';
                const outEl = document.createElement('span');
                outEl.className = 'io-box io-out missing';
                outEl.textContent = 'OUT ?';
                targetPipe.append(inEl, core, outEl);
                table.appendChild(targetPipe);
            }

            wrap.appendChild(table);
            els.stationVisual.appendChild(wrap);
            return;
        }

        // Shape Matrix
        const size = station.gridSize || 3;
        const gridEl = document.createElement('div');
        gridEl.className = `matrix-grid size-${size}`;
        const missR = Math.floor(station.missingIndex / size);
        const missC = station.missingIndex % size;

        (station.grid || []).forEach((cell, idx) => {
            const cellEl = document.createElement('div');
            const r = Math.floor(idx / size);
            const c = idx % size;
            cellEl.className = `matrix-cell${cell === null ? ' missing' : ''}`;
            if (showHint && cell !== null && (r === missR || c === missC)) {
                cellEl.classList.add('hint-highlight');
            }
            if (cell === null) {
                cellEl.textContent = '?';
            } else {
                renderTileContent(cellEl, cell, size === 2 ? 32 : 26);
            }
            gridEl.appendChild(cellEl);
        });
        els.stationVisual.appendChild(gridEl);
    }

    function renderStation() {
        const station = state.stations[state.stationIndex];
        if (!station) {
            finishRun();
            return;
        }

        state.wrongThisStation = 0;
        state.locked = false;
        state.timeLeft = state.fastTrackG5Tier ? TIMED_SECONDS_FT5 : TIMED_SECONDS;
        window.ArcadeShell.updateFastTrackHud(Boolean(station.isFastTrack || state.fastTrackG5Tier));

        els.stationBadge.textContent = (station.isMissedReplay ? '🎯 SMART REVIEW · ' : '') + (STATION_LABELS[station.station] || 'STATION');
        els.stationCounter.textContent = `Station ${state.stationIndex + 1} of ${TOTAL_STATIONS}`;
        els.retryPill.classList.add('hidden');
        els.hintBanner.classList.add('hidden');
        els.hintBanner.textContent = '';
        els.feedbackBar.className = 'feedback-bar';
        els.feedbackBar.textContent = '';
        els.stationPrompt.textContent = station.prompt;

        renderVisual(station, false);

        els.choicesGrid.innerHTML = '';
        const tileByLabel = new Map();
        if (Array.isArray(station.tileChoices)) {
            station.tileChoices.forEach(t => tileByLabel.set(t.label, t));
        }

        station.choices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.dataset.choice = choice;

            const keySpan = document.createElement('span');
            keySpan.className = 'choice-key';
            keySpan.textContent = String(idx + 1);
            btn.appendChild(keySpan);

            const tileObj = tileByLabel.get(choice);
            if (tileObj) {
                const preview = document.createElement('span');
                preview.className = 'choice-tile-preview';
                renderTileContent(preview, tileObj, 22);
                btn.appendChild(preview);
            }

            const labelSpan = document.createElement('span');
            labelSpan.textContent = choice;
            btn.appendChild(labelSpan);

            btn.addEventListener('click', () => handleChoice(choice, btn));
            els.choicesGrid.appendChild(btn);
        });

        updateHUD();
        armStationTimer();

        if (sound.voiceEnabled && sound.speak) {
            sound.speak(station.prompt);
        }
    }

    function disableAllChoices() {
        els.choicesGrid.querySelectorAll('.choice-btn').forEach(b => { b.disabled = true; });
    }

    function recordMissedStation(station) {
        if (!state.missed.some(m => m.key === station.key)) {
            const serialized = window.ArcadeDB && window.ArcadeDB.logic && window.ArcadeDB.logic.serializeMissedItem
                ? window.ArcadeDB.logic.serializeMissedItem(station)
                : { item: `${station.prompt} — ${station.answer}`, key: station.key, prompt: station.prompt, rule: station.rule, answer: station.answer };
            state.missed.push(serialized);
        }
    }

    function scheduleNextStation(delayMs) {
        shell.setTimeout(() => {
            if (shell.getState() !== 'PLAYING') return;
            state.stationIndex++;
            if (state.stationIndex >= TOTAL_STATIONS) {
                finishRun();
            } else {
                renderStation();
            }
        }, delayMs);
    }

    function handleTimeout() {
        const station = state.stations[state.stationIndex];
        if (!station || state.locked) return;
        state.locked = true;
        clearStationTimer();
        state.attempts++;
        recordLogicStandard(station, false);
        if (!state.practiceMissedMode) {
            if (!state.skillBreakdown.math_logic_patterns) state.skillBreakdown.math_logic_patterns = { correct: 0, total: 0 };
            state.skillBreakdown.math_logic_patterns.total += 1;
        }
        state.outcomes[state.stationIndex] = 'miss';
        recordMissedStation(station);
        disableAllChoices();
        sound.playError();
        els.feedbackBar.className = 'feedback-bar err';
        els.feedbackBar.textContent = `⏱ Time up! Rule: ${station.rule} — Answer: ${station.answer}`;
        updateHUD();
        scheduleNextStation(1400);
    }

    function handleChoice(choice, btnEl) {
        if (shell.getState() !== 'PLAYING' || state.locked) return;
        const station = state.stations[state.stationIndex];
        if (!station) return;

        state.attempts++;
        recordLogicStandard(station, choice === station.answer);
        if (!state.practiceMissedMode) {
            if (!state.skillBreakdown.math_logic_patterns) state.skillBreakdown.math_logic_patterns = { correct: 0, total: 0 };
            state.skillBreakdown.math_logic_patterns.total += 1;
            if (choice === station.answer) state.skillBreakdown.math_logic_patterns.correct += 1;
        }

        if (choice === station.answer) {
            state.locked = true;
            clearStationTimer();
            state.correct++;
            state.powerCount++;
            state.outcomes[state.stationIndex] = 'ok';
            const basePts = state.wrongThisStation === 0 ? 120 : 70;
            const timedBonus = state.mode === 'timed' ? 30 : 0;
            state.score += basePts + timedBonus;

            if (window.ArcadeProfile && window.ArcadeProfile.clearMissedItem) {
                window.ArcadeProfile.clearMissedItem('logic_patterns', station.key);
            }

            btnEl.classList.add('correct');
            disableAllChoices();
            sound.playSuccess();
            if (FX) {
                const earned = basePts + timedBonus;
                FX.react(btnEl, 'pop');
                if (els.stationVisual) {
                    FX.react(els.stationVisual, 'glow');
                    FX.burstAtElement(els.stationVisual, 'sparkle', { colors: ['#22d3ee', '#fbbf24', '#ffffff'] });
                }
                FX.floatAtElement(btnEl, `+${earned}`);
                FX.flyToTarget(btnEl, els.hudScore, { icon: '⚡', count: 2 });
            }
            els.feedbackBar.className = 'feedback-bar ok';
            els.feedbackBar.textContent = `⚙️ Station Powered! Rule: ${station.rule} (+${basePts + timedBonus} PTS)`;
            updateHUD();
            scheduleNextStation(900);
            return;
        }

        // Wrong answer
        btnEl.classList.add('wrong');
        btnEl.disabled = true;
        state.wrongThisStation++;
        sound.playError();
        if (FX && els.factoryStage) FX.react(els.factoryStage, 'shake');

        if (state.wrongThisStation === 1) {
            // 1st wrong -> show step-delta visual hint and grant 1 retry
            els.retryPill.classList.remove('hidden');
            els.hintBanner.textContent = `💡 Hint: ${station.hint}`;
            els.hintBanner.classList.remove('hidden');
            renderVisual(station, true);
            els.feedbackBar.className = 'feedback-bar warn';
            els.feedbackBar.textContent = 'Not quite! Check the step hint above and try 1 more time.';
            updateHUD();
            return;
        }

        // 2nd wrong -> reveal answer, log missed, advance
        state.locked = true;
        clearStationTimer();
        state.outcomes[state.stationIndex] = 'miss';
        recordMissedStation(station);
        disableAllChoices();
        els.choicesGrid.querySelectorAll('.choice-btn').forEach(b => {
            if (b.dataset.choice === station.answer) b.classList.add('correct');
        });
        els.feedbackBar.className = 'feedback-bar err';
        els.feedbackBar.textContent = `🔧 Rule: ${station.rule} — Answer: ${station.answer}`;
        updateHUD();
        scheduleNextStation(1500);
    }

    function computeFactoryMastery(accuracy) {
        if (accuracy >= 90) return { tier: 'Gold', medal: '🥇', label: 'Gold Engineer' };
        if (accuracy >= 75) return { tier: 'Silver', medal: '🥈', label: 'Silver Engineer' };
        return { tier: 'Bronze', medal: '🥉', label: 'Bronze Engineer' };
    }

    function finishRun() {
        const accuracy = state.attempts === 0 ? 0 : Math.round((state.correct / state.attempts) * 100);
        const mastery = computeFactoryMastery(accuracy);
        shell.end({
            accuracy,
            score: state.score,
            powerCount: state.powerCount,
            attempts: state.attempts,
            mastery,
            missed: state.missed.slice()
        });
    }

    function startNewRun(grade) {
        sound.init();
        if (sound.playGameStart) sound.playGameStart('powerup');
        if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();

        let recentKeys = [];
        let missedEntries = [];
        if (window.ArcadeProfile) {
            const savedData = window.ArcadeProfile.getGameData('logic_patterns', {});
            if (savedData && Array.isArray(savedData.recentKeys)) {
                recentKeys = savedData.recentKeys;
            }
            if (state.practiceMissedMode && window.ArcadeProfile.getMissedItems) {
                missedEntries = window.ArcadeProfile.getMissedItems('logic_patterns');
            }
        }

        const logicDb = window.ArcadeDB && window.ArcadeDB.logic;
        const gNum = Number(grade);
        const ftActive = !state.practiceMissedMode && window.ArcadeShell.isSkillFastTracked('math_logic_patterns', gNum);
        state.fastTrackG5Tier = gNum === 5 && ftActive;
        state.skillBreakdown = {};
        state.standardBreakdown = {};
        state.scheduleUpdates = [];
        window.ArcadeShell.updateFastTrackHud(state.fastTrackG5Tier);

        let stations = logicDb
            ? logicDb.generateRun(gNum, { count: TOTAL_STATIONS, missedEntries, recentKeys })
            : [];

        if (window.ArcadeShell && typeof window.ArcadeShell.buildPacedQueue === 'function' && stations.length > 0) {
            const missedPart = stations.filter((s) => s.isMissedReplay);
            const freshPart = stations
                .filter((s) => !s.isMissedReplay)
                .map((s) => ({ ...s, grade: gNum, skillId: 'math_logic_patterns' }));
            const paced = window.ArcadeShell.buildPacedQueue({
                gameId: 'logic_patterns',
                grade: gNum,
                count: TOTAL_STATIONS,
                missedItems: missedPart,
                freshItems: freshPart,
                practiceMode: state.practiceMissedMode,
                resolveKey: (s) => s.key
            });
            if (paced.length > 0) {
                stations = paced;
            }
        }

        if (logicDb && (gNum === 3 || gNum === 4) && ftActive) {
            const nextStations = logicDb.generateRun(gNum + 1, { count: TOTAL_STATIONS, recentKeys });
            stations = stations.map((s, idx) => {
                if (!s.isMissedReplay && idx % 2 === 1 && nextStations[idx]) {
                    return { ...nextStations[idx], isFastTrack: true };
                }
                return s;
            });
        } else if (logicDb && state.fastTrackG5Tier) {
            const extraG5 = logicDb.generateRun(5, { count: TOTAL_STATIONS * 2 });
            const hardG5 = extraG5.filter(s =>
                s.station === 'matrix' ||
                (s.station === 'machine' && s.mode === 'find_rule') ||
                (s.rule && /[×x*]|2x|\.|\//.test(String(s.rule)))
            );
            if (hardG5.length > 0) {
                stations = stations.map((s, idx) => {
                    if (s.isMissedReplay) return s;
                    const pick = hardG5[idx % hardG5.length];
                    return pick ? { ...pick, isFastTrack: true } : { ...s, isFastTrack: true };
                });
            } else {
                stations = stations.map(s => ({ ...s, isFastTrack: true }));
            }
        }
        state.stations = stations;
        state.stationIndex = 0;
        state.outcomes = new Array(TOTAL_STATIONS).fill(null);
        state.powerCount = 0;
        state.score = 0;
        state.correct = 0;
        state.attempts = 0;
        state.wrongThisStation = 0;
        state.locked = false;
        state.missed = [];

        if (window.ArcadeProfile && state.stations.length > 0) {
            window.ArcadeProfile.setGameData('logic_patterns', {
                recentKeys: state.stations.map(s => s.key).slice(0, 20)
            });
        }

        renderStation();
    }

    const shell = window.ArcadeShell.create({
        gameId: 'logic_patterns',
        sound,
        canPause: () => !state.locked,
        elements: {
            menuScreen: els.menuScreen,
            pauseModal: els.pauseModal,
            endModal: els.endModal,
            startBtn: els.startBtn,
            restartBtn: els.restartBtn,
            pauseBtn: els.pauseBtn,
            resumeBtn: els.resumeBtn,
            pauseMenuBtn: els.pauseMenuBtn,
            endMenuBtn: els.endMenuBtn,
            hubBtn: els.hubBtn,
            practiceBanner: els.practiceBanner,
            gradeButtons: els.gradeButtons
        },
        onStart(grade) {
            startNewRun(grade);
        },
        onRestart(grade) {
            startNewRun(grade);
        },
        onPause() {
            state.timerHandle = null;
            if (sound.bgmController) sound.bgmController.stop();
        },
        onResume() {
            if (sound.bgmEnabled && sound.bgmController) sound.bgmController.start();
            armStationTimer();
        },
        onReturnToMenu() {
            state.timerHandle = null;
            state.skillBreakdown = {};
            state.standardBreakdown = {};
            state.scheduleUpdates = [];
            state.fastTrackG5Tier = false;
            window.ArcadeShell.updateFastTrackHud(false);
            if (sound.bgmController) sound.bgmController.stop();
            updateMenuBanners();
            updateHUD();
        },
        onHubExit() {
            if (sound.bgmController) sound.bgmController.stop();
            if (sound.stopSpeech) sound.stopSpeech();
        },
        onGradeChange() {
            updateHUD();
        },
        onChoiceKey(idx) {
            const buttons = els.choicesGrid.querySelectorAll('.choice-btn');
            if (buttons[idx] && !buttons[idx].disabled) {
                buttons[idx].click();
            }
        },
        onEnd(result) {
            state.timerHandle = null;
            if (sound.bgmController) sound.bgmController.stop();
            if (result.accuracy >= 75) {
                sound.playVictory();
                if (FX) FX.burstAtElement(els.endMedal || els.hudScore, 'confetti');
            } else if (result.completed === false) {
                sound.playDefeat();
            } else {
                sound.playSuccess();
            }

            let starsEarned = 0;
            let sessionRes = null;
            if (window.ArcadeProfile) {
                const hasBreakdown = !state.practiceMissedMode && Object.keys(state.skillBreakdown).length > 0;
                const hasStdBreakdown = Object.keys(state.standardBreakdown).length > 0;
                const rec = window.ArcadeProfile.recordSession({
                    gameId: 'logic_patterns',
                    grade: String(shell.grade),
                    accuracy: result.accuracy,
                    score: result.score,
                    missedItems: result.missed,
                    badgeId: 'pattern_pro',
                    completed: true,
                    attempts: result.attempts,
                    masteryThresholds: { bronze: 0, silver: 75, gold: 90 },
                    skillBreakdown: hasBreakdown ? state.skillBreakdown : null,
                    standardBreakdown: hasStdBreakdown ? state.standardBreakdown : null,
                    scheduleUpdates: state.scheduleUpdates.length > 0 ? state.scheduleUpdates : null
                });
                starsEarned = (rec.starsEarned || 0) + (rec.questStarsEarned || 0);
                sessionRes = rec;
            }
            state.skillBreakdown = {};
            state.standardBreakdown = {};
            state.scheduleUpdates = [];
            state.fastTrackG5Tier = false;
            window.ArcadeShell.updateFastTrackHud(false);

            els.endMedal.textContent = result.mastery.medal;
            els.endTitle.textContent = `${result.mastery.label.toUpperCase()}!`;
            els.endSubtitle.textContent = `Powered ${result.powerCount}/${TOTAL_STATIONS} factory stations on Grade ${shell.grade} (${state.mode === 'timed' ? 'Timed' : 'Chill'} Mode).`;
            els.endPower.textContent = `${result.powerCount}/${TOTAL_STATIONS}`;
            els.endScore.textContent = String(result.score);
            els.endAcc.textContent = `${result.accuracy}%`;
            els.endStars.textContent = `${result.mastery.tier} · +${starsEarned} ⭐`;

            if (result.missed.length > 0) {
                els.endMissedWrap.classList.remove('hidden');
                els.endMissedList.innerHTML = '';
                result.missed.forEach(m => {
                    const row = document.createElement('div');
                    row.textContent = `• ${m.prompt} — ${m.answer} (${m.rule})`;
                    els.endMissedList.appendChild(row);
                });
            } else {
                els.endMissedWrap.classList.add('hidden');
            }
            if (window.ArcadeShell && typeof window.ArcadeShell.renderFarmRewardBar === 'function') {
                window.ArcadeShell.renderFarmRewardBar(els.endModal, sessionRes || {});
            }
        }
    });

    // Mode toggles (Chill default / Timed optional)
    function setMode(mode) {
        state.mode = mode === 'timed' ? 'timed' : 'chill';
        els.modeChillBtn.classList.toggle('active', state.mode === 'chill');
        els.modeTimedBtn.classList.toggle('active', state.mode === 'timed');
        updateHUD();
    }
    els.modeChillBtn.addEventListener('click', () => setMode('chill'));
    els.modeTimedBtn.addEventListener('click', () => setMode('timed'));

    els.endPlayAgainBtn.addEventListener('click', () => shell.restart());

    function speakCurrentPrompt() {
        const station = state.stations[state.stationIndex];
        if (station && sound.speak) sound.speak(station.prompt, true);
    }
    els.stationPrompt.addEventListener('click', speakCurrentPrompt);
    els.speakBtn.addEventListener('click', speakCurrentPrompt);

    els.voiceToggle.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        els.voiceToggle.classList.toggle('active', sound.voiceEnabled);
        els.voiceToggle.textContent = sound.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
        if (!sound.voiceEnabled && sound.stopSpeech) sound.stopSpeech();
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    els.bgmToggle.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        els.bgmToggle.classList.toggle('active', sound.bgmEnabled);
        els.bgmToggle.textContent = sound.bgmEnabled ? '🎵 Music: On' : '🎵 Music: Off';
        if (sound.bgmEnabled && shell.getState() === 'PLAYING' && sound.bgmController) {
            sound.bgmController.start();
        } else if (!sound.bgmEnabled && sound.bgmController) {
            sound.bgmController.stop();
        }
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    els.soundToggle.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        els.soundToggle.classList.toggle('active', sound.soundEnabled);
        els.soundToggle.textContent = sound.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
        if (sound.saveAudioPrefs) sound.saveAudioPrefs();
    });

    updateMenuBanners();
    updateHUD();
})();
