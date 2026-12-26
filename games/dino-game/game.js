(function () {
'use strict';
const BIOMES = [
    { level: 1, name: 'LEVEL 1: SUNNY MEADOW', cssClass: 'biome-1', goalImg: '../../assets/dino-treat.png', goalAlt: 'Strawberry Treat' },
    { level: 2, name: 'LEVEL 2: JUNGLE VALLEY', cssClass: 'biome-2', goalImg: '../../assets/farm/crop-starfruit.png', goalAlt: 'Jungle Starfruit' },
    { level: 3, name: 'LEVEL 3: GOLDEN DESERT', cssClass: 'biome-3', goalImg: '../../assets/farm/crop-golden-apple.png', goalAlt: 'Golden Desert Apple' },
    { level: 4, name: 'LEVEL 4: SUNSET CANYON', cssClass: 'biome-4', goalImg: '../../assets/farm/prod-golden-egg.png', goalAlt: 'Canyon Golden Egg' },
    { level: 5, name: 'LEVEL 5: VOLCANO PEAK', cssClass: 'biome-5', goalType: 'trophy', goalAlt: 'Volcano Peak Golden Trophy' }
];

const GOLDEN_TROPHY_SVG = '<svg width="46" height="46" viewBox="0 0 48 48" style="width:46px;height:46px;display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.4));" role="img" aria-label="Volcano Peak Golden Trophy">'
    + '<path d="M12 10H6c0 8 4 13 9 14l1-4c-3-1-5-4-5-7h1V10zm24 0h6c0 8-4 13-9 14l-1-4c3-1 5-4 5-7h-1V10z" fill="#f59e0b" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/>'
    + '<path d="M12 7h24v12c0 7.5-5.4 13-12 13s-12-5.5-12-13V7z" fill="#fbbf24" stroke="#92400e" stroke-width="2" stroke-linejoin="round"/>'
    + '<path d="M16 10h4v10c0 3 1.5 6 4 8-4.5-1-8-4.5-8-9.5V10z" fill="#fef3c7" opacity="0.7"/>'
    + '<polygon points="24,12 25.8,15.8 30,16.3 26.9,19.1 27.7,23.2 24,21.2 20.3,23.2 21.1,19.1 18,16.3 22.2,15.8" fill="#fffbeb" stroke="#d97706" stroke-width="1"/>'
    + '<rect x="20.5" y="31" width="7" height="6" fill="#d97706" stroke="#92400e" stroke-width="1.6"/>'
    + '<rect x="14" y="37" width="20" height="5" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1.8"/>'
    + '<rect x="17" y="39" width="14" height="1.5" rx="0.75" fill="#fef3c7" opacity="0.8"/>'
    + '</svg>';

// Sentences loaded from db/dino-sentences.js
const GRADE_SENTENCES = window.ArcadeDB.dinoSentences;
const SENTENCES_POOL = GRADE_SENTENCES.grade3;

const SENTENCES_PER_LEVEL = 4;

let currentLevel = 1;
let currentSentenceIndex = 0;
let activeGrade = 'grade3';
let activeLevelSentences = [];
let charIndex = 0;
let errors = 0;
let totalTyped = 0;
let keyStreak = 0;
let startTime = null;
let pausedAt = null;
let totalPausedMs = 0;
let gamePaused = false;
let gameActive = false;
let practiceDrillMode = false;
let missedWords = new Set();
let lastMissedWords = [];
let scheduleUpdates = [];

const levelVal = document.getElementById('level-val');
const stepVal = document.getElementById('step-val');
const wpmVal = document.getElementById('wpm-val');
const accuracyVal = document.getElementById('accuracy-val');
const streakVal = document.getElementById('streak-val');
const sentenceDisplay = document.getElementById('sentence-display');
const dinoSprite = document.getElementById('dino-sprite');
const gameBoard = document.getElementById('game-board');
const goalItem = document.getElementById('goal-item');
const levelBanner = document.getElementById('level-banner');
const confettiContainer = document.getElementById('confetti-container');

const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const victoryScreen = document.getElementById('victory-screen');
const victoryTitle = document.getElementById('victory-title');
const victorySubtitle = document.getElementById('victory-subtitle');
const gradeSelect = document.getElementById('grade-select');
const bestStatsBanner = document.getElementById('best-stats-banner');
const dinoPracticeContainer = document.getElementById('dino-practice-container');
const practiceMissedBtn = document.getElementById('practice-missed-btn');
const finalWpmVal = document.getElementById('final-wpm-val');
const finalAccVal = document.getElementById('final-acc-val');
const newRecordBadge = document.getElementById('new-record-badge');

// --- Cheerful Procedural Chiptune BGM (via shared/audio.js) ---
const DINO_TRACKS = {
    main: {
        src: '../../assets/audio/bgm-dino.mp3',
        volume: 0.28,
        bpm: 125,
        leadWave: 'triangle',
        bassWave: 'sine',
        leadVol: 0.035,
        bassVol: 0.045,
        drums: false,
        lead: [
            'C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5',
            'F5', null, 'D5', null, 'E5', 'C5', 'G4', null,
            'C5', null, 'E5', 'G5', 'A5', 'G5', 'E5', 'D5',
            'C5', null, 'G4', 'A4', 'C5', null, null, null
        ],
        bass: [
            'C3', 'G3', 'C3', 'G3', 'F3', 'C3', 'C3', 'G3',
            'F3', 'C3', 'G3', 'D3', 'C3', 'G3', 'C3', null,
            'C3', 'G3', 'C3', 'G3', 'F3', 'C3', 'G3', 'D3',
            'C3', 'G3', 'F3', 'G3', 'C3', null, null, null
        ]
    }
};

class SoundManager extends window.ArcadeAudio.BaseSoundManager {
    constructor() {
        super(DINO_TRACKS, 'main');
    }

    toggleSound() {
        this.init();
        this.soundEnabled = !this.soundEnabled;
        const btn = document.getElementById('sound-toggle');
        btn.innerText = this.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
        btn.classList.toggle('active', this.soundEnabled);
        this.saveAudioPrefs();
        btn.blur();
    }

    toggleBGM() {
        this.init();
        this.bgmEnabled = !this.bgmEnabled;
        const btn = document.getElementById('bgm-toggle');
        if (this.bgmEnabled) {
            btn.innerText = '🎵 Music: On';
            btn.classList.add('active');
            if (!gamePaused) this.bgmController.start();
        } else {
            btn.innerText = '🎵 Music: Off';
            btn.classList.remove('active');
            this.bgmController.stop();
        }
        this.saveAudioPrefs();
        btn.blur();
    }

    toggleVoice() {
        this.voiceEnabled = !this.voiceEnabled;
        const btn = document.getElementById('voice-toggle');
        btn.innerText = this.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
        btn.classList.toggle('active', this.voiceEnabled);
        if (!this.voiceEnabled) this.stopSpeech();
        this.saveAudioPrefs();
        btn.blur();
    }

    speakSentence(text, force = false) {
        this.speak(text, force, { rate: 0.94, pitch: 1.0 });
    }

    playType() {
        this.playClick();
    }
}

const sounds = new SoundManager();
sounds.armAutoStart(() => !gamePaused);

// --- Persistence ---
function loadBestStats() {
    if (!window.ArcadeProfile) return { bestWpm: 0, bestAcc: 0 };
    const stats = window.ArcadeProfile.loadProfile().games.dino;
    return stats ? { bestWpm: stats.bestWpm || 0, bestAcc: stats.bestAcc || 0 } : { bestWpm: 0, bestAcc: 0 };
}

const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
let smartReviewRun = false;
let sentenceMissedWords = new Set();
let fastTrackG34Active = false;
let fastTrackG5Tier = false;

function getDinoGradeNum(gradeKey) {
    if (gradeKey === 'grade3') return '3';
    if (gradeKey === 'grade4') return '4';
    if (gradeKey === 'grade5') return '5';
    return null;
}

function updatePracticeBanner() {
    window.ArcadeShell.renderPracticeBanner({
        gameId: 'dino',
        active: practiceMissedMode
    });
}

function updateBestBanner() {
    const stats = loadBestStats();
    bestStatsBanner.innerText = `BEST: ${stats.bestWpm} WPM | ${stats.bestAcc}% ACCURACY`;
    updatePracticeBanner();
}

// --- Animations & Scenery ---
let walkingTimeout = null;

// Transient cosmetic cleanups: run via shell timer, flushed when shell clears timers (pause/restart/menu).
const transientCleanups = new Set();
function scheduleTransient(fn, ms) {
    const entry = () => { transientCleanups.delete(entry); fn(); };
    transientCleanups.add(entry);
    shell.setTimeout(entry, ms);
}
function rearmTransients(ms) {
    transientCleanups.forEach(entry => shell.setTimeout(entry, ms));
}
function flushTransients() {
    const list = Array.from(transientCleanups);
    transientCleanups.clear();
    list.forEach(fn => { try { fn(); } catch (e) { /* element already gone */ } });
}
const FX = window.ArcadeFX || null;
if (FX) {
    FX.bindToggle('graphics-toggle', { compact: true });
}

function spawnDustPuff() {
    if (FX) {
        if (FX.getMode() !== 'rich') return;
        FX.burstAtElement(dinoSprite, 'dust', { count: 4 });
        return;
    }
    const puff = document.createElement('div');
    puff.className = 'dust-puff';
    puff.style.left = dinoSprite.style.left || '8%';
    confettiContainer.appendChild(puff);
    scheduleTransient(() => puff.remove(), 400);
}

function triggerWalking() {
    dinoSprite.classList.add('dino-walking');
    dinoSprite.classList.remove('dino-idle');
    if (Math.random() < 0.35 && sounds.playAction) sounds.playAction('dino_step');
    if (Math.random() < 0.45) spawnDustPuff();
    if (walkingTimeout) shell.clearTimer(walkingTimeout);
    walkingTimeout = shell.setTimeout(() => {
        dinoSprite.classList.remove('dino-walking');
        dinoSprite.classList.add('dino-idle');
    }, 350);
}

function spawnConfetti() {
    if (FX) {
        FX.burstAtElement(goalItem, 'confetti');
        FX.flyToTarget(goalItem, document.getElementById('level-val'), { icon: '⭐', count: 2 });
        return;
    }
    const colors = ['#ffeb3b', '#ff5722', '#4caf50', '#00bcd4', '#e91e63'];
    const rect = goalItem.getBoundingClientRect();
    const envRect = document.getElementById('environment').getBoundingClientRect();
    const x = (rect.left + rect.width / 2) - envRect.left;
    const y = (rect.top + rect.height / 2) - envRect.top;

    for (let i = 0; i < 16; i++) {
        const dot = document.createElement('div');
        dot.className = 'confetti-dot';
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        dot.style.backgroundColor = colors[i % colors.length];
        const angle = Math.random() * Math.PI * 2;
        const dist = 25 + Math.random() * 65;
        dot.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        dot.style.setProperty('--dy', `${Math.sin(angle) * dist - 20}px`);
        confettiContainer.appendChild(dot);
        scheduleTransient(() => dot.remove(), 700);
    }
}

function applyBiome(showBanner = true) {
    const cfg = BIOMES[currentLevel - 1] || BIOMES[0];
    gameBoard.className = cfg.cssClass;
    if (cfg.goalType === 'trophy') {
        goalItem.innerHTML = GOLDEN_TROPHY_SVG;
    } else {
        goalItem.innerHTML = `<img src="${cfg.goalImg}" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.4));" alt="${cfg.goalAlt}">`;
    }
    levelVal.innerText = currentLevel;

    if (showBanner) {
        levelBanner.innerText = cfg.name;
        levelBanner.classList.add('active');
        scheduleTransient(() => levelBanner.classList.remove('active'), 1800);
    }
}

function pickLevelSentences(level) {
    const gradePool = GRADE_SENTENCES[activeGrade] || SENTENCES_POOL;
    let pool = [...(gradePool[level] || gradePool[1])];
    if (fastTrackG5Tier && pool.length >= 2) {
        const sorted = pool.slice().sort((a, b) => b.length - a.length);
        pool = sorted.slice(0, Math.max(SENTENCES_PER_LEVEL, Math.ceil(sorted.length / 2)));
    } else if (fastTrackG34Active) {
        const nextKey = activeGrade === 'grade3' ? 'grade4' : 'grade5';
        const nextPool = GRADE_SENTENCES[nextKey] && (GRADE_SENTENCES[nextKey][level] || GRADE_SENTENCES[nextKey][1]);
        if (Array.isArray(nextPool) && nextPool.length > 0) {
            const shuffledCur = [...pool].sort(() => Math.random() - 0.5);
            const shuffledNext = [...nextPool].sort(() => Math.random() - 0.5);
            const mixed = [];
            for (let i = 0; i < SENTENCES_PER_LEVEL; i++) {
                if (i % 2 === 1 && shuffledNext.length > 0) mixed.push(shuffledNext.shift());
                else if (shuffledCur.length > 0) mixed.push(shuffledCur.shift());
            }
            return mixed;
        }
    }
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, SENTENCES_PER_LEVEL);
}

function applyDinoHat() {
    const hatEl = document.getElementById('dino-hat');
    if (!hatEl || !window.ArcadeProfile) return;
    const hatMap = { dino_cap: '🧢', dino_crown: '👑', dino_astro: '👩‍🚀' };
    const equipped = window.ArcadeProfile.loadProfile().equipped.dino;
    hatEl.innerText = hatMap[equipped] || '';
}

let pendingTransitionTimer = null;
let sentenceTransitioning = false;
let pendingTransitionTarget = null;
let pendingTransitionRemainingMs = 0;
let pendingTransitionStartedAt = 0;

function clearTransitionTimer() {
    if (pendingTransitionTimer) {
        shell.clearTimer(pendingTransitionTimer);
        pendingTransitionTimer = null;
    }
    sentenceTransitioning = false;
    pendingTransitionTarget = null;
    pendingTransitionRemainingMs = 0;
    pendingTransitionStartedAt = 0;
}

function scheduleTransition(target, delayMs) {
    if (pendingTransitionTimer) {
        shell.clearTimer(pendingTransitionTimer);
        pendingTransitionTimer = null;
    }
    sentenceTransitioning = true;
    pendingTransitionTarget = target;
    pendingTransitionRemainingMs = delayMs;
    pendingTransitionStartedAt = Date.now();
    pendingTransitionTimer = shell.setTimeout(() => {
        pendingTransitionTimer = null;
        if (!gameActive || gamePaused) return;
        const nextTarget = pendingTransitionTarget;
        sentenceTransitioning = false;
        pendingTransitionTarget = null;
        pendingTransitionRemainingMs = 0;
        if (nextTarget === 'nextLevel') nextLevel();
        else loadSentence();
    }, delayMs);
}

function clearStreakToasts() {
    if (!confettiContainer) return;
    confettiContainer.querySelectorAll('.streak-toast').forEach(el => el.remove());
}

function showStreakToast(count) {
    if (FX) {
        FX.burstAtElement(dinoSprite, 'star');
        FX.floatAtElement(dinoSprite, `🔥 ${count}!`);
        if (sounds.playTone) sounds.playTone(880, 0.09, 'triangle', 0.07, 1320);
        return;
    }
    if (!confettiContainer) return;
    const toast = document.createElement('div');
    toast.className = 'streak-toast';
    toast.textContent = `🔥 ${count} STREAK!`;
    toast.style.cssText = 'position:absolute;bottom:108px;left:' + (dinoSprite.style.left || '15%') + ';transform:translateX(-50%);padding:4px 12px;border-radius:999px;background:rgba(255,152,0,0.92);color:#1a1000;font-weight:900;font-size:0.9rem;letter-spacing:0.6px;box-shadow:0 4px 14px rgba(0,0,0,0.35);pointer-events:none;z-index:20;transition:transform 0.9s ease-out, opacity 0.9s ease-out;';
    confettiContainer.appendChild(toast);
    requestAnimationFrame(() => {
        toast.style.transform = 'translate(-50%, -36px) scale(1.08)';
        toast.style.opacity = '0';
    });
    scheduleTransient(() => toast.remove(), 950);

    dinoSprite.classList.remove('dino-jump');
    void dinoSprite.offsetWidth;
    dinoSprite.classList.add('dino-jump');
    if (sounds.playTone) sounds.playTone(880, 0.09, 'triangle', 0.07, 1320);
}

function startGame(drillWords = null) {
    flushTransients();
    shell.clearTimer(walkingTimeout);
    walkingTimeout = null;
    clearTransitionTimer();
    clearStreakToasts();
    sounds.init();
    if (sounds.playGameStart) sounds.playGameStart('roar');
    applyDinoHat();
    practiceDrillMode = Array.isArray(drillWords) && drillWords.length > 0;
    smartReviewRun = false;
    activeGrade = gradeSelect ? gradeSelect.value : 'grade3';
    const gNum = getDinoGradeNum(activeGrade);
    const ftActive = !practiceDrillMode && Boolean(gNum) && window.ArcadeShell.isSkillFastTracked('ela_typing_spelling', gNum);
    fastTrackG34Active = Boolean(ftActive && (gNum === '3' || gNum === '4'));
    fastTrackG5Tier = Boolean(ftActive && gNum === '5');
    window.ArcadeShell.updateFastTrackHud(fastTrackG34Active || fastTrackG5Tier);
    currentLevel = 1;
    currentSentenceIndex = 0;
    errors = 0;
    totalTyped = 0;
    keyStreak = 0;
    startTime = null;
    pausedAt = null;
    totalPausedMs = 0;
    gamePaused = false;
    gameActive = true;
    missedWords = new Set();
    sentenceMissedWords = new Set();
    scheduleUpdates = [];

    wpmVal.innerText = '0';
    accuracyVal.innerText = '100';
    if (streakVal) streakVal.innerText = '0';

    if (practiceDrillMode) {
        const chunks = [];
        for (let i = 0; i < drillWords.length; i += 4) {
            chunks.push(drillWords.slice(i, i + 4).join(' '));
        }
        activeLevelSentences = chunks;
    } else if (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems) {
        const review = buildMissedQueue(window.ArcadeProfile.getMissedItems('dino'));
        if (review.sentences.length > 0) {
            smartReviewRun = true;
            activeLevelSentences = review.sentences;
        } else {
            activeLevelSentences = pickLevelSentences(currentLevel);
        }
    } else {
        activeLevelSentences = pickLevelSentences(currentLevel);
    }
    applyBiome(true);
    loadSentence();

    if (sounds.bgmEnabled) {
        sounds.bgmController.start();
    }
    startTimedRun();
}

let timedMode = false;
let timeLeft = 120;
let timedTimerId = null;

function stopTimedRun() {
    if (timedTimerId) {
        shell.clearTimer(timedTimerId);
        timedTimerId = null;
    }
}

function startTimedRun() {
    stopTimedRun();
    const toggle = document.getElementById('timed-mode-toggle');
    const hud = document.getElementById('timed-hud');
    const val = document.getElementById('timed-val');
    timedMode = Boolean(toggle && toggle.checked);
    if (hud) hud.style.display = timedMode ? 'block' : 'none';
    if (!timedMode) return;
    timeLeft = fastTrackG5Tier ? 90 : 120;
    if (val) val.innerText = timeLeft;
    armTimedInterval();
}

function armTimedInterval() {
    const val = document.getElementById('timed-val');
    if (timedTimerId) shell.clearTimer(timedTimerId);
    timedTimerId = shell.setInterval(() => {
        if (!gameActive || gamePaused) return;
        timeLeft--;
        if (val) val.innerText = timeLeft;
        if (timeLeft <= 0) {
            stopTimedRun();
            showVictory(false);
        }
    }, 1000);
}

let wrongStreak = 0;
let mashLockUntil = 0;

function updateKeyCue() {
    const cueEl = document.getElementById('key-cue');
    if (!cueEl) return;
    if (!gameActive) {
        cueEl.style.display = 'none';
        return;
    }
    const sentence = activeLevelSentences[currentSentenceIndex] || '';
    const ch = sentence[charIndex];
    if (!ch) {
        cueEl.style.display = 'none';
        return;
    }
    if (/[A-Z]/.test(ch)) {
        cueEl.innerText = `⇧ Hold Shift + ${ch.toLowerCase()} for "${ch}"`;
        cueEl.style.display = 'inline-block';
    } else if (/[.,!?'-]/.test(ch)) {
        cueEl.innerText = `⌨️ Punctuation key: "${ch}"`;
        cueEl.style.display = 'inline-block';
    } else {
        cueEl.style.display = 'none';
    }
}

function loadSentence() {
    if (!gameActive || gamePaused) return;
    sentenceTransitioning = false;
    const sentence = activeLevelSentences[currentSentenceIndex];
    stepVal.innerText = `${currentSentenceIndex + 1}`;
    sentenceDisplay.innerHTML = '';
    sentence.split('').forEach((char, index) => {
        const span = document.createElement('span');
        span.innerText = char;
        if (index === 0) span.classList.add('char-current');
        sentenceDisplay.appendChild(span);
    });

    charIndex = 0;
    wrongStreak = 0;
    sentenceMissedWords = new Set();
    const reviewTag = document.getElementById('smart-review-tag');
    if (reviewTag) reviewTag.classList.toggle('hidden', !smartReviewRun);
    updateDinoPosition();
    updateKeyCue();
    sounds.speakSentence(sentence);
}

function handlePause() {
    gamePaused = true;
    pausedAt = Date.now();
    if (pendingTransitionTimer) {
        shell.clearTimer(pendingTransitionTimer);
        pendingTransitionTimer = null;
        pendingTransitionRemainingMs = Math.max(80, pendingTransitionRemainingMs - (Date.now() - pendingTransitionStartedAt));
    }
    flushTransients();
    dinoSprite.classList.remove('dino-walking');
    dinoSprite.classList.add('dino-idle');
    sounds.bgmController.stop();
}

function handleResume() {
    gamePaused = false;
    if (pausedAt) {
        totalPausedMs += Date.now() - pausedAt;
        pausedAt = null;
    }
    if (sounds.bgmEnabled) {
        sounds.bgmController.start();
    }
    if (pendingTransitionTarget) {
        scheduleTransition(pendingTransitionTarget, pendingTransitionRemainingMs || 150);
    }
    if (timedMode && timeLeft > 0) armTimedInterval();
}

function returnToMenu() {
    flushTransients();
    stopTimedRun();
    shell.clearTimer(walkingTimeout);
    walkingTimeout = null;
    clearTransitionTimer();
    clearStreakToasts();
    keyStreak = 0;
    if (streakVal) streakVal.innerText = '0';
    gameActive = false;
    gamePaused = false;
    fastTrackG34Active = false;
    fastTrackG5Tier = false;
    scheduleUpdates = [];
    window.ArcadeShell.updateFastTrackHud(false);
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updateBestBanner();
}

function handleKeyPress(e) {
    if (!gameActive || gamePaused || sentenceTransitioning) return;
    if (Date.now() < mashLockUntil) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1) return;

    const targetSentence = activeLevelSentences[currentSentenceIndex];
    if (!targetSentence || charIndex >= targetSentence.length) return;

    sounds.init();

    if (e.key === ' ') {
        e.preventDefault();
    }

    if (!startTime) startTime = Date.now();

    const spans = sentenceDisplay.querySelectorAll('span');
    const targetChar = targetSentence[charIndex];
    const pressedChar = e.key;

    totalTyped++;

    if (pressedChar === targetChar) {
        wrongStreak = 0;
        keyStreak++;
        if (streakVal) streakVal.innerText = keyStreak;
        if (keyStreak === 10 || keyStreak === 25 || (keyStreak >= 50 && keyStreak % 50 === 0)) {
            showStreakToast(keyStreak);
        }
        sounds.playType();
        triggerWalking();
        spans[charIndex].classList.remove('char-current', 'char-wrong');
        spans[charIndex].classList.add('char-correct');
        charIndex++;

        if (charIndex < targetSentence.length) {
            spans[charIndex].classList.add('char-current');
            updateKeyCue();
        } else {
            updateKeyCue();
            finishSentence();
        }
    } else {
        sounds.playError();
        errors++;
        wrongStreak++;
        keyStreak = 0;
        if (streakVal) streakVal.innerText = '0';
        spans[charIndex].classList.add('char-wrong');
        recordMissedWordAt(targetSentence, charIndex);
        if (wrongStreak >= 3) {
            mashLockUntil = Date.now() + 400;
            if (FX) {
                FX.react(sentenceDisplay, 'shake');
            } else {
                sentenceDisplay.classList.remove('shake');
                void sentenceDisplay.offsetWidth;
                sentenceDisplay.classList.add('shake');
                scheduleTransient(() => sentenceDisplay.classList.remove('shake'), 350);
            }
        }
    }

    updateStats();
    updateDinoPosition();
}

function getAccuracy() {
    if (totalTyped === 0) return 100;
    return Math.max(0, Math.round(((totalTyped - errors) / totalTyped) * 100));
}

function getWpm() {
    if (!startTime) return 0;
    const elapsedMin = Math.max((Date.now() - startTime - totalPausedMs) / 60000, 1 / 60);
    const netWords = Math.max(0, (totalTyped - errors) / 5);
    return Math.round(netWords / elapsedMin);
}

function updateStats() {
    accuracyVal.innerText = getAccuracy();
    wpmVal.innerText = getWpm();
}

function updateDinoPosition() {
    const targetSentence = activeLevelSentences[currentSentenceIndex];
    const progress = (charIndex / targetSentence.length) * 80 + 8; // 8% to 88%
    dinoSprite.style.left = `${progress}%`;
}

function finishSentence() {
    const completedSentence = activeLevelSentences[currentSentenceIndex] || '';
    clearMissedWordsForSentence(completedSentence, sentenceMissedWords);
    if (!practiceDrillMode && completedSentence) {
        const gNum = Number(getDinoGradeNum(activeGrade) || 3);
        const tokens = String(completedSentence).match(/[a-zA-Z'-]+/g) || [];
        const seen = new Set();
        for (const raw of tokens) {
            const w = raw.toLowerCase().replace(/^['-]+|['-]+$/g, '');
            if (w.length < 2 || seen.has(w)) continue;
            seen.add(w);
            scheduleUpdates.push({
                key: `dino:g${gNum}:${w}`,
                gameId: 'dino',
                grade: gNum,
                standard: '',
                skillId: 'ela_typing_spelling',
                correct: !sentenceMissedWords.has(w)
            });
        }
    }

    if (sounds.playAction) sounds.playAction('dino_jump');
    sounds.playFanfare([523.25, 659.25, 783.99]);
    spawnConfetti();
    dinoSprite.classList.remove('dino-jump');
    void dinoSprite.offsetWidth;
    dinoSprite.classList.add('dino-jump');

    currentSentenceIndex++;
    scheduleTransition(currentSentenceIndex >= activeLevelSentences.length ? 'nextLevel' : 'loadSentence', 420);
}

function nextLevel() {
    if (practiceDrillMode || smartReviewRun) {
        showVictory();
        return;
    }
    currentLevel++;
    if (currentLevel > BIOMES.length) {
        showVictory();
        return;
    }
    sounds.playFanfare([523.25, 659.25, 783.99, 1046.5]);
    currentSentenceIndex = 0;
    activeLevelSentences = pickLevelSentences(currentLevel);
    applyBiome(true);
    loadSentence();
}

function recordMissedWordAt(sentence, idx) {
    let start = idx;
    let end = idx;
    while (start > 0 && /[a-zA-Z'-]/.test(sentence[start - 1])) start--;
    while (end < sentence.length && /[a-zA-Z'-]/.test(sentence[end])) end++;
    const word = sentence.slice(start, end).toLowerCase().replace(/^['-]+|['-]+$/g, '');
    if (word.length >= 2) {
        missedWords.add(word);
        sentenceMissedWords.add(word);
    }
}

function formatMissedWord(word) {
    const defs = window.ArcadeDB && window.ArcadeDB.elaWords && window.ArcadeDB.elaWords.definitions;
    const def = defs && defs[String(word || '').toLowerCase()];
    return def ? `${word} — ${def}` : `Spell: ${word}`;
}

function serializeMissedWord(word) {
    const clean = String(word || '').trim().toLowerCase().replace(/^['-]+|['-]+$/g, '');
    const defs = window.ArcadeDB && window.ArcadeDB.elaWords && window.ArcadeDB.elaWords.definitions;
    const def = defs && defs[clean];
    return {
        item: def ? `${clean} — ${def}` : `Spell: ${clean}`,
        key: clean,
        answer: def || '',
        meta: { word: clean }
    };
}

function parseMissedWordEntry(entry) {
    if (!entry) return null;
    let raw = '';
    if (entry.meta && entry.meta.word) {
        raw = String(entry.meta.word);
    } else if (typeof entry === 'string') {
        raw = entry.split(' — ')[0];
    } else {
        raw = String(entry.key || entry.item || '').split(' — ')[0];
    }
    const clean = raw.replace(/^Spell:\s*/i, '').trim().toLowerCase().replace(/^[^a-z]+|[^a-z'-]+$/g, '');
    return clean.length >= 2 ? clean : null;
}

const MAX_SMART_REVIEW_WORDS = 16;

function buildMissedQueue(entries) {
    if (!Array.isArray(entries)) return { words: [], sentences: [] };
    const seen = new Set();
    const words = [];
    for (const entry of entries) {
        const w = parseMissedWordEntry(entry);
        if (!w || seen.has(w)) continue;
        seen.add(w);
        words.push(w);
        if (words.length >= MAX_SMART_REVIEW_WORDS) break;
    }
    const sentences = [];
    for (let i = 0; i < words.length; i += 4) {
        sentences.push(words.slice(i, i + 4).join(' '));
    }
    return { words, sentences };
}

function clearMissedWordsForSentence(sentence, erroredWords) {
    if (!sentence || !window.ArcadeProfile || !window.ArcadeProfile.clearMissedItem) return;
    const tokens = String(sentence).match(/[a-zA-Z'-]+/g) || [];
    const errored = erroredWords instanceof Set ? erroredWords : new Set();
    const seen = new Set();
    for (const raw of tokens) {
        const w = raw.toLowerCase().replace(/^['-]+|['-]+$/g, '');
        if (w.length < 2 || seen.has(w) || errored.has(w)) continue;
        seen.add(w);
        window.ArcadeProfile.clearMissedItem('dino', w);
        window.ArcadeProfile.clearMissedItem('dino', `Spell: ${w}`);
    }
}

function renderPracticeSummary(completed = true) {
    dinoPracticeContainer.innerHTML = '';
    const title = document.createElement('div');
    title.className = 'dino-practice-title';
    const pills = document.createElement('div');
    pills.className = 'dino-practice-pills';

    if (lastMissedWords.length === 0) {
        title.innerText = 'TYPING REPORT:';
        const pill = document.createElement('span');
        pill.className = 'dino-practice-pill flawless';
        pill.innerText = (completed && totalTyped > 0)
            ? '✨ FLAWLESS! NO MISSED WORDS'
            : '⏱️ Keep typing to reach Level 5 before time runs out!';
        pills.appendChild(pill);
    } else {
        title.innerText = 'WORDS TO PRACTICE (CLICK TO HEAR):';
        lastMissedWords.slice(0, 8).forEach(word => {
            const pill = document.createElement('button');
            pill.type = 'button';
            pill.className = 'dino-practice-pill';
            pill.innerText = `🔊 ${formatMissedWord(word)}`;
            pill.addEventListener('click', () => sounds.speakSentence(word, true));
            pills.appendChild(pill);
        });
    }

    dinoPracticeContainer.appendChild(title);
    dinoPracticeContainer.appendChild(pills);
}

function showVictory(completed = true) {
    gameActive = false;
    gamePaused = false;
    clearTransitionTimer();
    shell.clearTimer(walkingTimeout);
    walkingTimeout = null;
    clearStreakToasts();
    keyStreak = 0;
    if (streakVal) streakVal.innerText = '0';
    stopTimedRun();
    sounds.bgmController.stop();
    sounds.stopSpeech();
    if (completed) {
        sounds.playVictory();
    } else {
        sounds.playDefeat();
    }

    const finalWpm = getWpm();
    const finalAcc = totalTyped === 0 ? 0 : getAccuracy();
    const prevStats = loadBestStats();
    const isNewBest = !practiceDrillMode && completed && totalTyped > 0 && finalWpm > prevStats.bestWpm && finalWpm > 0;

    let stars = window.ArcadeProfile ? window.ArcadeProfile.computeMasteryStars(finalAcc, completed, totalTyped) : (completed && totalTyped > 0 ? 3 : 0);
    lastMissedWords = Array.from(missedWords);
    practiceMissedBtn.style.display = lastMissedWords.length > 0 ? 'inline-block' : 'none';

    let sessionRes = null;
    if (window.ArcadeProfile && !practiceDrillMode) {
        const typingCorrect = Math.max(0, totalTyped - errors);
        const skillBreakdown = totalTyped > 0
            ? { ela_typing_spelling: { correct: typingCorrect, total: totalTyped } }
            : null;
        const res = window.ArcadeProfile.recordSession({
            gameId: 'dino',
            grade: activeGrade,
            accuracy: finalAcc,
            score: finalWpm * 10,
            wpm: finalWpm,
            missedItems: lastMissedWords.map(w => serializeMissedWord(w)),
            badgeId: completed ? 'dino_explorer' : null,
            completed,
            attempts: totalTyped,
            skillBreakdown,
            scheduleUpdates: scheduleUpdates.length > 0 ? scheduleUpdates : null
        });
        if (res && typeof res.starsEarned === 'number') {
            stars = res.starsEarned;
        }
        sessionRes = res;
    }
    scheduleUpdates = [];
    fastTrackG34Active = false;
    fastTrackG5Tier = false;
    scheduleUpdates = [];
    window.ArcadeShell.updateFastTrackHud(false);
    updateBestBanner();

    if (victoryTitle && victorySubtitle) {
        if (completed) {
            victoryTitle.innerText = '🏆 PREHISTORIC MASTER!';
            victoryTitle.classList.add('victory');
            victoryTitle.style.color = '';
            victorySubtitle.innerText = practiceDrillMode
                ? 'Practice drill complete! Great job mastering those tricky words.'
                : smartReviewRun
                    ? 'Smart Review complete! Great job mastering your missed words.'
                    : 'Rex explored all 5 biomes and collected every treat!';
        } else {
            victoryTitle.innerText = "⏱️ TIME'S UP!";
            victoryTitle.classList.remove('victory');
            victoryTitle.style.color = '#ff7043';
            victorySubtitle.innerText = `The 120s timer ran out on Level ${currentLevel}. Try again!`;
        }
    }

    const starsEl = document.getElementById('final-stars-val');
    if (starsEl) starsEl.innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    finalWpmVal.innerText = finalWpm;
    finalAccVal.innerText = finalAcc;
    newRecordBadge.style.display = isNewBest ? 'block' : 'none';
    renderPracticeSummary(completed);
    shell.end({ completed });
    rearmTransients(1000);
    shell.renderFarmRewardBar(practiceDrillMode ? { isPracticeDrill: true } : (sessionRes || {}));
}

let pendingDrillWords = null;
const shell = window.ArcadeShell.create({
    gameId: 'dino',
    modalMode: 'active',
    sound: sounds,
    elements: {
        menuScreen: startScreen,
        pauseModal: pauseScreen,
        endModal: victoryScreen,
        startBtn: document.getElementById('start-btn'),
        restartBtn: document.getElementById('play-again-btn'),
        pauseBtn: document.getElementById('hud-pause-btn'),
        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        endMenuBtn: document.getElementById('victory-menu-btn'),
        hubBtn: document.querySelector('header a[href="../../index.html"]')
    },
    onStart() { startGame(); },
    onRestart() {
        const drill = pendingDrillWords;
        pendingDrillWords = null;
        startGame(drill);
    },
    onPause() { handlePause(); },
    onResume() { handleResume(); },
    onReturnToMenu() { returnToMenu(); }
});

// --- Event Listeners ---
window.addEventListener('keydown', handleKeyPress);
practiceMissedBtn.addEventListener('click', () => {
    pendingDrillWords = lastMissedWords;
    shell.restart();
});
document.getElementById('voice-toggle').addEventListener('click', () => sounds.toggleVoice());
document.getElementById('bgm-toggle').addEventListener('click', () => sounds.toggleBGM());
document.getElementById('sound-toggle').addEventListener('click', () => sounds.toggleSound());
document.getElementById('display-container').addEventListener('click', () => {
    if (gameActive && activeLevelSentences[currentSentenceIndex]) {
        sounds.speakSentence(activeLevelSentences[currentSentenceIndex], true);
    }
});

const urlGrade = window.ArcadeProfile && window.ArcadeProfile.getGradeParam ? window.ArcadeProfile.getGradeParam() : null;
if (urlGrade && gradeSelect) {
    gradeSelect.value = `grade${urlGrade}`;
}
updateBestBanner();

window.ArcadeSmartReview = window.ArcadeSmartReview || {};
window.ArcadeSmartReview.dino = {
    serializeMissedItem: serializeMissedWord,
    parseMissedEntry: parseMissedWordEntry,
    buildMissedQueue,
    clearMissedMatch: clearMissedWordsForSentence
};
})();
