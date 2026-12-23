(function (global) {
    'use strict';

    const GAME_ID = 'story_detective';
    const TARGET_RUN_QUESTIONS = 9;
    const TIMED_LIMITS = Object.freeze({ 3: 300, 4: 330, 5: 360 });
    const TIMED_LIMIT_FT5 = 270;

    function countPassageWords(passage) {
        if (!passage || !Array.isArray(passage.sentences)) return 0;
        return passage.sentences.join(' ').trim().split(/\s+/).filter(Boolean).length;
    }
    const SKILL_LABELS = Object.freeze({
        inference: 'KEY DETAIL / INFERENCE',
        evidence: 'TEXT EVIDENCE',
        main_idea: 'MAIN IDEA / THEME'
    });

    function shuffle(arr, rng) {
        const copy = arr.slice();
        const rand = typeof rng === 'function' ? rng : Math.random;
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(rand() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function formatClock(totalSeconds) {
        const clamped = Math.max(0, Math.floor(Number(totalSeconds) || 0));
        const m = Math.floor(clamped / 60);
        const s = clamped % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    function computeStars(accuracy, attempts, completed) {
        if (global.ArcadeProfile && typeof global.ArcadeProfile.computeMasteryStars === 'function') {
            return global.ArcadeProfile.computeMasteryStars(accuracy, Boolean(completed), attempts);
        }
        if (!completed || attempts <= 0) return 0;
        if (accuracy >= 95) return 3;
        if (accuracy >= 80) return 2;
        return 1;
    }

    function prepareMcqChoices(question, rng) {
        if (!question || question.type !== 'mcq' || !Array.isArray(question.choices)) {
            return { choices: [], answerIndex: -1 };
        }
        const indexed = question.choices.map((text, origIdx) => ({ text, isAnswer: origIdx === question.answerIndex }));
        const shuffled = shuffle(indexed, rng);
        return {
            choices: shuffled.map((item) => item.text),
            answerIndex: shuffled.findIndex((item) => item.isAnswer)
        };
    }

    function makeStep(passage, question, caseIndex, questionIndexInCase, totalInCase, isSmartReview) {
        return {
            passage,
            question,
            caseIndex,
            questionIndexInCase,
            totalInCase,
            isSmartReview: Boolean(isSmartReview)
        };
    }

    function shouldTickTimer(shellState, phase, timedMode) {
        return Boolean(timedMode) && shellState === 'PLAYING' && phase === 'ANSWERING';
    }

    function makeMissedKey(passageId, questionId) {
        return `reading:${passageId}:${questionId}`;
    }

    function makeMissedEntry(passage, question) {
        const correctAnswer = question.type === 'mcq'
            ? question.choices[question.answerIndex]
            : passage.sentences[question.evidenceSentences[0]];
        return {
            key: makeMissedKey(passage.id, question.id),
            item: `[Case: ${passage.title}] ${question.prompt}`,
            answer: correctAnswer,
            meta: {
                passageId: passage.id,
                questionId: question.id,
                grade: passage.grade,
                genre: passage.genre,
                skill: question.skill
            }
        };
    }

    function getPassagesForGrade(bank, grade, genreFilter) {
        const list = (bank && Array.isArray(bank[grade])) ? bank[grade] : [];
        if (genreFilter === 'RL' || genreFilter === 'RI') {
            return list.filter((p) => p.genre === genreFilter);
        }
        return list.slice();
    }

    function pickBalancedPassages(pool, count, genreFilter, rng) {
        if (genreFilter === 'RL' || genreFilter === 'RI') {
            return shuffle(pool, rng).slice(0, count);
        }
        const rl = shuffle(pool.filter((p) => p.genre === 'RL'), rng);
        const ri = shuffle(pool.filter((p) => p.genre === 'RI'), rng);
        const picked = [];
        if (rl.length > 0 && picked.length < count) picked.push(rl.shift());
        if (ri.length > 0 && picked.length < count) picked.push(ri.shift());
        const remaining = shuffle(rl.concat(ri), rng);
        while (picked.length < count && remaining.length > 0) {
            picked.push(remaining.shift());
        }
        return shuffle(picked, rng);
    }

    function buildNormalQueue(bank, grade, genreFilter, rng) {
        const pool = getPassagesForGrade(bank, grade, genreFilter);
        const chosen = pickBalancedPassages(pool, 3, genreFilter, rng);
        const steps = [];
        chosen.forEach((passage, pIdx) => {
            passage.questions.forEach((question, qIdx) => {
                steps.push(makeStep(passage, question, pIdx, qIdx, passage.questions.length, false));
            });
        });
        return steps;
    }

    function groupByPassage(records) {
        const grouped = new Map();
        (Array.isArray(records) ? records : []).forEach((rec) => {
            if (!rec || !rec.passage || !rec.question) return;
            if (!grouped.has(rec.passage.id)) grouped.set(rec.passage.id, { passage: rec.passage, questions: [] });
            const bucket = grouped.get(rec.passage.id);
            if (!bucket.questions.some((q) => q.id === rec.question.id)) {
                bucket.questions.push(rec.question);
            }
        });
        return grouped;
    }

    function buildSmartReviewQueue(bank, grade, missedItems, genreFilter, rng) {
        const gradePassages = (bank && Array.isArray(bank[grade])) ? bank[grade] : [];
        const passageById = new Map(gradePassages.map((p) => [p.id, p]));
        const resolvedRecords = [];

        (Array.isArray(missedItems) ? missedItems : []).forEach((entry) => {
            if (!entry || typeof entry !== 'object') return;
            const meta = entry.meta && typeof entry.meta === 'object' ? entry.meta : null;
            if (!meta || !meta.passageId || !meta.questionId) return;
            const passage = passageById.get(meta.passageId);
            if (!passage) return;
            const question = passage.questions.find((q) => q.id === meta.questionId);
            if (!question) return;
            resolvedRecords.push({ passage, question });
        });

        const grouped = groupByPassage(resolvedRecords);
        const steps = [];
        const usedStepKeys = new Set();
        let caseCounter = 0;

        for (const { passage, questions } of grouped.values()) {
            const orderedQs = passage.questions.filter((q) => questions.some((m) => m.id === q.id));
            const slice = orderedQs.slice(0, TARGET_RUN_QUESTIONS - steps.length);
            slice.forEach((question, qIdx) => {
                usedStepKeys.add(makeMissedKey(passage.id, question.id));
                steps.push(makeStep(passage, question, caseCounter, qIdx, slice.length, true));
            });
            caseCounter++;
            if (steps.length >= TARGET_RUN_QUESTIONS) break;
        }

        if (steps.length < TARGET_RUN_QUESTIONS) {
            const pool = getPassagesForGrade(bank, grade, genreFilter);
            const unusedPassages = shuffle(pool.filter((p) => !grouped.has(p.id)), rng);
            const fallbackPassages = shuffle(pool.filter((p) => grouped.has(p.id)), rng);
            const padPool = unusedPassages.concat(fallbackPassages);

            for (const passage of padPool) {
                if (steps.length >= TARGET_RUN_QUESTIONS) break;
                const availableQs = passage.questions.filter((q) => !usedStepKeys.has(makeMissedKey(passage.id, q.id)));
                if (availableQs.length === 0) continue;
                const needed = TARGET_RUN_QUESTIONS - steps.length;
                const take = availableQs.slice(0, needed);
                take.forEach((question, qIdx) => {
                    usedStepKeys.add(makeMissedKey(passage.id, question.id));
                    steps.push(makeStep(passage, question, caseCounter, qIdx, take.length, false));
                });
                caseCounter++;
            }
        }

        return steps;
    }

    function buildPracticeDrillQueue(missedRecords) {
        const grouped = groupByPassage(missedRecords);
        const steps = [];
        let caseCounter = 0;
        for (const { passage, questions } of grouped.values()) {
            questions.forEach((question, qIdx) => {
                steps.push(makeStep(passage, question, caseCounter, qIdx, questions.length, true));
            });
            caseCounter++;
        }
        return steps;
    }

    function gradeAnswer(question, selectionIndex, activeAnswerIndex) {
        if (!question || !Number.isInteger(selectionIndex)) {
            return { correct: false, evidenceSentences: [] };
        }
        if (question.type === 'mcq') {
            const expectedIdx = Number.isInteger(activeAnswerIndex) ? activeAnswerIndex : question.answerIndex;
            return {
                correct: selectionIndex === expectedIdx,
                evidenceSentences: question.evidenceSentences.slice()
            };
        }
        if (question.type === 'evidence') {
            const valid = Array.isArray(question.evidenceSentences) && question.evidenceSentences.includes(selectionIndex);
            return {
                correct: valid,
                evidenceSentences: (question.evidenceSentences || []).slice()
            };
        }
        return { correct: false, evidenceSentences: [] };
    }

    global.StoryDetectiveEngine = {
        GAME_ID,
        TARGET_RUN_QUESTIONS,
        TIMED_LIMITS,
        SKILL_LABELS,
        formatClock,
        computeStars,
        prepareMcqChoices,
        shouldTickTimer,
        makeMissedKey,
        makeMissedEntry,
        buildNormalQueue,
        buildSmartReviewQueue,
        buildPracticeDrillQueue,
        gradeAnswer
    };

    if (typeof document === 'undefined' || !document.getElementById('game-container')) {
        return;
    }

    // --- Browser Runtime ---
    const TRACKS = {
        detective: {
            src: '../../assets/audio/bgm-plane.mp3',
            volume: 0.24,
            bpm: 92,
            lead: ['A4', '-', 'C5', 'E5', 'D5', '-', 'B4', '-', 'G4', '-', 'B4', 'D5', 'C5', '-', 'A4', '-'],
            bass: ['A2', 'A2', 'F2', 'F2', 'G2', 'G2', 'E2', 'E2']
        }
    };

    const sound = global.ArcadeAudio
        ? new global.ArcadeAudio.BaseSoundManager(TRACKS, 'detective')
        : {
            init() {}, playClick() {}, playError() {}, playSuccess() {}, playVictory() {}, playDefeat() {},
            playStreak() {}, playGameStart() {}, speak() {}, stopSpeech() {},
            saveAudioPrefs() {}, armAutoStart() {}, bgmController: { start() {}, stop() {} },
            soundEnabled: true, bgmEnabled: true, voiceEnabled: true
        };

    const els = {
        scoreVal: document.getElementById('score-val'),
        caseVal: document.getElementById('case-val'),
        stepVal: document.getElementById('step-val'),
        accVal: document.getElementById('acc-val'),
        streakVal: document.getElementById('streak-val'),
        timedHud: document.getElementById('timed-hud'),
        timedVal: document.getElementById('timed-val'),
        voiceToggle: document.getElementById('voice-toggle'),
        bgmToggle: document.getElementById('bgm-toggle'),
        soundToggle: document.getElementById('sound-toggle'),
        pauseBtn: document.getElementById('hud-pause-btn'),
        hubBtn: document.querySelector('.hud-hub-btn'),

        passageGenreBadge: document.getElementById('passage-genre-badge'),
        passageTitle: document.getElementById('passage-title'),
        readPassageBtn: document.getElementById('read-passage-btn'),
        passageHint: document.getElementById('passage-hint'),
        passageBody: document.getElementById('passage-body'),

        qSkillBadge: document.getElementById('q-skill-badge'),
        qProgressPill: document.getElementById('q-progress-pill'),
        smartReviewPill: document.getElementById('smart-review-pill'),
        qPrompt: document.getElementById('q-prompt'),
        readQuestionBtn: document.getElementById('read-question-btn'),
        qChoices: document.getElementById('q-choices'),
        evidenceControls: document.getElementById('evidence-controls'),
        stagedPreview: document.getElementById('staged-preview'),
        submitEvidenceBtn: document.getElementById('submit-evidence-btn'),
        qFeedback: document.getElementById('q-feedback'),
        feedbackStatus: document.getElementById('feedback-status'),
        feedbackText: document.getElementById('feedback-text'),
        nextBtn: document.getElementById('next-btn'),

        startScreen: document.getElementById('start-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        endScreen: document.getElementById('end-screen'),
        genreSelect: document.getElementById('genre-select'),
        gradeSelect: document.getElementById('grade-select'),
        bestBanner: document.getElementById('best-banner'),
        timedModeToggle: document.getElementById('timed-mode-toggle'),
        timedLabel: document.getElementById('timed-label'),
        startBtn: document.getElementById('start-btn'),
        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        restartBtn: document.getElementById('restart-btn'),
        endMenuBtn: document.getElementById('end-menu-btn'),
        practiceDrillBtn: document.getElementById('practice-drill-btn'),

        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        newRecordBadge: document.getElementById('new-record-badge'),
        finalScoreVal: document.getElementById('final-score-val'),
        finalStarsVal: document.getElementById('final-stars-val'),
        finalAccVal: document.getElementById('final-acc-val'),
        missedReview: document.getElementById('missed-review'),
        questionPane: document.getElementById('question-pane')
    };

    const FX = global.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle');
    }

    const runtime = {
        runSteps: [],
        stepIndex: 0,
        phase: 'ANSWERING', // 'ANSWERING' | 'FEEDBACK'
        stagedSentenceIndex: null,
        activeMcqAnswerIndex: -1,
        score: 0,
        streak: 0,
        correctCount: 0,
        attemptCount: 0,
        caseCorrectTracker: new Map(),
        runMissed: [],
        isSmartReviewRun: false,
        isPracticeDrill: false,
        pendingDrillRecords: null,
        timedMode: false,
        remainingSeconds: 300,
        renderedPassageId: null,
        skillBreakdown: {},
        fastTrackG5Tier: false
    };

    function stopAllSpeech() {
        if (sound && typeof sound.stopSpeech === 'function') {
            sound.stopSpeech();
        } else if (global.ArcadeAudio && typeof global.ArcadeAudio.stopSpeech === 'function') {
            global.ArcadeAudio.stopSpeech();
        }
    }

    function syncAudioButtons() {
        if (sound && typeof sound.syncAudioButtons === 'function') {
            sound.syncAudioButtons();
        }
    }

    function removeInlineListenButtons() {
        els.passageBody.querySelectorAll('.inline-listen-btn').forEach((btn) => btn.remove());
    }

    function updateTimedLabel(grade) {
        const secs = TIMED_LIMITS[grade] || 300;
        if (els.timedLabel) els.timedLabel.textContent = formatClock(secs);
    }

    function updateMenuBanners(grade) {
        updateTimedLabel(grade);
        if (global.ArcadeProfile && typeof global.ArcadeProfile.loadProfile === 'function') {
            const profile = global.ArcadeProfile.loadProfile();
            const stats = (profile && profile.games && profile.games[GAME_ID]) || {};
            const bestScore = Number(stats.bestScore) || 0;
            const bestAcc = Number(stats.bestAcc) || 0;
            if (els.bestBanner) {
                els.bestBanner.textContent = `BEST: ${bestScore} PTS | ${bestAcc}% ACC`;
            }
        }
        if (global.ArcadeShell && typeof global.ArcadeShell.renderPracticeBanner === 'function') {
            global.ArcadeShell.renderPracticeBanner({
                gameId: GAME_ID,
                bannerId: 'practice-missed-banner',
                formatText: (count) => `🎯 Smart Review Ready (${count} missed clue${count === 1 ? '' : 's'} queued first)`
            });
        }
    }

    function updateHud() {
        const totalSteps = runtime.runSteps.length || TARGET_RUN_QUESTIONS;
        const currentStep = runtime.runSteps[runtime.stepIndex];
        const totalCases = runtime.runSteps.length > 0
            ? (runtime.runSteps[runtime.runSteps.length - 1].caseIndex + 1)
            : 3;
        const activeCase = currentStep ? (currentStep.caseIndex + 1) : totalCases;
        const acc = runtime.attemptCount > 0
            ? Math.round((runtime.correctCount / runtime.attemptCount) * 100)
            : 100;

        els.scoreVal.textContent = String(runtime.score);
        els.caseVal.textContent = `${activeCase}/${totalCases}`;
        els.stepVal.textContent = `${Math.min(runtime.attemptCount, totalSteps)}/${totalSteps}`;
        els.accVal.textContent = `${acc}%`;
        els.streakVal.textContent = String(runtime.streak);
        els.timedVal.textContent = formatClock(runtime.remainingSeconds);
    }

    function clearSentenceStates() {
        removeInlineListenButtons();
        els.passageBody.querySelectorAll('.passage-sentence').forEach((span) => {
            span.classList.remove('staged', 'proof-correct', 'proof-wrong', 'evidence-selectable');
        });
    }

    function renderPassage(passage, isEvidenceMode) {
        if (runtime.renderedPassageId !== passage.id) {
            runtime.renderedPassageId = passage.id;
            els.passageTitle.textContent = passage.title;
            const isRI = passage.genre === 'RI';
            els.passageGenreBadge.textContent = isRI ? 'NONFICTION · RI' : 'FICTION · RL';
            els.passageGenreBadge.classList.toggle('nonfiction', isRI);
            els.passageBody.innerHTML = '';

            passage.sentences.forEach((sentenceText, idx) => {
                const span = document.createElement('span');
                span.className = 'passage-sentence';
                span.dataset.index = String(idx);
                span.textContent = sentenceText;
                span.addEventListener('click', () => handleSentenceClick(idx));
                els.passageBody.appendChild(span);
                if (idx < passage.sentences.length - 1) {
                    els.passageBody.appendChild(document.createTextNode(' '));
                }
            });
            els.passageBody.scrollTop = 0;
        }

        clearSentenceStates();
        if (isEvidenceMode) {
            els.passageHint.textContent = 'Select a sentence below (click or ↑ / ↓), then press Enter or Submit Evidence.';
            els.passageHint.classList.add('evidence-mode');
            els.passageBody.querySelectorAll('.passage-sentence').forEach((span) => {
                span.classList.add('evidence-selectable');
            });
        } else {
            els.passageHint.textContent = 'Click any sentence to hear it read aloud.';
            els.passageHint.classList.remove('evidence-mode');
        }
    }

    function stageEvidenceSentence(idx) {
        const step = runtime.runSteps[runtime.stepIndex];
        if (!step || step.question.type !== 'evidence' || runtime.phase !== 'ANSWERING') return;
        const maxIdx = step.passage.sentences.length - 1;
        const clamped = Math.max(0, Math.min(maxIdx, idx));
        runtime.stagedSentenceIndex = clamped;

        removeInlineListenButtons();
        const spans = els.passageBody.querySelectorAll('.passage-sentence');
        spans.forEach((span) => {
            const sIdx = Number(span.dataset.index);
            span.classList.toggle('staged', sIdx === clamped);
            if (sIdx === clamped) {
                const listenBtn = document.createElement('button');
                listenBtn.type = 'button';
                listenBtn.className = 'inline-listen-btn';
                listenBtn.title = 'Hear this sentence';
                listenBtn.textContent = '🔊';
                listenBtn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    sound.speak(step.passage.sentences[clamped]);
                });
                span.appendChild(listenBtn);
                if (typeof span.scrollIntoView === 'function') {
                    span.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                }
            }
        });

        els.stagedPreview.textContent = `Selected Evidence (Sentence ${clamped + 1}): "${step.passage.sentences[clamped]}"`;
        els.stagedPreview.classList.add('has-selection');
        els.submitEvidenceBtn.disabled = false;
        sound.playClick();
    }

    function handleSentenceClick(idx) {
        if (shell.getState() !== 'PLAYING') return;
        const step = runtime.runSteps[runtime.stepIndex];
        if (!step) return;
        if (step.question.type === 'evidence' && runtime.phase === 'ANSWERING') {
            stageEvidenceSentence(idx);
        } else {
            sound.speak(step.passage.sentences[idx]);
        }
    }

    function renderCurrentStep() {
        const step = runtime.runSteps[runtime.stepIndex];
        if (!step) {
            finishRun(false);
            return;
        }
        stopAllSpeech();
        runtime.phase = 'ANSWERING';
        runtime.stagedSentenceIndex = null;

        const { passage, question } = step;
        const isEvidence = question.type === 'evidence';
        renderPassage(passage, isEvidence);

        els.qSkillBadge.textContent = SKILL_LABELS[question.skill] || 'COMPREHENSION';
        els.qSkillBadge.classList.toggle('evidence', isEvidence);
        els.qProgressPill.textContent = `Question ${step.questionIndexInCase + 1} of ${step.totalInCase}`;
        els.smartReviewPill.classList.toggle('hidden', !step.isSmartReview);
        global.ArcadeShell.updateFastTrackHud(Boolean(step.isFastTrack || runtime.fastTrackG5Tier));
        els.qPrompt.textContent = question.prompt;
        els.qFeedback.classList.add('hidden');
        els.qFeedback.classList.remove('wrong');
        runtime.activeMcqAnswerIndex = -1;

        if (isEvidence) {
            els.qChoices.innerHTML = '';
            els.qChoices.classList.add('hidden');
            els.evidenceControls.classList.remove('hidden');
            els.stagedPreview.textContent = 'Click a sentence in the Case File on the left (or press ↑ / ↓) to highlight your Text Evidence.';
            els.stagedPreview.classList.remove('has-selection');
            els.submitEvidenceBtn.disabled = true;
        } else {
            els.evidenceControls.classList.add('hidden');
            els.qChoices.classList.remove('hidden');
            els.qChoices.innerHTML = '';
            const prepared = prepareMcqChoices(question);
            runtime.activeMcqAnswerIndex = prepared.answerIndex;
            prepared.choices.forEach((choiceText, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'choice-btn';
                btn.dataset.index = String(idx);

                const keyBadge = document.createElement('span');
                keyBadge.className = 'choice-key';
                keyBadge.textContent = String(idx + 1);

                const labelSpan = document.createElement('span');
                labelSpan.textContent = choiceText;

                btn.appendChild(keyBadge);
                btn.appendChild(labelSpan);
                btn.addEventListener('click', () => submitAnswer(idx));
                els.qChoices.appendChild(btn);
            });
        }

        updateHud();
    }

    function submitAnswer(selectionIndex) {
        if (shell.getState() !== 'PLAYING' || runtime.phase !== 'ANSWERING') return;
        const step = runtime.runSteps[runtime.stepIndex];
        if (!step) return;

        const { passage, question } = step;
        const verdict = gradeAnswer(question, selectionIndex, runtime.activeMcqAnswerIndex);
        runtime.phase = 'FEEDBACK';
        runtime.attemptCount++;
        if (!runtime.isPracticeDrill) {
            if (!runtime.skillBreakdown.ela_reading) runtime.skillBreakdown.ela_reading = { correct: 0, total: 0 };
            runtime.skillBreakdown.ela_reading.total += 1;
            if (verdict.correct) runtime.skillBreakdown.ela_reading.correct += 1;
            const std = question && question.standard ? String(question.standard).trim() : '';
            const gNum = Number(shell.getGrade()) || 3;
            if (!runtime.standardBreakdown) runtime.standardBreakdown = {};
            if (!runtime.scheduleUpdates) runtime.scheduleUpdates = [];
            if (std) {
                if (!runtime.standardBreakdown[std]) runtime.standardBreakdown[std] = { correct: 0, total: 0 };
                runtime.standardBreakdown[std].total += 1;
                if (verdict.correct) runtime.standardBreakdown[std].correct += 1;
            }
            runtime.scheduleUpdates.push({
                key: `${GAME_ID}:g${gNum}:${passage.id}:${question.id}`,
                gameId: GAME_ID,
                grade: gNum,
                standard: std,
                skillId: 'ela_reading',
                correct: Boolean(verdict.correct)
            });
        }

        let bonusNote = '';
        let perfectCase = false;
        if (verdict.correct) {
            runtime.correctCount++;
            runtime.streak++;
            const streakBonus = Math.max(0, (runtime.streak - 1) * 20);
            runtime.score += 100 + streakBonus;

            if (!step.isSmartReview && step.totalInCase === 3) {
                const prev = runtime.caseCorrectTracker.get(step.caseIndex) || 0;
                const next = prev + 1;
                runtime.caseCorrectTracker.set(step.caseIndex, next);
                if (next === 3) {
                    runtime.score += 50;
                    bonusNote = ' (+50 Perfect Case Bonus!)';
                    perfectCase = true;
                }
            }

            if (runtime.streak >= 3) sound.playStreak();
            else sound.playSuccess();

            if (!runtime.isPracticeDrill && global.ArcadeProfile && typeof global.ArcadeProfile.clearMissedItem === 'function') {
                global.ArcadeProfile.clearMissedItem(GAME_ID, makeMissedKey(passage.id, question.id));
            }
        } else {
            runtime.streak = 0;
            sound.playError();
            runtime.runMissed.push({ passage, question, entry: makeMissedEntry(passage, question) });
        }

        // Highlight choice buttons for MCQ
        if (question.type === 'mcq') {
            els.qChoices.querySelectorAll('.choice-btn').forEach((btn) => {
                const idx = Number(btn.dataset.index);
                btn.disabled = true;
                if (idx === runtime.activeMcqAnswerIndex) btn.classList.add('correct');
                else if (idx === selectionIndex && !verdict.correct) btn.classList.add('wrong');
            });
        } else {
            els.submitEvidenceBtn.disabled = true;
        }

        // Always highlight proving sentence(s) inside the passage
        removeInlineListenButtons();
        const spans = els.passageBody.querySelectorAll('.passage-sentence');
        let firstProofEl = null;
        spans.forEach((span) => {
            const idx = Number(span.dataset.index);
            span.classList.remove('staged', 'evidence-selectable');
            if (verdict.evidenceSentences.includes(idx)) {
                span.classList.add('proof-correct');
                if (!firstProofEl) firstProofEl = span;
            } else if (question.type === 'evidence' && idx === selectionIndex && !verdict.correct) {
                span.classList.add('proof-wrong');
            }
        });
        if (firstProofEl && typeof firstProofEl.scrollIntoView === 'function') {
            firstProofEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }

        if (FX) {
            if (verdict.correct) {
                const anchor = question.type === 'evidence'
                    ? (firstProofEl || els.submitEvidenceBtn)
                    : (els.qChoices.querySelector('.choice-btn.correct') || els.questionPane);
                const pts = 100 + Math.max(0, (runtime.streak - 1) * 20);
                FX.react(anchor, 'pop');
                FX.burstAtElement(anchor, 'sparkle');
                FX.floatAtElement(anchor, `+${pts}`);
                FX.flyToTarget(anchor, els.scoreVal, { icon: '⭐', count: 2 });
                if (question.type === 'evidence' && firstProofEl) {
                    FX.react(firstProofEl, 'glow');
                    FX.burstAtElement(firstProofEl, 'sparkle');
                }
                if (runtime.streak >= 3) {
                    FX.burstAtElement(els.streakVal, 'star');
                    FX.floatAtElement(els.streakVal, `🔥 ${runtime.streak}x!`);
                }
                if (perfectCase) {
                    FX.burstAtElement(els.caseVal, 'confetti');
                    FX.floatAtElement(els.caseVal, '+50!');
                }
            } else if (els.questionPane) {
                FX.react(els.questionPane, 'shake');
            }
        }

        const isLast = runtime.stepIndex >= runtime.runSteps.length - 1;
        els.qFeedback.classList.remove('hidden');
        els.qFeedback.classList.toggle('wrong', !verdict.correct);
        els.feedbackStatus.textContent = verdict.correct
            ? `Case Clue Verified!${bonusNote}`
            : 'Check the Highlighted Text Evidence';
        els.feedbackText.textContent = question.explanation;
        els.nextBtn.textContent = isLast ? 'View Case Report (Enter) →' : 'Next Clue (Enter) →';

        updateHud();
    }

    function advanceStep() {
        if (shell.getState() !== 'PLAYING' || runtime.phase !== 'FEEDBACK') return;
        stopAllSpeech();
        runtime.stepIndex++;
        if (runtime.stepIndex >= runtime.runSteps.length) {
            finishRun(false);
        } else {
            renderCurrentStep();
        }
    }

    function finishRun(timedExpired) {
        const completed = !timedExpired && runtime.attemptCount > 0 && runtime.stepIndex >= runtime.runSteps.length;
        const accuracy = runtime.attemptCount > 0
            ? Math.round((runtime.correctCount / runtime.attemptCount) * 100)
            : 0;
        const stars = runtime.isPracticeDrill ? 0 : computeStars(accuracy, runtime.attemptCount, completed);

        shell.end({ timedExpired, completed, accuracy, stars });
    }

    function renderEndScreen(result) {
        const { timedExpired, completed, accuracy } = result || {};
        let stars = runtime.isPracticeDrill ? 0 : (result ? result.stars : 0);
        els.newRecordBadge.classList.add('hidden');
        els.practiceDrillBtn.classList.add('hidden');

        let farmSessionRes = null;
        if (!runtime.isPracticeDrill && global.ArcadeProfile && typeof global.ArcadeProfile.recordSession === 'function') {
            const prevProfile = typeof global.ArcadeProfile.loadProfile === 'function'
                ? global.ArcadeProfile.loadProfile()
                : null;
            const prevBest = (prevProfile && prevProfile.games && prevProfile.games[GAME_ID] && prevProfile.games[GAME_ID].bestScore) || 0;
            const hasBreakdown = Object.keys(runtime.skillBreakdown).length > 0;
            const sessionRes = global.ArcadeProfile.recordSession({
                gameId: GAME_ID,
                score: runtime.score,
                accuracy,
                completed: Boolean(completed),
                attempts: runtime.attemptCount,
                grade: shell.getGrade(),
                badgeId: 'story_detective',
                missedItems: runtime.runMissed.map((m) => m.entry),
                skillBreakdown: hasBreakdown ? runtime.skillBreakdown : null,
                standardBreakdown: (runtime.standardBreakdown && Object.keys(runtime.standardBreakdown).length > 0) ? runtime.standardBreakdown : null,
                scheduleUpdates: (runtime.scheduleUpdates && runtime.scheduleUpdates.length > 0) ? runtime.scheduleUpdates : null
            });
            if (sessionRes && typeof sessionRes.starsEarned === 'number') {
                stars = sessionRes.starsEarned;
            }
            farmSessionRes = sessionRes;
            if (completed && runtime.score > prevBest && runtime.score > 0) {
                els.newRecordBadge.classList.remove('hidden');
            }
        }
        if (global.ArcadeShell && typeof global.ArcadeShell.renderFarmRewardBar === 'function') {
            global.ArcadeShell.renderFarmRewardBar(els.endScreen, runtime.isPracticeDrill ? { isPracticeDrill: true } : (farmSessionRes || {}));
        }
        runtime.skillBreakdown = {};
        runtime.standardBreakdown = {};
        runtime.scheduleUpdates = [];
        runtime.fastTrackG5Tier = false;
        global.ArcadeShell.updateFastTrackHud(false);

        if (runtime.isPracticeDrill) {
            els.endTitle.textContent = '🎯 PRACTICE DRILL COMPLETE!';
            els.endSubtitle.textContent = 'Uncredited review finished. You sharpened your Text Evidence skills!';
            els.finalStarsVal.textContent = 'Practice Drill';
            sound.playSuccess();
        } else if (timedExpired) {
            els.endTitle.textContent = '⏱️ TIME\'S UP!';
            els.endSubtitle.textContent = 'The case clock ran out before all 9 clues were solved. Try again or switch to Untimed Mode!';
            els.finalStarsVal.textContent = '☆☆☆';
            sound.playDefeat();
        } else if (runtime.attemptCount === 0) {
            els.endTitle.textContent = '📂 CASE CLOSED EARLY';
            els.endSubtitle.textContent = 'No clues were answered in this run.';
            els.finalStarsVal.textContent = '☆☆☆';
            sound.playDefeat();
        } else if (stars === 0) {
            els.endTitle.textContent = '🔎 KEEP INVESTIGATING!';
            els.endSubtitle.textContent = 'Review the highlighted Text Evidence below and try a Practice Drill to sharpen your score.';
            els.finalStarsVal.textContent = '☆☆☆';
            sound.playDefeat();
        } else {
            els.endTitle.textContent = '🏆 CASES SOLVED!';
            els.endSubtitle.textContent = 'Great detective work! Every answer backed by Text Evidence.';
            els.finalStarsVal.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
            sound.playVictory();
            if (FX) FX.burstAtElement(els.finalScoreVal || els.scoreVal, 'confetti');
        }

        els.finalScoreVal.textContent = String(runtime.score);
        els.finalAccVal.textContent = `${accuracy}%`;

        els.missedReview.innerHTML = '';
        if (runtime.runMissed.length > 0) {
            runtime.runMissed.forEach((m) => {
                const div = document.createElement('div');
                div.className = 'missed-pill';
                const strong = document.createElement('strong');
                strong.textContent = m.entry.item;
                const ans = document.createElement('span');
                ans.className = 'missed-ans';
                ans.textContent = `Proof / Answer: ${m.entry.answer}`;
                div.appendChild(strong);
                div.appendChild(ans);
                els.missedReview.appendChild(div);
            });
            if (!runtime.isPracticeDrill) {
                els.practiceDrillBtn.classList.remove('hidden');
            }
        }
    }

    function startNewRun(grade, options = {}) {
        const bank = global.ArcadeDB && global.ArcadeDB.readingBank;
        const genreFilter = els.genreSelect ? els.genreSelect.value : 'mixed';
        const isDrill = Boolean(options.drillRecords);
        const isPracticeParam = !isDrill && Boolean(
            global.ArcadeProfile && typeof global.ArcadeProfile.getPracticeParam === 'function' && global.ArcadeProfile.getPracticeParam()
        );

        runtime.isPracticeDrill = isDrill;
        runtime.isSmartReviewRun = false;
        runtime.stepIndex = 0;
        runtime.phase = 'ANSWERING';
        runtime.stagedSentenceIndex = null;
        runtime.score = 0;
        runtime.streak = 0;
        runtime.correctCount = 0;
        runtime.attemptCount = 0;
        runtime.caseCorrectTracker = new Map();
        runtime.renderedPassageId = null;
        runtime.skillBreakdown = {};
        runtime.standardBreakdown = {};
        runtime.scheduleUpdates = [];
        const gNum = Number(grade);
        const ftActive = !isDrill && global.ArcadeShell.isSkillFastTracked('ela_reading', gNum);
        runtime.fastTrackG5Tier = gNum === 5 && ftActive;
        global.ArcadeShell.updateFastTrackHud(runtime.fastTrackG5Tier);

        if (isDrill) {
            runtime.runSteps = buildPracticeDrillQueue(options.drillRecords);
            runtime.runMissed = [];
            runtime.timedMode = false;
        } else if (isPracticeParam && global.ArcadeProfile && typeof global.ArcadeProfile.getMissedItems === 'function') {
            const savedMissed = global.ArcadeProfile.getMissedItems(GAME_ID).slice();
            if (typeof global.ArcadeProfile.getDueScheduleItems === 'function') {
                const dueEntries = global.ArcadeProfile.getDueScheduleItems({ gameId: GAME_ID, grade: gNum });
                const seenKeys = new Set(savedMissed.map((m) => String(m && m.key || '')));
                dueEntries.forEach((entry) => {
                    const parts = String(entry.key || '').split(':');
                    const pId = parts[2];
                    const qId = parts[3];
                    if (pId && qId) {
                        const mk = makeMissedKey(pId, qId);
                        if (!seenKeys.has(mk)) {
                            seenKeys.add(mk);
                            savedMissed.push({ key: mk, item: mk });
                        }
                    }
                });
            }
            runtime.runSteps = buildSmartReviewQueue(bank, grade, savedMissed, genreFilter);
            runtime.isSmartReviewRun = runtime.runSteps.some((s) => s.isSmartReview);
            runtime.runMissed = [];
            runtime.timedMode = Boolean(els.timedModeToggle && els.timedModeToggle.checked);
        } else if (ftActive && (gNum === 3 || gNum === 4)) {
            const nextGrade = gNum + 1;
            const curPool = shuffle(getPassagesForGrade(bank, gNum, genreFilter));
            const nextPool = shuffle(getPassagesForGrade(bank, nextGrade, genreFilter));
            const boostCount = Math.random() < 0.5 ? 1 : 2;
            const chosen = [];
            for (let i = 0; i < boostCount && i < nextPool.length; i++) {
                chosen.push({ passage: nextPool[i], isFastTrack: true });
            }
            let cIdx = 0;
            while (chosen.length < 3 && cIdx < curPool.length) {
                chosen.push({ passage: curPool[cIdx++], isFastTrack: false });
            }
            const steps = [];
            shuffle(chosen).forEach((entry, pIdx) => {
                entry.passage.questions.forEach((question, qIdx) => {
                    const st = makeStep(entry.passage, question, pIdx, qIdx, entry.passage.questions.length, false);
                    if (entry.isFastTrack) st.isFastTrack = true;
                    steps.push(st);
                });
            });
            runtime.runSteps = steps;
            runtime.runMissed = [];
            runtime.timedMode = Boolean(els.timedModeToggle && els.timedModeToggle.checked);
        } else if (runtime.fastTrackG5Tier) {
            const g5Pool = getPassagesForGrade(bank, 5, genreFilter);
            const longPassages = g5Pool.filter(p => countPassageWords(p) >= 160);
            const sortedPool = (longPassages.length >= 3 ? shuffle(longPassages) : g5Pool.slice().sort((a, b) => countPassageWords(b) - countPassageWords(a)));
            const chosen = sortedPool.slice(0, 3);
            const steps = [];
            chosen.forEach((passage, pIdx) => {
                const orderedQs = passage.questions.slice().sort((a, b) => {
                    const score = (q) => (q.skill === 'inference' || q.skill === 'evidence') ? 0 : 1;
                    return score(a) - score(b);
                });
                orderedQs.forEach((question, qIdx) => {
                    const st = makeStep(passage, question, pIdx, qIdx, orderedQs.length, false);
                    st.isFastTrack = true;
                    steps.push(st);
                });
            });
            runtime.runSteps = steps;
            runtime.runMissed = [];
            runtime.timedMode = Boolean(els.timedModeToggle && els.timedModeToggle.checked);
        } else {
            if (global.ArcadeShell && typeof global.ArcadeShell.buildPacedQueue === 'function') {
                const gradePassages = getPassagesForGrade(bank, gNum, genreFilter);
                const pacedPassages = global.ArcadeShell.buildPacedQueue({
                    gameId: GAME_ID,
                    grade: gNum,
                    count: 3,
                    freshItems: gradePassages.map((p) => ({ ...p, skillId: 'ela_reading' })),
                    practiceMode: false,
                    resolveKey: (p) => p.id,
                    resolveDueItem: (entry) => {
                        const parts = String(entry.key || '').split(':');
                        const pId = parts[2];
                        return gradePassages.find((p) => p.id === pId) || null;
                    }
                });
                if (pacedPassages.length > 0) {
                    const steps = [];
                    pacedPassages.forEach((passage, pIdx) => {
                        passage.questions.forEach((question, qIdx) => {
                            steps.push(makeStep(passage, question, pIdx, qIdx, passage.questions.length, false));
                        });
                    });
                    if (global.ArcadeDB && typeof global.ArcadeDB.expandReadingTemplates === 'function') {
                        const expanded = global.ArcadeDB.expandReadingTemplates(gNum, 4, (Date.now() & 0xffff) + gNum);
                        const matchingTpl = expanded.find((t) => genreFilter === 'mixed' || t.genre === genreFilter) || expanded[0];
                        if (matchingTpl && Array.isArray(matchingTpl.choices)) {
                            const quoteMatch = String(matchingTpl.prompt || '').match(/^Read:\s*"([^"]+)"\s*(.*)$/);
                            const snippet = quoteMatch ? quoteMatch[1] : matchingTpl.prompt;
                            const qPrompt = (quoteMatch && quoteMatch[2]) ? quoteMatch[2] : matchingTpl.prompt;
                            const miniPassage = {
                                id: matchingTpl.id,
                                grade: gNum,
                                genre: matchingTpl.genre || 'RI',
                                title: 'Quick Case Brief',
                                source: matchingTpl.source || 'arcade-original',
                                sentences: [snippet]
                            };
                            const miniQ = {
                                id: 'q1',
                                skill: 'inference',
                                type: 'mcq',
                                standard: matchingTpl.standard,
                                prompt: qPrompt,
                                choices: matchingTpl.choices,
                                answerIndex: matchingTpl.answerIndex,
                                evidenceSentences: [0],
                                explanation: matchingTpl.explanation || matchingTpl.explain || ''
                            };
                            steps.push(makeStep(miniPassage, miniQ, pacedPassages.length, 0, 1, false));
                        }
                    }
                    runtime.runSteps = steps;
                } else {
                    runtime.runSteps = buildNormalQueue(bank, grade, genreFilter);
                }
            } else {
                runtime.runSteps = buildNormalQueue(bank, grade, genreFilter);
            }
            runtime.runMissed = [];
            runtime.timedMode = Boolean(els.timedModeToggle && els.timedModeToggle.checked);
        }

        runtime.remainingSeconds = runtime.fastTrackG5Tier ? TIMED_LIMIT_FT5 : (TIMED_LIMITS[grade] || 300);
        els.timedHud.style.display = runtime.timedMode ? '' : 'none';

        sound.init();
        sound.playGameStart();
        if (sound.bgmEnabled && sound.bgmController) {
            sound.bgmController.start();
        }

        startTimedLoop();
        renderCurrentStep();
    }

    function startTimedLoop() {
        if (!runtime.timedMode) return;
        shell.setInterval(() => {
            if (!shouldTickTimer(shell.getState(), runtime.phase, runtime.timedMode)) return;
            runtime.remainingSeconds--;
            els.timedVal.textContent = formatClock(runtime.remainingSeconds);
            if (runtime.remainingSeconds <= 0) {
                finishRun(true);
            }
        }, 1000);
    }

    const shell = global.ArcadeShell.create({
        gameId: GAME_ID,
        modalMode: 'active',
        elements: {
            menuScreen: els.startScreen,
            pauseModal: els.pauseScreen,
            endModal: els.endScreen,
            startBtn: els.startBtn,
            restartBtn: els.restartBtn,
            pauseBtn: els.pauseBtn,
            resumeBtn: els.resumeBtn,
            pauseMenuBtn: els.pauseMenuBtn,
            endMenuBtn: els.endMenuBtn,
            hubBtn: els.hubBtn,
            gradeSelect: els.gradeSelect
        },
        stopSpeech: stopAllSpeech,
        onGradeChange: (grade) => updateMenuBanners(grade),
        onStart: (grade) => startNewRun(grade),
        onRestart: (grade) => {
            const drillRecords = runtime.pendingDrillRecords;
            runtime.pendingDrillRecords = null;
            startNewRun(grade, drillRecords ? { drillRecords } : {});
        },
        onPause: () => {
            stopAllSpeech();
        },
        onResume: () => {
            sound.playClick();
            startTimedLoop();
        },
        onReturnToMenu: () => {
            stopAllSpeech();
            runtime.stagedSentenceIndex = null;
            runtime.skillBreakdown = {};
            runtime.fastTrackG5Tier = false;
            global.ArcadeShell.updateFastTrackHud(false);
            if (sound.bgmController) sound.bgmController.stop();
            updateMenuBanners(shell.getGrade());
        },
        onEnd: (result) => {
            stopAllSpeech();
            if (sound.bgmController) sound.bgmController.stop();
            renderEndScreen(result);
        },
        onKeyDown: (e) => {
            if (shell.getState() !== 'PLAYING') return;
            const step = runtime.runSteps[runtime.stepIndex];
            if (!step) return;

            if (runtime.phase === 'FEEDBACK') {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    advanceStep();
                }
                return;
            }

            if (step.question.type === 'mcq') {
                const num = Number(e.key);
                if (num >= 1 && num <= 4) {
                    e.preventDefault();
                    submitAnswer(num - 1);
                }
            } else if (step.question.type === 'evidence') {
                if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    const nextIdx = runtime.stagedSentenceIndex === null ? 0 : runtime.stagedSentenceIndex + 1;
                    stageEvidenceSentence(nextIdx);
                } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    const prevIdx = runtime.stagedSentenceIndex === null
                        ? step.passage.sentences.length - 1
                        : runtime.stagedSentenceIndex - 1;
                    stageEvidenceSentence(prevIdx);
                } else if (e.key === 'Enter' && runtime.stagedSentenceIndex !== null) {
                    e.preventDefault();
                    submitAnswer(runtime.stagedSentenceIndex);
                }
            }
        }
    });

    // Wire game-specific controls
    els.readPassageBtn.addEventListener('click', () => {
        const step = runtime.runSteps[runtime.stepIndex];
        if (step) sound.speak(step.passage.sentences.join(' '));
    });

    els.readQuestionBtn.addEventListener('click', () => {
        const step = runtime.runSteps[runtime.stepIndex];
        if (step) sound.speak(step.question.prompt);
    });

    els.submitEvidenceBtn.addEventListener('click', () => {
        if (runtime.stagedSentenceIndex !== null) {
            submitAnswer(runtime.stagedSentenceIndex);
        }
    });

    els.nextBtn.addEventListener('click', () => advanceStep());

    els.practiceDrillBtn.addEventListener('click', () => {
        const missedCopy = runtime.runMissed.slice();
        if (missedCopy.length === 0) return;
        runtime.pendingDrillRecords = missedCopy;
        shell.restart();
    });

    els.voiceToggle.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        if (!sound.voiceEnabled) stopAllSpeech();
        sound.saveAudioPrefs();
        syncAudioButtons();
    });

    els.bgmToggle.addEventListener('click', () => {
        sound.init();
        sound.bgmEnabled = !sound.bgmEnabled;
        if (sound.bgmController) {
            if (sound.bgmEnabled && shell.getState() === 'PLAYING') sound.bgmController.start();
            else sound.bgmController.stop();
        }
        sound.saveAudioPrefs();
        syncAudioButtons();
    });

    els.soundToggle.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        sound.saveAudioPrefs();
        syncAudioButtons();
    });

    if (typeof sound.armAutoStart === 'function') {
        sound.armAutoStart(() => shell.getState() === 'PLAYING');
    }
    syncAudioButtons();
    updateMenuBanners(shell.getGrade());
})(typeof window !== 'undefined' ? window : globalThis);
