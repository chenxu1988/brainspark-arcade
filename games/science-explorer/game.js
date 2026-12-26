(function () {
'use strict';
// Science Explorer — LAUSD Grade 3-5 STEM Rover Expedition (T4.1)
const SCI_TRACKS = {
    main: {
        src: '../../assets/audio/bgm-science.mp3',
        volume: 0.26,
        bpm: 130,
        leadWave: 'triangle',
        lead: [
            'E5', null, 'G5', 'B5', 'A5', null, 'G5', 'E5',
            'D5', null, 'Fs5', 'A5', 'G5', null, 'E5', null,
            'C5', null, 'E5', 'G5', 'B5', null, 'A5', 'G5',
            'Fs5', 'E5', 'D5', 'B4', 'E5', null, null, null
        ],
        bass: [
            'E2', 'E3', 'B2', 'E3', 'E2', 'E3', 'B2', 'E3',
            'D2', 'D3', 'A2', 'D3', 'E2', 'E3', 'B2', null,
            'C2', 'C3', 'G2', 'C3', 'G2', 'G3', 'D3', 'G3',
            'B2', 'Fs4', 'B2', 'D3', 'E2', null, null, null
        ]
    }
};

class SciSoundManager extends window.ArcadeAudio.BaseSoundManager {
    constructor() {
        super(SCI_TRACKS, 'main');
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

const sounds = new SciSoundManager();
sounds.armAutoStart(() => !gamePaused);

// Question bank loaded from db/science-bank.js
const SCIENCE_BANK = window.ArcadeDB.scienceBank;
let grade6ScienceItems = [];

function getDiagramFocusLabel(q) {
    const text = String((q && q.prompt) || '').toLowerCase();
    if (q.topic === 'solar') {
        return /(orbit|gravity|axis|tilt|season|spin|day|year)/.test(text)
            ? 'Focus: Orbits & Motion'
            : 'Focus: Orbits & Planets';
    }
    if (q.topic === 'foodchain') {
        return /(sun|photo|chlorophyll|energy|light)/.test(text)
            ? 'Focus: Energy Flow'
            : 'Focus: Ecosystem Roles';
    }
    if (q.topic === 'watercycle') {
        return /(cloud|vapor|rain|snow|cool|warm|leaf|leaves)/.test(text)
            ? 'Focus: Phase Change'
            : 'Focus: Water Cycle Stages';
    }
    if (q.topic === 'matter') {
        return /(heat|melt|freez|chemical|mix|new substance|rust|bak)/.test(text)
            ? 'Focus: Phase & Change'
            : 'Focus: Particle Packing';
    }
    return /(conductor|insulator|copper|plastic|rubber|wood|safe)/.test(text)
        ? 'Focus: Conductors & Safety'
        : 'Focus: Complete Loop';
}

function renderFocusPill(label, cx = 110) {
    return `<g pointer-events="none">
        <rect x="${cx - 72}" y="4" width="144" height="18" rx="9" fill="rgba(0,229,255,0.16)" stroke="#00e5ff" stroke-width="1"/>
        <text x="${cx}" y="16" fill="#e0f7fa" font-size="9" text-anchor="middle" font-weight="bold">${label}</text>
    </g>`;
}

function renderScienceDiagram(q) {
    const focusLabel = getDiagramFocusLabel(q);
    const hotspotHint = q.interactive
        ? '<text x="110" y="155" fill="#76ff03" font-size="9.5" text-anchor="middle" font-weight="bold">👆 TIP: CLICK DIAGRAM OR PICK 1–4</text>'
        : '';
    if (q.topic === 'solar') {
        return `<svg viewBox="0 0 220 160">
            ${renderFocusPill(focusLabel, 110)}
            <circle cx="42" cy="80" r="26" fill="#ffca28" class="svg-hotspot" data-choice="Sun" style="cursor:pointer"/>
            <ellipse cx="110" cy="80" rx="58" ry="26" fill="none" stroke="#4dd0e1" stroke-dasharray="4 4"/>
            <ellipse cx="122" cy="80" rx="88" ry="44" fill="none" stroke="#80deea" stroke-dasharray="4 4"/>
            <circle cx="96" cy="57" r="8" fill="#90a4ae" class="svg-hotspot" data-choice="Mercury" style="cursor:pointer"/>
            <circle cx="152" cy="100" r="11" fill="#29b6f6" class="svg-hotspot" data-choice="Earth" style="cursor:pointer"/>
            <circle cx="195" cy="60" r="15" fill="#ffb74d" class="svg-hotspot" data-choice="Jupiter" style="cursor:pointer"/>
            <text x="42" y="122" fill="#ffca28" font-size="11" text-anchor="middle">SUN</text>
            <text x="152" y="130" fill="#80deea" font-size="11" text-anchor="middle">ORBITS</text>
            ${hotspotHint}
        </svg>`;
    }
    if (q.topic === 'foodchain') {
        return `<svg viewBox="0 0 240 160">
            ${renderFocusPill(focusLabel, 120)}
            <circle cx="34" cy="56" r="18" fill="#ffca28" class="svg-hotspot" data-choice="Sun" style="cursor:pointer"/>
            <text x="34" y="61" font-size="18" text-anchor="middle" pointer-events="none">☀️</text>
            <text x="65" y="61" fill="#76ff03" font-size="18">→</text>
            <text x="102" y="64" font-size="24" text-anchor="middle" class="svg-hotspot" data-choice="Producers" style="cursor:pointer">🌿</text>
            <text x="132" y="61" fill="#76ff03" font-size="18">→</text>
            <text x="166" y="64" font-size="24" text-anchor="middle" class="svg-hotspot" data-choice="Herbivore" style="cursor:pointer">🐇</text>
            <text x="195" y="61" fill="#76ff03" font-size="18">→</text>
            <text x="220" y="64" font-size="22" text-anchor="middle" class="svg-hotspot" data-choice="Apex predator" style="cursor:pointer">🦅</text>
            <text x="120" y="114" fill="#80deea" font-size="13" text-anchor="middle" font-weight="bold">ENERGY FLOW IN ECOSYSTEM</text>
            ${q.interactive ? '<text x="120" y="142" fill="#76ff03" font-size="9.5" text-anchor="middle" font-weight="bold">👆 CLICK ORGANISM OR PICK 1–4</text>' : ''}
        </svg>`;
    }
    if (q.topic === 'watercycle') {
        return `<svg viewBox="0 0 220 160">
            ${renderFocusPill(focusLabel, 110)}
            <circle cx="38" cy="40" r="14" fill="#ffca28"/>
            <rect x="0" y="125" width="220" height="35" fill="#0288d1" rx="6" class="svg-hotspot" data-choice="Collection" style="cursor:pointer"/>
            <ellipse cx="145" cy="46" rx="34" ry="15" fill="#eceff1" class="svg-hotspot" data-choice="Condensation" style="cursor:pointer"/>
            <path d="M55 118 Q62 84 95 60" stroke="#ffca28" stroke-width="5" fill="none" stroke-dasharray="4 3" class="svg-hotspot" data-choice="Evaporation" style="cursor:pointer"/>
            <text x="62" y="94" fill="#ffca28" font-size="10">UP</text>
            <path d="M145 63 L145 112" stroke="#4fc3f7" stroke-width="5" stroke-dasharray="5 3" class="svg-hotspot" data-choice="Precipitation" style="cursor:pointer"/>
            <text x="165" y="94" fill="#81d4fa" font-size="10">RAIN</text>
            <text x="110" y="147" fill="#fff" font-size="11" text-anchor="middle" pointer-events="none">WATER CYCLE</text>
        </svg>`;
    }
    if (q.topic === 'matter') {
        return `<svg viewBox="0 0 220 160">
            ${renderFocusPill(focusLabel, 110)}
            <g class="svg-hotspot" data-choice="Solid" style="cursor:pointer">
                <rect x="14" y="34" width="56" height="72" rx="6" fill="transparent" stroke="#00e5ff" stroke-width="2"/>
                <circle cx="30" cy="84" r="6" fill="#76ff03"/><circle cx="44" cy="84" r="6" fill="#76ff03"/><circle cx="58" cy="84" r="6" fill="#76ff03"/>
                <circle cx="30" cy="70" r="6" fill="#76ff03"/><circle cx="44" cy="70" r="6" fill="#76ff03"/><circle cx="58" cy="70" r="6" fill="#76ff03"/>
                <text x="42" y="124" fill="#b2ebf2" font-size="10" text-anchor="middle">SOLID</text>
            </g>
            <g class="svg-hotspot" data-choice="Liquid" style="cursor:pointer">
                <rect x="82" y="34" width="56" height="72" rx="6" fill="transparent" stroke="#00e5ff" stroke-width="2"/>
                <circle cx="96" cy="90" r="6" fill="#29b6f6"/><circle cx="114" cy="86" r="6" fill="#29b6f6"/><circle cx="126" cy="92" r="6" fill="#29b6f6"/>
                <circle cx="104" cy="74" r="6" fill="#29b6f6"/><circle cx="120" cy="72" r="6" fill="#29b6f6"/>
                <text x="110" y="124" fill="#b2ebf2" font-size="10" text-anchor="middle">LIQUID</text>
            </g>
            <g class="svg-hotspot" data-choice="Gas" style="cursor:pointer">
                <rect x="150" y="34" width="56" height="72" rx="6" fill="transparent" stroke="#00e5ff" stroke-width="2"/>
                <circle cx="164" cy="48" r="5" fill="#ffca28"/><circle cx="192" cy="60" r="5" fill="#ffca28"/><circle cx="174" cy="88" r="5" fill="#ffca28"/>
                <text x="178" y="124" fill="#b2ebf2" font-size="10" text-anchor="middle">GAS</text>
            </g>
            ${hotspotHint}
        </svg>`;
    }
    return `<svg viewBox="0 0 220 160">
        ${renderFocusPill(focusLabel, 110)}
        <rect x="35" y="45" width="150" height="72" rx="10" fill="none" stroke="#ffca28" stroke-width="4" class="svg-hotspot" data-choice="Closed loop" style="cursor:pointer"/>
        <rect x="24" y="64" width="22" height="34" rx="4" fill="#ef5350" class="svg-hotspot" data-choice="Battery" style="cursor:pointer"/>
        <text x="35" y="85" fill="#fff" font-size="10" text-anchor="middle" pointer-events="none">+</text>
        <circle cx="185" cy="81" r="16" fill="#fff59d" stroke="#fbc02d" stroke-width="3"/>
        <text x="185" y="86" font-size="14" text-anchor="middle">💡</text>
        <text x="110" y="142" fill="#80deea" font-size="11" text-anchor="middle">SIMPLE CIRCUIT</text>
        ${hotspotHint}
    </svg>`;
}

let totalStops = 10;
let gameActive = false;
let gamePaused = false;
let score = 0;
let stopsDone = 0;
let discoveries = 0;
let streak = 0;
let totalAttempts = 0;
let wrongAttempts = 0;
let queue = [];
let currentQ = null;
let qLocked = false;
let awaitingNext = false;
let pausedAwaitingNext = false;
let missedConcepts = new Set();
let skillBreakdown = {};
let standardBreakdown = {};
let scheduleUpdates = [];
let fastTrackG5Tier = false;
const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
const SCI_SKILL_IDS = ['science_earth_space', 'science_life', 'science_physical'];

function getSciSkillId(q) {
    if (q && q.skillId) return q.skillId;
    const t = q && q.topic;
    if (t === 'foodchain') return 'science_life';
    if (t === 'matter' || t === 'circuits' || t === 'forces') return 'science_physical';
    return 'science_earth_space';
}

function getSciStandard(q, grade) {
    if (q && typeof q.standard === 'string' && q.standard.trim()) return q.standard.trim();
    const g = Number(grade) || 3;
    const sid = getSciSkillId(q);
    if (g === 3) return sid === 'science_physical' ? '3-PS2-1' : (sid === 'science_life' ? '3-LS1-1' : '3-ESS2-1');
    if (g === 4) return sid === 'science_physical' ? '4-PS3-2' : (sid === 'science_life' ? '4-LS1-1' : '4-ESS2-1');
    return sid === 'science_physical' ? '5-PS1-2' : (sid === 'science_life' ? '5-LS2-1' : '5-ESS2-1');
}

function recordSciOutcome(q, isCorrect) {
    if (!q) return;
    const g = Number(gradeSelect ? gradeSelect.value : 3) || 3;
    const sid = getSciSkillId(q);
    const std = getSciStandard(q, g);
    if (std) {
        if (!standardBreakdown[std]) standardBreakdown[std] = { correct: 0, total: 0 };
        standardBreakdown[std].total += 1;
        if (isCorrect) standardBreakdown[std].correct += 1;
    }
    const itemKey = q.templateId || q.id || q.key || q.prompt;
    if (itemKey) {
        scheduleUpdates.push({
            key: `science_explorer:g${g}:${itemKey}`,
            gameId: 'science_explorer',
            grade: g,
            standard: std,
            skillId: sid,
            correct: Boolean(isCorrect)
        });
    }
}

const topicSelect = document.getElementById('topic-select');
const gradeSelect = document.getElementById('grade-select');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const trailNodes = document.getElementById('trail-nodes');
const rover = document.getElementById('rover');
const diagramBox = document.getElementById('diagram-box');
const qTopic = document.getElementById('q-topic');
const qPrompt = document.getElementById('q-prompt');
const qChoices = document.getElementById('q-choices');
const qFeedback = document.getElementById('q-feedback');
const journalModal = document.getElementById('journal-modal');
const journalCount = document.getElementById('journal-count');
const journalList = document.getElementById('journal-list');
const scoreValEl = document.getElementById('score-val');
const discValEl = document.getElementById('disc-val');
const FX = window.ArcadeFX || null;
if (FX) {
    FX.bindToggle('graphics-toggle', { compact: true });
    FX.ambientLayer('lab-stage', 'stars');
}
let journalOpen = false;
let pausedByJournal = false;

function recordDiscovery(q) {
    if (!window.ArcadeProfile || !window.ArcadeProfile.getGameData || !window.ArcadeProfile.setGameData || !q || !q.key) return;
    const data = window.ArcadeProfile.getGameData('science_explorer', { discovered: [] });
    const list = Array.isArray(data.discovered) ? [...data.discovered] : [];
    const targetKey = String(q.key).trim().toLowerCase();
    if (list.some(item => item && String(item.key || '').trim().toLowerCase() === targetKey)) return;
    list.push({
        key: q.key,
        topic: q.label || q.topic || 'STEM',
        explain: q.explain || ''
    });
    window.ArcadeProfile.setGameData('science_explorer', { ...data, discovered: list });
}

function renderJournal() {
    if (!journalList || !journalCount) return;
    const data = (window.ArcadeProfile && window.ArcadeProfile.getGameData)
        ? window.ArcadeProfile.getGameData('science_explorer', { discovered: [] })
        : { discovered: [] };
    const list = Array.isArray(data.discovered) ? data.discovered : [];
    journalCount.innerText = `${list.length} STEM concept${list.length === 1 ? '' : 's'} discovered!`;
    journalList.innerHTML = '';
    if (list.length === 0) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:14px;border-radius:12px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);color:#b2ebf2;text-align:center;';
        empty.textContent = 'Answer STEM questions correctly to log discoveries in your Journal!';
        journalList.appendChild(empty);
        return;
    }
    list.slice().reverse().forEach(entry => {
        const card = document.createElement('div');
        card.style.cssText = 'padding:10px 14px;border-radius:12px;background:rgba(0,229,255,0.08);border:1px solid rgba(0,229,255,0.32);';
        const head = document.createElement('div');
        head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;';
        const title = document.createElement('strong');
        title.style.color = '#ffca28';
        title.textContent = entry.key || 'Concept';
        const badge = document.createElement('span');
        badge.style.cssText = 'font-size:0.74rem;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(118,255,3,0.16);color:#76ff03;';
        badge.textContent = entry.topic || 'STEM';
        head.appendChild(title);
        head.appendChild(badge);
        const desc = document.createElement('div');
        desc.style.cssText = 'font-size:0.86rem;color:#e0f7fa;line-height:1.35;';
        desc.textContent = entry.explain || '';
        card.appendChild(head);
        card.appendChild(desc);
        journalList.appendChild(card);
    });
}

function openJournal() {
    if (journalOpen) {
        closeJournal(true);
        return;
    }
    journalOpen = true;
    if (gameActive && !gamePaused) {
        pausedByJournal = true;
        gamePaused = true;
        pausedAwaitingNext = awaitingNext;
        awaitingNext = false;
        if (nextQuestionTimer) {
            clearTimeout(nextQuestionTimer);
            nextQuestionTimer = null;
            pendingNextQuestionRemainingMs = Math.max(150, pendingNextQuestionRemainingMs - (Date.now() - pendingNextQuestionStartedAt));
        }
        sounds.stopSpeech();
        sounds.bgmController.stop();
    }
    renderJournal();
    if (journalModal) journalModal.classList.add('active');
}

function closeJournal(resumeIfPaused = true) {
    if (!journalOpen) return;
    journalOpen = false;
    if (journalModal) journalModal.classList.remove('active');
    if (pausedByJournal) {
        pausedByJournal = false;
        if (resumeIfPaused && gameActive && gamePaused) {
            gamePaused = false;
            if (sounds.bgmEnabled) sounds.bgmController.start();
            if (pausedAwaitingNext) {
                awaitingNext = true;
                pausedAwaitingNext = false;
            }
            if (pendingNextQuestion) {
                scheduleNextQuestion(pendingNextQuestionRemainingMs || 150);
            }
        }
    }
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function buildQueue(topic, grade) {
    const g = Number(grade);
    const nextG = g < 5 ? g + 1 : g;
    const expanded = (window.ArcadeDB && typeof window.ArcadeDB.expandScienceTemplates === 'function')
        ? window.ArcadeDB.expandScienceTemplates(g, 10, (Date.now() & 0xffff) + g)
        : [];
    const combinedBank = [...SCIENCE_BANK, ...grade6ScienceItems, ...expanded];
    let prioritized = [];
    if (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems) {
        const missedEntries = window.ArcadeProfile.getMissedItems('science_explorer');
        const missedSet = new Set(
            missedEntries.map(e => String((e && (e.key || e.item)) || '').split(' — ')[0].trim().toLowerCase()).filter(Boolean)
        );
        if (missedSet.size > 0) {
            prioritized = shuffle(combinedBank.filter(q => q.key && missedSet.has(String(q.key).trim().toLowerCase())));
        }
    }
    const maxGrade = (window.ArcadeShell.hasGrade6Entitlement() && grade6ScienceItems.length > 0) ? 6 : 5;
    const topicFilteredG = combinedBank
        .filter(q => (q.grade === g || (!practiceMissedMode && g === 5 && maxGrade === 6 && q.grade === 6 && window.ArcadeShell.isSkillFastTracked(getSciSkillId(q), 5))) && (topic === 'mixed' || q.topic === topic))
        .map(q => ({ ...q, skillId: q.skillId || getSciSkillId(q), isFastTrack: q.grade === 6 && g === 5 }));

    if (window.ArcadeShell && typeof window.ArcadeShell.buildPacedQueue === 'function') {
        const paced = window.ArcadeShell.buildPacedQueue({
            gameId: 'science_explorer',
            grade: g,
            count: 10,
            missedItems: prioritized,
            freshItems: topicFilteredG,
            skillIds: SCI_SKILL_IDS,
            practiceMode: practiceMissedMode,
            resolveKey: (q) => q.templateId || q.id || q.key || q.prompt
        });
        if (paced.length > 0) {
            totalStops = Math.min(10, paced.length);
            return paced.slice(0, totalStops).map(q => ({
                ...q,
                retried: false,
                isFastTrack: g === 5 && window.ArcadeShell.isSkillFastTracked(getSciSkillId(q), 5)
            }));
        }
    }

    const seenPrompts = new Set(prioritized.map(q => q.prompt));
    const strict = shuffle(combinedBank.filter(q => (topic === 'mixed' || q.topic === topic) && q.grade === g && !seenPrompts.has(q.prompt)));
    const strictNext = g < 5 ? shuffle(combinedBank.filter(q => (topic === 'mixed' || q.topic === topic) && q.grade === nextG && !seenPrompts.has(q.prompt))) : [];

    const bySkill = { science_earth_space: [], science_life: [], science_physical: [] };
    const bySkillNext = { science_earth_space: [], science_life: [], science_physical: [] };
    strict.forEach(q => { bySkill[getSciSkillId(q)].push(q); });
    strictNext.forEach(q => { bySkillNext[getSciSkillId(q)].push(q); });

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
        let pickSkill = 'science_earth_space';
        if (topic === 'mixed' && window.ArcadeProfile && typeof window.ArcadeProfile.pickWeightedSkill === 'function') {
            pickSkill = window.ArcadeProfile.pickWeightedSkill(SCI_SKILL_IDS) || 'science_earth_space';
        } else if (topic !== 'mixed') {
            pickSkill = getSciSkillId({ topic });
        }
        const ft = !practiceMissedMode && (g === 3 || g === 4) && window.ArcadeShell.isSkillFastTracked(pickSkill, g);
        const wantBoost = ft && Math.random() < 0.5;
        let q = null;
        if (wantBoost) q = takeFrom(bySkillNext[pickSkill] || strictNext);
        if (!q) q = takeFrom(bySkill[pickSkill] || strict);
        if (!q) q = takeFrom(strict);
        if (!q) break;
        filled.push({ ...q, retried: false, isFastTrack: wantBoost || (g === 5 && window.ArcadeShell.isSkillFastTracked(getSciSkillId(q), 5)) });
    }
    totalStops = Math.min(10, filled.length);
    return filled.slice(0, totalStops);
}

function renderTrail() {
    trailNodes.innerHTML = '';
    trailNodes.style.gridTemplateColumns = `repeat(${totalStops}, 1fr)`;
    for (let i = 0; i < totalStops; i++) {
        const n = document.createElement('div');
        n.className = `trail-node${i < stopsDone ? ' done' : ''}`;
        trailNodes.appendChild(n);
    }
    const pct = totalStops > 0 ? (stopsDone / totalStops) * 82 : 0;
    rover.style.left = `calc(${pct}% + 18px)`;
}

function updateHUD() {
    document.getElementById('score-val').innerText = score;
    document.getElementById('step-val').innerText = `${stopsDone}/${totalStops}`;
    const acc = totalAttempts === 0 ? 100 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    document.getElementById('acc-val').innerText = `${acc}%`;
    document.getElementById('disc-val').innerText = discoveries;
}

function updatePracticeBanner() {
    window.ArcadeShell.renderPracticeBanner({
        gameId: 'science_explorer',
        active: practiceMissedMode,
        createIfMissing: true,
        anchorEl: document.getElementById('sci-best-banner'),
        parentEl: startScreen,
        formatText: (n) => `🎯 Practice Missed Items (${n} to review)`,
        emptyText: '🎯 Practice Missed Items (All caught up!)'
    });
}

function updateSciBanner() {
    const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { games: {} };
    const stats = profile.games.science_explorer || { bestScore: 0, bestAcc: 0 };
    document.getElementById('sci-best-banner').innerText = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    updatePracticeBanner();
}

function loadNextQuestion() {
    if (!gameActive || gamePaused) return;
    if (stopsDone >= totalStops || queue.length === 0) {
        finishExpedition();
        return;
    }

    currentQ = queue.shift();
    qLocked = false;
    awaitingNext = false;
    pausedAwaitingNext = false;
    qTopic.innerText = currentQ.retried ? `${currentQ.label} (RETRY)` : currentQ.label;
    qPrompt.innerText = currentQ.prompt;
    window.ArcadeShell.updateFastTrackHud(Boolean(currentQ.isFastTrack || fastTrackG5Tier));
    qFeedback.innerText = '';
    diagramBox.innerHTML = renderScienceDiagram(currentQ);
    qChoices.innerHTML = '';

    shuffle(currentQ.choices).forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.dataset.choice = choice;
        btn.innerText = `${idx + 1}. ${choice}`;
        btn.addEventListener('click', () => handleAnswer(btn, choice));
        qChoices.appendChild(btn);
    });

    if (currentQ.interactive) {
        diagramBox.querySelectorAll('.svg-hotspot').forEach(el => {
            el.addEventListener('click', () => {
                if (!gameActive || gamePaused || qLocked) return;
                const picked = el.getAttribute('data-choice');
                const matchBtn = Array.from(qChoices.querySelectorAll('.choice-btn')).find(b => b.dataset.choice === picked);
                if (matchBtn) handleAnswer(matchBtn, picked);
            });
        });
    }

    sounds.speak(currentQ.prompt);
}

