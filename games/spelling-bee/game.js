(function (global) {
    'use strict';

    const GAME_ID = 'spelling_bee';
    const SKILL_ID = 'ela_typing_spelling';
    const BADGE_ID = 'spelling_bee';
    const DEFAULT_RUN_LENGTH = 10;
    const STANDARD_TIMED_SECONDS = 120;
    const FAST_TRACK_TIMED_SECONDS = 90;
    const MAX_CUSTOM_WORDS = 50;

    function parseGrade(raw) {
        const n = Number(raw);
        return (n === 3 || n === 4 || n === 5) ? n : 3;
    }

    function normalizeWord(raw) {
        return String(raw || '').trim().toLowerCase();
    }

    function sanitizeCustomWords(rawInput, maxWords = MAX_CUSTOM_WORDS) {
        const tokens = Array.isArray(rawInput)
            ? rawInput.map((item) => String(item || ''))
            : String(rawInput || '').split(/[\n,;\t\s]+/);

        const seen = new Set();
        const words = [];
        let rejectedCount = 0;

        for (let i = 0; i < tokens.length; i++) {
            const raw = tokens[i].trim();
            if (!raw) continue;
            const cleaned = raw.toLowerCase();
            if (!/^[a-z](?:[a-z-]{0,22}[a-z])$/.test(cleaned) || cleaned.includes('--')) {
                rejectedCount++;
                continue;
            }
            if (seen.has(cleaned)) continue;
            if (words.length >= maxWords) {
                rejectedCount++;
                continue;
            }
            seen.add(cleaned);
            words.push(cleaned);
        }

        return { words, rejectedCount };
    }

    function getGradeWordPool(grade, db) {
        const g = parseGrade(grade);
        const source = db || (global.ArcadeDB && global.ArcadeDB.elaWords);
        if (!source) return [];
        const key = g === 3 ? 'grade3' : (g === 4 ? 'grade4' : 'grade5');
        const list = Array.isArray(source[key]) ? source[key] : [];
        const defs = (source.definitions && typeof source.definitions === 'object') ? source.definitions : {};
        const seen = new Set();
        const pool = [];
        for (let i = 0; i < list.length; i++) {
            const word = normalizeWord(list[i]);
            if (!word || seen.has(word)) continue;
            seen.add(word);
            pool.push({
                word,
                definition: defs[word] || ''
            });
        }
        return pool;
    }

    function shuffleCopy(list, rng) {
        const rand = typeof rng === 'function' ? rng : Math.random;
        const arr = list.slice();
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    }

    function buildRunQueue(options = {}) {
        const mode = options.mode || 'grade';
        const grade = parseGrade(options.grade);
        const count = Math.max(1, Math.floor(Number(options.count) || DEFAULT_RUN_LENGTH));
        const db = options.db || (global.ArcadeDB && global.ArcadeDB.elaWords) || {};
        const defs = (db.definitions && typeof db.definitions === 'object') ? db.definitions : {};
        const rng = typeof options.rng === 'function' ? options.rng : Math.random;

        if (mode === 'custom') {
            const sanitized = sanitizeCustomWords(options.customWords || []);
            const items = sanitized.words.map((w) => ({
                word: w,
                definition: defs[w] || ''
            }));
            return shuffleCopy(items, rng).slice(0, Math.min(count, items.length));
        }

        if (mode === 'practice') {
            const rawMissed = Array.isArray(options.missedItems)
                ? options.missedItems
                : (global.ArcadeProfile && typeof global.ArcadeProfile.getMissedItems === 'function'
                    ? global.ArcadeProfile.getMissedItems(GAME_ID)
                    : []);
            const seen = new Set();
            const items = [];
            for (let i = 0; i < rawMissed.length; i++) {
                const entry = rawMissed[i];
                const w = normalizeWord(typeof entry === 'string' ? entry : (entry && (entry.answer || entry.item || entry.prompt)));
                if (!w || seen.has(w)) continue;
                seen.add(w);
                items.push({
                    word: w,
                    definition: (entry && entry.explanation) || defs[w] || ''
                });
            }
            if (items.length > 0) {
                return shuffleCopy(items, rng).slice(0, Math.min(count, items.length));
            }
            // Fall through to current grade pool if no missed items exist
        }

        const pool = getGradeWordPool(grade, db);
        return shuffleCopy(pool, rng).slice(0, Math.min(count, pool.length));
    }

    /**
     * Deterministic Levenshtein DP letter-by-letter alignment.
     * Returns tiles tagged as 'correct', 'wrong', 'missing', or 'extra'.
     */
    function computeLetterDiff(attemptRaw, targetRaw) {
        const attempt = normalizeWord(attemptRaw);
        const target = normalizeWord(targetRaw);
        const m = target.length;
        const n = attempt.length;

        const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
        for (let i = 0; i <= m; i++) dp[i][0] = i;
        for (let j = 0; j <= n; j++) dp[0][j] = j;

        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                if (target[i - 1] === attempt[j - 1]) {
                    dp[i][j] = dp[i - 1][j - 1];
                } else {
                    const sub = dp[i - 1][j - 1] + 1;
                    const del = dp[i - 1][j] + 1;
                    const ins = dp[i][j - 1] + 1;
                    dp[i][j] = Math.min(sub, del, ins);
                }
            }
        }

        const tiles = [];
        let i = m;
        let j = n;
        while (i > 0 || j > 0) {
            if (i > 0 && j > 0 && target[i - 1] === attempt[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
                tiles.push({ type: 'correct', typed: attempt[j - 1], expected: target[i - 1] });
                i--;
                j--;
            } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
                tiles.push({ type: 'wrong', typed: attempt[j - 1], expected: target[i - 1] });
                i--;
                j--;
            } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
                tiles.push({ type: 'missing', typed: '', expected: target[i - 1] });
                i--;
            } else {
                tiles.push({ type: 'extra', typed: attempt[j - 1], expected: '' });
                j--;
            }
        }

        tiles.reverse();
        return {
            exact: attempt.length > 0 && attempt === target,
            normalizedAttempt: attempt,
            normalizedTarget: target,
            distance: dp[m][n],
            tiles
        };
    }

    function scoreWordAttempt(options = {}) {
        const isCorrect = Boolean(options.isCorrect);
        const streak = Math.max(0, Math.floor(Number(options.streak) || 0));
        const revealedCount = Math.max(0, Math.floor(Number(options.revealedCount) || 0));
        const timedMode = Boolean(options.timedMode);
        const assisted = revealedCount > 0;

        if (!isCorrect) {
            return { basePoints: 0, bonusPoints: 0, totalPoints: 0, assisted };
        }

        const basePoints = 60;
        const rawBonus = 40 + Math.min(50, streak * 10) + (timedMode ? 20 : 0);
        const bonusPoints = assisted ? Math.floor(rawBonus / 2) : rawBonus;

        return {
            basePoints,
            bonusPoints,
            totalPoints: basePoints + bonusPoints,
            assisted
        };
    }

    function getTimedDurationSeconds(fastTrack) {
        return fastTrack ? FAST_TRACK_TIMED_SECONDS : STANDARD_TIMED_SECONDS;
    }

    function computeSessionSummary(state = {}) {
        const attempts = Math.max(0, Math.floor(Number(state.attempts) || 0));
        const correctCount = Math.max(0, Math.floor(Number(state.correctCount) || 0));
        const unassistedCorrect = Math.max(0, Math.min(correctCount, Math.floor(Number(state.unassistedCorrect) || 0)));
        const completed = Boolean(state.completed) && attempts > 0;
        const accuracy = attempts > 0 ? Math.round((correctCount / attempts) * 100) : 0;
        const unassistedAccuracy = attempts > 0 ? Math.round((unassistedCorrect / attempts) * 100) : 0;
        return {
            attempts,
            correctCount,
            unassistedCorrect,
            completed,
            accuracy,
            unassistedAccuracy
        };
    }

    global.SpellingBeeEngine = Object.freeze({
        GAME_ID,
        SKILL_ID,
        BADGE_ID,
        DEFAULT_RUN_LENGTH,
        STANDARD_TIMED_SECONDS,
        FAST_TRACK_TIMED_SECONDS,
        MAX_CUSTOM_WORDS,
        parseGrade,
        normalizeWord,
        sanitizeCustomWords,
        getGradeWordPool,
        buildRunQueue,
        computeLetterDiff,
        scoreWordAttempt,
        getTimedDurationSeconds,
        computeSessionSummary
    });

    if (typeof document === 'undefined' || typeof document.getElementById !== 'function') {
        return;
    }

    // --- Audio Controller (ARCH-6 clip-first + BGM ducking) ---
    const BGM_TRACKS = {
        bee: {
            src: '../../assets/audio/bgm-word.mp3',
            volume: 0.22,
            bpm: 112,
            leadWave: 'triangle',
            bassWave: 'sine',
            lead: ['C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5', 'F5', null, 'E5', 'D5', 'C5', null, 'G4', null],
            bass: ['C3', null, 'G3', null, 'F3', null, 'C3', null, 'F3', null, 'G3', null, 'C3', null, 'G2', null]
        }
    };

    const sound = new global.ArcadeAudio.BaseSoundManager({
        bgmController: new global.ArcadeAudio.BgmPlayer(BGM_TRACKS, 'bee'),
        soundEnabled: true,
        bgmEnabled: true,
        voiceEnabled: true
    });

    // --- DOM References ---
    const scoreValEl = document.getElementById('score-val');
    const wordProgressValEl = document.getElementById('word-progress-val');
    const accValEl = document.getElementById('acc-val');
    const streakValEl = document.getElementById('streak-val');
    const fastTrackBadgeEl = document.getElementById('fast-track-hud-badge');
    const timedHudEl = document.getElementById('timed-hud');
    const timedValEl = document.getElementById('timed-val');

    const voiceToggleBtn = document.getElementById('voice-toggle');
    const bgmToggleBtn = document.getElementById('bgm-toggle');
    const soundToggleBtn = document.getElementById('sound-toggle');
    const hudPauseBtn = document.getElementById('hud-pause-btn');

    const modeBadgeEl = document.getElementById('mode-badge');
    const smartReviewPillEl = document.getElementById('smart-review-pill');
    const voiceSourcePillEl = document.getElementById('voice-source-pill');
    const progressFillEl = document.getElementById('progress-fill');

    const hearWordBtn = document.getElementById('hear-word-btn');
    const slowWordBtn = document.getElementById('slow-word-btn');
    const hearDefBtn = document.getElementById('hear-def-btn');
    const revealLetterBtn = document.getElementById('reveal-letter-btn');
    const hintNoteEl = document.getElementById('hint-note');

    const definitionBoxEl = document.getElementById('definition-box');
    const definitionTextEl = document.getElementById('definition-text');
    const letterSlotsEl = document.getElementById('letter-slots');
    const answerForm = document.getElementById('answer-form');
    const spellingInput = document.getElementById('spelling-input');
    const submitBtn = document.getElementById('submit-btn');

    const feedbackPanelEl = document.getElementById('feedback-panel');
    const feedbackStatusEl = document.getElementById('feedback-status');
    const feedbackPointsEl = document.getElementById('feedback-points');
    const diffLegendEl = document.getElementById('diff-legend');
    const diffTilesEl = document.getElementById('diff-tiles');
    const feedbackAnswerEl = document.getElementById('feedback-answer');
    const feedbackDefEl = document.getElementById('feedback-def');
    const nextBtn = document.getElementById('next-btn');

    const menuModal = document.getElementById('menu-modal');
    const pauseModal = document.getElementById('pause-modal');
    const endModal = document.getElementById('end-modal');
    const practiceBannerEl = document.getElementById('practice-missed-banner');

    const gradeBtns = Array.from(document.querySelectorAll('.grade-btn'));
    const modeStandardBtn = document.getElementById('mode-standard-btn');
    const modeTimedBtn = document.getElementById('mode-timed-btn');
    const startBtn = document.getElementById('start-btn');
    const toggleCustomBtn = document.getElementById('toggle-custom-btn');
    const customListPanel = document.getElementById('custom-list-panel');
    const customCountBadge = document.getElementById('custom-count-badge');
    const customWordsInput = document.getElementById('custom-words-input');
    const customListMsg = document.getElementById('custom-list-msg');
    const playCustomBtn = document.getElementById('play-custom-btn');
    const clearCustomBtn = document.getElementById('clear-custom-btn');

    const resumeBtn = document.getElementById('resume-btn');
    const pauseRestartBtn = document.getElementById('pause-restart-btn');
    const pauseMenuBtn = document.getElementById('pause-menu-btn');

    const endTitleEl = document.getElementById('end-title');
    const endSubtitleEl = document.getElementById('end-subtitle');
    const endScoreEl = document.getElementById('end-score');
    const endAccEl = document.getElementById('end-acc');
    const endWordsEl = document.getElementById('end-words');
    const endStarsEl = document.getElementById('end-stars');
    const endBadgesRowEl = document.getElementById('end-badges-row');
    const endMissedWrapEl = document.getElementById('end-missed-wrap');
    const endMissedListEl = document.getElementById('end-missed-list');
    const playAgainBtn = document.getElementById('play-again-btn');
    const practiceMissedBtn = document.getElementById('practice-missed-btn');
    const endMenuBtn = document.getElementById('end-menu-btn');

    // --- Runtime State ---
    const runState = {
        mode: 'grade',
        grade: 3,
        timedMode: false,
        fastTrack: false,
        queue: [],
        index: 0,
        score: 0,
        attempts: 0,
        correctCount: 0,
        unassistedCorrect: 0,
        streak: 0,
        missedItems: [],
        scheduleUpdates: [],
        revealedIndices: new Set(),
        wordAssisted: false,
        awaitingNext: false,
        timeLeft: STANDARD_TIMED_SECONDS
    };

    let timedCountdownHandle = null;

    const shell = global.ArcadeShell.create({
        gameId: GAME_ID,
        modalMode: 'hidden',
        sound,
        elements: {
            menuScreen: menuModal,
            pauseModal,
            endModal,
            practiceBanner: practiceBannerEl
        },
        onPause: () => {
            timedCountdownHandle = null;
            sound.stopSpeech();
            sound.bgmController.stop();
        },
        onResume: () => {
            if (sound.bgmEnabled) sound.bgmController.start();
            if (runState.timedMode && runState.timeLeft > 0) {
                startCountdownTimer();
            }
            if (!runState.awaitingNext && spellingInput && !spellingInput.disabled) {
                spellingInput.focus();
            }
        },
        onReturnToMenu: () => {
            timedCountdownHandle = null;
            runState.scheduleUpdates = [];
            sound.stopSpeech();
            sound.bgmController.stop();
            resetRunVisuals();
            refreshMenuState();
        }
    });

    function isPlaying() {
        return shell.getState() === global.ArcadeShell.STATES.PLAYING;
    }

    function isPaused() {
        return shell.getState() === global.ArcadeShell.STATES.PAUSED;
    }

    function isPracticeUrlParam() {
        return Boolean(
            global.ArcadeProfile &&
            typeof global.ArcadeProfile.getPracticeParam === 'function' &&
            global.ArcadeProfile.getPracticeParam()
        );
    }

    runState.grade = shell.grade;

    function formatClock(sec) {
        const s = Math.max(0, Math.floor(sec));
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return `${m}:${rem < 10 ? '0' : ''}${rem}`;
    }

    function loadSavedCustomWords() {
        if (!global.ArcadeProfile || typeof global.ArcadeProfile.getGameData !== 'function') {
            return [];
        }
        const data = global.ArcadeProfile.getGameData(GAME_ID, { customWords: [] });
        return sanitizeCustomWords(data && data.customWords ? data.customWords : []).words;
    }

    function saveCustomWords(words) {
        if (!global.ArcadeProfile || typeof global.ArcadeProfile.setGameData !== 'function') return;
        global.ArcadeProfile.setGameData(GAME_ID, { customWords: words });
    }

    function updateTimedButtonLabel() {
        const ft = global.ArcadeShell.isSkillFastTracked(SKILL_ID, runState.grade);
        const dur = getTimedDurationSeconds(ft);
        modeTimedBtn.textContent = ft
            ? `⏱️ Timed Mode (${formatClock(dur)} ⚡)`
            : `⏱️ Timed Mode (${formatClock(dur)})`;
    }

    function syncGradeButtons() {
        gradeBtns.forEach((btn) => {
            const g = Number(btn.dataset.grade);
            btn.classList.toggle('active', g === runState.grade);
        });
        updateTimedButtonLabel();
    }

    function syncModeButtons() {
        modeStandardBtn.classList.toggle('active', !runState.timedMode);
        modeTimedBtn.classList.toggle('active', runState.timedMode);
    }

    function refreshMenuState() {
        syncGradeButtons();
        syncModeButtons();
        const saved = loadSavedCustomWords();
        customCountBadge.textContent = `${saved.length} saved`;
        if (saved.length > 0 && !customWordsInput.value.trim()) {
            customWordsInput.value = saved.join(', ');
        }
        if (global.ArcadeShell && typeof global.ArcadeShell.renderPracticeBanner === 'function') {
            global.ArcadeShell.renderPracticeBanner({
                bannerEl: practiceBannerEl,
                gameId: GAME_ID
            });
        }
    }

    function updateHud() {
        const total = runState.queue.length || DEFAULT_RUN_LENGTH;
        const currentDisplay = Math.min(runState.index + (runState.queue.length > 0 ? 1 : 0), total);
        const acc = runState.attempts > 0 ? Math.round((runState.correctCount / runState.attempts) * 100) : 100;

        scoreValEl.textContent = String(runState.score);
        wordProgressValEl.textContent = `${currentDisplay}/${total}`;
        accValEl.textContent = `${acc}%`;
        streakValEl.textContent = String(runState.streak);

        const pct = total > 0 ? Math.round((runState.index / total) * 100) : 0;
        progressFillEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;

        timedHudEl.classList.toggle('hidden', !runState.timedMode);
        if (runState.timedMode) {
            timedValEl.textContent = formatClock(runState.timeLeft);
        }
        global.ArcadeShell.updateFastTrackHud(runState.fastTrack, fastTrackBadgeEl);
    }

    function resetRunVisuals() {
        runState.awaitingNext = false;
        feedbackPanelEl.classList.add('hidden');
        feedbackPanelEl.classList.remove('is-correct', 'is-wrong');
        definitionBoxEl.classList.add('hidden');
        letterSlotsEl.innerHTML = '';
        spellingInput.value = '';
        spellingInput.disabled = false;
        submitBtn.disabled = false;
    }

    function getCurrentItem() {
        return runState.queue[runState.index] || null;
    }

    function updateVoiceSourcePill(word) {
        const hasClip = Boolean(
            global.ArcadeAudio &&
            typeof global.ArcadeAudio.resolveVoiceClip === 'function' &&
            global.ArcadeAudio.resolveVoiceClip(word)
        );
        voiceSourcePillEl.classList.remove('hidden');
        voiceSourcePillEl.textContent = hasClip ? '✨ Neural Voice' : '🗣️ System Voice';
    }

    function speakCurrentWord(slow = false, force = true) {
        const item = getCurrentItem();
        if (!item) return;
        const rate = slow ? 0.8 : 1.0;
        sound.speak(item.word, force, { rate });
    }

    function getUnrevealedIndices(word, revealedIndices) {
        const unrevealed = [];
        for (let i = 0; i < word.length; i++) {
            if (word[i] !== '-' && !revealedIndices.has(i)) {
                unrevealed.push(i);
            }
        }
        return unrevealed;
    }

    function renderLetterSlots() {
        const item = getCurrentItem();
        letterSlotsEl.innerHTML = '';
        if (!item) return;
        const word = item.word;
        for (let i = 0; i < word.length; i++) {
            const ch = word[i];
            const tile = document.createElement('div');
            if (ch === '-') {
                tile.className = 'slot-tile fixed';
                tile.textContent = '-';
            } else if (runState.revealedIndices.has(i)) {
                tile.className = 'slot-tile revealed';
                tile.textContent = ch.toUpperCase();
            } else {
                tile.className = 'slot-tile';
                tile.textContent = '_';
            }
            letterSlotsEl.appendChild(tile);
        }

        const remaining = getUnrevealedIndices(word, runState.revealedIndices).length;
        revealLetterBtn.disabled = runState.awaitingNext || remaining === 0;
    }

    function loadCurrentWord(autoSpeakForce = false) {
        const item = getCurrentItem();
        if (!item) {
            endRun(true);
            return;
        }
        runState.revealedIndices = new Set();
        runState.wordAssisted = false;
        runState.awaitingNext = false;

        definitionBoxEl.classList.add('hidden');
        definitionTextEl.textContent = item.definition || 'Custom spelling word — listen closely!';
        feedbackPanelEl.classList.add('hidden');
        feedbackPanelEl.classList.remove('is-correct', 'is-wrong');

        spellingInput.value = '';
        spellingInput.disabled = false;
        submitBtn.disabled = false;
        hearWordBtn.disabled = false;
        slowWordBtn.disabled = false;
        hearDefBtn.disabled = !item.definition;
        hintNoteEl.textContent = item.definition
            ? 'Hear Definition is always free · Reveal Letter halves word bonus'
            : 'Custom word (no dictionary definition) · Reveal Letter halves word bonus';

        updateVoiceSourcePill(item.word);
        renderLetterSlots();
        updateHud();
        spellingInput.focus();
        speakCurrentWord(false, autoSpeakForce);
    }

    function startCountdownTimer() {
        if (timedCountdownHandle) {
            shell.clearTimer(timedCountdownHandle);
            timedCountdownHandle = null;
        }
        if (!runState.timedMode) return;
        timedCountdownHandle = shell.setInterval(() => {
            if (!isPlaying()) return;
            runState.timeLeft = Math.max(0, runState.timeLeft - 1);
            timedValEl.textContent = formatClock(runState.timeLeft);
            if (runState.timeLeft <= 0) {
                endRun(false, 'time_up');
            }
        }, 1000);
    }

    function startRun(modeOverride) {
        sound.init();
        sound.stopSpeech();
        shell.clearAllTimers();

        const mode = modeOverride || 'grade';
        let customWords = [];
        if (mode === 'custom') {
            customWords = loadSavedCustomWords();
            if (customWords.length === 0) {
                customListMsg.textContent = 'Add at least 1 valid word before playing a Custom List.';
                return;
            }
        }

        const queue = buildRunQueue({
            mode,
            grade: runState.grade,
            count: DEFAULT_RUN_LENGTH,
            customWords
        });

        if (queue.length === 0) {
            return;
        }

        runState.mode = mode;
        runState.fastTrack = mode === 'grade' && global.ArcadeShell.isSkillFastTracked(SKILL_ID, runState.grade);
        runState.queue = queue;
        runState.index = 0;
        runState.score = 0;
        runState.attempts = 0;
        runState.correctCount = 0;
        runState.unassistedCorrect = 0;
        runState.streak = 0;
        runState.missedItems = [];
        runState.scheduleUpdates = [];
        runState.revealedIndices = new Set();
        runState.wordAssisted = false;
        runState.awaitingNext = false;
        runState.timeLeft = getTimedDurationSeconds(runState.fastTrack);

        if (mode === 'custom') {
            modeBadgeEl.textContent = `CUSTOM LIST · ${queue.length} WORDS`;
        } else if (mode === 'practice') {
            modeBadgeEl.textContent = `SMART REVIEW · ${queue.length} WORDS`;
        } else {
            modeBadgeEl.textContent = `GRADE ${runState.grade} · ${runState.timedMode ? 'TIMED' : 'STANDARD'}`;
        }
        smartReviewPillEl.classList.toggle('hidden', mode !== 'practice');

        shell.start();
        sound.playGameStart('chime');
        if (sound.bgmEnabled) sound.bgmController.start();
        if (runState.timedMode) {
            startCountdownTimer();
        }
        loadCurrentWord(false);
    }

    function handleRevealLetter() {
        if (!isPlaying() || runState.awaitingNext) return;
        const item = getCurrentItem();
        if (!item) return;
        const unrevealed = getUnrevealedIndices(item.word, runState.revealedIndices);
        if (unrevealed.length === 0) return;

        // Reveal first unrevealed letter if index 0 is hidden, else pick next unrevealed
        const pickIndex = !runState.revealedIndices.has(0) && item.word[0] !== '-'
            ? 0
            : unrevealed[0];
        runState.revealedIndices.add(pickIndex);
        runState.wordAssisted = true;
        sound.playClick();
        renderLetterSlots();
        hintNoteEl.textContent = 'Letter revealed — word bonus halved & marked assisted for Sharp Shooter.';
        spellingInput.focus();
    }

    function handleHearDefinition() {
        if (!isPlaying()) return;
        const item = getCurrentItem();
        if (!item || !item.definition) return;
        definitionTextEl.textContent = item.definition;
        definitionBoxEl.classList.remove('hidden');
        sound.speak(item.definition, true, { rate: 0.98 });
        if (!runState.awaitingNext) {
            spellingInput.focus();
        }
    }

    function renderDiffTiles(diffResult) {
        diffTilesEl.innerHTML = '';
        diffResult.tiles.forEach((t) => {
            const el = document.createElement('div');
            el.className = `diff-tile ${t.type}`;

            const main = document.createElement('span');
            main.className = 'diff-main';
            const sub = document.createElement('span');
            sub.className = 'diff-sub';

            if (t.type === 'correct') {
                main.textContent = t.expected;
                sub.textContent = '✓';
            } else if (t.type === 'wrong') {
                main.textContent = t.typed;
                sub.textContent = `→ ${t.expected}`;
            } else if (t.type === 'missing') {
                main.textContent = t.expected;
                sub.textContent = 'miss';
            } else {
                main.textContent = t.typed;
                sub.textContent = 'extra';
            }

            el.appendChild(main);
            el.appendChild(sub);
            diffTilesEl.appendChild(el);
        });
    }

    function handleSubmitAttempt(event) {
        if (event) event.preventDefault();
        if (!isPlaying()) return;
        if (runState.awaitingNext) {
            advanceToNextWord();
            return;
        }

        const item = getCurrentItem();
        if (!item) return;

        const rawAttempt = spellingInput.value.trim();
        if (!rawAttempt) {
            spellingInput.focus();
            return;
        }

        sound.stopSpeech();
        const diff = computeLetterDiff(rawAttempt, item.word);
        runState.attempts += 1;
        runState.scheduleUpdates.push({
            key: `spelling_bee:g${runState.grade}:${item.word}`,
            gameId: GAME_ID,
            grade: runState.grade,
            standard: '',
            skillId: SKILL_ID,
            correct: Boolean(diff.exact && !runState.wordAssisted)
        });
        runState.awaitingNext = true;
        spellingInput.disabled = true;
        submitBtn.disabled = true;
        revealLetterBtn.disabled = true;

        // Reveal full word in letter slots after attempt
        for (let i = 0; i < item.word.length; i++) {
            if (item.word[i] !== '-') runState.revealedIndices.add(i);
        }
        renderLetterSlots();

        if (diff.exact) {
            const scored = scoreWordAttempt({
                isCorrect: true,
                streak: runState.streak,
                revealedCount: runState.wordAssisted ? 1 : 0,
                timedMode: runState.timedMode
            });
            runState.score += scored.totalPoints;
            runState.correctCount += 1;
            if (!scored.assisted) {
                runState.unassistedCorrect += 1;
            }
            runState.streak += 1;

            if (global.ArcadeProfile && typeof global.ArcadeProfile.clearMissedItem === 'function') {
                global.ArcadeProfile.clearMissedItem(GAME_ID, item.word);
            }

            if (runState.streak >= 3) {
                sound.playStreak(runState.streak);
            } else {
                sound.playSuccess();
            }

            if (global.ArcadeFX) {
                const mascotEl = document.querySelector('.stage-mascot');
                if (mascotEl) global.ArcadeFX.react(mascotEl, 'wobble');
                global.ArcadeFX.burstAtElement(letterSlotsEl, runState.streak >= 3 ? 'confetti' : 'sparkle');
                global.ArcadeFX.floatAtElement(
                    letterSlotsEl,
                    runState.streak >= 3 ? `🔥 Streak x${runState.streak}! +${scored.totalPoints}` : `+${scored.totalPoints} pts`,
                    { color: '#fef08a' }
                );
                global.ArcadeFX.flyToTarget(letterSlotsEl, scoreValEl, {
                    icon: '⭐',
                    count: runState.streak >= 3 ? 4 : 2
                });
            }

            feedbackPanelEl.classList.remove('hidden', 'is-wrong');
            feedbackPanelEl.classList.add('is-correct');
            feedbackStatusEl.textContent = scored.assisted
                ? '✅ Correct! (Assisted with letter hint)'
                : '✅ Nailed it! Perfect spelling!';
            feedbackPointsEl.textContent = `+${scored.totalPoints} pts`;
            diffLegendEl.classList.add('hidden');
        } else {
            runState.streak = 0;
            runState.missedItems.push({
                item: item.word,
                prompt: item.word,
                answer: item.word,
                explanation: item.definition || 'Practice spelling this word carefully.'
            });

            sound.playError();

            if (global.ArcadeFX) {
                const mascotEl = document.querySelector('.stage-mascot');
                if (mascotEl) global.ArcadeFX.react(mascotEl, 'squish');
                global.ArcadeFX.react(feedbackPanelEl, 'shake');
            }

            feedbackPanelEl.classList.remove('hidden', 'is-correct');
            feedbackPanelEl.classList.add('is-wrong');
            feedbackStatusEl.textContent = '🐝 Almost! Compare each letter below:';
            feedbackPointsEl.textContent = '+0 pts';
            diffLegendEl.classList.remove('hidden');
        }

        renderDiffTiles(diff);
        feedbackAnswerEl.textContent = 'Correct spelling: ';
        const strongWord = document.createElement('strong');
        strongWord.textContent = item.word;
        feedbackAnswerEl.appendChild(strongWord);
        feedbackDefEl.textContent = item.definition ? `Definition: ${item.definition}` : '';
        nextBtn.textContent = runState.index + 1 >= runState.queue.length
            ? 'Finish Round (Enter) →'
            : 'Next Word (Enter) →';

        updateHud();
        nextBtn.focus();
    }

    function advanceToNextWord() {
        if (!isPlaying() || !runState.awaitingNext) return;
        sound.stopSpeech();
        runState.index += 1;
        if (runState.index >= runState.queue.length) {
            endRun(true);
        } else {
            loadCurrentWord(true);
        }
    }

    function endRun(isVictory, reason) {
        sound.stopSpeech();
        sound.bgmController.stop();
        timedCountdownHandle = null;
        shell.clearAllTimers();
        runState.awaitingNext = false;

        const summary = computeSessionSummary({
            attempts: runState.attempts,
            correctCount: runState.correctCount,
            unassistedCorrect: runState.unassistedCorrect,
            completed: isVictory
        });

        const totalWords = runState.queue.length || DEFAULT_RUN_LENGTH;
        let sessionResult = { starsEarned: 0, newlyUnlocked: [] };

        if (global.ArcadeProfile && typeof global.ArcadeProfile.recordSession === 'function') {
            sessionResult = global.ArcadeProfile.recordSession({
                gameId: GAME_ID,
                grade: runState.mode === 'grade' ? runState.grade : null,
                score: runState.score,
                accuracy: summary.unassistedAccuracy,
                attempts: summary.attempts,
                completed: summary.completed,
                badgeId: summary.completed ? BADGE_ID : null,
                missedItems: runState.missedItems,
                skillBreakdown: summary.attempts > 0
                    ? { [SKILL_ID]: { correct: summary.unassistedCorrect, total: summary.attempts } }
                    : null,
                scheduleUpdates: runState.scheduleUpdates.length > 0 ? runState.scheduleUpdates : null
            }) || sessionResult;
        }
        runState.scheduleUpdates = [];

        if (summary.completed) {
            sound.playVictory();
            endTitleEl.textContent = '🏆 Spelling Bee Complete!';
            endSubtitleEl.textContent = runState.unassistedCorrect < runState.correctCount
                ? `Great finish! ${runState.correctCount}/${totalWords} spelled (${runState.unassistedCorrect} unassisted).`
                : `Outstanding work! You spelled ${runState.correctCount} of ${totalWords} words!`;
        } else {
            sound.playDefeat();
            endTitleEl.textContent = reason === 'time_up' ? '⏱️ Time\'s Up!' : '🐝 Round Ended';
            endSubtitleEl.textContent = summary.attempts === 0
                ? 'Time ran out before an attempt was submitted. Try again!'
                : `You spelled ${runState.correctCount} of ${totalWords} words before time expired. Keep practicing!`;
        }

        endScoreEl.textContent = String(runState.score);
        endAccEl.textContent = `${summary.accuracy}%`;
        endWordsEl.textContent = `${runState.correctCount}/${totalWords}`;
        endStarsEl.textContent = `⭐ ${sessionResult.starsEarned || 0}`;

        // Newly unlocked badges
        endBadgesRowEl.innerHTML = '';
        const unlocked = Array.isArray(sessionResult.newlyUnlocked) ? sessionResult.newlyUnlocked : [];
        if (unlocked.length > 0 && global.ArcadeProfile && Array.isArray(global.ArcadeProfile.BADGE_CATALOG)) {
            unlocked.forEach((id) => {
                const meta = global.ArcadeProfile.BADGE_CATALOG.find((b) => b.id === id);
                if (!meta) return;
                const pill = document.createElement('span');
                pill.className = 'badge-unlock-pill';
                pill.textContent = `🎉 ${meta.icon} ${meta.name}`;
                endBadgesRowEl.appendChild(pill);
            });
            endBadgesRowEl.classList.remove('hidden');
        } else {
            endBadgesRowEl.classList.add('hidden');
        }

        // Missed words review pills
        endMissedListEl.innerHTML = '';
        if (runState.missedItems.length > 0) {
            runState.missedItems.forEach((m) => {
                const pill = document.createElement('div');
                pill.className = 'missed-pill';
                const strong = document.createElement('strong');
                strong.textContent = m.answer;
                const span = document.createElement('span');
                span.textContent = m.explanation;
                pill.appendChild(strong);
                pill.appendChild(span);
                endMissedListEl.appendChild(pill);
            });
            endMissedWrapEl.classList.remove('hidden');
            practiceMissedBtn.classList.remove('hidden');
        } else {
            endMissedWrapEl.classList.add('hidden');
            practiceMissedBtn.classList.add('hidden');
        }

        shell.end();
        shell.renderFarmRewardBar(sessionResult || {});
        if (global.ArcadeShell && typeof global.ArcadeShell.applyMissionEndCta === 'function') {
            global.ArcadeShell.applyMissionEndCta(endModal);
        }
    }

    // --- Event Listeners ---
    gradeBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            sound.playClick();
            runState.grade = parseGrade(btn.dataset.grade);
            syncGradeButtons();
        });
    });

    modeStandardBtn.addEventListener('click', () => {
        sound.playClick();
        runState.timedMode = false;
        syncModeButtons();
    });

    modeTimedBtn.addEventListener('click', () => {
        sound.playClick();
        runState.timedMode = true;
        syncModeButtons();
    });

    startBtn.addEventListener('click', () => {
        sound.playClick();
        startRun('grade');
    });

    toggleCustomBtn.addEventListener('click', () => {
        sound.playClick();
        customListPanel.classList.toggle('hidden');
        customListMsg.textContent = '';
        if (!customListPanel.classList.contains('hidden')) {
            customWordsInput.focus();
        }
    });

    playCustomBtn.addEventListener('click', () => {
        sound.playClick();
        const { words, rejectedCount } = sanitizeCustomWords(customWordsInput.value);
        if (words.length === 0) {
            customListMsg.textContent = 'Please enter at least one valid word (2–24 letters or hyphens).';
            return;
        }
        saveCustomWords(words);
        customCountBadge.textContent = `${words.length} saved`;
        customWordsInput.value = words.join(', ');
        customListMsg.textContent = rejectedCount > 0
            ? `Saved ${words.length} words (${rejectedCount} invalid/duplicate entries skipped).`
            : '';
        startRun('custom');
    });

    clearCustomBtn.addEventListener('click', () => {
        sound.playClick();
        saveCustomWords([]);
        customWordsInput.value = '';
        customCountBadge.textContent = '0 saved';
        customListMsg.textContent = 'Custom list cleared.';
    });

    hearWordBtn.addEventListener('click', () => {
        if (!isPlaying()) return;
        speakCurrentWord(false, true);
        if (!runState.awaitingNext) spellingInput.focus();
    });

    slowWordBtn.addEventListener('click', () => {
        if (!isPlaying()) return;
        speakCurrentWord(true, true);
        if (!runState.awaitingNext) spellingInput.focus();
    });

    hearDefBtn.addEventListener('click', handleHearDefinition);
    revealLetterBtn.addEventListener('click', handleRevealLetter);
    answerForm.addEventListener('submit', handleSubmitAttempt);
    nextBtn.addEventListener('click', () => {
        sound.playClick();
        advanceToNextWord();
    });

    voiceToggleBtn.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        if (!sound.voiceEnabled) sound.stopSpeech();
        voiceToggleBtn.textContent = sound.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
        voiceToggleBtn.classList.toggle('active', sound.voiceEnabled);
    });

    bgmToggleBtn.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        if (sound.bgmEnabled && isPlaying()) {
            sound.bgmController.start();
        } else {
            sound.bgmController.stop();
        }
        bgmToggleBtn.textContent = sound.bgmEnabled ? '🎵 Music: On' : '🎵 Music: Off';
        bgmToggleBtn.classList.toggle('active', sound.bgmEnabled);
    });

    soundToggleBtn.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        soundToggleBtn.textContent = sound.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
        soundToggleBtn.classList.toggle('active', sound.soundEnabled);
    });

    hudPauseBtn.addEventListener('click', () => {
        if (isPlaying() || isPaused()) {
            shell.togglePause();
        }
    });

    resumeBtn.addEventListener('click', () => {
        sound.playClick();
        shell.resume();
    });

    pauseRestartBtn.addEventListener('click', () => {
        sound.playClick();
        startRun(runState.mode);
    });

    pauseMenuBtn.addEventListener('click', () => {
        sound.playClick();
        shell.returnToMenu();
    });

    playAgainBtn.addEventListener('click', () => {
        sound.playClick();
        startRun(runState.mode);
    });

    practiceMissedBtn.addEventListener('click', () => {
        sound.playClick();
        startRun('practice');
    });

    endMenuBtn.addEventListener('click', () => {
        sound.playClick();
        shell.returnToMenu();
    });

    // Keyboard shortcut: Enter advances on diff screen (Esc pause/resume handled by ArcadeShell)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && isPlaying() && runState.awaitingNext) {
            if (document.activeElement !== nextBtn) {
                e.preventDefault();
                advanceToNextWord();
            }
        }
    });

    // Boot menu (or auto-launch Smart Review if ?practice=missed with missed items)
    if (global.ArcadeFX) {
        global.ArcadeFX.bindToggle('graphics-toggle');
    }
    if (spellingInput) {
        spellingInput.addEventListener('input', () => {
            if (global.ArcadeFX) global.ArcadeFX.react(letterSlotsEl, 'pop');
        });
    }
    refreshMenuState();
    updateHud();
    if (isPracticeUrlParam()) {
        const missed = global.ArcadeProfile && typeof global.ArcadeProfile.getMissedItems === 'function'
            ? global.ArcadeProfile.getMissedItems(GAME_ID)
            : [];
        if (missed.length > 0) {
            startRun('practice');
        }
    }
})(window);
