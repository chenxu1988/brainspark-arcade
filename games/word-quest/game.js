(function () {
'use strict';
// Word Quest — LAUSD Grade 3+ ELA Scaffold & Question Bank (T3.4)
const QUEST_TRACKS = {
    main: {
        src: '../../assets/audio/bgm-word.mp3',
        volume: 0.26,
        bpm: 128,
        leadWave: 'triangle',
        lead: [
            'G4', null, 'B4', 'D5', 'E5', null, 'D5', 'B4',
            'C5', null, 'E5', 'G5', 'Fs5', null, 'D5', null,
            'G4', null, 'B4', 'D5', 'G5', null, 'E5', 'C5',
            'D5', 'C5', 'B4', 'A4', 'G4', null, null, null
        ],
        bass: [
            'G2', 'G3', 'D3', 'G3', 'E2', 'E3', 'B2', 'E3',
            'C3', 'G3', 'C3', 'G3', 'D3', 'A3', 'D3', null,
            'G2', 'G3', 'D3', 'G3', 'C3', 'G3', 'C3', 'E3',
            'D3', 'A3', 'D3', 'Fs4', 'G2', null, null, null
        ]
    }
};

class QuestSoundManager extends window.ArcadeAudio.BaseSoundManager {
    constructor() {
        super(QUEST_TRACKS, 'main');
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
}

const sounds = new QuestSoundManager();
sounds.armAutoStart(() => !gamePaused);

// Question bank loaded from db/word-quest-bank.js
const QUEST_BANK = window.ArcadeDB.wordQuestBank;
let grade6WordQuestItems = [];

let totalPlanks = 10;

let gameActive = false;
let gamePaused = false;
let score = 0;
let builtPlanks = 0;
let relics = 0;
let streak = 0;
let totalAttempts = 0;
let wrongAttempts = 0;
let questQueue = [];
let currentQuestion = null;
let currentQuestionLocked = false;
let awaitingNext = false;
let pausedAwaitingNext = false;
let shieldActive = false;
let fiftyFiftyUsedThisQ = false;
let missedKeys = new Set();
let skillBreakdown = {};
let standardBreakdown = {};
let scheduleUpdates = [];
let fastTrackG5Tier = false;
const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
const WQ_SKILL_IDS = ['ela_vocabulary', 'ela_grammar'];

function getWqSkillId(q) {
    return (q && q.mode === 'grammar') ? 'ela_grammar' : 'ela_vocabulary';
}

function getWqStandard(q, grade) {
    if (q && typeof q.standard === 'string' && q.standard.trim()) return q.standard.trim();
    const g = Number(grade) || 3;
    if (q && q.mode === 'grammar') return `L.${g}.1`;
    if (q && q.mode === 'synonyms') return `L.${g}.5`;
    return `L.${g}.4`;
}

function recordWqOutcome(q, isCorrect) {
    if (!q) return;
    const g = Number(gradeSelect ? gradeSelect.value : 3) || 3;
    const sid = getWqSkillId(q);
    const std = getWqStandard(q, g);
    if (std) {
        if (!standardBreakdown[std]) standardBreakdown[std] = { correct: 0, total: 0 };
        standardBreakdown[std].total += 1;
        if (isCorrect) standardBreakdown[std].correct += 1;
    }
    const itemKey = q.templateId || q.id || q.key || q.prompt;
    if (itemKey) {
        scheduleUpdates.push({
            key: `word_quest:g${g}:${itemKey}`,
            gameId: 'word_quest',
            grade: g,
            standard: std,
            skillId: sid,
            correct: Boolean(isCorrect)
        });
    }
}

const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const modeSelect = document.getElementById('mode-select');
const gradeSelect = document.getElementById('grade-select');
const bridgeTrack = document.getElementById('bridge-track');
const explorer = document.getElementById('explorer');
const qCategory = document.getElementById('q-category');
const qPrompt = document.getElementById('q-prompt');
const qChoices = document.getElementById('q-choices');
const qFeedback = document.getElementById('q-feedback');
const relic5050Btn = document.getElementById('relic-5050-btn');
const relicShieldBtn = document.getElementById('relic-shield-btn');
const scoreValEl = document.getElementById('score-val');
const relicValEl = document.getElementById('relic-val');
const questionCardEl = document.getElementById('question-card');
const FX = window.ArcadeFX || null;
if (FX) {
    FX.bindToggle('graphics-toggle');
    FX.ambientLayer('quest-stage', 'stars');
}

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildQuestQueue(mode, grade) {
    const g = Number(grade);
    const maxGrade = (window.ArcadeShell.hasGrade6Entitlement() && grade6WordQuestItems.length > 0) ? 6 : 5;
    const nextG = g < maxGrade ? g + 1 : g;
    const expanded = (window.ArcadeDB && typeof window.ArcadeDB.expandWordQuestTemplates === 'function')
        ? window.ArcadeDB.expandWordQuestTemplates(g, 12, (Date.now() & 0xffff) + g)
        : [];
    const combinedBank = [...QUEST_BANK, ...grade6WordQuestItems, ...expanded];
    let prioritized = [];
    if (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems) {
        const missedEntries = window.ArcadeProfile.getMissedItems('word_quest');
        const missedSet = new Set(
            missedEntries.map(e => String((e && (e.key || e.item)) || '').split(' — ')[0].trim().toLowerCase()).filter(Boolean)
        );
        if (missedSet.size > 0) {
            prioritized = shuffleArray(combinedBank.filter(q => q.key && missedSet.has(String(q.key).trim().toLowerCase())));
        }
    }
    const modeFilteredG = combinedBank
        .filter(q => (q.grade === g || (!practiceMissedMode && g === 5 && maxGrade === 6 && q.grade === 6 && window.ArcadeShell.isSkillFastTracked(getWqSkillId(q), 5))) && (mode === 'mixed' || q.mode === mode))
        .map(q => ({ ...q, skillId: q.skillId || getWqSkillId(q), isFastTrack: q.grade === 6 && g === 5 }));

    if (window.ArcadeShell && typeof window.ArcadeShell.buildPacedQueue === 'function') {
        const paced = window.ArcadeShell.buildPacedQueue({
            gameId: 'word_quest',
            grade: g,
            count: 10,
            missedItems: prioritized,
            freshItems: modeFilteredG,
            skillIds: WQ_SKILL_IDS,
            practiceMode: practiceMissedMode,
            resolveKey: (q) => q.templateId || q.id || q.key || q.prompt
        });
        if (paced.length > 0) {
            totalPlanks = Math.min(10, paced.length);
            return paced.slice(0, totalPlanks).map(q => ({
                ...q,
                retried: false,
                isFastTrack: g === 5 && window.ArcadeShell.isSkillFastTracked(getWqSkillId(q), 5)
            }));
        }
    }

    const seenPrompts = new Set(prioritized.map(q => q.prompt));
    const vocabPool = shuffleArray(combinedBank.filter(q => q.grade === g && q.mode !== 'grammar' && !seenPrompts.has(q.prompt)));
    const grammarPool = shuffleArray(combinedBank.filter(q => q.grade === g && q.mode === 'grammar' && !seenPrompts.has(q.prompt)));
    const vocabNext = g < 5 ? shuffleArray(combinedBank.filter(q => q.grade === nextG && q.mode !== 'grammar' && !seenPrompts.has(q.prompt))) : [];
    const grammarNext = g < 5 ? shuffleArray(combinedBank.filter(q => q.grade === nextG && q.mode === 'grammar' && !seenPrompts.has(q.prompt))) : [];
    const strict = shuffleArray(combinedBank.filter(q => (mode === 'mixed' || q.mode === mode) && q.grade === g && !seenPrompts.has(q.prompt)));
    const strictNext = g < 5 ? shuffleArray(combinedBank.filter(q => (mode === 'mixed' || q.mode === mode) && q.grade === nextG && !seenPrompts.has(q.prompt))) : [];

    const filled = [...prioritized];
    const used = new Set(filled.map(q => q.prompt));
    const takeFrom = (arr) => {
        while (arr.length > 0) {
            const cand = arr.shift();
            if (!used.has(cand.prompt)) {
                used.add(cand.prompt);
                return cand;
            }
        }
        return null;
    };

    while (filled.length < 10) {
        let pickSkill = mode === 'grammar' ? 'ela_grammar' : 'ela_vocabulary';
        if (mode === 'mixed' && window.ArcadeProfile && typeof window.ArcadeProfile.pickWeightedSkill === 'function') {
            pickSkill = window.ArcadeProfile.pickWeightedSkill(WQ_SKILL_IDS) || 'ela_vocabulary';
        }
        const ft = !practiceMissedMode && (g === 3 || g === 4) && window.ArcadeShell.isSkillFastTracked(pickSkill, g);
        const wantBoost = ft && Math.random() < 0.5;
        let q = null;
        if (mode === 'mixed') {
            if (wantBoost) q = takeFrom(pickSkill === 'ela_grammar' ? grammarNext : vocabNext);
            if (!q) q = takeFrom(pickSkill === 'ela_grammar' ? grammarPool : vocabPool);
            if (!q) q = takeFrom(strict);
        } else {
            if (wantBoost) q = takeFrom(strictNext);
            if (!q) q = takeFrom(strict);
        }
        if (!q) break;
        filled.push({ ...q, retried: false, isFastTrack: wantBoost || (g === 5 && window.ArcadeShell.isSkillFastTracked(getWqSkillId(q), 5)) });
    }
    totalPlanks = Math.min(10, filled.length);
    return filled.slice(0, totalPlanks);
}

function renderBridge() {
    bridgeTrack.innerHTML = '';
    bridgeTrack.style.gridTemplateColumns = `repeat(${totalPlanks}, 1fr)`;
    for (let i = 0; i < totalPlanks; i++) {
        const plank = document.createElement('div');
        plank.className = `bridge-plank${i < builtPlanks ? ' built' : ''}`;
        bridgeTrack.appendChild(plank);
    }
    const pct = totalPlanks > 0 ? (builtPlanks / totalPlanks) * 82 : 0;
    explorer.style.left = `calc(${pct}% + 20px)`;
}

function updateQuestHUD() {
    document.getElementById('score-val').innerText = score;
    document.getElementById('step-val').innerText = `${builtPlanks}/${totalPlanks}`;
    const acc = totalAttempts === 0 ? 100 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    document.getElementById('acc-val').innerText = `${acc}%`;
    document.getElementById('relic-val').innerText = relics;
    updateRelicButtons();
}

function updateRelicButtons() {
    const canAct = gameActive && !gamePaused && !currentQuestionLocked && Boolean(currentQuestion);
    if (relic5050Btn) {
        relic5050Btn.disabled = !canAct || relics < 1 || fiftyFiftyUsedThisQ || fastTrackG5Tier;
    }
    if (relicShieldBtn) {
        relicShieldBtn.disabled = !canAct || relics < 1 || shieldActive;
        relicShieldBtn.classList.toggle('active', shieldActive);
        relicShieldBtn.innerText = shieldActive ? '🛡️ Shield Active!' : '🛡️ Bridge Shield (1 Relic)';
    }
}

function useFiftyFifty() {
    if (!gameActive || gamePaused || currentQuestionLocked || !currentQuestion || relics < 1 || fiftyFiftyUsedThisQ || fastTrackG5Tier) return;
    const wrongBtns = Array.from(qChoices.querySelectorAll('.choice-btn'))
        .filter(b => !b.disabled && b.dataset.choice !== currentQuestion.answer);
    if (wrongBtns.length < 2) return;
    relics--;
    fiftyFiftyUsedThisQ = true;
    shuffleArray(wrongBtns).slice(0, 2).forEach(b => {
        b.disabled = true;
        b.style.opacity = '0.28';
        b.style.textDecoration = 'line-through';
    });
    if (sounds.playAction) sounds.playAction('plank');
    else sounds.playClick();
    updateQuestHUD();
    if (relic5050Btn) relic5050Btn.blur();
}

function useBridgeShield() {
    if (!gameActive || gamePaused || currentQuestionLocked || !currentQuestion || relics < 1 || shieldActive) return;
    relics--;
    shieldActive = true;
    if (sounds.playAction) sounds.playAction('plank');
    else sounds.playClick();
    updateQuestHUD();
    if (relicShieldBtn) relicShieldBtn.blur();
}

function updatePracticeBanner() {
    window.ArcadeShell.renderPracticeBanner({
        gameId: 'word_quest',
        active: practiceMissedMode,
        createIfMissing: true,
        anchorEl: document.getElementById('quest-best-banner'),
        parentEl: startScreen,
        formatText: (n) => `🎯 Practice Missed Items (${n} to review)`,
        emptyText: '🎯 Practice Missed Items (All caught up!)'
    });
}

function updateQuestBanner() {
    const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { games: {} };
    const stats = profile.games.word_quest || { bestScore: 0, bestAcc: 0 };
    document.getElementById('quest-best-banner').innerText = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    updatePracticeBanner();
}

function loadNextQuestion() {
    if (!gameActive || gamePaused) return;
    if (builtPlanks >= totalPlanks || questQueue.length === 0) {
        finishQuest();
        return;
    }

    currentQuestion = questQueue.shift();
    currentQuestionLocked = false;
    fiftyFiftyUsedThisQ = false;
    awaitingNext = false;
    pausedAwaitingNext = false;
    qCategory.innerText = currentQuestion.retried ? `${currentQuestion.category} (RETRY)` : currentQuestion.category;
    qPrompt.innerText = currentQuestion.prompt;
    window.ArcadeShell.updateFastTrackHud(Boolean(currentQuestion.isFastTrack || fastTrackG5Tier));
    qFeedback.innerText = '';
    qChoices.innerHTML = '';

    const shuffledChoices = shuffleArray(currentQuestion.choices);
    shuffledChoices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.dataset.choice = choice;
        btn.innerText = `${idx + 1}. ${choice}`;
        btn.addEventListener('click', () => handleChoice(btn, choice));
        qChoices.appendChild(btn);
    });

    updateRelicButtons();
    sounds.speak(currentQuestion.prompt);
}

function handleChoice(btn, choice) {
    if (!gameActive || gamePaused || currentQuestionLocked || !currentQuestion) return;
    currentQuestionLocked = true;
    totalAttempts++;

    const buttons = qChoices.querySelectorAll('.choice-btn');
    buttons.forEach(b => { b.disabled = true; });

    if (choice === currentQuestion.answer) {
        recordWqOutcome(currentQuestion, true);
        if (!practiceMissedMode) {
            const sid = getWqSkillId(currentQuestion);
            if (!skillBreakdown[sid]) skillBreakdown[sid] = { correct: 0, total: 0 };
            skillBreakdown[sid].total += 1;
            skillBreakdown[sid].correct += 1;
        }
        btn.classList.add('correct');
        if (sounds.playAction) sounds.playAction('plank');
        sounds.playSuccess();
        if (window.ArcadeProfile && window.ArcadeProfile.clearMissedItem) {
            window.ArcadeProfile.clearMissedItem('word_quest', currentQuestion.key);
        }
        builtPlanks++;
        streak++;
        let earned = currentQuestion.retried ? 50 : 100;
        let relicNote = '';
        if (streak > 0 && streak % 3 === 0) {
            relics++;
            earned += 50;
            relicNote = ' 🏺 +1 RELIC (+50)!';
        }
        score += earned;
        if (FX) {
            FX.react(btn, 'pop');
            FX.burstAtElement(btn, 'sparkle');
            FX.floatAtElement(btn, `+${earned}`);
            FX.flyToTarget(btn, scoreValEl, { icon: '⭐', count: 2 });
            FX.burstAtElement(explorer, 'star', { count: 14 });
            if (streak > 0 && streak % 3 === 0) {
                FX.burstAtElement(relicValEl, 'star');
                FX.floatAtElement(relicValEl, `🔥 ${streak}x!`);
                FX.flyToTarget(btn, relicValEl, { icon: '🏺', count: 1 });
            }
        }
        awaitingNext = false;
        qFeedback.innerText = `✅ Correct! ${currentQuestion.explain}${relicNote}`;
        renderBridge();
        updateQuestHUD();
        clearTimeout(nextQuestionTimer);
        scheduleNextQuestion(1100);
    } else {
        btn.classList.add('wrong');
        buttons.forEach(b => {
            if (b.dataset.choice === currentQuestion.answer) b.classList.add('correct');
        });
        sounds.playError();
        if (FX && questionCardEl) FX.react(questionCardEl, 'shake');
        wrongAttempts++;
        recordWqOutcome(currentQuestion, false);
        if (!practiceMissedMode) {
            const sid = getWqSkillId(currentQuestion);
            if (!skillBreakdown[sid]) skillBreakdown[sid] = { correct: 0, total: 0 };
            skillBreakdown[sid].total += 1;
        }
        let shieldSaved = false;
        if (shieldActive) {
            shieldActive = false;
            shieldSaved = true;
        } else {
            streak = 0;
        }
        missedKeys.add(`${currentQuestion.key} — ${currentQuestion.answer}`);
        qFeedback.innerHTML = '';
        const msgSpan = document.createElement('span');
        msgSpan.textContent = shieldSaved
            ? `🛡️ Bridge Shield protected your streak! ${currentQuestion.explain}`
            : `❌ ${currentQuestion.explain}`;
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'next-explain-btn';
        nextBtn.textContent = 'Next Question → [Space]';
        nextBtn.style.cssText = 'display:inline-block;margin-left:12px;padding:6px 14px;border-radius:8px;border:1px solid #00f0ff;background:rgba(0,240,255,0.15);color:#fff;font-weight:700;font-size:0.85rem;cursor:pointer;vertical-align:middle;';
        nextBtn.addEventListener('click', advanceFromExplanation);
        qFeedback.appendChild(msgSpan);
        qFeedback.appendChild(nextBtn);
        updateQuestHUD();

        // Spaced-repetition retry: re-insert 2 questions later if not already retried
        if (!currentQuestion.retried && !fastTrackG5Tier) {
            const insertAt = Math.min(2, questQueue.length);
            questQueue.splice(insertAt, 0, { ...currentQuestion, retried: true });
        }
        awaitingNext = true;
        scheduleNextQuestion(5000);
    }
}

function applyExplorerAvatar() {
    const baseImg = '<img src="../../assets/quest-explorer.png" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.5));" alt="Explorer">';
    if (!window.ArcadeProfile) {
        explorer.innerHTML = baseImg;
        return;
    }
    const badgeMap = {
        exp_wizard: {
            title: 'Word Wizard',
            svg: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'
                + '<path d="M12 2L5 17h14L12 2z" fill="#7c3aed" stroke="#3b0764" stroke-width="1.4" stroke-linejoin="round"/>'
                + '<ellipse cx="12" cy="18" rx="9.5" ry="3" fill="#6d28d9" stroke="#3b0764" stroke-width="1.4"/>'
                + '<path d="M7.2 14.5h9.6l.8 2H6.4l.8-2z" fill="#fbbf24"/>'
                + '<polygon points="12,6.5 13,8.8 15.5,9.1 13.6,10.8 14.1,13.2 12,11.9 9.9,13.2 10.4,10.8 8.5,9.1 11,8.8" fill="#fef08a"/>'
                + '</svg>'
        },
        exp_knight: {
            title: 'Grammar Knight',
            svg: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'
                + '<path d="M12 2.5L4.5 5.8v5.7c0 4.9 3.2 8.9 7.5 10.3 4.3-1.4 7.5-5.4 7.5-10.3V5.8L12 2.5z" fill="#2563eb" stroke="#e2e8f0" stroke-width="1.8" stroke-linejoin="round"/>'
                + '<path d="M12 5.2v13.6M7.2 10.2h9.6" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>'
                + '</svg>'
        }
    };
    const eq = window.ArcadeProfile.loadProfile().equipped.explorer;
    const badgeCfg = badgeMap[eq];
    const badge = badgeCfg
        ? `<span style="position:absolute;top:-6px;right:-6px;display:inline-flex;width:22px;height:22px;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.7));" title="${badgeCfg.title}">${badgeCfg.svg}</span>`
        : '';
    explorer.innerHTML = `<span style="position:relative;display:inline-flex;align-items:center;justify-content:center;">${baseImg}${badge}</span>`;
}

let nextQuestionTimer = null;
let pendingNextQuestion = false;
let pendingNextQuestionRemainingMs = 0;
let pendingNextQuestionStartedAt = 0;

function clearNextQuestionTimer() {
    if (nextQuestionTimer) {
        clearTimeout(nextQuestionTimer);
        nextQuestionTimer = null;
    }
    awaitingNext = false;
    pausedAwaitingNext = false;
    pendingNextQuestion = false;
    pendingNextQuestionRemainingMs = 0;
    pendingNextQuestionStartedAt = 0;
}

function advanceFromExplanation() {
    if (!gameActive || gamePaused || !awaitingNext) return;
    clearNextQuestionTimer();
    loadNextQuestion();
}

function scheduleNextQuestion(delayMs) {
    if (nextQuestionTimer) {
        clearTimeout(nextQuestionTimer);
        nextQuestionTimer = null;
    }
    pendingNextQuestion = true;
    pendingNextQuestionRemainingMs = delayMs;
    pendingNextQuestionStartedAt = Date.now();
    nextQuestionTimer = setTimeout(() => {
        nextQuestionTimer = null;
        if (!gameActive || gamePaused) return;
        awaitingNext = false;
        pausedAwaitingNext = false;
        pendingNextQuestion = false;
        pendingNextQuestionRemainingMs = 0;
        loadNextQuestion();
    }, delayMs);
}

function startGame() {
    const startG = Number(gradeSelect ? gradeSelect.value : 3);
    const wantsGrade6 = window.ArcadeShell.shouldLoadGrade6Bank({
        grade: startG,
        skillIds: WQ_SKILL_IDS,
        practiceMode: practiceMissedMode
    });
    if (wantsGrade6 && grade6WordQuestItems.length === 0) {
        shell.loadGrade6Bank('grade6_word_quest', {
            isValid: (bank) => Boolean(bank && Array.isArray(bank.items) && bank.items.length > 0),
            onReady: (bank) => { grade6WordQuestItems = bank.items; },
            onFallback: () => { if (startG === 6 && gradeSelect) gradeSelect.value = '5'; },
            onDone: () => startGameNow()
        });
        return;
    }
    if (startG === 6 && grade6WordQuestItems.length === 0 && gradeSelect) {
        gradeSelect.value = '5';
    }
    startGameNow();
}

function startGameNow() {
    clearNextQuestionTimer();
    sounds.init();
    if (sounds.playGameStart) sounds.playGameStart('quest');
    applyExplorerAvatar();
    score = 0;
    builtPlanks = 0;
    relics = 0;
    streak = 0;
    shieldActive = false;
    fiftyFiftyUsedThisQ = false;
    totalAttempts = 0;
    wrongAttempts = 0;
    missedKeys = new Set();
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    const startG = Number(gradeSelect ? gradeSelect.value : 3);
    fastTrackG5Tier = !practiceMissedMode && startG === 5 && WQ_SKILL_IDS.some(id => window.ArcadeShell.isSkillFastTracked(id, 5));
    window.ArcadeShell.updateFastTrackHud(fastTrackG5Tier);
    questQueue = buildQuestQueue(modeSelect.value, gradeSelect.value);
    gameActive = true;
    gamePaused = false;

    renderBridge();
    updateQuestHUD();
    loadNextQuestion();
    if (sounds.bgmEnabled) sounds.bgmController.start();
    startTimedRun();
}

let timedMode = false;
let timeLeft = 120;
let timedTimerId = null;

function stopTimedRun() {
    if (timedTimerId) {
        clearInterval(timedTimerId);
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
    timedTimerId = setInterval(() => {
        if (!gameActive || gamePaused) return;
        timeLeft--;
        if (val) val.innerText = timeLeft;
        if (timeLeft <= 0) {
            stopTimedRun();
            finishQuest(false);
        }
    }, 1000);
}

function handlePause() {
    gamePaused = true;
    pausedAwaitingNext = awaitingNext;
    awaitingNext = false;
    if (nextQuestionTimer) {
        clearTimeout(nextQuestionTimer);
        nextQuestionTimer = null;
        pendingNextQuestionRemainingMs = Math.max(150, pendingNextQuestionRemainingMs - (Date.now() - pendingNextQuestionStartedAt));
    }
    sounds.bgmController.stop();
    updateRelicButtons();
}

function handleResume() {
    gamePaused = false;
    if (sounds.bgmEnabled) sounds.bgmController.start();
    if (pausedAwaitingNext) {
        awaitingNext = true;
        pausedAwaitingNext = false;
    }
    if (pendingNextQuestion) {
        scheduleNextQuestion(pendingNextQuestionRemainingMs || 150);
    }
    updateRelicButtons();
}

function finishQuest(completed = true) {
    gameActive = false;
    gamePaused = false;
    shieldActive = false;
    fiftyFiftyUsedThisQ = false;
    clearNextQuestionTimer();
    stopTimedRun();
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updateRelicButtons();
    if (completed) {
        sounds.playVictory();
        if (FX) FX.burstAtElement(explorer, 'confetti');
    } else {
        sounds.playDefeat();
    }

    if (completed && timedMode && timeLeft > 0) score += timeLeft * 2;
    const acc = totalAttempts === 0 ? 0 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    let stars = window.ArcadeProfile ? window.ArcadeProfile.computeMasteryStars(acc, completed, totalAttempts) : (completed && totalAttempts > 0 ? 3 : 0);
    let isNewBest = false;
    let sessionRes = null;
    if (window.ArcadeProfile) {
        const prev = window.ArcadeProfile.loadProfile().games.word_quest;
        isNewBest = completed && totalAttempts > 0 && score > (prev ? prev.bestScore : 0) && score > 0;
        const hasBreakdown = !practiceMissedMode && Object.keys(skillBreakdown).length > 0;
        const hasStdBreakdown = Object.keys(standardBreakdown).length > 0;
        const res = window.ArcadeProfile.recordSession({
            gameId: 'word_quest',
            grade: gradeSelect ? gradeSelect.value : '3',
            accuracy: acc,
            score,
            wpm: 0,
            missedItems: Array.from(missedKeys),
            badgeId: completed ? 'word_wizard' : null,
            completed,
            attempts: totalAttempts,
            skillBreakdown: hasBreakdown ? skillBreakdown : null,
            standardBreakdown: hasStdBreakdown ? standardBreakdown : null,
            scheduleUpdates: scheduleUpdates.length > 0 ? scheduleUpdates : null
        });
        if (res && typeof res.starsEarned === 'number') {
            stars = res.starsEarned;
        }
        sessionRes = res;
    }
    standardBreakdown = {};
    scheduleUpdates = [];
    skillBreakdown = {};
    fastTrackG5Tier = false;
    window.ArcadeShell.updateFastTrackHud(false);

    if (endTitle && endSubtitle) {
        if (completed) {
            endTitle.innerText = '🏆 TEMPLE REACHED!';
            endTitle.style.color = '';
            endSubtitle.innerText = 'You built the sky-bridge and mastered the ELA challenges!';
        } else {
            endTitle.innerText = "⏱️ TIME'S UP!";
            endTitle.style.color = '#ff7043';
            endSubtitle.innerText = 'The 120s timer ran out before reaching the temple. Try again!';
        }
    }

    const starsEl = document.getElementById('final-stars-val');
    if (starsEl) starsEl.innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('new-record-badge').style.display = isNewBest ? 'block' : 'none';
    document.getElementById('final-score-val').innerText = score;
    document.getElementById('final-acc-val').innerText = `${acc}%`;
    document.getElementById('final-relic-val').innerText = relics;

    const review = document.getElementById('missed-review');
    review.innerHTML = '';
    if (missedKeys.size === 0) {
        review.innerHTML = (completed && totalAttempts > 0)
            ? '<span class="missed-pill" style="border-color:#4caf50;background:rgba(76,175,80,0.2)">✨ Flawless Quest!</span>'
            : '<span class="missed-pill">⏱️ Cross the full bridge before time runs out!</span>';
    } else {
        Array.from(missedKeys).slice(0, 8).forEach(k => {
            const pill = document.createElement('span');
            pill.className = 'missed-pill';
            pill.innerText = k;
            review.appendChild(pill);
        });
    }

    shell.end({ completed });
    shell.renderFarmRewardBar(sessionRes || {});
}

function returnToMenu() {
    gameActive = false;
    gamePaused = false;
    shieldActive = false;
    fiftyFiftyUsedThisQ = false;
    clearNextQuestionTimer();
    stopTimedRun();
    skillBreakdown = {};
    fastTrackG5Tier = false;
    window.ArcadeShell.updateFastTrackHud(false);
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updateRelicButtons();
    updateQuestBanner();
}

const shell = window.ArcadeShell.create({
    gameId: 'word_quest',
    modalMode: 'active',
    sound: sounds,
    elements: {
        menuScreen: startScreen,
        pauseModal: pauseScreen,
        endModal: endScreen,
        startBtn: document.getElementById('start-btn'),
        restartBtn: document.getElementById('restart-btn'),
        pauseBtn: document.getElementById('hud-pause-btn'),
        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        endMenuBtn: document.getElementById('end-menu-btn'),
        hubBtn: document.querySelector('header a[href="../../index.html"]'),
        gradeSelect
    },
    onStart() { startGame(); },
    onRestart() { startGame(); },
    onPause() { handlePause(); },
    onResume() { handleResume(); },
    onReturnToMenu() { returnToMenu(); },
    onChoiceKey(idx) {
        if (currentQuestionLocked) return;
        const btns = qChoices.querySelectorAll('.choice-btn');
        if (btns[idx]) btns[idx].click();
    },
    onEnterKey(e) {
        if (awaitingNext) {
            e.preventDefault();
            advanceFromExplanation();
        }
    }
});

window.ArcadeShell.mountGrade6Option(gradeSelect, { label: '🌌 Grade 6+' });

window.addEventListener('keydown', e => {
    if (!gameActive || gamePaused) return;
    if (awaitingNext && (e.key === ' ' || e.code === 'Space')) {
        e.preventDefault();
        advanceFromExplanation();
    }
});

qPrompt.addEventListener('click', () => {
    if (gameActive && currentQuestion) sounds.speak(currentQuestion.prompt, true);
});
document.getElementById('voice-toggle').addEventListener('click', () => sounds.toggleVoice());
document.getElementById('bgm-toggle').addEventListener('click', () => sounds.toggleBGM());
document.getElementById('sound-toggle').addEventListener('click', () => sounds.toggleSound());
if (relic5050Btn) relic5050Btn.addEventListener('click', useFiftyFifty);
if (relicShieldBtn) relicShieldBtn.addEventListener('click', useBridgeShield);

updateQuestBanner();
})();