function handleAnswer(btn, choice) {
    if (!gameActive || gamePaused || qLocked || !currentQ) return;
    qLocked = true;
    totalAttempts++;

    const btns = qChoices.querySelectorAll('.choice-btn');
    btns.forEach(b => { b.disabled = true; });

    if (choice === currentQ.answer) {
        recordSciOutcome(currentQ, true);
        if (!practiceMissedMode) {
            const sid = getSciSkillId(currentQ);
            if (!skillBreakdown[sid]) skillBreakdown[sid] = { correct: 0, total: 0 };
            skillBreakdown[sid].total += 1;
            skillBreakdown[sid].correct += 1;
        }
        btn.classList.add('correct');
        if (sounds.playAction) sounds.playAction('rover_ping');
        sounds.playSuccess();
        if (window.ArcadeProfile && window.ArcadeProfile.clearMissedItem) {
            window.ArcadeProfile.clearMissedItem('science_explorer', currentQ.key);
        }
        recordDiscovery(currentQ);
        stopsDone++;
        streak++;
        let pts = currentQ.retried ? 50 : 100;
        let note = '';
        if (streak > 0 && streak % 3 === 0) {
            discoveries++;
            pts += 50;
            note = ' 🔬 +1 DISCOVERY (+50)!';
        }
        score += pts;
        if (FX) {
            FX.react(btn, 'pop');
            FX.burstAtElement(btn, 'sparkle');
            FX.floatAtElement(btn, `+${pts}`);
            FX.flyToTarget(btn, scoreValEl, { icon: '⭐', count: 2 });
            if (streak > 0 && streak % 3 === 0) {
                FX.flyToTarget(rover, discValEl, { icon: '🔬', count: 2 });
                FX.burstAtElement(rover, 'star', { colors: ['#00e5ff', '#76ff03', '#ffffff'] });
                FX.floatAtElement(discValEl, `🔥 ${streak}x!`);
            }
        }
        awaitingNext = false;
        qFeedback.innerText = `✅ ${currentQ.explain}${note}`;
        renderTrail();
        updateHUD();
        scheduleNextQuestion(1150);
    } else {
        btn.classList.add('wrong');
        btns.forEach(b => {
            if (b.dataset.choice === currentQ.answer) b.classList.add('correct');
        });
        sounds.playError();
        if (FX && diagramBox) FX.react(diagramBox, 'shake');
        wrongAttempts++;
        recordSciOutcome(currentQ, false);
        if (!practiceMissedMode) {
            const sid = getSciSkillId(currentQ);
            if (!skillBreakdown[sid]) skillBreakdown[sid] = { correct: 0, total: 0 };
            skillBreakdown[sid].total += 1;
        }
        streak = 0;
        missedConcepts.add(`${currentQ.key} — ${currentQ.answer}`);
        qFeedback.innerHTML = '';
        const msgSpan = document.createElement('span');
        msgSpan.textContent = `❌ ${currentQ.explain}`;
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'next-explain-btn';
        nextBtn.textContent = 'Next Question → [Space]';
        nextBtn.style.cssText = 'display:inline-block;margin-left:12px;padding:6px 14px;border-radius:8px;border:1px solid #00f0ff;background:rgba(0,240,255,0.15);color:#fff;font-weight:700;font-size:0.85rem;cursor:pointer;vertical-align:middle;';
        nextBtn.addEventListener('click', advanceFromExplanation);
        qFeedback.appendChild(msgSpan);
        qFeedback.appendChild(nextBtn);
        updateHUD();

        if (!currentQ.retried && !fastTrackG5Tier) {
            queue.splice(Math.min(2, queue.length), 0, { ...currentQ, retried: true });
        }
        awaitingNext = true;
        scheduleNextQuestion(5000);
    }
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
        skillIds: SCI_SKILL_IDS,
        practiceMode: practiceMissedMode
    });
    if (wantsGrade6 && grade6ScienceItems.length === 0) {
        shell.loadGrade6Bank('grade6_science_explorer', {
            isValid: (bank) => Boolean(bank && Array.isArray(bank.items) && bank.items.length > 0),
            onReady: (bank) => { grade6ScienceItems = bank.items; },
            onFallback: () => { if (startG === 6 && gradeSelect) gradeSelect.value = '5'; },
            onDone: () => startGameNow()
        });
        return;
    }
    if (startG === 6 && grade6ScienceItems.length === 0 && gradeSelect) {
        gradeSelect.value = '5';
    }
    startGameNow();
}

