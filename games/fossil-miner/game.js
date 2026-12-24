(function () {
    'use strict';

    const L = window.FossilMinerLogic;
    const Profile = window.ArcadeProfile;
    const Audio = window.ArcadeAudio;
    const Shell = window.ArcadeShell;
    const Skills = window.ArcadeSkills;

    const CANVAS_W = 960;
    const CANVAS_H = 500;
    const SURFACE_Y = 86;
    const ANCHOR_X = CANVAS_W / 2;
    const ANCHOR_Y = 74;
    const CLAW_BASE_LEN = 38;
    const CLAW_EXTEND_SPEED = 520;
    const CLAW_BASE_REEL_SPEED = 420;
    const SWING_MIN = 0.18;
    const SWING_MAX = Math.PI - 0.18;
    const BLAST_RADIUS = 128;

    const STRATA_THEMES = [
        { name: 'Topsoil & Clay', sky: '#7dd3fc', top: '#65a30d', bands: ['#78350f', '#5c2d0c', '#451a03'] },
        { name: 'Warm Sandstone', sky: '#fde68a', top: '#b45309', bands: ['#92400e', '#7c2d12', '#52200d'] },
        { name: 'Limestone Shelf', sky: '#cbd5e1', top: '#64748b', bands: ['#57534e', '#44403c', '#292524'] },
        { name: 'Volcanic Basalt', sky: '#fca5a5', top: '#475569', bands: ['#334155', '#1e293b', '#0f172a'] },
        { name: 'Crystal Cavern', sky: '#c4b5fd', top: '#4c1d95', bands: ['#312e81', '#1e1b4b', '#0c0a24'] }
    ];

    // DOM elements
    const canvas = document.getElementById('pit-canvas');
    const ctx = canvas.getContext('2d');
    const hudStage = document.getElementById('hud-stage');
    const hudCash = document.getElementById('hud-cash');
    const hudTimerLabel = document.getElementById('hud-timer-label');
    const hudTimer = document.getElementById('hud-timer');
    const hudStreak = document.getElementById('hud-streak');
    const FX = window.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle', { compact: true });
    }
    const hudDynamite = document.getElementById('hud-dynamite');
    const timerPill = hudTimer.closest('.timer-pill');

    const missionStandard = document.getElementById('mission-standard');
    const missionTitle = document.getElementById('mission-title');
    const missionRule = document.getElementById('mission-rule');
    const activeToolsStrip = document.getElementById('active-tools-strip');
    const magLabel = document.getElementById('mag-label');

    const startModal = document.getElementById('start-modal');
    const pauseModal = document.getElementById('pause-modal');
    const endModal = document.getElementById('end-modal');
    const shopModal = document.getElementById('shop-modal');
    const mysteryModal = document.getElementById('mystery-modal');
    const labnoteModal = document.getElementById('labnote-modal');

    const practiceBanner = document.getElementById('practice-missed-banner');
    const shopTitle = document.getElementById('shop-title');
    const shopBudgetNote = document.getElementById('shop-budget-note');
    const shopCash = document.getElementById('shop-cash');
    const shopGrid = document.getElementById('shop-grid');
    const shopNextBtn = document.getElementById('shop-next-btn');

    const quizPrompt = document.getElementById('quiz-prompt');
    const quizChoices = document.getElementById('quiz-choices');
    const quizFeedback = document.getElementById('quiz-feedback');
    const quizNextBtn = document.getElementById('quiz-next-btn');

    const labnoteHeading = document.getElementById('labnote-heading');
    const labnoteCategory = document.getElementById('labnote-category');
    const labnoteExplain = document.getElementById('labnote-explain');
    const labnoteNextBtn = document.getElementById('labnote-next-btn');

    const endTitle = document.getElementById('end-title');
    const endSubtitle = document.getElementById('end-subtitle');
    const endCash = document.getElementById('end-cash');
    const endAcc = document.getElementById('end-acc');
    const endStages = document.getElementById('end-stages');
    const endStars = document.getElementById('end-stars');
    const endMissedWrap = document.getElementById('end-missed-wrap');
    const endMissedList = document.getElementById('end-missed-list');
    const practiceDrillBtn = document.getElementById('practice-drill-btn');

    // Sprites
    const SPRITES = {};
    ['rig', 'slab', 'fossil', 'amber', 'boulder', 'bag', 'tnt', 'mole'].forEach((key) => {
        const img = new Image();
        img.src = `../../assets/fossil-miner-${key}.png`;
        SPRITES[key] = img;
    });

    // Audio (BaseSoundManager + BgmPlayer + automatic Audio Ducking)
    const FOSSIL_TRACKS = {
        main: {
            src: '../../assets/audio/bgm-science.mp3',
            volume: 0.25,
            bpm: 128,
            leadWave: 'triangle',
            lead: [
                'E5', null, 'G5', 'A5', 'B5', null, 'A5', 'G5',
                'D5', null, 'Fs5', 'A5', 'G5', null, 'E5', null,
                'C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5',
                'D5', 'E5', 'G5', 'B4', 'E5', null, null, null
            ],
            bass: [
                'E2', 'E3', 'B2', 'E3', 'E2', 'E3', 'B2', 'E3',
                'D2', 'D3', 'A2', 'D3', 'E2', 'E3', 'B2', null,
                'C2', 'C3', 'G2', 'C3', 'G2', 'G3', 'D3', 'G3',
                'B2', 'D3', 'B2', 'D3', 'E2', null, null, null
            ]
        }
    };

    class FossilMinerSoundManager extends window.ArcadeAudio.BaseSoundManager {
        constructor() {
            super(FOSSIL_TRACKS, 'main');
        }
    }

    const sounds = Audio && Audio.BaseSoundManager ? new FossilMinerSoundManager() : null;

    function speak(text) {
        if (!sounds || !text) return;
        sounds.speak(text);
    }

    function stopSpeech() {
        if (sounds) sounds.stopSpeech();
    }

    // URL params
    const urlParams = new URLSearchParams(window.location.search);
    const initialGrade = Shell && typeof Shell.parseGrade === 'function'
        ? Shell.parseGrade(urlParams.get('grade'))
        : 3;
    const isSmartReviewLaunch = urlParams.get('practice') === 'missed' || urlParams.get('practice') === '1';

    // Game runtime state
    const state = {
        grade: initialGrade,
        mode: 'timed', // 'timed' | 'relaxed'
        smartReview: isSmartReviewLaunch,
        isPracticeDrill: false,
        subState: 'MENU', // MENU | DIGGING | MYSTERY_QUIZ | LAB_NOTE | GEAR_SHOP | ENDED
        missions: [],
        stage: 1,
        stagesCleared: 0,
        cash: 0,
        quota: L.STAGE_QUOTAS[0],
        timeLeft: L.STAGE_TIME_SEC,
        hooksLeft: L.RELAXED_STAGE_HOOKS[0],
        streak: 0,
        attempts: 0,
        correct: 0,
        dynamite: 1,
        activeTools: {},
        nextStageTools: {},
        shopStock: [],
        scannerTimer: 0,
        scannerIds: new Set(),
        items: [],
        particles: [],
        floatingTexts: [],
        shakeTimer: 0,
        reelSfxTimer: 0,
        claw: {
            angle: Math.PI / 2,
            swingDir: 1,
            swingSpeed: 1.38,
            len: CLAW_BASE_LEN,
            phase: 'SWINGING', // SWINGING | EXTENDING | REELING
            hooked: null
        },
        aimedItem: null,
        activeQuiz: null,
        quizAnswered: false,
        runMissed: [],
        skillBuckets: {},
        standardBuckets: {},
        scheduleUpdates: [],
        savedModeBeforeDrill: null,
        rafId: null,
        lastTs: 0
    };

    function recordSkillAttempt(skillId, isCorrect, standardCode, itemKey) {
        if (skillId) {
            if (!state.skillBuckets[skillId]) {
                state.skillBuckets[skillId] = { correct: 0, total: 0 };
            }
            state.skillBuckets[skillId].total += 1;
            if (isCorrect) state.skillBuckets[skillId].correct += 1;
        }
        if (standardCode) {
            if (!state.standardBuckets[standardCode]) {
                state.standardBuckets[standardCode] = { correct: 0, total: 0 };
            }
            state.standardBuckets[standardCode].total += 1;
            if (isCorrect) state.standardBuckets[standardCode].correct += 1;
        }
        if (itemKey && !state.isPracticeDrill) {
            const g = Number(state.grade) || 3;
            state.scheduleUpdates.push({
                key: `fossil_miner:g${g}:${itemKey}`,
                gameId: 'fossil_miner',
                grade: g,
                standard: standardCode || '',
                skillId: skillId || 'science_earth_space',
                correct: Boolean(isCorrect)
            });
        }
    }

    function hideAllSubModals() {
        shopModal.classList.add('hidden');
        mysteryModal.classList.add('hidden');
        labnoteModal.classList.add('hidden');
    }

    function cancelLoop() {
        if (state.rafId !== null) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
    }

    // ArcadeShell lifecycle
    const shell = window.ArcadeShell.create({
        gameId: 'fossil_miner',
        modalMode: 'hidden',
        elements: {
            menuScreen: startModal,
            pauseModal,
            endModal,
            hubBtn: document.getElementById('hud-hub-btn'),
            endHubBtn: document.getElementById('end-hub-btn'),
            practiceBanner
        },
        canPause: () => state.subState === 'DIGGING',
        onPause: () => {
            cancelLoop();
            stopSpeech();
            if (sounds && sounds.bgmController) sounds.bgmController.stop();
        },
        onResume: () => {
            if (state.subState === 'DIGGING') {
                if (sounds && sounds.bgmEnabled && sounds.bgmController) sounds.bgmController.start();
                state.lastTs = performance.now();
                state.rafId = requestAnimationFrame(tick);
            }
        },
        onRestart: () => {
            cancelLoop();
            stopSpeech();
            hideAllSubModals();
            clearFxPools();
            startExpedition(false);
        },
        onReturnToMenu: () => {
            cancelLoop();
            stopSpeech();
            hideAllSubModals();
            clearFxPools();
            if (sounds && sounds.bgmController) sounds.bgmController.stop();
            state.subState = 'MENU';
            state.scheduleUpdates = [];
            refreshPracticeBanner();
        }
    });

    function clearFxPools() {
        state.particles = [];
        state.floatingTexts = [];
        state.shakeTimer = 0;
    }

    function getProfileMissed() {
        if (!Profile) return [];
        if (typeof Profile.getMissedItems === 'function') {
            return Profile.getMissedItems('fossil_miner') || [];
        }
        const prof = typeof Profile.loadProfile === 'function' ? Profile.loadProfile() : null;
        return (prof && Array.isArray(prof.missedLog))
            ? prof.missedLog.filter((m) => m && m.game === 'fossil_miner')
            : [];
    }

    function refreshPracticeBanner() {
        const missed = getProfileMissed();
        shell.updatePracticeBanner({
            active: state.smartReview,
            count: missed.length
        });
    }

    // Selector wiring
    function syncSelectors() {
        document.querySelectorAll('#grade-row .choice-pill').forEach((btn) => {
            btn.classList.toggle('active', Number(btn.dataset.grade) === state.grade);
        });
        document.querySelectorAll('#mode-row .choice-pill').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.mode === state.mode);
        });
    }

    document.getElementById('grade-row').addEventListener('click', (e) => {
        const btn = e.target.closest('.choice-pill');
        if (!btn) return;
        state.grade = Number(btn.dataset.grade) || 3;
        syncSelectors();
    });

    document.getElementById('mode-row').addEventListener('click', (e) => {
        const btn = e.target.closest('.choice-pill');
        if (!btn) return;
        state.mode = btn.dataset.mode === 'relaxed' ? 'relaxed' : 'timed';
        syncSelectors();
    });

    // Audio toggle buttons
    const soundBtn = document.getElementById('sound-btn');
    const musicBtn = document.getElementById('music-btn');
    const voiceBtn = document.getElementById('voice-btn');
    function syncAudioButtons() {
        if (!sounds) return;
        soundBtn.textContent = sounds.soundEnabled ? '🔊 Sound' : '🔇 Muted';
        musicBtn.textContent = sounds.bgmEnabled ? '🎵 Music' : '🎵 Off';
        voiceBtn.textContent = sounds.voiceEnabled ? '🗣️ Voice' : '🔇 Voice';
    }
    soundBtn.addEventListener('click', () => {
        if (!sounds) return;
        sounds.init();
        sounds.soundEnabled = !sounds.soundEnabled;
        sounds.saveAudioPrefs();
        syncAudioButtons();
    });
    musicBtn.addEventListener('click', () => {
        if (!sounds) return;
        sounds.init();
        sounds.bgmEnabled = !sounds.bgmEnabled;
        if (sounds.bgmEnabled && state.subState === 'DIGGING') sounds.bgmController.start();
        else sounds.bgmController.stop();
        sounds.saveAudioPrefs();
        syncAudioButtons();
    });
    voiceBtn.addEventListener('click', () => {
        if (!sounds) return;
        sounds.voiceEnabled = !sounds.voiceEnabled;
        if (!sounds.voiceEnabled) sounds.stopSpeech();
        sounds.saveAudioPrefs();
        syncAudioButtons();
    });

    document.getElementById('pause-btn').addEventListener('click', () => shell.togglePause());
    document.getElementById('resume-btn').addEventListener('click', () => shell.resume());
    document.getElementById('restart-btn').addEventListener('click', () => shell.restart());
    document.getElementById('menu-btn').addEventListener('click', () => shell.returnToMenu());
    document.getElementById('start-btn').addEventListener('click', () => startExpedition(false));
    document.getElementById('play-again-btn').addEventListener('click', () => startExpedition(false));
    practiceDrillBtn.addEventListener('click', () => startPracticeDrill());

    document.getElementById('speak-rule-btn').addEventListener('click', () => {
        const mission = currentMission();
        if (mission) speak(`${mission.title}. ${mission.rule}`);
    });
    document.getElementById('speak-quiz-btn').addEventListener('click', () => {
        if (state.activeQuiz) speak(state.activeQuiz.prompt);
    });

    function currentMission() {
        return state.missions[state.stage - 1] || state.missions[0] || null;
    }

    function startExpedition(isPracticeDrill, drillMissions) {
        cancelLoop();
        stopSpeech();
        hideAllSubModals();
        state.isPracticeDrill = Boolean(isPracticeDrill);
        if (!state.isPracticeDrill && state.savedModeBeforeDrill) {
            state.mode = state.savedModeBeforeDrill;
            state.savedModeBeforeDrill = null;
            syncSelectors();
        }

        const bank = (window.ArcadeDB && window.ArcadeDB.FOSSIL_MINER_BANK) || [];
        const missedLog = getProfileMissed();

        state.missions = Array.isArray(drillMissions) && drillMissions.length > 0
            ? drillMissions
            : L.pickExpeditionMissions(bank, state.grade, missedLog, state.smartReview);
        state.stage = 1;
        state.stagesCleared = 0;
        state.cash = 0;
        state.streak = 0;
        state.attempts = 0;
        state.correct = 0;
        state.dynamite = 1;
        state.activeTools = {};
        state.nextStageTools = {};
        state.runMissed = [];
        state.skillBuckets = {};
        state.standardBuckets = {};
        state.scheduleUpdates = [];

        shell.start();
        if (sounds) {
            sounds.init();
            sounds.playGameStart('quest');
            if (sounds.bgmEnabled && sounds.bgmController) sounds.bgmController.start();
        }
        beginStage(1);
    }

    function beginStage(stageNum) {
        cancelLoop();
        hideAllSubModals();
        state.stage = stageNum;
        state.quota = L.STAGE_QUOTAS[stageNum - 1] || 4500;
        state.timeLeft = L.STAGE_TIME_SEC;
        state.hooksLeft = L.RELAXED_STAGE_HOOKS[stageNum - 1] || 14;
        state.activeTools = Object.assign({}, state.nextStageTools);
        state.nextStageTools = {};
        state.particles = [];
        state.floatingTexts = [];
        state.shakeTimer = 0;
        state.claw = {
            angle: Math.PI / 2,
            swingDir: 1,
            swingSpeed: 1.32 + (stageNum - 1) * 0.09,
            len: CLAW_BASE_LEN,
            phase: 'SWINGING',
            hooked: null
        };

        const mission = currentMission();
        state.items = L.buildStagePit(mission, stageNum, CANVAS_W, CANVAS_H);

        // Field Scanner highlights 2 targets for 6 seconds
        state.scannerIds = new Set();
        state.scannerTimer = 0;
        if (state.activeTools.field_scanner) {
            state.scannerTimer = 6.5;
            state.items.filter((i) => i.kind === 'target').slice(0, 2).forEach((t) => {
                state.scannerIds.add(t.id);
            });
        }

        // Update mission header
        missionStandard.textContent = `CA NGSS ${mission.standard} • G${state.grade}`;
        missionTitle.textContent = `Stage ${stageNum}: ${mission.title}`;
        missionRule.textContent = mission.rule;
        renderActiveTools();
        updateHud();

        state.subState = 'DIGGING';
        speak(`Stage ${stageNum}. ${mission.rule}`);
        state.lastTs = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }

    function renderActiveTools() {
        const chips = [];
        if (state.activeTools.turbo_winch) chips.push('⚡ Turbo Winch (2× Reel)');
        if (state.activeTools.specimen_polish) chips.push('✨ Specimen Polish (+50%)');
        if (state.activeTools.geologist_book) chips.push('📘 Geode Boulders ($125)');
        if (state.activeTools.lucky_clover) chips.push('🍀 Lucky Clover (2× Bag)');
        if (state.activeTools.field_scanner) chips.push('📡 Field Scanner Active');
        activeToolsStrip.innerHTML = chips.map((c) => `<span class="tool-chip">${c}</span>`).join('');
    }

    function updateHud() {
        hudStage.textContent = `${state.stage} / ${L.TOTAL_STAGES}`;
        hudCash.textContent = `$${state.cash} / $${state.quota}`;
        if (state.mode === 'timed') {
            hudTimerLabel.textContent = 'TIME';
            const sec = Math.max(0, Math.ceil(state.timeLeft));
            hudTimer.textContent = `${sec}s`;
            timerPill.classList.toggle('urgent', sec <= 10);
        } else {
            hudTimerLabel.textContent = 'HOOKS';
            hudTimer.textContent = `${state.hooksLeft}`;
            timerPill.classList.toggle('urgent', state.hooksLeft <= 3);
        }
        hudStreak.textContent = `${L.getStreakMultiplier(state.streak)}×`;
        hudDynamite.textContent = `🧨 ${state.dynamite}`;
    }

    function addFloatText(x, y, text, color) {
        if (state.floatingTexts.length >= 12) state.floatingTexts.shift();
        state.floatingTexts.push({ x, y, text, color: color || '#4ade80', life: 1.2 });
    }

    function spawnBurst(x, y, color, count) {
        if (FX && FX.getMode() !== 'rich') return;
        const n = Math.min(count || 18, 24);
        for (let i = 0; i < n; i++) {
            if (state.particles.length >= 48) state.particles.shift();
            const ang = (Math.PI * 2 * i) / n + Math.random() * 0.4;
            const spd = 70 + Math.random() * 190;
            state.particles.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                color,
                r: 3 + Math.random() * 4,
                life: 0.45 + Math.random() * 0.35
            });
        }
    }

    // Claw actions
    function launchClaw() {
        if (state.subState !== 'DIGGING') return;
        if (state.claw.phase !== 'SWINGING') return;
        if (state.mode === 'relaxed' && state.hooksLeft <= 0) return;

        if (state.mode === 'relaxed') {
            state.hooksLeft -= 1;
            updateHud();
        }
        state.claw.phase = 'EXTENDING';
        if (sounds) sounds.playAction('claw');
    }

    function triggerDynamite() {
        if (state.subState !== 'DIGGING') return;
        if (state.claw.phase !== 'REELING' || !state.claw.hooked) return;
        const res = L.abortHookWithDynamite(state, state.claw.hooked);
        if (!res.ok) return;

        const tip = getClawTip();
        spawnBurst(tip.x, tip.y, '#fb923c', 22);
        addFloatText(tip.x, tip.y - 12, '🧨 BLASTED!', '#fb923c');
        state.shakeTimer = (FX && FX.getMode() !== 'rich') ? 0 : 0.25;
        state.claw.hooked = null;
        if (sounds) sounds.playAction('blast');
        updateHud();
        checkBonusVeinAndEarlyClear();
    }

    function getClawTip() {
        return {
            x: ANCHOR_X + Math.cos(state.claw.angle) * state.claw.len,
            y: ANCHOR_Y + Math.sin(state.claw.angle) * state.claw.len
        };
    }

    function raycastAimedItem() {
        const dx = Math.cos(state.claw.angle);
        const dy = Math.sin(state.claw.angle);
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < state.items.length; i++) {
            const it = state.items[i];
            const vx = it.x - ANCHOR_X;
            const vy = it.y - ANCHOR_Y;
            const proj = vx * dx + vy * dy;
            if (proj <= CLAW_BASE_LEN) continue;
            const perp = Math.abs(vx * dy - vy * dx);
            if (perp <= (it.r || 24) + 6 && proj < bestDist) {
                bestDist = proj;
                best = it;
            }
        }
        return best;
    }

    function checkBonusVeinAndEarlyClear() {
        const mission = currentMission();
        if (L.needsBonusVein(state.cash, state.quota, state.items, state.activeTools)) {
            const vein = L.createBonusVein(mission, CANVAS_W, CANVAS_H, state.items, SURFACE_Y + 24);
            state.items = state.items.concat(vein);
            addFloatText(CANVAS_W / 2, 160, '✨ BONUS VEIN UNCOVERED!', '#fde047');
        }
        const targetsLeft = state.items.some((i) => i.kind === 'target');
        if (!targetsLeft && state.cash >= state.quota) {
            const bonus = state.mode === 'timed'
                ? Math.round(state.timeLeft * 5)
                : state.hooksLeft * 25;
            if (bonus > 0) {
                state.cash += bonus;
                addFloatText(ANCHOR_X, 130, `EARLY CLEAR +$${bonus}!`, '#4ade80');
            }
            finishStage();
        }
    }

    function onItemSurfaced(item) {
        const mission = currentMission();
        const res = L.resolveSurfacedItem(state, item);

        if (res.showMysteryQuiz) {
            openMysteryQuiz();
            return;
        }
        if (res.showLabNote) {
            const missKey = `${mission.id}:${item.key}`;
            recordSkillAttempt(mission.skillId, false, mission.standard, missKey);
            if (sounds) sounds.playError();
            const missRecord = {
                key: missKey,
                label: `${mission.rule} — NOT "${item.label}"`,
                prompt: `${mission.rule} — NOT "${item.label}"`,
                answer: `${item.category}: ${item.explain}`,
                grade: state.grade,
                skillId: mission.skillId,
                standard: mission.standard
            };
            state.runMissed.push(missRecord);
            updateHud();
            openLabNote(item, mission);
            return;
        }

        if (item.kind === 'target') {
            recordSkillAttempt(mission.skillId, true, mission.standard, `${mission.id}:${item.key}`);
            if (!state.isPracticeDrill && Profile && typeof Profile.clearMissedItem === 'function') {
                Profile.clearMissedItem('fossil_miner', `${mission.id}:${item.key}`);
            }
            spawnBurst(ANCHOR_X, ANCHOR_Y + 20, '#fde047', 16);
            addFloatText(ANCHOR_X, ANCHOR_Y + 34, `+$${res.earned} (${item.label})`, '#4ade80');
            if (sounds) {
                if (state.streak >= 3) sounds.playStreak(state.streak);
                else sounds.playSuccess();
            }
            if (FX) {
                FX.flyToTarget(canvas, hudCash, { icon: '🦴', count: 2 });
                FX.react(hudCash, 'hud-bump');
                if (state.streak >= 3) {
                    FX.floatAtElement(hudStreak, `🔥 ${state.streak}x!`);
                    FX.burstAtElement(hudStreak, 'star');
                }
            }
        } else {
            addFloatText(ANCHOR_X, ANCHOR_Y + 34, `+$${res.earned}`, '#e2e8f0');
            if (sounds) sounds.playAction('coin');
        }
        updateHud();
        checkBonusVeinAndEarlyClear();
    }

    // Lab Note modal (wrong Decoy)
    function openLabNote(item, mission) {
        cancelLoop();
        state.subState = 'LAB_NOTE';
        labnoteHeading.textContent = `"${item.label}" does not match "${mission.rule}"`;
        labnoteCategory.textContent = `Actual Category: ${item.category}`;
        labnoteExplain.textContent = item.explain;
        labnoteModal.classList.remove('hidden');
        speak(`Not a match. ${item.label} is ${item.category}. ${item.explain}`);
    }

    function closeLabNote() {
        if (state.subState !== 'LAB_NOTE') return;
        stopSpeech();
        labnoteModal.classList.add('hidden');
        if (checkOutOfHooksOrTime()) return;
        state.subState = 'DIGGING';
        state.lastTs = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }
    labnoteNextBtn.addEventListener('click', closeLabNote);

    // Mystery Bag Quiz modal (reuses db/science-bank.js with Smart Review prioritization)
    function pickScienceQuizQuestion() {
        const sciBank = (window.ArcadeDB && window.ArcadeDB.scienceBank) || [];
        const pool = sciBank.filter((q) => q && q.grade === state.grade && Array.isArray(q.choices) && q.choices.length >= 2);
        if (pool.length === 0) return null;
        if (state.smartReview) {
            const missedKeys = new Set(
                getProfileMissed()
                    .filter((m) => m && typeof m.key === 'string' && m.key.startsWith('bag:'))
                    .map((m) => m.key.slice(4))
            );
            const prioritized = pool.filter((q) => missedKeys.has(q.key || q.prompt.slice(0, 24)));
            if (prioritized.length > 0) {
                return prioritized[Math.floor(Math.random() * prioritized.length)];
            }
        }
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function openMysteryQuiz() {
        const q = pickScienceQuizQuestion();
        if (!q) {
            const fallbackCash = L.getMysteryReward(state.activeTools);
            state.cash += fallbackCash;
            addFloatText(ANCHOR_X, ANCHOR_Y + 34, `+$${fallbackCash} Mystery Bonus!`, '#fde047');
            updateHud();
            return;
        }
        cancelLoop();
        state.subState = 'MYSTERY_QUIZ';
        state.activeQuiz = q;
        state.quizAnswered = false;

        quizPrompt.textContent = q.prompt;
        quizFeedback.classList.add('hidden');
        quizNextBtn.classList.add('hidden');
        quizChoices.innerHTML = '';

        const shuffled = L.shuffleCopy(q.choices);
        shuffled.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quiz-choice-btn';
            btn.dataset.choice = choice;
            btn.textContent = `${idx + 1}. ${choice}`;
            btn.addEventListener('click', () => submitQuizChoice(choice));
            quizChoices.appendChild(btn);
        });

        mysteryModal.classList.remove('hidden');
        speak(q.prompt);
    }

    function submitQuizChoice(choice) {
        if (state.subState !== 'MYSTERY_QUIZ' || state.quizAnswered || !state.activeQuiz) return;
        state.quizAnswered = true;
        const q = state.activeQuiz;
        const isCorrect = choice === q.answer;
        const mission = currentMission();
        const skillId = (Skills && q.standard && Skills.getSkillForStandard(q.standard)) || (mission && mission.skillId) || 'science_earth_space';

        const quizItemKey = `bag:${q.key || q.prompt.slice(0, 24)}`;
        state.attempts += 1;
        recordSkillAttempt(skillId, isCorrect, q.standard || (mission && mission.standard), quizItemKey);

        quizChoices.querySelectorAll('.quiz-choice-btn').forEach((btn) => {
            btn.disabled = true;
            if (btn.dataset.choice === q.answer) btn.classList.add('correct');
            else if (btn.dataset.choice === choice && !isCorrect) btn.classList.add('wrong');
        });

        if (isCorrect) {
            state.correct += 1;
            const lucky = Boolean(state.activeTools.lucky_clover);
            const reward = L.getMysteryReward(state.activeTools);
            state.cash += reward;
            let bonusNote = `+$${reward} Cash!`;
            if (lucky) {
                state.dynamite += 1;
                bonusNote += ' +1 🧨 Dynamite (Lucky Clover)!';
            }
            if (!state.isPracticeDrill && Profile && typeof Profile.clearMissedItem === 'function') {
                Profile.clearMissedItem('fossil_miner', `bag:${q.key || q.prompt.slice(0, 24)}`);
            }
            quizFeedback.textContent = `✅ Correct! ${bonusNote} ${q.explain || ''}`;
            if (sounds) sounds.playSuccess();
            speak(`Correct! ${q.explain || ''}`);
        } else {
            const missKey = `bag:${q.key || q.prompt.slice(0, 24)}`;
            const missRec = {
                key: missKey,
                label: q.prompt,
                prompt: q.prompt,
                answer: `${q.answer} — ${q.explain || ''}`,
                grade: state.grade,
                skillId,
                standard: q.standard || ''
            };
            state.runMissed.push(missRec);
            quizFeedback.textContent = `❌ Answer: ${q.answer}. ${q.explain || ''} ($0 bonus)`;
            if (sounds) sounds.playError();
            speak(`The answer is ${q.answer}. ${q.explain || ''}`);
        }

        updateHud();
        quizFeedback.classList.remove('hidden');
        quizNextBtn.classList.remove('hidden');
    }

    function closeMysteryQuiz() {
        if (state.subState !== 'MYSTERY_QUIZ' || !state.quizAnswered) return;
        stopSpeech();
        mysteryModal.classList.add('hidden');
        state.activeQuiz = null;
        if (checkOutOfHooksOrTime()) return;
        checkBonusVeinAndEarlyClear();
        if (state.subState !== 'MYSTERY_QUIZ') return;
        state.subState = 'DIGGING';
        state.lastTs = performance.now();
        state.rafId = requestAnimationFrame(tick);
    }
    quizNextBtn.addEventListener('click', closeMysteryQuiz);

    // Between-Stage Gear Shop
    function openGearShop() {
        cancelLoop();
        stopSpeech();
        state.subState = 'GEAR_SHOP';
        state.shopStock = L.generateShopStock(state.stage);
        renderGearShop();
        shopModal.classList.remove('hidden');
    }

    function renderGearShop() {
        const nextStage = state.stage + 1;
        const nextQuota = L.STAGE_QUOTAS[nextStage - 1] || 4500;
        const needed = Math.max(0, nextQuota - state.cash);
        shopTitle.textContent = `🛒 Stage ${state.stage} Cleared! Gear Shop`;
        shopCash.textContent = `$${state.cash}`;
        shopBudgetNote.textContent = needed > 0
            ? `Next Stage ${nextStage} Quota: $${nextQuota} (need $${needed} more — spend wisely!)`
            : `Next Stage ${nextStage} Quota: $${nextQuota} (already covered!)`;

        shopGrid.innerHTML = '';
        state.shopStock.forEach((tool) => {
            const owned = !tool.stackable && Boolean(state.nextStageTools[tool.id]);
            const canAfford = state.cash >= tool.price;
            const card = document.createElement('div');
            card.className = 'shop-item';
            card.innerHTML = `
                <div>
                    <div class="shop-item-head">
                        <span class="shop-item-name">${tool.icon} ${tool.name}</span>
                        <span class="shop-item-price">$${tool.price}</span>
                    </div>
                    <p class="shop-item-desc">${tool.desc}</p>
                </div>
            `;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'arcade-btn primary shop-buy-btn';
            btn.disabled = owned || !canAfford;
            btn.textContent = owned ? '✅ Packed for Next Stage' : (canAfford ? `Buy ($${tool.price})` : 'Not Enough Cash');
            btn.addEventListener('click', () => {
                const res = L.buyShopTool(state, tool);
                if (res.ok) {
                    if (sounds) sounds.playAction('shop');
                    if (FX) {
                        FX.react(btn, 'pop');
                        FX.burstAtElement(btn, 'sparkle');
                    }
                    updateHud();
                    renderGearShop();
                }
            });
            card.appendChild(btn);
            shopGrid.appendChild(card);
        });
    }

    shopNextBtn.addEventListener('click', () => {
        if (state.subState !== 'GEAR_SHOP') return;
        shopModal.classList.add('hidden');
        beginStage(state.stage + 1);
    });

    function checkOutOfHooksOrTime() {
        if (state.mode === 'timed' && state.timeLeft <= 0) {
            finishStage();
            return true;
        }
        if (state.mode === 'relaxed' && state.hooksLeft <= 0 && state.claw.phase === 'SWINGING') {
            finishStage();
            return true;
        }
        return false;
    }

    function finishStage() {
        cancelLoop();
        if (state.isPracticeDrill) {
            state.stagesCleared = 1;
            endRun(state.cash >= state.quota);
            return;
        }
        const outcome = L.evaluateStageEnd(state.stage, state.cash, state.quota);
        if (outcome === 'STAGE_CLEAR') {
            state.stagesCleared = state.stage;
            if (sounds) sounds.playAction('stamp');
            if (FX) FX.burstAtElement(hudStage, 'confetti');
            openGearShop();
            return;
        }
        if (outcome === 'VICTORY') {
            state.stagesCleared = L.TOTAL_STAGES;
            if (FX) FX.burstAtElement(hudStage, 'confetti');
            endRun(true);
            return;
        }
        endRun(false);
    }

    function endRun(isVictory) {
        cancelLoop();
        stopSpeech();
        hideAllSubModals();
        if (sounds && sounds.bgmController) sounds.bgmController.stop();
        state.subState = 'ENDED';

        const acc = state.attempts > 0 ? Math.round((state.correct / state.attempts) * 100) : 0;
        const validVictory = Boolean(isVictory) && state.attempts > 0;
        let starsEarned = 0;
        let farmSessionRes = null;

        if (!state.isPracticeDrill && Profile && typeof Profile.recordSession === 'function') {
            const sessionRes = Profile.recordSession({
                gameId: 'fossil_miner',
                score: state.cash,
                accuracy: acc,
                grade: state.grade,
                completed: validVictory,
                attempts: state.attempts,
                badgeId: validVictory ? 'fossil_miner' : null,
                missedItems: state.runMissed,
                skillBreakdown: state.skillBuckets,
                standardBreakdown: state.standardBuckets,
                scheduleUpdates: state.scheduleUpdates.length > 0 ? state.scheduleUpdates : null
            });
            starsEarned = (sessionRes && sessionRes.starsEarned) ? sessionRes.starsEarned : 0;
            farmSessionRes = sessionRes;
        }
        state.scheduleUpdates = [];

        if (validVictory) {
            if (sounds) sounds.playVictory();
            endTitle.textContent = state.isPracticeDrill ? '🔁 Practice Drill Complete!' : '🏆 5-Stage Expedition Complete!';
            endSubtitle.textContent = state.isPracticeDrill
                ? `Great practice! Reached $${state.cash} (uncredited drill).`
                : `You cleared all 5 deep CA NGSS strata with $${state.cash}!`;
        } else {
            if (sounds) sounds.playDefeat();
            endTitle.textContent = state.mode === 'timed' ? "⏰ Time's Up — Quota Missed" : '🪝 Out of Hooks — Quota Missed';
            endSubtitle.textContent = `Reached $${state.cash} of the $${state.quota} Stage ${state.stage} quota. Keep digging and try upgrading gear!`;
        }

        endCash.textContent = `$${state.cash}`;
        endAcc.textContent = `${acc}%`;
        endStages.textContent = state.isPracticeDrill ? `${state.stagesCleared} / 1` : `${state.stagesCleared} / ${L.TOTAL_STAGES}`;
        endStars.textContent = state.isPracticeDrill ? 'Practice' : `${starsEarned} ⭐`;

        if (state.runMissed.length > 0) {
            endMissedWrap.classList.remove('hidden');
            endMissedList.innerHTML = state.runMissed.map((m) =>
                `<div class="missed-pill"><strong>${m.prompt}</strong><br>${m.answer}</div>`
            ).join('');
            practiceDrillBtn.classList.remove('hidden');
        } else {
            endMissedWrap.classList.add('hidden');
            practiceDrillBtn.classList.add('hidden');
        }

        shell.end();
        shell.renderFarmRewardBar(state.isPracticeDrill ? { isPracticeDrill: true } : (farmSessionRes || {}));
        if (Shell && typeof Shell.applyMissionEndCta === 'function') {
            Shell.applyMissionEndCta(endModal, { endHubBtn: document.getElementById('end-hub-btn') });
        }
    }

    function startPracticeDrill() {
        // Focused 1-stage uncredited Practice Drill replaying the missed missions without mutating saved mode
        const bank = (window.ArcadeDB && window.ArcadeDB.FOSSIL_MINER_BANK) || [];
        const missedIds = new Set(state.runMissed.map((m) => String(m.key || '').split(':')[0]));
        const drillMissions = bank.filter((m) => m && m.grade === state.grade && missedIds.has(m.id));
        state.savedModeBeforeDrill = state.mode;
        state.mode = 'relaxed';
        syncSelectors();
        startExpedition(true, drillMissions.length > 0 ? drillMissions.slice(0, 1) : null);
    }

    // Main Canvas Loop
    function tick(ts) {
        if (state.subState !== 'DIGGING') return;
        const dt = Math.min(0.05, Math.max(0.001, (ts - state.lastTs) / 1000));
        state.lastTs = ts;

        updateSimulation(dt);
        if (state.subState !== 'DIGGING') return;
        renderPit();
        state.rafId = requestAnimationFrame(tick);
    }

    function updateTimer(dt) {
        if (state.mode === 'timed') {
            state.timeLeft -= dt;
            if (state.timeLeft <= 0) {
                state.timeLeft = 0;
                updateHud();
                finishStage();
                return false;
            }
        }
        if (state.scannerTimer > 0) state.scannerTimer = Math.max(0, state.scannerTimer - dt);
        if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
        return true;
    }

    function updateMoles(dt) {
        for (let i = 0; i < state.items.length; i++) {
            const it = state.items[i];
            if (it.kind === 'mole') {
                it.x += it.vx * dt;
                if (it.x <= it.minX) { it.x = it.minX; it.vx = Math.abs(it.vx); }
                if (it.x >= it.maxX) { it.x = it.maxX; it.vx = -Math.abs(it.vx); }
            }
        }
    }

    function updateEffects(dt) {
        state.particles = state.particles.filter((p) => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 260 * dt;
            p.life -= dt;
            return p.life > 0;
        });
        state.floatingTexts = state.floatingTexts.filter((f) => {
            f.y -= 36 * dt;
            f.life -= dt;
            return f.life > 0;
        });
    }

    function updateClaw(dt) {
        const claw = state.claw;
        if (claw.phase === 'SWINGING') {
            claw.angle += claw.swingDir * claw.swingSpeed * dt;
            if (claw.angle >= SWING_MAX) { claw.angle = SWING_MAX; claw.swingDir = -1; }
            if (claw.angle <= SWING_MIN) { claw.angle = SWING_MIN; claw.swingDir = 1; }
            state.aimedItem = raycastAimedItem();
            if (state.aimedItem) {
                const displayLbl = state.aimedItem.kind === 'boulder' && state.activeTools.geologist_book
                    ? 'Geode ($125)'
                    : state.aimedItem.label;
                magLabel.textContent = displayLbl;
            } else {
                magLabel.textContent = 'Empty rock — time your drop!';
            }
        } else if (claw.phase === 'EXTENDING') {
            claw.len += CLAW_EXTEND_SPEED * dt;
            const tip = getClawTip();
            if (tip.x < 16 || tip.x > CANVAS_W - 16 || tip.y > CANVAS_H - 14) {
                claw.phase = 'REELING';
                state.reelSfxTimer = 0;
            } else {
                for (let i = 0; i < state.items.length; i++) {
                    const it = state.items[i];
                    if (Math.hypot(tip.x - it.x, tip.y - it.y) <= (it.r || 24) + 8) {
                        if (it.kind === 'tnt') {
                            const { remaining, destroyed } = L.detonateTnt(state.items, it, BLAST_RADIUS);
                            state.items = remaining;
                            spawnBurst(it.x, it.y, '#ef4444', 32);
                            addFloatText(it.x, it.y - 16, `💥 TNT BOOM! (${destroyed.length})`, '#fca5a5');
                            state.shakeTimer = (FX && FX.getMode() !== 'rich') ? 0 : 0.35;
                            if (sounds) sounds.playAction('blast');
                            claw.phase = 'REELING';
                            claw.hooked = null;
                            checkBonusVeinAndEarlyClear();
                        } else {
                            claw.hooked = it;
                            state.items.splice(i, 1);
                            claw.phase = 'REELING';
                            state.reelSfxTimer = 0;
                            if (sounds) sounds.playAction(it.kind === 'mole' ? 'mole_squeak' : 'pin');
                        }
                        break;
                    }
                }
            }
        } else if (claw.phase === 'REELING') {
            const weight = claw.hooked ? (claw.hooked.weight || 1.5) : 0.7;
            const turbo = state.activeTools.turbo_winch ? 2.0 : 1.0;
            const speed = (CLAW_BASE_REEL_SPEED / weight) * turbo;
            claw.len -= speed * dt;

            state.reelSfxTimer -= dt;
            if (state.reelSfxTimer <= 0 && sounds) {
                const isHeavy = Boolean(claw.hooked && weight >= 2.5);
                sounds.playAction(isHeavy ? 'reel_heavy' : 'reel_light');
                state.reelSfxTimer = isHeavy ? 0.24 : 0.16;
            }

            if (claw.len <= CLAW_BASE_LEN) {
                claw.len = CLAW_BASE_LEN;
                claw.phase = 'SWINGING';
                const landed = claw.hooked;
                claw.hooked = null;
                if (landed) {
                    onItemSurfaced(landed);
                } else {
                    checkOutOfHooksOrTime();
                }
            }
        }
    }

    function updateSimulation(dt) {
        if (!updateTimer(dt)) return;
        updateMoles(dt);
        updateEffects(dt);
        updateClaw(dt);
        updateHud();
    }

    function drawEntity(it, x, y, isAimed) {
        const img = SPRITES[it.sprite];
        const drawSize = (it.r || 24) * 2.15;

        ctx.save();
        if (state.scannerTimer > 0 && state.scannerIds.has(it.id)) {
            ctx.beginPath();
            ctx.arc(x, y, (it.r || 24) + 9 + Math.sin(performance.now() / 120) * 3, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
            ctx.lineWidth = 3;
            ctx.stroke();
        }
        if (isAimed) {
            ctx.beginPath();
            ctx.arc(x, y, (it.r || 24) + 6, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([5, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        if (img && img.complete && img.naturalWidth > 0) {
            if (it.kind === 'mole' && it.vx < 0) {
                ctx.translate(x, y);
                ctx.scale(-1, 1);
                ctx.drawImage(img, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
            } else {
                ctx.drawImage(img, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
            }
        } else {
            ctx.beginPath();
            ctx.arc(x, y, it.r || 22, 0, Math.PI * 2);
            ctx.fillStyle = '#d97706';
            ctx.fill();
        }
        ctx.restore();

        // Neutral high-contrast pill badge (color never spoils target vs decoy)
        const label = it.kind === 'boulder' && state.activeTools.geologist_book ? 'Geode' : (it.label || '');
        if (!label) return;
        ctx.save();
        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        const textW = ctx.measureText(label).width;
        const padX = 8;
        const pillW = textW + padX * 2;
        const pillH = 20;
        const px = Math.max(4, Math.min(CANVAS_W - pillW - 4, x - pillW / 2));
        const py = Math.min(CANVAS_H - pillH - 2, y + (it.r || 24) - 2);

        ctx.fillStyle = isAimed ? '#fef3c7' : 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = isAimed ? '#f59e0b' : 'rgba(226, 232, 240, 0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(px, py, pillW, pillH, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isAimed ? '#1c1917' : '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, px + pillW / 2, py + pillH / 2 + 0.5);
        ctx.restore();
    }

    function renderPit() {
        const theme = STRATA_THEMES[(state.stage - 1) % STRATA_THEMES.length];
        ctx.save();
        if (state.shakeTimer > 0) {
            ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
        }

        // Sky strip
        ctx.fillStyle = theme.sky;
        ctx.fillRect(0, 0, CANVAS_W, SURFACE_Y);

        // Underground strata bands
        const pitH = CANVAS_H - SURFACE_Y;
        const bandH = pitH / theme.bands.length;
        theme.bands.forEach((col, idx) => {
            ctx.fillStyle = col;
            ctx.fillRect(0, SURFACE_Y + idx * bandH, CANVAS_W, bandH + 2);
            // Subtle strata divider line
            ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
            ctx.fillRect(0, SURFACE_Y + idx * bandH, CANVAS_W, 4);
        });

        // Surface turf/crust edge
        ctx.fillStyle = theme.top;
        ctx.fillRect(0, SURFACE_Y - 6, CANVAS_W, 12);

        // Surface Miner Rig
        const rigImg = SPRITES.rig;
        if (rigImg && rigImg.complete && rigImg.naturalWidth > 0) {
            ctx.drawImage(rigImg, ANCHOR_X - 42, 4, 84, 84);
        }

        // Aim-line dotted guide while swinging
        if (state.claw.phase === 'SWINGING') {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(ANCHOR_X, ANCHOR_Y);
            ctx.lineTo(ANCHOR_X + Math.cos(state.claw.angle) * 460, ANCHOR_Y + Math.sin(state.claw.angle) * 460);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 8]);
            ctx.stroke();
            ctx.restore();
        }

        // Draw buried items
        for (let i = 0; i < state.items.length; i++) {
            const it = state.items[i];
            drawEntity(it, it.x, it.y, state.claw.phase === 'SWINGING' && state.aimedItem === it);
        }

        // Rope & Claw
        const tip = getClawTip();
        ctx.save();
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ANCHOR_X, ANCHOR_Y);
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        // Draw hooked item at tip
        if (state.claw.hooked) {
            drawEntity(state.claw.hooked, tip.x, tip.y + 12, false);
        }

        // Claw prongs
        ctx.translate(tip.x, tip.y);
        ctx.rotate(state.claw.angle - Math.PI / 2);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-10, -2);
        ctx.lineTo(-14, 12);
        ctx.lineTo(-4, 16);
        ctx.moveTo(10, -2);
        ctx.lineTo(14, 12);
        ctx.lineTo(4, 16);
        ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Particles
        state.particles.forEach((p) => {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Floating feedback texts
        ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        state.floatingTexts.forEach((f) => {
            ctx.globalAlpha = Math.min(1, f.life);
            ctx.fillStyle = '#0f172a';
            ctx.fillText(f.text, f.x + 2, f.y + 2);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, f.x, f.y);
        });
        ctx.globalAlpha = 1;
        ctx.restore();
    }

    // Input handlers
    canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        launchClaw();
    });

    window.addEventListener('keydown', (e) => {
        if (state.subState === 'LAB_NOTE') {
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                closeLabNote();
            }
            return;
        }
        if (state.subState === 'MYSTERY_QUIZ') {
            if (!state.quizAnswered && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
                const idx = Number(e.code.replace('Digit', '')) - 1;
                const btns = quizChoices.querySelectorAll('.quiz-choice-btn');
                if (btns[idx]) {
                    e.preventDefault();
                    btns[idx].click();
                }
            } else if (state.quizAnswered && (e.code === 'Space' || e.code === 'Enter')) {
                e.preventDefault();
                closeMysteryQuiz();
            }
            return;
        }
        if (state.subState !== 'DIGGING') return;

        if (e.code === 'Space' || e.code === 'ArrowDown') {
            e.preventDefault();
            launchClaw();
        } else if (e.code === 'ArrowUp' || e.code === 'KeyD') {
            e.preventDefault();
            triggerDynamite();
        } else if (e.code === 'KeyP') {
            e.preventDefault();
            shell.togglePause();
        }
    });

    // Init
    syncSelectors();
    syncAudioButtons();
    refreshPracticeBanner();
    renderPit();
})();
