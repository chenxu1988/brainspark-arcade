(function (global) {
    'use strict';

    const FULL_VIEWBOX = { x: 0, y: 0, w: 959, h: 593 };
    const EAST_VIEWBOX = { x: 676, y: 34, w: 282, h: 558 };
    const TIER_RANK = { bronze: 1, silver: 2, gold: 3 };

    // -------------------------------------------------------------------------
    // Pure Logic Seam (window.UsStatesEngine) — unit-tested in scripts/test-us-states.js
    // -------------------------------------------------------------------------
    function shuffleWithRng(list, rng = Math.random) {
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function getAllowedModes(grade) {
        return Number(grade) === 3 ? ['identify', 'locate'] : ['identify', 'locate', 'recall'];
    }

    function getGradePool(bank, grade, regionId = null) {
        const g = Number(grade);
        const anchorSet = new Set(bank.grade3Anchors || []);
        return (bank.states || []).filter((st) => {
            if (g === 3 && !anchorSet.has(st.id)) return false;
            if (regionId && st.region !== regionId) return false;
            return true;
        });
    }

    function isCapitalAllowed(bank, grade, stateId) {
        const g = Number(grade);
        if (g <= 3) return false;
        if (g === 4) return (bank.grade4Capitals || []).includes(stateId);
        return true;
    }

    function normalizeAnswerText(str) {
        return String(str || '')
            .toLowerCase()
            .replace(/[.\-']/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .replace(/^st\s+/, 'saint ');
    }

    function levenshtein(a, b) {
        if (a === b) return 0;
        const m = a.length;
        const n = b.length;
        if (m === 0) return n;
        if (n === 0) return m;
        let prev = new Array(n + 1);
        let curr = new Array(n + 1);
        for (let j = 0; j <= n; j++) prev[j] = j;
        for (let i = 1; i <= m; i++) {
            curr[0] = i;
            for (let j = 1; j <= n; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
            }
            const tmp = prev;
            prev = curr;
            curr = tmp;
        }
        return prev[n];
    }

    function buildLetterDiff(inputStr, targetStr) {
        const typed = String(inputStr || '').trim();
        const target = String(targetStr || '');
        const maxLen = Math.max(typed.length, target.length);
        const diff = [];
        for (let i = 0; i < maxLen; i++) {
            const tc = target[i] || '';
            const ic = typed[i] || '';
            if (tc && ic && tc.toLowerCase() === ic.toLowerCase()) {
                diff.push({ char: tc, status: 'ok' });
            } else if (tc && !ic) {
                diff.push({ char: tc, status: 'miss' });
            } else if (!tc && ic) {
                diff.push({ char: ic, status: 'bad' });
            } else {
                diff.push({ char: tc, typed: ic, status: 'bad' });
            }
        }
        return diff;
    }

    function evaluateRecall(input, target, allValidTargets = [], strictMode = false) {
        const inputNorm = normalizeAnswerText(input);
        const targetNorm = normalizeAnswerText(target);
        if (!inputNorm) {
            return { correct: false, exact: false, closeMatch: false, collision: false, diff: buildLetterDiff('', target) };
        }
        if (inputNorm === targetNorm) {
            return { correct: true, exact: true, closeMatch: false, collision: false, diff: [] };
        }
        if (strictMode) {
            return { correct: false, exact: false, closeMatch: false, collision: false, diff: buildLetterDiff(input, target) };
        }
        // Collision guard: never accept a typo that exactly matches another valid state or capital
        for (let i = 0; i < allValidTargets.length; i++) {
            const otherNorm = normalizeAnswerText(allValidTargets[i]);
            if (otherNorm && otherNorm !== targetNorm && otherNorm === inputNorm) {
                return { correct: false, exact: false, closeMatch: false, collision: true, diff: buildLetterDiff(input, target) };
            }
        }
        if (targetNorm.length >= 5 && levenshtein(inputNorm, targetNorm) <= 1) {
            return { correct: true, exact: false, closeMatch: true, collision: false, diff: [] };
        }
        return { correct: false, exact: false, closeMatch: false, collision: false, diff: buildLetterDiff(input, target) };
    }

    function buildHintMask(target, level) {
        const words = String(target || '').split(' ');
        const lvl = Number(level) || 0;
        if (lvl <= 0) return '';
        let extraRevealed = false;
        return words.map((w) => {
            return w.split('').map((ch, idx) => {
                if (!/[A-Za-z]/.test(ch)) return ch;
                if (lvl === 1) return '_';
                if (idx === 0) return ch;
                if (lvl >= 3 && !extraRevealed && idx === 1) {
                    extraRevealed = true;
                    return ch;
                }
                return '_';
            }).join(' ');
        }).join('   ');
    }

    function buildIdentifyChoices(bank, state, promptKind = 'state', rng = Math.random) {
        if (promptKind === 'region') {
            const regionObj = bank.regions.find((r) => r.id === state.region);
            const correct = regionObj ? regionObj.name : state.region;
            const others = shuffleWithRng(
                bank.regions.filter((r) => r.id !== state.region).map((r) => r.name),
                rng
            ).slice(0, 3);
            return shuffleWithRng([correct, ...others], rng);
        }

        const field = promptKind === 'capital' ? 'capital' : 'name';
        const correct = state[field];
        const byId = new Map(bank.states.map((s) => [s.id, s]));
        const picked = [];
        const used = new Set([correct]);

        const tryAdd = (st) => {
            if (!st || picked.length >= 3) return;
            const val = st[field];
            if (val && !used.has(val)) {
                used.add(val);
                picked.push(val);
            }
        };

        // 1. Real geographic neighbors first
        shuffleWithRng(state.neighbors || [], rng).forEach((nId) => tryAdd(byId.get(nId)));
        // 2. Same-region states (covers AK, HI, ME, FL, SC, WA, RI)
        shuffleWithRng(bank.states.filter((s) => s.region === state.region && s.id !== state.id), rng).forEach(tryAdd);
        // 3. Fallback across all states if ever needed
        if (picked.length < 3) {
            shuffleWithRng(bank.states.filter((s) => s.id !== state.id), rng).forEach(tryAdd);
        }

        return shuffleWithRng([correct, ...picked.slice(0, 3)], rng);
    }

    function makeMissedEntry(state, skill, grade) {
        const safeSkill = skill || 'locate';
        const key = `${state.id}:${safeSkill}`;
        const labelMap = {
            identify: `Identify ${state.name} (${state.id})`,
            region: `Region of ${state.name} (${state.id})`,
            locate: `Locate ${state.name} (${state.id})`,
            state: `Spell State: ${state.name} (${state.id})`,
            capital: `Capital of ${state.name} (${state.id})`
        };
        const answer = safeSkill === 'capital' ? state.capital : state.name;
        return {
            key,
            item: `${labelMap[safeSkill] || state.name} — ${answer}`,
            answer,
            meta: { stateId: state.id, skill: safeSkill, region: state.region, grade: Number(grade) }
        };
    }

    function isMissedEntryValidForGrade(bank, entry, grade) {
        if (!entry) return false;
        const g = Number(grade);
        const rawKey = String(entry.key || '');
        const parts = rawKey.split(':');
        const stateId = (entry.meta && entry.meta.stateId) || parts[0];
        const skill = (entry.meta && entry.meta.skill) || parts[1] || 'locate';
        const state = (bank.states || []).find((s) => s.id === stateId);
        if (!state) return false;

        if (g === 3) {
            if (!(bank.grade3Anchors || []).includes(stateId)) return false;
            if (skill === 'capital' || skill === 'state') return false;
            return true;
        }
        if (g === 4) {
            if (skill === 'capital' && !isCapitalAllowed(bank, 4, stateId)) return false;
            return true;
        }
        return true;
    }

    function buildQuestionItem(bank, state, grade, mode, recallFocus = 'capital', rng = Math.random) {
        const g = Number(grade);
        if (mode === 'identify') {
            let promptKind = 'state';
            if (g === 3 && rng() < 0.3) {
                promptKind = 'region';
            } else if (g === 5 && rng() < 0.45) {
                promptKind = 'capital';
            } else if (g === 4 && isCapitalAllowed(bank, 4, state.id) && rng() < 0.35) {
                promptKind = 'capital';
            }
            return {
                state,
                mode: 'identify',
                skill: promptKind === 'capital' ? 'capital' : (promptKind === 'region' ? 'region' : 'identify'),
                promptKind,
                choices: buildIdentifyChoices(bank, state, promptKind, rng),
                isMissedReview: false
            };
        }
        if (mode === 'locate') {
            let promptKind = 'state';
            if (g === 5 && rng() < 0.4) {
                promptKind = 'capital';
            } else if (g === 4 && isCapitalAllowed(bank, 4, state.id) && rng() < 0.3) {
                promptKind = 'capital';
            }
            return {
                state,
                mode: 'locate',
                skill: 'locate',
                promptKind,
                isMissedReview: false
            };
        }
        // Recall
        const useCapital = (g === 5 && recallFocus === 'capital');
        return {
            state,
            mode: 'recall',
            skill: useCapital ? 'capital' : 'state',
            promptKind: useCapital ? 'capital' : 'state',
            isMissedReview: false
        };
    }

    function buildExamQueue(bank, mode, skill, promptKind, rng) {
        const ordered = [];
        bank.regions.forEach((reg) => {
            const regStates = shuffleWithRng(bank.states.filter((s) => s.region === reg.id), rng);
            regStates.forEach((st) => {
                ordered.push({
                    state: st,
                    mode,
                    skill,
                    promptKind,
                    regionCheckpointAfter: false,
                    isMissedReview: false
                });
            });
            if (ordered.length > 0) ordered[ordered.length - 1].regionCheckpointAfter = reg.name;
        });
        if (ordered.length > 0) ordered[ordered.length - 1].regionCheckpointAfter = false;
        return ordered;
    }

    function buildRunQueue(bank, options, rng = Math.random) {
        const grade = Number(options.grade || 5);
        const runType = options.runType || 'region';
        const mode = getAllowedModes(grade).includes(options.mode) ? options.mode : 'identify';
        const recallFocus = grade === 5 ? (options.recallFocus || 'capital') : 'state';
        const byId = new Map(bank.states.map((s) => [s.id, s]));

        if (runType === 'practice_drill') {
            return (options.drillItems || []).map((it) => ({ ...it, isMissedReview: true }));
        }

        if (runType === 'exam_locate') {
            return buildExamQueue(bank, 'locate', 'locate', 'state', rng);
        }

        if (runType === 'exam_recall') {
            return buildExamQueue(bank, 'recall', 'capital', 'capital', rng);
        }

        if (runType === 'smart_review') {
            const validMissed = (options.missedItems || []).filter((e) => isMissedEntryValidForGrade(bank, e, grade));
            const queue = [];
            const usedKeys = new Set();

            validMissed.slice(0, 10).forEach((entry) => {
                const parts = String(entry.key || '').split(':');
                const stateId = (entry.meta && entry.meta.stateId) || parts[0];
                const skill = (entry.meta && entry.meta.skill) || parts[1] || 'locate';
                const st = byId.get(stateId);
                if (!st) return;
                usedKeys.add(`${st.id}:${skill}`);

                if (skill === 'locate') {
                    queue.push({ state: st, mode: 'locate', skill: 'locate', promptKind: 'state', isMissedReview: true, missedKey: entry.key });
                } else if (skill === 'capital') {
                    if (grade === 5) {
                        queue.push({ state: st, mode: 'recall', skill: 'capital', promptKind: 'capital', isMissedReview: true, missedKey: entry.key });
                    } else {
                        queue.push({ state: st, mode: 'identify', skill: 'capital', promptKind: 'capital', choices: buildIdentifyChoices(bank, st, 'capital', rng), isMissedReview: true, missedKey: entry.key });
                    }
                } else if (skill === 'state') {
                    queue.push({ state: st, mode: 'recall', skill: 'state', promptKind: 'state', isMissedReview: true, missedKey: entry.key });
                } else if (skill === 'region') {
                    queue.push({ state: st, mode: 'identify', skill: 'region', promptKind: 'region', choices: buildIdentifyChoices(bank, st, 'region', rng), isMissedReview: true, missedKey: entry.key });
                } else {
                    queue.push({ state: st, mode: 'identify', skill: 'identify', promptKind: 'state', choices: buildIdentifyChoices(bank, st, 'state', rng), isMissedReview: true, missedKey: entry.key });
                }
            });

            // Pad to 10 items from active grade pool
            const pool = shuffleWithRng(getGradePool(bank, grade), rng);
            let idx = 0;
            while (queue.length < 10 && idx < pool.length) {
                const st = pool[idx++];
                const q = buildQuestionItem(bank, st, grade, mode, recallFocus, rng);
                if (!usedKeys.has(`${st.id}:${q.skill}`)) {
                    usedKeys.add(`${st.id}:${q.skill}`);
                    queue.push(q);
                }
            }
            return queue;
        }

        if (runType === 'quick') {
            const pool = shuffleWithRng(getGradePool(bank, grade), rng).slice(0, 10);
            return pool.map((st) => buildQuestionItem(bank, st, grade, mode, recallFocus, rng));
        }

        // Default: Region Leg (all grade-eligible states in selected region once)
        const regionStates = shuffleWithRng(getGradePool(bank, grade, options.regionId), rng);
        return regionStates.map((st) => buildQuestionItem(bank, st, grade, mode, recallFocus, rng));
    }

    function computeRunOutcome({ correctCount, totalCount, attemptCount, timedOut, isExam }) {
        const total = Math.max(0, Number(totalCount) || 0);
        const attempts = Math.max(0, Number(attemptCount) || 0);
        const correct = Math.max(0, Number(correctCount) || 0);
        const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

        if (timedOut || attempts === 0 || total === 0) {
            return { completed: false, accuracy, stars: 0, tier: null, reason: timedOut ? 'timeout' : 'incomplete' };
        }

        if (isExam) {
            if (correct >= 45) return { completed: true, accuracy, stars: 3, tier: 'gold', reason: 'pass' };
            if (correct >= 40) return { completed: true, accuracy, stars: 2, tier: 'silver', reason: 'pass' };
            if (correct >= 35) return { completed: true, accuracy, stars: 1, tier: 'bronze', reason: 'pass' };
            return { completed: false, accuracy, stars: 0, tier: null, reason: 'low_accuracy' };
        }

        if (accuracy >= 90) return { completed: true, accuracy, stars: 3, tier: 'gold', reason: 'pass' };
        if (accuracy >= 80) return { completed: true, accuracy, stars: 2, tier: 'silver', reason: 'pass' };
        if (accuracy >= 70) return { completed: true, accuracy, stars: 1, tier: 'bronze', reason: 'pass' };
        return { completed: false, accuracy, stars: 0, tier: null, reason: 'low_accuracy' };
    }

    function buildSpokenPrompt(item) {
        if (!item || !item.state) return '';
        const st = item.state;
        const mode = item.mode || item.skill;
        const spokenState = st.ttsState || st.name;
        const spokenCapital = st.ttsCapital || st.capital;

        if (mode === 'locate') {
            if (item.promptKind === 'capital') {
                return `Find the state whose capital is ${spokenCapital} on the map.`;
            }
            return `Find ${spokenState} on the map.`;
        }
        if (mode === 'identify') {
            if (item.promptKind === 'region') {
                return `Which US region is this highlighted state in?`;
            }
            if (item.promptKind === 'capital') {
                return `What is the capital of ${spokenState}?`;
            }
            return `Which state is highlighted on the map?`;
        }
        if (item.promptKind === 'capital') {
            return `Type the capital of ${spokenState}.`;
        }
        return `Type the name of this highlighted state.`;
    }

    global.UsStatesEngine = {
        getAllowedModes,
        getGradePool,
        isCapitalAllowed,
        normalizeAnswerText,
        levenshtein,
        evaluateRecall,
        buildHintMask,
        buildIdentifyChoices,
        makeMissedEntry,
        isMissedEntryValidForGrade,
        buildRunQueue,
        computeRunOutcome,
        buildSpokenPrompt
    };

    // Stop here in headless Node unit test environments
    if (typeof document === 'undefined') return;

    // -------------------------------------------------------------------------
    // Browser Runtime — Variant B Passport Split Desk + CC0 SVG + ArcadeShell
    // -------------------------------------------------------------------------
    const bank = global.ArcadeDB && global.ArcadeDB.usStatesBank;
    if (!bank) return;

    const eastCoastSet = new Set(bank.eastCoastCluster);
    const allValidTargets = bank.states.flatMap((s) => [s.name, s.capital]);
    const stateById = new Map(bank.states.map((s) => [s.id, s]));
    const regionById = new Map(bank.regions.map((r) => [r.id, r]));

    // Road-trip BGM + warm major-key ChiptuneSequencer fallback
    const BGM_TRACKS = {
        main: {
            src: '../../assets/audio/bgm-fraction.mp3',
            volume: 0.26,
            bpm: 112,
            leadWave: 'triangle',
            leadVol: 0.036,
            bassVol: 0.024,
            lead: [
                'G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', '-',
                'C5', 'E5', 'G5', 'E5', 'D5', 'B4', 'G4', '-'
            ],
            bass: [
                'G2', '-', 'D3', '-', 'G2', '-', 'D3', '-',
                'C3', '-', 'G2', '-', 'D3', '-', 'G2', '-'
            ]
        }
    };

    const sound = new global.ArcadeAudio.BaseSoundManager(BGM_TRACKS, 'main');

    // DOM references
    const els = {
        scoreVal: document.getElementById('score-val'),
        stepVal: document.getElementById('step-val'),
        accVal: document.getElementById('acc-val'),
        streakVal: document.getElementById('streak-val'),
        timedHud: document.getElementById('timed-hud'),
        timedVal: document.getElementById('timed-val'),
        voiceToggle: document.getElementById('voice-toggle'),
        bgmToggle: document.getElementById('bgm-toggle'),
        soundToggle: document.getElementById('sound-toggle'),
        hudPauseBtn: document.getElementById('hud-pause-btn'),

        runBadge: document.getElementById('run-badge'),
        runTitle: document.getElementById('run-title'),
        modePill: document.getElementById('mode-pill'),
        smartReviewPill: document.getElementById('smart-review-pill'),
        hearPromptBtn: document.getElementById('hear-prompt-btn'),
        promptText: document.getElementById('prompt-text'),
        promptSub: document.getElementById('prompt-sub'),

        identifyControls: document.getElementById('identify-controls'),
        locateControls: document.getElementById('locate-controls'),
        recallControls: document.getElementById('recall-controls'),
        hintSlots: document.getElementById('hint-slots'),
        recallInput: document.getElementById('recall-input'),
        recallSubmitBtn: document.getElementById('recall-submit-btn'),
        recallHintBtn: document.getElementById('recall-hint-btn'),
        recallStrictBadge: document.getElementById('recall-strict-badge'),

        feedbackCard: document.getElementById('feedback-card'),
        feedbackStatus: document.getElementById('feedback-status'),
        feedbackPostal: document.getElementById('feedback-postal'),
        feedbackDetail: document.getElementById('feedback-detail'),
        feedbackDiff: document.getElementById('feedback-diff'),
        nextStopBtn: document.getElementById('next-stop-btn'),

        zoomToggleBtn: document.getElementById('zoom-toggle-btn'),
        mascotTip: document.getElementById('mascot-tip'),
        zoomBanner: document.getElementById('zoom-banner'),
        usMapSvg: document.getElementById('us-map-svg'),
        statesLayer: document.getElementById('states-layer'),
        mapPinLayer: document.getElementById('map-pin-layer'),
        mapPin: document.getElementById('map-pin'),
        pipReturnBtn: document.getElementById('pip-return-btn'),
        pipStatesLayer: document.getElementById('pip-states-layer'),

        startScreen: document.getElementById('start-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        checkpointScreen: document.getElementById('checkpoint-screen'),
        checkpointTitle: document.getElementById('checkpoint-title'),
        checkpointBody: document.getElementById('checkpoint-body'),
        checkpointContinueBtn: document.getElementById('checkpoint-continue-btn'),
        endScreen: document.getElementById('end-screen'),

        gradeSelect: document.getElementById('grade-select'),
        modeSelector: document.getElementById('mode-selector'),
        timedToggle: document.getElementById('timed-toggle'),
        strictToggleWrap: document.getElementById('strict-toggle-wrap'),
        strictSpellingToggle: document.getElementById('strict-spelling-toggle'),
        recallFocusWrap: document.getElementById('recall-focus-wrap'),
        stampProgressVal: document.getElementById('stamp-progress-val'),
        recommendedHint: document.getElementById('recommended-hint'),
        regionGrid: document.getElementById('region-grid'),
        startQuickTripBtn: document.getElementById('start-quick-trip-btn'),
        startExamLocateBtn: document.getElementById('start-exam-locate-btn'),
        startExamRecallBtn: document.getElementById('start-exam-recall-btn'),

        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        endAwardImg: document.getElementById('end-award-img'),
        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        endStars: document.getElementById('end-stars'),
        endScore: document.getElementById('end-score'),
        endAcc: document.getElementById('end-acc'),
        endCorrect: document.getElementById('end-correct'),
        endTime: document.getElementById('end-time'),
        endMissedWrap: document.getElementById('end-missed-wrap'),
        endMissedList: document.getElementById('end-missed-list'),
        practiceDrillBtn: document.getElementById('practice-drill-btn'),
        playAgainBtn: document.getElementById('play-again-btn'),
        endMenuBtn: document.getElementById('end-menu-btn')
    };

    // Runtime state
    let selectedGrade = 5;
    let selectedMode = 'identify';
    let selectedRecallFocus = 'capital';
    let lastRunConfig = null;

    let queue = [];
    let stepIndex = 0;
    let phase = 'ANSWERING'; // 'ANSWERING' | 'FEEDBACK' | 'CHECKPOINT'
    let score = 0;
    let streak = 0;
    let correctCount = 0;
    let attemptCount = 0;
    let hintLevel = 0;
    let runMissedEntries = [];
    let runDrillItems = [];
    let skillBreakdown = {};
    let standardBreakdown = {};
    let scheduleUpdates = [];
    let fastTrackG5Tier = false;
    let isTimedRun = false;
    let remainingSeconds = 0;
    let elapsedSeconds = 0;
    let timerHandle = null;

    let zoomState = 'full'; // 'full' | 'east'
    let currentVb = { ...FULL_VIEWBOX };
    let zoomRafId = null;

    const FX = global.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle');
    }

    const shell = global.ArcadeShell.create({
        gameId: 'us_states',
        modalMode: 'active',
        sound,
        canPause: () => phase !== 'CHECKPOINT',
        elements: {
            menuScreen: els.startScreen,
            pauseModal: els.pauseScreen,
            endModal: els.endScreen,
            pauseBtn: els.hudPauseBtn,
            resumeBtn: els.resumeBtn,
            pauseMenuBtn: els.pauseMenuBtn,
            endMenuBtn: els.endMenuBtn
        },
        onPause() {
            stopActiveTimers();
            cancelZoomAnim();
            sound.stopSpeech();
            sound.bgmController.stop();
        },
        onResume() {
            if (sound.bgmEnabled) sound.bgmController.start();
            if (phase === 'ANSWERING') startActiveTimers();
        },
        onReturnToMenu() {
            cleanupRuntimeState();
            els.checkpointScreen.classList.remove('active');
            renderStartMenu();
        }
    });

    // -------------------------------------------------------------------------
    // Persistence helpers (per-grade Passport Stamps via ArcadeProfile.getGameData)
    // -------------------------------------------------------------------------
    function getDefaultPassportStore() {
        const emptyRegions = () => ({ west: null, southwest: null, midwest: null, southeast: null, northeast: null });
        return {
            3: { regions: emptyRegions(), exams: {}, masteredStates: {} },
            4: { regions: emptyRegions(), exams: { locate50: { bestScore: 0, tier: null, bestSeconds: null } }, masteredStates: {} },
            5: {
                regions: emptyRegions(),
                exams: {
                    locate50: { bestScore: 0, tier: null, bestSeconds: null },
                    recall50: { bestScore: 0, tier: null, bestSeconds: null }
                },
                masteredStates: {}
            }
        };
    }

    function loadPassportStore() {
        const fallback = getDefaultPassportStore();
        const saved = global.ArcadeProfile ? global.ArcadeProfile.getGameData('us_states', null) : null;
        if (!saved || typeof saved !== 'object') return fallback;
        [3, 4, 5].forEach((g) => {
            if (!saved[g]) saved[g] = fallback[g];
            if (!saved[g].regions) saved[g].regions = fallback[g].regions;
            if (!saved[g].exams) saved[g].exams = fallback[g].exams;
            if (!saved[g].masteredStates) saved[g].masteredStates = {};
        });
        return saved;
    }

    function savePassportStore(store) {
        if (global.ArcadeProfile && typeof global.ArcadeProfile.setGameData === 'function') {
            global.ArcadeProfile.setGameData('us_states', store);
        }
    }

    function upgradeTier(current, next) {
        if (!next) return current || null;
        if (!current) return next;
        return (TIER_RANK[next] || 0) > (TIER_RANK[current] || 0) ? next : current;
    }

    // -------------------------------------------------------------------------
    // Map Initialization & Smooth East Coast Zoom
    // -------------------------------------------------------------------------
    function initSvgMap() {
        const paths = els.statesLayer.querySelectorAll('.state-path');
        paths.forEach((p) => {
            const code = p.getAttribute('data-state');
            const st = stateById.get(code);
            if (!st) return;
            const reg = regionById.get(st.region);
            p.setAttribute('data-region', st.region);
            // Zero-spoiler aria-label: region only, never state name
            p.setAttribute('aria-label', `${reg ? reg.name : st.region} Region State`);

            p.addEventListener('click', () => handleMapStateClick(code));
            p.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleMapStateClick(code);
                }
            });
        });

        // Clone clean paths into PiP mini-map
        els.pipStatesLayer.innerHTML = '';
        paths.forEach((p) => {
            const clone = p.cloneNode(false);
            clone.removeAttribute('id');
            clone.removeAttribute('tabindex');
            clone.removeAttribute('role');
            clone.removeAttribute('aria-label');
            els.pipStatesLayer.appendChild(clone);
        });
    }

    function cancelZoomAnim() {
        if (zoomRafId !== null) {
            cancelAnimationFrame(zoomRafId);
            zoomRafId = null;
        }
    }

    function setZoomState(targetState, instant = false) {
        const next = targetState === 'east' ? 'east' : 'full';
        const targetVb = next === 'east' ? EAST_VIEWBOX : FULL_VIEWBOX;
        zoomState = next;

        els.zoomBanner.classList.toggle('hidden', next !== 'east');
        els.pipReturnBtn.classList.toggle('hidden', next !== 'east');
        els.zoomToggleBtn.textContent = next === 'east'
            ? '🗺️ Return to Full US Map (Z)'
            : '🔍 Zoom East Coast (Z)';

        cancelZoomAnim();
        if (instant || (FX && FX.getMode() !== 'rich')) {
            currentVb = { ...targetVb };
            els.usMapSvg.setAttribute('viewBox', `${currentVb.x} ${currentVb.y} ${currentVb.w} ${currentVb.h}`);
            return;
        }

        const startVb = { ...currentVb };
        const duration = 260;
        const startTime = performance.now();

        function tick(now) {
            const t = Math.min(1, (now - startTime) / duration);
            const ease = 1 - Math.pow(1 - t, 3);
            currentVb = {
                x: startVb.x + (targetVb.x - startVb.x) * ease,
                y: startVb.y + (targetVb.y - startVb.y) * ease,
                w: startVb.w + (targetVb.w - startVb.w) * ease,
                h: startVb.h + (targetVb.h - startVb.h) * ease
            };
            els.usMapSvg.setAttribute(
                'viewBox',
                `${currentVb.x.toFixed(1)} ${currentVb.y.toFixed(1)} ${currentVb.w.toFixed(1)} ${currentVb.h.toFixed(1)}`
            );
            if (t < 1) {
                zoomRafId = requestAnimationFrame(tick);
            } else {
                zoomRafId = null;
            }
        }
        zoomRafId = requestAnimationFrame(tick);
    }

    function clearMapHighlights() {
        els.statesLayer.querySelectorAll('.state-path').forEach((p) => {
            p.classList.remove('target-highlight', 'correct-highlight', 'wrong-highlight', 'dimmed');
        });
        els.mapPinLayer.classList.add('hidden');
    }

    function placePinOnState(stateId) {
        const pathEl = els.statesLayer.querySelector(`path[data-state="${stateId}"]`);
        if (!pathEl || typeof pathEl.getBBox !== 'function') return;
        try {
            const box = pathEl.getBBox();
            const cx = box.x + box.width / 2;
            const cy = box.y + box.height / 2;
            els.mapPin.setAttribute('transform', `translate(${cx.toFixed(1)}, ${cy.toFixed(1)})`);
            els.mapPinLayer.classList.remove('hidden');
        } catch {
            // Ignore hidden SVG getBBox edge case
        }
    }

    // -------------------------------------------------------------------------
    // Timers & Teardown
    // -------------------------------------------------------------------------
    function stopActiveTimers() {
        timerHandle = null;
        shell.clearAllTimers();
    }

    function startActiveTimers() {
        stopActiveTimers();
        timerHandle = shell.setInterval(() => {
            if (shell.getState() !== 'PLAYING' || phase !== 'ANSWERING') return;
            elapsedSeconds += 1;
            if (isTimedRun) {
                remainingSeconds = Math.max(0, remainingSeconds - 1);
                renderHud();
                if (remainingSeconds <= 0) {
                    finishRun(true);
                }
            }
        }, 1000);
    }

    function cleanupRuntimeState() {
        stopActiveTimers();
        cancelZoomAnim();
        sound.stopSpeech();
        clearMapHighlights();
        setZoomState('full', true);
        phase = 'ANSWERING';
        hintLevel = 0;
        skillBreakdown = {};
        fastTrackG5Tier = false;
        window.ArcadeShell.updateFastTrackHud(false);
    }

    function formatTime(secs) {
        const s = Math.max(0, Math.floor(Number(secs) || 0));
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return `${m}:${String(rem).padStart(2, '0')}`;
    }

    function getGradeMissedItems(grade) {
        const rawMissed = global.ArcadeProfile ? global.ArcadeProfile.getMissedItems('us_states') : [];
        return rawMissed.filter((e) => isMissedEntryValidForGrade(bank, e, grade));
    }

    function launchSmartReview(grade = selectedGrade) {
        const gradeMissed = getGradeMissedItems(grade);
        if (!gradeMissed.length) return;
        startRun({
            runType: 'smart_review',
            grade,
            mode: selectedMode,
            recallFocus: selectedRecallFocus,
            timed: false,
            strictSpelling: false,
            missedItems: gradeMissed
        });
    }
    function renderStartMenu() {
        els.gradeSelect.value = String(selectedGrade);
        const allowed = getAllowedModes(selectedGrade);
        if (!allowed.includes(selectedMode)) selectedMode = 'identify';

        els.modeSelector.querySelectorAll('.pill-btn').forEach((btn) => {
            const m = btn.getAttribute('data-mode');
            const isAllowed = allowed.includes(m);
            btn.disabled = !isAllowed;
            btn.classList.toggle('active', m === selectedMode);
        });

        const showRecallOpts = selectedMode === 'recall' && selectedGrade >= 4;
        els.strictToggleWrap.classList.toggle('hidden', !showRecallOpts);
        els.recallFocusWrap.classList.toggle('hidden', !(selectedMode === 'recall' && selectedGrade === 5));
        els.recallFocusWrap.querySelectorAll('.pill-btn').forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-focus') === selectedRecallFocus);
        });

        els.startExamLocateBtn.classList.toggle('hidden', selectedGrade < 4);
        els.startExamRecallBtn.classList.toggle('hidden', selectedGrade < 5);

        // Render 0/5 Passport Stamps for active grade
        const store = loadPassportStore();
        const gradeData = store[selectedGrade];
        const earnedCount = bank.regions.filter((r) => Boolean(gradeData.regions[r.id])).length;
        els.stampProgressVal.textContent = `${earnedCount}/5`;

        const nextRec = bank.regions.find((r) => !gradeData.regions[r.id]) || bank.regions[0];
        els.recommendedHint.textContent = earnedCount === 5
            ? 'All 5 Stamps Earned! Ready for Grand Tour!'
            : `Recommended Next: ${nextRec.name}`;

        els.regionGrid.innerHTML = '';
        bank.regions.forEach((reg) => {
            const tier = gradeData.regions[reg.id] || 'unearned';
            const count = getGradePool(bank, selectedGrade, reg.id).length;
            const isRec = earnedCount < 5 && nextRec && nextRec.id === reg.id;

            const card = document.createElement('button');
            card.type = 'button';
            card.className = `region-card${isRec ? ' recommended' : ''}`;
            card.innerHTML = `
                <div class="stamp-wrap ${tier}">
                    <img src="${reg.stampSprite}" alt="${reg.name} Stamp">
                </div>
                <span class="region-name">${reg.name}</span>
                <span class="region-count">${count} states</span>
                <span class="tier-tag ${tier}">${tier === 'unearned' ? 'Start Leg' : tier}</span>
            `;
            card.addEventListener('click', () => {
                startRun({
                    runType: 'region',
                    regionId: reg.id,
                    grade: selectedGrade,
                    mode: selectedMode,
                    recallFocus: selectedRecallFocus,
                    timed: els.timedToggle.checked,
                    strictSpelling: els.strictSpellingToggle.checked
                });
            });
            els.regionGrid.appendChild(card);
        });

        // Smart Review banner via ArcadeShell
        if (global.ArcadeShell && typeof global.ArcadeShell.renderPracticeBanner === 'function') {
            const gradeMissed = getGradeMissedItems(selectedGrade);
            global.ArcadeShell.renderPracticeBanner({
                bannerId: 'practice-missed-banner',
                count: gradeMissed.length,
                active: gradeMissed.length > 0,
                hideWhenEmpty: true,
                formatText: (c) => `🎯 Smart Review Ready (${c} missed stop${c === 1 ? '' : 's'} — Click to review!)`
            });
        }
    }

    // -------------------------------------------------------------------------
    // Run Lifecycle
    // -------------------------------------------------------------------------
    function startRun(config) {
        cleanupRuntimeState();
        standardBreakdown = {};
        scheduleUpdates = [];
        const grade = Number(config.grade || selectedGrade);
        const isExam = config.runType === 'exam_locate' || config.runType === 'exam_recall';
        const isDrill = config.runType === 'practice_drill';
        const ftActive = !isDrill && window.ArcadeShell.isSkillFastTracked('social_geography', grade);
        fastTrackG5Tier = grade === 5 && ftActive;
        const effectiveRecallFocus = fastTrackG5Tier
            ? (Math.random() < 0.75 ? 'capital' : 'state')
            : config.recallFocus;
        lastRunConfig = {
            ...config,
            strictSpelling: fastTrackG5Tier ? true : config.strictSpelling,
            recallFocus: effectiveRecallFocus
        };

        queue = buildRunQueue(bank, {
            runType: config.runType,
            regionId: config.regionId,
            grade,
            mode: config.mode,
            recallFocus: effectiveRecallFocus,
            missedItems: config.missedItems,
            drillItems: config.drillItems
        });

        if (config.runType === 'quick' && config.mode === 'identify' && global.ArcadeDB && typeof global.ArcadeDB.expandUsStatesTemplates === 'function') {
            const expanded = global.ArcadeDB.expandUsStatesTemplates(grade, 4, (Date.now() & 0xffff) + grade);
            const tplItems = expanded
                .map((tpl) => {
                    const st = stateById.get(tpl.stateId);
                    if (!st) return null;
                    const skill = tpl.templateId.includes('capital') ? 'capital' : (tpl.templateId.includes('region') ? 'region' : 'identify');
                    return {
                        state: st,
                        mode: 'identify',
                        skill,
                        promptKind: skill === 'capital' ? 'capital' : (skill === 'region' ? 'region' : 'state'),
                        choices: tpl.choices,
                        templateId: tpl.templateId,
                        templatePrompt: tpl.prompt,
                        templateAnswer: tpl.answer,
                        templateExplain: tpl.explanation || tpl.explain || '',
                        isMissedReview: false
                    };
                })
                .filter(Boolean)
                .slice(0, 3);
            if (tplItems.length > 0 && queue.length >= tplItems.length) {
                queue = [...tplItems, ...queue.slice(0, queue.length - tplItems.length)];
            }
        }

        if (!isExam && !isDrill && global.ArcadeShell && typeof global.ArcadeShell.buildPacedQueue === 'function' && queue.length > 1) {
            const missedPart = queue.filter((it) => it.isMissedReview);
            const freshPart = queue
                .filter((it) => !it.isMissedReview)
                .map((it) => ({ ...it, grade, skillId: 'social_geography' }));
            const paced = global.ArcadeShell.buildPacedQueue({
                gameId: 'us_states',
                grade,
                count: queue.length,
                missedItems: missedPart.map((it) => ({ ...it, grade, skillId: 'social_geography' })),
                freshItems: freshPart,
                practiceMode: config.runType === 'smart_review',
                resolveKey: (it) => `${it.state && it.state.id}:${it.skill || 'locate'}`
            });
            if (paced.length === queue.length) {
                queue = paced;
            }
        }

        if (ftActive && (grade === 3 || grade === 4) && !isExam && config.runType !== 'smart_review') {
            const nextGrade = grade + 1;
            const nextMode = (config.mode === 'recall' && nextGrade >= 4) ? 'recall' : (config.mode === 'locate' ? 'locate' : 'identify');
            const boostQueue = buildRunQueue(bank, {
                runType: config.runType,
                regionId: config.regionId,
                grade: nextGrade,
                mode: nextMode,
                recallFocus: config.recallFocus
            });
            queue = queue.map((item, idx) => {
                if (!item.isMissedReview && idx % 2 === 1 && boostQueue.length > 0) {
                    const pick = boostQueue[idx % boostQueue.length];
                    if (grade === 3 && pick.mode === 'recall') return item;
                    return { ...pick, isFastTrack: true };
                }
                return item;
            });
        } else if (fastTrackG5Tier) {
            queue = queue.map(item => {
                if (item.mode === 'recall') {
                    const useCap = Math.random() < 0.75;
                    return {
                        ...item,
                        skill: useCap ? 'capital' : 'state',
                        promptKind: useCap ? 'capital' : 'state',
                        isFastTrack: true
                    };
                }
                return { ...item, isFastTrack: true };
            });
        }
        window.ArcadeShell.updateFastTrackHud(fastTrackG5Tier);

        if (!queue.length) {
            renderStartMenu();
            return;
        }

        stepIndex = 0;
        phase = 'ANSWERING';
        score = 0;
        streak = 0;
        correctCount = 0;
        attemptCount = 0;
        hintLevel = 0;
        runMissedEntries = [];
        runDrillItems = [];
        elapsedSeconds = 0;

        isTimedRun = Boolean(config.timed && !isExam && config.runType !== 'practice_drill' && config.runType !== 'smart_review');
        remainingSeconds = config.runType === 'quick' ? 120 : 90;
        els.timedHud.style.display = isTimedRun ? '' : 'none';

        // Desk header metadata
        const regName = config.regionId && regionById.get(config.regionId) ? regionById.get(config.regionId).name : '';
        if (config.runType === 'exam_locate') {
            els.runBadge.textContent = `GRAND TOUR EXAM · G${grade}`;
            els.runTitle.textContent = '50 States Locate Exam';
        } else if (config.runType === 'exam_recall') {
            els.runBadge.textContent = `GRAND TOUR EXAM · G${grade}`;
            els.runTitle.textContent = '50 Capitals Recall Exam';
        } else if (config.runType === 'quick') {
            els.runBadge.textContent = `ALL-US QUICK TRIP · G${grade}`;
            els.runTitle.textContent = '10-Stop Road Trip';
        } else if (config.runType === 'smart_review') {
            els.runBadge.textContent = `SMART REVIEW · G${grade}`;
            els.runTitle.textContent = 'Missed Stops Review';
        } else if (config.runType === 'practice_drill') {
            els.runBadge.textContent = `PRACTICE DRILL · G${grade}`;
            els.runTitle.textContent = 'Missed Stops Drill';
        } else {
            els.runBadge.textContent = `${regName.toUpperCase()} LEG · G${grade}`;
            els.runTitle.textContent = `${regName} Region Leg`;
        }

        shell.start();
        sound.playGameStart('quest');
        if (sound.bgmEnabled) sound.bgmController.start();
        renderCurrentQuestion();
        startActiveTimers();
    }

    function renderHud() {
        els.scoreVal.textContent = String(score);
        els.stepVal.textContent = `${Math.min(stepIndex + 1, queue.length)}/${queue.length}`;
        const acc = attemptCount > 0 ? Math.round((correctCount / attemptCount) * 100) : 100;
        els.accVal.textContent = `${acc}%`;
        els.streakVal.textContent = String(streak);
        if (isTimedRun) {
            els.timedVal.textContent = formatTime(remainingSeconds);
        }
    }

    function renderCurrentQuestion() {
        const item = queue[stepIndex];
        if (!item) {
            finishRun(false);
            return;
        }

        phase = 'ANSWERING';
        hintLevel = 0;
        clearMapHighlights();
        els.feedbackCard.classList.add('hidden');
        els.feedbackCard.classList.remove('ok', 'close', 'err');
        els.feedbackDiff.classList.add('hidden');
        els.smartReviewPill.classList.toggle('hidden', !item.isMissedReview);
        window.ArcadeShell.updateFastTrackHud(Boolean(item.isFastTrack || fastTrackG5Tier));

        // Dim out-of-region states lightly on Region Legs to help focus
        if (lastRunConfig && lastRunConfig.runType === 'region' && lastRunConfig.regionId) {
            els.statesLayer.querySelectorAll('.state-path').forEach((p) => {
                const st = stateById.get(p.getAttribute('data-state'));
                if (st && st.region !== lastRunConfig.regionId) {
                    p.classList.add('dimmed');
                }
            });
        }

        // Zoom framing: Identify/Recall frame East Coast targets & reset to Full US otherwise;
        // Locate always starts on Full US so zoom never spoils whether target is on the East Coast.
        if (item.mode === 'identify' || item.mode === 'recall') {
            setZoomState(eastCoastSet.has(item.state.id) ? 'east' : 'full');
        } else if (zoomState !== 'full') {
            setZoomState('full');
        }

        // Hide all mode panels then show active one
        els.identifyControls.classList.add('hidden');
        els.locateControls.classList.add('hidden');
        els.recallControls.classList.add('hidden');

        const isExam = lastRunConfig && (lastRunConfig.runType === 'exam_locate' || lastRunConfig.runType === 'exam_recall');

        if (item.mode === 'identify') {
            els.modePill.textContent = '1 · IDENTIFY';
            const pathEl = els.statesLayer.querySelector(`path[data-state="${item.state.id}"]`);
            if (pathEl) pathEl.classList.add('target-highlight');
            placePinOnState(item.state.id);

            if (item.templatePrompt) {
                els.promptText.textContent = item.templatePrompt;
                els.promptSub.textContent = 'Press 1–4 or click your answer below.';
            } else if (item.promptKind === 'region') {
                els.promptText.textContent = 'Which US region is this highlighted state in?';
                els.promptSub.textContent = 'Press 1–4 or click a region below.';
            } else if (item.promptKind === 'capital') {
                els.promptText.textContent = `What is the capital of ${item.state.name}?`;
                els.promptSub.textContent = 'Press 1–4 or click the capital below.';
            } else {
                els.promptText.textContent = 'Which state is highlighted on the map?';
                els.promptSub.textContent = 'Press 1–4 or click the state name below.';
            }

            els.identifyControls.innerHTML = '';
            (item.choices || []).forEach((choice, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'mcq-btn';
                btn.setAttribute('data-choice-idx', String(idx));
                btn.innerHTML = `<span class="mcq-key">${idx + 1}</span><span>${choice}</span>`;
                btn.addEventListener('click', () => gradeIdentify(idx));
                els.identifyControls.appendChild(btn);
            });
            els.identifyControls.classList.remove('hidden');
            els.mascotTip.textContent = 'Look closely at the neighboring states for clues!';
        } else if (item.mode === 'locate') {
            els.modePill.textContent = isExam ? 'EXAM · LOCATE' : '2 · LOCATE';
            if (item.promptKind === 'capital') {
                els.promptText.textContent = `Find the state whose capital is ${item.state.capital}.`;
                els.promptSub.textContent = 'Click the matching state on the US map.';
            } else {
                els.promptText.textContent = `Find ${item.state.name} on the map.`;
                els.promptSub.textContent = 'Click the state on the map (East Coast clicks zoom in first).';
            }
            els.locateControls.classList.remove('hidden');
            els.mascotTip.textContent = 'Click the East Coast cluster to zoom in before picking tiny states!';
        } else {
            els.modePill.textContent = isExam ? 'EXAM · RECALL' : '3 · RECALL';
            const pathEl = els.statesLayer.querySelector(`path[data-state="${item.state.id}"]`);
            if (pathEl) pathEl.classList.add('target-highlight');
            placePinOnState(item.state.id);

            const strictOn = isExam || fastTrackG5Tier || Boolean(lastRunConfig && lastRunConfig.strictSpelling);
            els.recallStrictBadge.classList.toggle('hidden', !strictOn);
            els.recallHintBtn.classList.toggle('hidden', Boolean(isExam || fastTrackG5Tier));
            els.recallHintBtn.textContent = '💡 Hint (0/3)';
            els.recallHintBtn.disabled = false;
            els.hintSlots.classList.add('hidden');
            els.hintSlots.textContent = '';

            if (item.promptKind === 'capital') {
                els.promptText.textContent = `Type the capital of ${item.state.name}:`;
                els.promptSub.textContent = strictOn ? 'Exact spelling required.' : 'Forgiving practice spelling is ON.';
                els.recallInput.placeholder = 'Type capital name...';
            } else {
                els.promptText.textContent = 'Type the name of this highlighted state:';
                els.promptSub.textContent = strictOn ? 'Exact spelling required.' : 'Forgiving practice spelling is ON.';
                els.recallInput.placeholder = 'Type state name...';
            }
            els.recallInput.value = '';
            els.recallInput.disabled = false;
            els.recallSubmitBtn.disabled = false;
            els.recallControls.classList.remove('hidden');
            els.mascotTip.textContent = isExam
                ? 'Exam mode: Strict Spelling ON, no hints. You got this!'
                : 'Stuck? Use up to 3 Letter-Slot Hints!';
            setTimeout(() => {
                if (shell.getState() === 'PLAYING' && phase === 'ANSWERING') {
                    els.recallInput.focus();
                }
            }, 30);
        }

        renderHud();

        // Voice Narration: auto-read in Identify & Locate (non-Exam); on-demand only in Recall & Exam
        if (!isExam && (item.mode === 'identify' || item.mode === 'locate')) {
            sound.speak(buildSpokenPrompt(item), false);
        }
    }

    // -------------------------------------------------------------------------
    // Grading Handlers
    // -------------------------------------------------------------------------
    function handleMapStateClick(stateId) {
        if (shell.getState() !== 'PLAYING' || phase !== 'ANSWERING') return;
        const item = queue[stepIndex];
        if (!item || item.mode !== 'locate') return;

        // Two-step smooth East Coast zoom: first click zooms in without grading or losing prompt state
        if (zoomState === 'full' && eastCoastSet.has(stateId)) {
            sound.playAction('pin');
            setZoomState('east');
            els.mascotTip.textContent = 'Zoomed into East Coast! Click your state, or press Z / click mini-map to return.';
            return;
        }

        const isCorrect = stateId === item.state.id;
        const clickedPath = els.statesLayer.querySelector(`path[data-state="${stateId}"]`);
        const targetPath = els.statesLayer.querySelector(`path[data-state="${item.state.id}"]`);

        if (isCorrect) {
            if (targetPath) targetPath.classList.add('correct-highlight');
            placePinOnState(item.state.id);
            sound.playAction('pin');
        } else {
            if (clickedPath) clickedPath.classList.add('wrong-highlight');
            if (targetPath) targetPath.classList.add('correct-highlight');
            placePinOnState(item.state.id);
        }

        const clickedState = stateById.get(stateId);
        const detail = isCorrect
            ? buildFactSummary(item.state, selectedGrade)
            : `You clicked ${clickedState ? clickedState.name : stateId}. Correct answer: ${buildFactSummary(item.state, selectedGrade)}`;

        recordAnswerResult(item, { correct: isCorrect, closeMatch: false, hinted: false, detail });
    }

    function gradeIdentify(choiceIdx) {
        if (shell.getState() !== 'PLAYING' || phase !== 'ANSWERING') return;
        const item = queue[stepIndex];
        if (!item || item.mode !== 'identify') return;

        const chosen = item.choices[choiceIdx];
        const expected = item.templateAnswer || (item.promptKind === 'region'
            ? (regionById.get(item.state.region) ? regionById.get(item.state.region).name : item.state.region)
            : (item.promptKind === 'capital' ? item.state.capital : item.state.name));
        const isCorrect = chosen === expected;

        els.identifyControls.querySelectorAll('.mcq-btn').forEach((btn, idx) => {
            btn.disabled = true;
            if (item.choices[idx] === expected) btn.classList.add('correct');
            else if (idx === choiceIdx && !isCorrect) btn.classList.add('wrong');
        });

        const pathEl = els.statesLayer.querySelector(`path[data-state="${item.state.id}"]`);
        if (pathEl) {
            pathEl.classList.remove('target-highlight');
            pathEl.classList.add(isCorrect ? 'correct-highlight' : 'wrong-highlight');
        }

        const detail = item.templateExplain || buildFactSummary(item.state, selectedGrade);
        recordAnswerResult(item, { correct: isCorrect, closeMatch: false, hinted: false, detail });
    }

    function gradeRecallSubmit(ev) {
        if (ev) ev.preventDefault();
        if (shell.getState() !== 'PLAYING' || phase !== 'ANSWERING') return;
        const item = queue[stepIndex];
        if (!item || item.mode !== 'recall') return;

        const isExam = lastRunConfig && lastRunConfig.runType === 'exam_recall';
        const strictOn = isExam || Boolean(lastRunConfig && lastRunConfig.strictSpelling);
        const target = item.promptKind === 'capital' ? item.state.capital : item.state.name;
        const rawInput = els.recallInput.value;
        const verdict = evaluateRecall(rawInput, target, allValidTargets, strictOn);

        els.recallInput.disabled = true;
        els.recallSubmitBtn.disabled = true;
        els.recallHintBtn.disabled = true;

        const pathEl = els.statesLayer.querySelector(`path[data-state="${item.state.id}"]`);
        if (pathEl) {
            pathEl.classList.remove('target-highlight');
            pathEl.classList.add(verdict.correct ? 'correct-highlight' : 'wrong-highlight');
        }

        let detail = buildFactSummary(item.state, selectedGrade);
        if (verdict.closeMatch) {
            detail = `Close! Spelled: ${target}. ${detail}`;
        } else if (verdict.collision) {
            detail = `That matches a different state or capital! Correct answer: ${target}.`;
        } else if (!verdict.correct) {
            detail = `Correct spelling: ${target}. ${detail}`;
        }

        recordAnswerResult(item, {
            correct: verdict.correct,
            closeMatch: verdict.closeMatch,
            hinted: hintLevel > 0,
            diff: verdict.diff,
            detail
        });
    }

    function buildFactSummary(state, grade) {
        const reg = regionById.get(state.region);
        const regLabel = reg ? reg.name : state.region;
        if (isCapitalAllowed(bank, grade, state.id)) {
            return `${state.name} (${state.id}) — Capital: ${state.capital} · ${regLabel} Region`;
        }
        return `${state.name} (${state.id}) — ${regLabel} Region`;
    }

    function recordAnswerResult(item, { correct, closeMatch, hinted, diff, detail }) {
        phase = 'FEEDBACK';
        attemptCount += 1;
        sound.stopSpeech();
        const isDrillRun = Boolean(lastRunConfig && lastRunConfig.runType === 'practice_drill');
        if (!isDrillRun) {
            if (!skillBreakdown.social_geography) skillBreakdown.social_geography = { correct: 0, total: 0 };
            skillBreakdown.social_geography.total += 1;
            if (correct) skillBreakdown.social_geography.correct += 1;
            const gNum = Number((lastRunConfig && lastRunConfig.grade) || selectedGrade) || 5;
            const std = (item.state && item.state.standard && item.state.standard[gNum])
                || (gNum === 3 ? 'HSS.3.1' : (gNum === 4 ? 'HSS.4.1' : 'HSS.5.9'));
            if (std) {
                if (!standardBreakdown[std]) standardBreakdown[std] = { correct: 0, total: 0 };
                standardBreakdown[std].total += 1;
                if (correct) standardBreakdown[std].correct += 1;
            }
            if (item.state && item.state.id) {
                scheduleUpdates.push({
                    key: `us_states:g${gNum}:${item.state.id}:${item.skill || 'locate'}`,
                    gameId: 'us_states',
                    grade: gNum,
                    standard: std,
                    skillId: 'social_geography',
                    correct: Boolean(correct)
                });
            }
        }

        if (correct) {
            correctCount += 1;
            streak += 1;
            const pts = closeMatch || hinted ? 75 : 100 + Math.min(50, streak * 10);
            score += pts;

            if (item.mode === 'recall' && (closeMatch || hinted)) {
                // Soft review: hinted or "Close!" answers count for momentum but queue into post-run Practice Drill
                runDrillItems.push(item);
            }

            if (streak >= 3 && streak % 3 === 0) sound.playStreak(streak);
            else sound.playSuccess();

            if (FX) {
                const pinAnchor = els.mapPinLayer && !els.mapPinLayer.classList.contains('hidden')
                    ? els.mapPinLayer
                    : (els.feedbackCard || els.scoreVal);
                FX.react(els.feedbackCard, 'pop');
                FX.burstAtElement(pinAnchor, 'star');
                FX.floatAtElement(pinAnchor, `+${pts}`);
                FX.flyToTarget(pinAnchor, els.scoreVal, { icon: '📍', count: 2 });
                if (streak >= 3 && streak % 3 === 0) {
                    FX.burstAtElement(els.streakVal, 'star');
                    FX.floatAtElement(els.streakVal, `🔥 ${streak}x!`);
                }
            }

            // Clear Smart Review missed item only on clean first-try correct (not hinted or typo)
            if (item.isMissedReview && item.missedKey && !hinted && !closeMatch && global.ArcadeProfile) {
                global.ArcadeProfile.clearMissedItem('us_states', item.missedKey);
            }

            // Record mastered flag in per-grade Passport store
            if (!closeMatch && !hinted && lastRunConfig && lastRunConfig.runType !== 'practice_drill') {
                const store = loadPassportStore();
                const g = Number(lastRunConfig.grade || selectedGrade);
                const m = store[g].masteredStates[item.state.id] || {};
                m[item.skill] = true;
                store[g].masteredStates[item.state.id] = m;
                savePassportStore(store);
            }
        } else {
            streak = 0;
            sound.playError();
            if (FX && els.feedbackCard) FX.react(els.feedbackCard, 'shake');
            runMissedEntries.push(makeMissedEntry(item.state, item.skill, lastRunConfig ? lastRunConfig.grade : selectedGrade));
            runDrillItems.push(item);
        }

        // Render feedback card
        els.feedbackCard.classList.remove('hidden', 'ok', 'close', 'err');
        if (correct && (closeMatch || hinted)) {
            els.feedbackCard.classList.add('close');
            els.feedbackStatus.textContent = closeMatch ? 'Close! Check Spelling' : 'Correct (Hint Used)';
        } else if (correct) {
            els.feedbackCard.classList.add('ok');
            els.feedbackStatus.textContent = '✅ Stamped!';
        } else {
            els.feedbackCard.classList.add('err');
            els.feedbackStatus.textContent = '❌ Not Quite';
        }

        els.feedbackPostal.textContent = item.state.id;
        els.feedbackDetail.textContent = detail;

        if (!correct && Array.isArray(diff) && diff.length > 0) {
            els.feedbackDiff.innerHTML = diff.map((d) => {
                const cls = d.status === 'ok' ? 'diff-ok' : (d.status === 'miss' ? 'diff-miss' : 'diff-bad');
                return `<span class="${cls}">${d.char === ' ' ? '&nbsp;' : d.char}</span>`;
            }).join('');
            els.feedbackDiff.classList.remove('hidden');
        } else {
            els.feedbackDiff.classList.add('hidden');
        }

        els.nextStopBtn.textContent = stepIndex + 1 >= queue.length ? 'Finish Trip (Enter) →' : 'Next Stop (Enter) →';
        renderHud();
    }

    function advanceToNextStop() {
        if (shell.getState() !== 'PLAYING' || phase !== 'FEEDBACK') return;
        const current = queue[stepIndex];
        stepIndex += 1;

        if (stepIndex >= queue.length) {
            finishRun(false);
            return;
        }

        // Optional 5-region checkpoint pause in 50-State Grand Tour Exams
        if (current && current.regionCheckpointAfter) {
            phase = 'CHECKPOINT';
            els.checkpointTitle.textContent = `🛣️ ${current.regionCheckpointAfter} Region Complete!`;
            els.checkpointBody.textContent = `Progress: ${stepIndex}/${queue.length} stops · Score so far: ${correctCount}/${stepIndex} correct. Take a quick breather before the next region!`;
            els.checkpointScreen.classList.add('active');
            if (FX) FX.burstAtElement(els.checkpointTitle || els.scoreVal, 'confetti');
            return;
        }

        renderCurrentQuestion();
    }

    // -------------------------------------------------------------------------
    // End Screen & Persistence (PLAT-7 Integrity)
    // -------------------------------------------------------------------------
    function finishRun(timedOut) {
        stopActiveTimers();
        cancelZoomAnim();
        sound.stopSpeech();

        const cfg = lastRunConfig || { runType: 'region', grade: selectedGrade };
        const isDrill = cfg.runType === 'practice_drill';
        const isExam = cfg.runType === 'exam_locate' || cfg.runType === 'exam_recall';
        const outcome = computeRunOutcome({
            correctCount,
            totalCount: queue.length,
            attemptCount,
            timedOut: Boolean(timedOut),
            isExam
        });

        let stampAwarded = false;
        let sessionRes = null;
        if (!isDrill && global.ArcadeProfile) {
            const hasBreakdown = Object.keys(skillBreakdown).length > 0;
            const hasStdBreakdown = Object.keys(standardBreakdown).length > 0;
            sessionRes = global.ArcadeProfile.recordSession({
                gameId: 'us_states',
                score,
                accuracy: outcome.accuracy,
                completed: outcome.completed,
                attempts: attemptCount,
                grade: Number(cfg.grade || selectedGrade),
                badgeId: 'us_navigator',
                missedItems: runMissedEntries,
                masteryThresholds: { bronze: 70, silver: 80, gold: 90 },
                skillBreakdown: hasBreakdown ? skillBreakdown : null,
                standardBreakdown: hasStdBreakdown ? standardBreakdown : null,
                scheduleUpdates: scheduleUpdates.length > 0 ? scheduleUpdates : null
            });

            if (outcome.completed && outcome.tier) {
                const store = loadPassportStore();
                const g = Number(cfg.grade || selectedGrade);
                if (cfg.runType === 'region' && cfg.regionId) {
                    store[g].regions[cfg.regionId] = upgradeTier(store[g].regions[cfg.regionId], outcome.tier);
                    stampAwarded = true;
                } else if (isExam) {
                    const examKey = cfg.runType === 'exam_recall' ? 'recall50' : 'locate50';
                    const prev = store[g].exams[examKey] || { bestScore: 0, tier: null, bestSeconds: null };
                    prev.bestScore = Math.max(prev.bestScore || 0, correctCount);
                    prev.tier = upgradeTier(prev.tier, outcome.tier);
                    if (prev.bestSeconds === null || elapsedSeconds < prev.bestSeconds) {
                        prev.bestSeconds = elapsedSeconds;
                    }
                    store[g].exams[examKey] = prev;
                    stampAwarded = true;
                }
                savePassportStore(store);
            }
        }

        // End modal visuals & audio (PLAT-7: Defeat never plays Victory)
        if (isDrill) {
            els.endAwardImg.src = '../../assets/us-states-mascot.png';
            els.endTitle.textContent = '🎯 Practice Drill Complete!';
            els.endSubtitle.textContent = 'Great review! Ready to try the full leg again?';
            els.endStars.textContent = '🎯';
            sound.playSuccess();
        } else if (!outcome.completed) {
            els.endAwardImg.src = '../../assets/us-states-mascot.png';
            els.endTitle.textContent = timedOut ? "⏱️ Time's Up!" : '🧭 Keep Practicing!';
            els.endSubtitle.textContent = timedOut
                ? 'Timer ran out — review your missed stops and try again!'
                : 'Score 70% or higher to earn your Passport Stamp.';
            els.endStars.textContent = '☆☆☆';
            sound.playDefeat();
        } else {
            if (isExam) {
                els.endAwardImg.src = '../../assets/us-states-seal-grand-tour.png';
                els.endTitle.textContent = `🏆 Grand Tour ${outcome.tier.toUpperCase()} Seal!`;
            } else if (cfg.runType === 'region' && cfg.regionId && regionById.get(cfg.regionId)) {
                els.endAwardImg.src = regionById.get(cfg.regionId).stampSprite;
                els.endTitle.textContent = `🛂 ${regionById.get(cfg.regionId).name} ${outcome.tier.toUpperCase()} Stamp!`;
            } else {
                els.endAwardImg.src = '../../assets/us-states-passport.png';
                els.endTitle.textContent = '🚗 Road Trip Complete!';
            }
            els.endSubtitle.textContent = `You earned ${outcome.stars} Star${outcome.stars === 1 ? '' : 's'} with ${outcome.accuracy}% accuracy!`;
            els.endStars.textContent = '⭐'.repeat(outcome.stars) + '☆'.repeat(3 - outcome.stars);
            if (stampAwarded) sound.playAction('stamp');
            sound.playVictory();
        }

        els.endScore.textContent = String(score);
        els.endAcc.textContent = `${outcome.accuracy}%`;
        els.endCorrect.textContent = `${correctCount}/${queue.length}`;
        els.endTime.textContent = formatTime(elapsedSeconds);

        // Missed items + 1-click Practice Drill
        if (runDrillItems.length > 0) {
            els.endMissedList.innerHTML = '';
            runDrillItems.forEach((it) => {
                const pill = document.createElement('span');
                pill.className = 'missed-pill';
                const capText = isCapitalAllowed(bank, cfg.grade || selectedGrade, it.state.id)
                    ? ` · ${it.state.capital}`
                    : '';
                pill.textContent = `${it.state.name} (${it.state.id})${capText}`;
                els.endMissedList.appendChild(pill);
            });
            els.endMissedWrap.classList.remove('hidden');
        } else {
            els.endMissedWrap.classList.add('hidden');
        }

        shell.end();
        shell.renderFarmRewardBar(isDrill ? { isPracticeDrill: true } : (sessionRes || {}));
    }

    // -------------------------------------------------------------------------
    // Event Listeners
    // -------------------------------------------------------------------------
    els.gradeSelect.addEventListener('change', () => {
        selectedGrade = Number(els.gradeSelect.value) || 5;
        renderStartMenu();
    });

    els.modeSelector.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            selectedMode = btn.getAttribute('data-mode');
            renderStartMenu();
        });
    });

    els.recallFocusWrap.querySelectorAll('.pill-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
            selectedRecallFocus = btn.getAttribute('data-focus');
            renderStartMenu();
        });
    });

    els.startQuickTripBtn.addEventListener('click', () => {
        startRun({
            runType: 'quick',
            grade: selectedGrade,
            mode: selectedMode,
            recallFocus: selectedRecallFocus,
            timed: els.timedToggle.checked,
            strictSpelling: els.strictSpellingToggle.checked
        });
    });

    els.startExamLocateBtn.addEventListener('click', () => {
        startRun({ runType: 'exam_locate', grade: selectedGrade, mode: 'locate', timed: false, strictSpelling: false });
    });

    els.startExamRecallBtn.addEventListener('click', () => {
        startRun({ runType: 'exam_recall', grade: 5, mode: 'recall', recallFocus: 'capital', timed: false, strictSpelling: true });
    });

    els.recallControls.addEventListener('submit', gradeRecallSubmit);

    els.recallHintBtn.addEventListener('click', () => {
        if (shell.getState() !== 'PLAYING' || phase !== 'ANSWERING') return;
        const item = queue[stepIndex];
        if (!item || item.mode !== 'recall' || hintLevel >= 3) return;
        hintLevel += 1;
        const target = item.promptKind === 'capital' ? item.state.capital : item.state.name;
        els.hintSlots.textContent = buildHintMask(target, hintLevel);
        els.hintSlots.classList.remove('hidden');
        els.recallHintBtn.textContent = `💡 Hint (${hintLevel}/3)`;
        if (hintLevel >= 3) els.recallHintBtn.disabled = true;
        sound.playClick();
    });

    els.hearPromptBtn.addEventListener('click', () => {
        const item = queue[stepIndex];
        if (!item) return;
        sound.speak(buildSpokenPrompt(item), true);
    });

    els.nextStopBtn.addEventListener('click', advanceToNextStop);

    els.zoomToggleBtn.addEventListener('click', () => {
        sound.playAction('pin');
        setZoomState(zoomState === 'east' ? 'full' : 'east');
    });

    els.pipReturnBtn.addEventListener('click', () => {
        sound.playAction('pin');
        setZoomState('full');
    });

    els.checkpointContinueBtn.addEventListener('click', () => {
        els.checkpointScreen.classList.remove('active');
        renderCurrentQuestion();
    });

    els.practiceDrillBtn.addEventListener('click', () => {
        if (!runDrillItems.length) return;
        startRun({
            runType: 'practice_drill',
            grade: lastRunConfig ? lastRunConfig.grade : selectedGrade,
            mode: selectedMode,
            drillItems: runDrillItems.slice()
        });
    });

    els.playAgainBtn.addEventListener('click', () => {
        if (lastRunConfig) startRun(lastRunConfig);
        else renderStartMenu();
    });

    // Audio toggles (aligned with BaseSoundManager API in shared/audio.js)
    els.voiceToggle.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        if (!sound.voiceEnabled) sound.stopSpeech();
        sound.saveAudioPrefs();
        sound.syncAudioButtons();
    });
    els.bgmToggle.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        if (sound.bgmEnabled) {
            sound.init();
            sound.bgmController.start();
        } else {
            sound.bgmController.stop();
        }
        sound.saveAudioPrefs();
        sound.syncAudioButtons();
    });
    els.soundToggle.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        sound.saveAudioPrefs();
        sound.syncAudioButtons();
    });

    const practiceBannerEl = document.getElementById('practice-missed-banner');
    if (practiceBannerEl) {
        practiceBannerEl.style.cursor = 'pointer';
        practiceBannerEl.addEventListener('click', () => launchSmartReview(selectedGrade));
    }

    // Keyboard shortcuts (1-4 Identify, Enter Next, Z East Coast zoom; Esc handled by ArcadeShell)
    document.addEventListener('keydown', (e) => {
        if (shell.getState() !== 'PLAYING') return;
        const activeTag = document.activeElement && document.activeElement.tagName;
        const typingInInput = activeTag === 'INPUT' || activeTag === 'TEXTAREA';

        if (phase === 'FEEDBACK' && e.key === 'Enter') {
            e.preventDefault();
            advanceToNextStop();
            return;
        }
        if (phase === 'CHECKPOINT' && e.key === 'Enter') {
            e.preventDefault();
            els.checkpointScreen.classList.remove('active');
            renderCurrentQuestion();
            return;
        }
        if (typingInInput) return;

        if ((e.key === 'z' || e.key === 'Z') && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            sound.playAction('pin');
            setZoomState(zoomState === 'east' ? 'full' : 'east');
            return;
        }

        if (phase === 'ANSWERING' && ['1', '2', '3', '4'].includes(e.key)) {
            const item = queue[stepIndex];
            if (item && item.mode === 'identify') {
                e.preventDefault();
                gradeIdentify(Number(e.key) - 1);
            }
        }
    });

    // -------------------------------------------------------------------------
    // Initial Bootstrap (?grade=3|4|5 & ?practice=missed/1 deep-linking)
    // -------------------------------------------------------------------------
    initSvgMap();
    sound.syncAudioButtons();
    const initialGradeRaw = global.ArcadeProfile ? global.ArcadeProfile.getGradeParam() : null;
    const initialGrade = Number(initialGradeRaw);
    selectedGrade = [3, 4, 5].includes(initialGrade) ? initialGrade : 5;
    renderStartMenu();

    sound.armAutoStart(() => shell.getState() === 'PLAYING');

    const wantsPractice = global.ArcadeProfile && global.ArcadeProfile.getPracticeParam();
    if (wantsPractice) {
        launchSmartReview(selectedGrade);
    }
})(typeof window !== 'undefined' ? window : globalThis);