function startGameNow() {
    closeJournal(false);
    clearNextQuestionTimer();
    sounds.init();
    if (sounds.playGameStart) sounds.playGameStart('sonar');
    if (window.ArcadeProfile && rover) {
        const eq = window.ArcadeProfile.loadProfile().equipped.science;
        const roverCosmetics = {
            sci_gold: {
                title: 'Astro Rover',
                filter: 'drop-shadow(0 0 10px rgba(255, 202, 40, 0.95))',
                svg: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'
                    + '<path d="M7.5 11.5a4.5 4.5 0 0 1 9 0" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.3"/>'
                    + '<ellipse cx="12" cy="13.5" rx="9.5" ry="3.8" fill="#fbbf24" stroke="#92400e" stroke-width="1.4"/>'
                    + '<circle cx="7" cy="13.5" r="1.2" fill="#fef08a"/>'
                    + '<circle cx="12" cy="14.5" r="1.3" fill="#fef08a"/>'
                    + '<circle cx="17" cy="13.5" r="1.2" fill="#fef08a"/>'
                    + '</svg>'
            },
            sci_turbo: {
                title: 'Turbo Rover',
                filter: 'drop-shadow(0 0 10px rgba(118, 255, 3, 0.9))',
                svg: '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'
                    + '<rect x="5" y="5" width="14" height="16" rx="3" fill="#0f172a" stroke="#76ff03" stroke-width="1.7"/>'
                    + '<rect x="9" y="2.2" width="6" height="2.8" rx="1" fill="#76ff03"/>'
                    + '<polygon points="13,7.5 8.5,13.5 12,13.5 11,18.5 15.5,12.5 12,12.5" fill="#b2ff59"/>'
                    + '</svg>'
            }
        };
        const cosmetic = roverCosmetics[eq];
        const img = rover.querySelector('img');
        if (img) {
            img.style.borderColor = '';
            img.style.boxShadow = '';
            img.style.filter = cosmetic ? cosmetic.filter : 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.5))';
        }
        let badge = rover.querySelector('.rover-cosmetic-badge');
        if (cosmetic) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'rover-cosmetic-badge';
                badge.style.cssText = 'position:absolute;top:-8px;right:-8px;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;filter:drop-shadow(0 2px 3px rgba(0,0,0,0.75));pointer-events:none;';
                rover.appendChild(badge);
            }
            badge.innerHTML = cosmetic.svg;
            badge.title = cosmetic.title;
        } else if (badge) {
            badge.remove();
        }
    }
    score = 0;
    stopsDone = 0;
    discoveries = 0;
    streak = 0;
    totalAttempts = 0;
    wrongAttempts = 0;
    missedConcepts = new Set();
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    const startG = Number(gradeSelect ? gradeSelect.value : 3);
    fastTrackG5Tier = !practiceMissedMode && startG === 5 && SCI_SKILL_IDS.some(id => window.ArcadeShell.isSkillFastTracked(id, 5));
    window.ArcadeShell.updateFastTrackHud(fastTrackG5Tier);
    queue = buildQueue(topicSelect.value, gradeSelect.value);
    gameActive = true;
    gamePaused = false;

    renderTrail();
    updateHUD();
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
            finishExpedition(false);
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
}

function finishExpedition(completed = true) {
    closeJournal(false);
    gameActive = false;
    gamePaused = false;
    clearNextQuestionTimer();
    stopTimedRun();
    sounds.stopSpeech();
    sounds.bgmController.stop();
    if (completed) {
        sounds.playVictory();
        if (FX) FX.burstAtElement(rover, 'confetti');
    } else {
        sounds.playDefeat();
    }

    if (completed && timedMode && timeLeft > 0) score += timeLeft * 2;
    const acc = totalAttempts === 0 ? 0 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    let stars = window.ArcadeProfile ? window.ArcadeProfile.computeMasteryStars(acc, completed, totalAttempts) : (completed && totalAttempts > 0 ? 3 : 0);
    let isNewBest = false;
    let sessionRes = null;
    if (window.ArcadeProfile) {
        const prev = window.ArcadeProfile.loadProfile().games.science_explorer;
        isNewBest = completed && totalAttempts > 0 && score > (prev ? prev.bestScore : 0) && score > 0;
        const hasBreakdown = !practiceMissedMode && Object.keys(skillBreakdown).length > 0;
        const hasStdBreakdown = Object.keys(standardBreakdown).length > 0;
        const res = window.ArcadeProfile.recordSession({
            gameId: 'science_explorer',
            grade: gradeSelect ? gradeSelect.value : '3',
            accuracy: acc,
            score,
            wpm: 0,
            missedItems: Array.from(missedConcepts),
            badgeId: completed ? 'science_whiz' : null,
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
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    fastTrackG5Tier = false;
    window.ArcadeShell.updateFastTrackHud(false);

    if (endTitle && endSubtitle) {
        if (completed) {
            endTitle.innerText = '🏆 MISSION COMPLETE!';
            endTitle.style.color = '';
            endSubtitle.innerText = 'Your Science Rover reached the Base Lab with new discoveries!';
        } else {
            endTitle.innerText = "⏱️ TIME'S UP!";
            endTitle.style.color = '#ff7043';
            endSubtitle.innerText = 'The 120s expedition clock ran out before reaching Base Lab. Try again!';
        }
    }

    const starsEl = document.getElementById('final-stars-val');
    if (starsEl) starsEl.innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('new-record-badge').style.display = isNewBest ? 'block' : 'none';
    document.getElementById('final-score-val').innerText = score;
    document.getElementById('final-acc-val').innerText = `${acc}%`;
    document.getElementById('final-disc-val').innerText = discoveries;

    const rev = document.getElementById('missed-review');
    rev.innerHTML = '';
    if (missedConcepts.size === 0) {
        rev.innerHTML = (completed && totalAttempts > 0)
            ? '<span class="missed-pill" style="border-color:#76ff03;background:rgba(118,255,3,0.18)">✨ Flawless Scientist!</span>'
            : '<span class="missed-pill">⏱️ Reach Base Lab before time runs out!</span>';
    } else {
        Array.from(missedConcepts).slice(0, 8).forEach(k => {
            const p = document.createElement('span');
            p.className = 'missed-pill';
            p.innerText = k;
            rev.appendChild(p);
        });
    }

    shell.end({ completed });
    shell.renderFarmRewardBar(sessionRes || {});
}

function returnToMenu() {
    closeJournal(false);
    gameActive = false;
    gamePaused = false;
    clearNextQuestionTimer();
    stopTimedRun();
    skillBreakdown = {};
    fastTrackG5Tier = false;
    window.ArcadeShell.updateFastTrackHud(false);
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updateSciBanner();
}

const shell = window.ArcadeShell.create({
    gameId: 'science_explorer',
    modalMode: 'active',
    sound: sounds,
    canPause: () => !journalOpen,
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
        if (journalOpen || qLocked) return;
        const btns = qChoices.querySelectorAll('.choice-btn');
        if (btns[idx]) btns[idx].click();
    },
    onEnterKey(e) {
        if (journalOpen) return;
        if (awaitingNext) {
            e.preventDefault();
            advanceFromExplanation();
        }
    }
});

window.ArcadeShell.mountGrade6Option(gradeSelect, { label: '🌌 Grade 6+' });

window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && journalOpen) {
        e.preventDefault();
        closeJournal(true);
        return;
    }
    if (!gameActive || gamePaused || journalOpen) return;
    if (awaitingNext && (e.key === ' ' || e.code === 'Space')) {
        e.preventDefault();
        advanceFromExplanation();
    }
});

qPrompt.addEventListener('click', () => {
    if (gameActive && currentQ) sounds.speak(currentQ.prompt, true);
});
document.getElementById('voice-toggle').addEventListener('click', () => sounds.toggleVoice());
document.getElementById('bgm-toggle').addEventListener('click', () => sounds.toggleBGM());
document.getElementById('sound-toggle').addEventListener('click', () => sounds.toggleSound());
const journalBtn = document.getElementById('journal-btn');
if (journalBtn) journalBtn.addEventListener('click', (e) => { openJournal(); e.currentTarget.blur(); });
const journalCloseBtn = document.getElementById('journal-close-btn');
if (journalCloseBtn) journalCloseBtn.addEventListener('click', () => closeJournal(true));

updateSciBanner();
})();
