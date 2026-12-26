(function () {
'use strict';
// Time, Money & Area Dash — Practical LAUSD Grade 3-5 Math (T4.3)
const LIFE_TRACKS = {
    main: {
        src: '../../assets/audio/bgm-life.mp3',
        volume: 0.28,
        bpm: 132,
        leadWave: 'triangle',
        lead: [
            'F5', null, 'A5', 'C6', 'A5', null, 'G5', 'F5',
            'G5', null, 'E5', 'C5', 'F5', null, 'A5', null,
            'D5', null, 'F5', 'A5', 'G5', null, 'E5', 'D5',
            'C5', 'D5', 'E5', 'G5', 'F5', null, null, null
        ],
        bass: [
            'F2', 'F3', 'C3', 'F3', 'F2', 'F3', 'C3', 'F3',
            'C3', 'G3', 'C3', 'G3', 'F2', 'F3', 'C3', null,
            'D2', 'D3', 'A2', 'D3', 'G2', 'G3', 'D3', 'G3',
            'C3', 'G3', 'C3', 'E3', 'F2', null, null, null
        ]
    }
};

class LifeSoundManager extends window.ArcadeAudio.BaseSoundManager {
    constructor() {
        super(LIFE_TRACKS, 'main');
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
        if (btn) {
            btn.innerText = this.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
            btn.classList.toggle('active', this.voiceEnabled);
            btn.blur();
        }
        if (!this.voiceEnabled) this.stopSpeech();
        this.saveAudioPrefs();
    }
}

const sounds = new LifeSoundManager();
sounds.armAutoStart(() => !gamePaused);

const TOTAL_ROUNDS = 10;
let gameActive = false;
let gamePaused = false;
let score = 0;
let roundIdx = 0;
let streak = 0;
let totalAttempts = 0;
let wrongAttempts = 0;
let currentChallenge = null;
let roundLocked = false;
let awaitingNext = false;
let missedItems = new Map();
let missedQueue = [];
let skillBreakdown = {};
const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
const LIFE_SKILL_IDS = ['math_time_money', 'math_area_perimeter'];

function getLifeSkillId(type) {
    return (type === 'area_build' || type === 'perim_calc' || type === 'area')
        ? 'math_area_perimeter'
        : 'math_time_money';
}

// Money & Grid state
let builtCents = 0;
let selectedCoins = [];
let selectedCells = new Set();

const modeSelect = document.getElementById('mode-select');
const gradeSelect = document.getElementById('grade-select');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const modeTag = document.getElementById('mode-tag');
const challengePrompt = document.getElementById('challenge-prompt');
const visualWorkspace = document.getElementById('visual-workspace');
const inputWorkspace = document.getElementById('input-workspace');
const feedbackBar = document.getElementById('feedback-bar');
const scoreValEl = document.getElementById('score-val');
const streakValEl = document.getElementById('streak-val');
const FX = window.ArcadeFX || null;
if (FX) {
    FX.bindToggle('graphics-toggle');
}

function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

function formatCents(c) {
    if (c >= 100) {
        return `$${(c / 100).toFixed(2)}`;
    }
    return `${c}¢`;
}

function renderClockSVG(hour, minute) {
    const minAngle = minute * 6 - 90;
    const hrAngle = ((hour % 12) + minute / 60) * 30 - 90;
    const mx = Math.cos(minAngle * Math.PI / 180) * 78;
    const my = Math.sin(minAngle * Math.PI / 180) * 78;
    const hx = Math.cos(hrAngle * Math.PI / 180) * 45;
    const hy = Math.sin(hrAngle * Math.PI / 180) * 45;

    let ticks = '';
    for (let m = 0; m < 60; m++) {
        const a = (m * 6 - 90) * Math.PI / 180;
        const isHour = m % 5 === 0;
        const rOuter = 90;
        const rInner = isHour ? 80 : 84;
        const x1 = Math.cos(a) * rInner;
        const y1 = Math.sin(a) * rInner;
        const x2 = Math.cos(a) * rOuter;
        const y2 = Math.sin(a) * rOuter;
        ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isHour ? '#1b5e20' : '#607d8b'}" stroke-width="${isHour ? '2.5' : '1.2'}" stroke-linecap="round"/>`;
    }

    let nums = '';
    for (let n = 1; n <= 12; n++) {
        const a = (n * 30 - 90) * Math.PI / 180;
        const nx = Math.cos(a) * 68;
        const ny = Math.sin(a) * 68 + 4.5;
        nums += `<text x="${nx.toFixed(1)}" y="${ny.toFixed(1)}" fill="#1b5e20" font-size="13" font-weight="bold" text-anchor="middle">${n}</text>`;
    }

    return `<svg class="clock-svg" viewBox="-100 -100 200 200">
        <circle cx="0" cy="0" r="94" fill="#ffffff" stroke="#00e676" stroke-width="6"/>
        ${ticks}
        ${nums}
        <line x1="0" y1="0" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#102a24" stroke-width="6" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#d32f2f" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="5" fill="#102a24"/>
    </svg>`;
}

const LIFE_TIER_STANDARDS = {
    3: { time: '3.MD.1', money: '3.MD.1', area_build: '3.MD.7', perim_calc: '3.MD.8' },
    4: { time: '4.MD.2', money: '4.MD.2', area_build: '4.MD.3', perim_calc: '4.MD.3' },
    5: { time: '5.NBT.7', money: '5.NBT.7', area_build: '5.MD.5', perim_calc: '5.MD.5' }
};

function getLifeStandard(type, grade) {
    const g = Number(grade) || 3;
    const map = LIFE_TIER_STANDARDS[g] || LIFE_TIER_STANDARDS[3];
    return map[type] || map.time;
}

let standardBreakdown = {};
let scheduleUpdates = [];

function generateChallenge() {
    const sel = modeSelect.value;
    let type = sel;
    if (sel === 'mixed') {
        if (window.ArcadeProfile && typeof window.ArcadeProfile.pickWeightedSkill === 'function') {
            const picked = window.ArcadeProfile.pickWeightedSkill(LIFE_SKILL_IDS);
            type = picked === 'math_area_perimeter' ? 'area' : (Math.random() < 0.5 ? 'time' : 'money');
        } else {
            const modes = ['time', 'money', 'area'];
            type = modes[Math.floor(Math.random() * modes.length)];
        }
    }

    const baseGrade = gradeSelect ? Number(gradeSelect.value) : 4;
    const skillId = getLifeSkillId(type);
    const ftActive = window.ArcadeShell.isSkillFastTracked(skillId, baseGrade);
    const boostG34 = (baseGrade === 3 || baseGrade === 4) && ftActive && Math.random() < 0.5;
    const g5Challenge = baseGrade === 5 && ftActive;
    const grade = boostG34 ? (baseGrade + 1) : baseGrade;
    const isFastTrack = boostG34 || g5Challenge;

    if (type === 'time') {
        const h = 1 + Math.floor(Math.random() * 12);
        const mins = grade === 3 ? [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] : Array.from({ length: 60 }, (_, i) => i);
        const m = mins[Math.floor(Math.random() * mins.length)];
        const fmt = (hr, mn) => `${hr}:${String(mn).padStart(2, '0')}`;
        const answer = fmt(h, m);

        const distractors = new Set([answer]);
        if (g5Challenge) {
            const deltas = [-2, -1, 1, 2, -1, 2];
            let dIdx = 0;
            while (distractors.size < 4 && dIdx < 20) {
                const delta = deltas[dIdx % deltas.length] * (dIdx >= 6 ? 2 : 1);
                dIdx++;
                let totalM = (h - 1) * 60 + m + delta;
                totalM = ((totalM % 720) + 720) % 720;
                const dh = Math.floor(totalM / 60) + 1;
                const dm = totalM % 60;
                distractors.add(fmt(dh, dm));
            }
        }
        while (distractors.size < 4) {
            const dh = 1 + Math.floor(Math.random() * 12);
            const dm = mins[Math.floor(Math.random() * mins.length)];
            distractors.add(fmt(dh, dm));
        }

        return {
            type: 'time',
            tag: 'ANALOG CLOCK',
            label: `Clock — ${answer}`,
            prompt: 'What time is shown on the clock?',
            hour: h,
            minute: m,
            answer,
            choices: shuffle(Array.from(distractors)),
            standard: getLifeStandard('time', baseGrade),
            source: 'arcade-original',
            isFastTrack
        };
    }

    if (type === 'money') {
        const target = grade === 5
            ? (20 + Math.floor(Math.random() * 30)) * 5 // $1.00 to $2.45
            : (3 + Math.floor(Math.random() * 18)) * 5; // 15¢ to 100¢
        const isChange = g5Challenge
            ? (Math.random() < 0.6)
            : (grade >= 4 && Math.random() < 0.4 && target < 95);
        if (isChange) {
            const paidCents = g5Challenge ? 500 : 100;
            const paidLabel = g5Challenge ? '$5.00' : '$1.00';
            const price = paidCents - target;
            const priceLabel = formatCents(price);
            return {
                type: 'money',
                tag: 'MAKE CHANGE',
                label: `Change ${paidLabel} - ${priceLabel} — ${formatCents(target)}`,
                prompt: `Item costs ${priceLabel}. Customer pays ${paidLabel}. Build the change!`,
                targetCents: target,
                isChange: true,
                price,
                standard: getLifeStandard('money', baseGrade),
                source: 'arcade-original',
                isFastTrack
            };
        }
        return {
            type: 'money',
            tag: 'COUNT COINS',
            label: `Coins — ${formatCents(target)}`,
            prompt: `Click coins to build exactly ${formatCents(target)}!`,
            targetCents: target,
            isChange: false,
            standard: getLifeStandard('money', baseGrade),
            source: 'arcade-original',
            isFastTrack
        };
    }

    // Area & Perimeter
    if (Math.random() < 0.55) {
        const areas = g5Challenge
            ? [12, 15, 16, 18, 20, 24, 25, 30, 36]
            : (grade === 3 ? [4, 6, 8, 9, 10] : [6, 8, 9, 12, 15, 16, 18, 20]);
        const targetArea = areas[Math.floor(Math.random() * areas.length)];
        return {
            type: 'area_build',
            tag: 'BUILD AREA',
            label: `Area — ${targetArea} sq units`,
            prompt: `Click connected tiles on the 6×6 grid to cover an Area of ${targetArea} square units!`,
            targetArea,
            standard: getLifeStandard('area_build', baseGrade),
            source: 'arcade-original',
            isFastTrack
        };
    }
    const w = g5Challenge ? (3 + Math.floor(Math.random() * 4)) : ((grade === 3 ? 2 : 3) + Math.floor(Math.random() * 3));
    const h = g5Challenge ? (3 + Math.floor(Math.random() * 4)) : ((grade === 3 ? 2 : 2) + Math.floor(Math.random() * 3));
    const perim = 2 * (w + h);
    const distractors = new Set([perim]);
    while (distractors.size < 4) {
        distractors.add(Math.max(4, perim + (Math.floor(Math.random() * 7) - 3) * 2));
    }
    return {
        type: 'perim_calc',
        tag: 'PERIMETER',
        label: `Perimeter ${w}×${h} — ${perim} units`,
        prompt: `Find the PERIMETER (total outside edge) of this ${w} × ${h} rectangle!`,
        w,
        h,
        answer: String(perim),
        choices: shuffle(Array.from(distractors).map(String)),
        standard: getLifeStandard('perim_calc', baseGrade),
        source: 'arcade-original',
        isFastTrack
    };
}

function updateHUD() {
    document.getElementById('score-val').innerText = score;
    document.getElementById('round-val').innerText = Math.min(roundIdx + 1, TOTAL_ROUNDS);
    const acc = totalAttempts === 0 ? 100 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    document.getElementById('acc-val').innerText = `${acc}%`;
    document.getElementById('streak-val').innerText = streak;
}

function parseCentsLabel(str) {
    const s = String(str || '').trim();
    const dollarMatch = s.match(/^\$(\d+)(?:\.(\d{1,2}))?$/);
    if (dollarMatch) {
        const d = parseInt(dollarMatch[1], 10);
        const c = dollarMatch[2] ? parseInt(dollarMatch[2].padEnd(2, '0'), 10) : 0;
        return d * 100 + c;
    }
    const centMatch = s.match(/^(\d+)\s*¢$/);
    if (centMatch) return parseInt(centMatch[1], 10);
    return null;
}

function buildTimeChoices(hour, minute) {
    const fmt = (hr, mn) => `${hr}:${String(mn).padStart(2, '0')}`;
    const answer = fmt(hour, minute);
    const step5 = minute % 5 === 0;
    const distractors = new Set([answer]);
    let guard = 0;
    while (distractors.size < 4 && guard < 40) {
        guard++;
        const dh = 1 + Math.floor(Math.random() * 12);
        const dm = step5 ? Math.floor(Math.random() * 12) * 5 : Math.floor(Math.random() * 60);
        distractors.add(fmt(dh, dm));
    }
    return shuffle(Array.from(distractors));
}

function buildPerimChoices(perim) {
    const distractors = new Set([perim]);
    let guard = 0;
    while (distractors.size < 4 && guard < 40) {
        guard++;
        distractors.add(Math.max(4, perim + (Math.floor(Math.random() * 7) - 3) * 2));
    }
    return shuffle(Array.from(distractors).map(String));
}

const CHALLENGE_CODECS = {
    time: {
        build(spec, extra) {
            const hour = Number(spec.hour);
            const minute = Number(spec.minute);
            if (!Number.isFinite(hour) || !Number.isFinite(minute) || hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
            const answer = `${hour}:${String(minute).padStart(2, '0')}`;
            return {
                type: 'time',
                tag: 'ANALOG CLOCK',
                label: `Clock ${answer} — ${answer}`,
                prompt: 'What time is shown on the clock?',
                hour,
                minute,
                answer,
                choices: buildTimeChoices(hour, minute),
                ...extra
            };
        },
        serialize(ch) {
            const ans = ch.answer || `${ch.hour}:${String(ch.minute).padStart(2, '0')}`;
            const key = `Clock ${ans}`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'time', hour: ch.hour, minute: ch.minute, answer: ans } };
        },
        legacyPrefix: () => 'Clock'
    },
    money: {
        build(spec, extra) {
            const targetCents = Number(spec.targetCents);
            if (!Number.isFinite(targetCents) || targetCents <= 0) return null;
            if (spec.isChange) {
                const price = Number.isFinite(Number(spec.price)) ? Number(spec.price) : (100 - targetCents);
                return {
                    type: 'money',
                    tag: 'MAKE CHANGE',
                    label: `Change $1 - ${price}¢ — ${formatCents(targetCents)}`,
                    prompt: `Item costs ${price}¢. Customer pays $1.00. Build the change!`,
                    targetCents,
                    isChange: true,
                    price,
                    ...extra
                };
            }
            return {
                type: 'money',
                tag: 'COUNT COINS',
                label: `Coins ${formatCents(targetCents)} — ${formatCents(targetCents)}`,
                prompt: `Click coins to build exactly ${formatCents(targetCents)}!`,
                targetCents,
                isChange: false,
                ...extra
            };
        },
        serialize(ch) {
            const formatted = formatCents(ch.targetCents);
            if (ch.isChange) {
                const price = Number.isFinite(Number(ch.price)) ? Number(ch.price) : (100 - ch.targetCents);
                const key = `Change $1 - ${price}¢`;
                return { item: `${key} — ${formatted}`, key, answer: formatted, meta: { type: 'money', targetCents: ch.targetCents, isChange: true, price } };
            }
            const key = `Coins ${formatted}`;
            return { item: `${key} — ${formatted}`, key, answer: formatted, meta: { type: 'money', targetCents: ch.targetCents, isChange: false } };
        },
        legacyPrefix: (ch) => (ch.isChange ? null : 'Coins')
    },
    area_build: {
        build(spec, extra) {
            const targetArea = Number(spec.targetArea);
            if (!Number.isFinite(targetArea) || targetArea < 1 || targetArea > 36) return null;
            return {
                type: 'area_build',
                tag: 'BUILD AREA',
                label: `Area ${targetArea} sq units — ${targetArea} sq units`,
                prompt: `Click connected tiles on the 6×6 grid to cover an Area of ${targetArea} square units!`,
                targetArea,
                ...extra
            };
        },
        serialize(ch) {
            const ans = `${ch.targetArea} sq units`;
            const key = `Area ${ans}`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'area_build', targetArea: ch.targetArea } };
        },
        legacyPrefix: () => 'Area'
    },
    perim_calc: {
        build(spec, extra) {
            const w = Number(spec.w);
            const h = Number(spec.h);
            if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) return null;
            const perim = 2 * (w + h);
            return {
                type: 'perim_calc',
                tag: 'PERIMETER',
                label: `Perimeter ${w}×${h} — ${perim} units`,
                prompt: `Find the PERIMETER (total outside edge) of this ${w} × ${h} rectangle!`,
                w,
                h,
                answer: String(perim),
                choices: buildPerimChoices(perim),
                ...extra
            };
        },
        serialize(ch) {
            const perim = 2 * (ch.w + ch.h);
            const key = `Perimeter ${ch.w}×${ch.h}`;
            const ans = `${perim} units`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'perim_calc', w: ch.w, h: ch.h, answer: String(perim) } };
        },
        legacyPrefix: () => null
    }
};

function buildChallengeFromSpec(spec, extra = {}) {
    const codec = spec && CHALLENGE_CODECS[spec.type];
    return codec ? codec.build(spec, extra) : null;
}

function serializeMissedChallenge(ch) {
    const codec = ch && CHALLENGE_CODECS[ch.type];
    return codec ? codec.serialize(ch) : null;
}

function parseMissedChallengeEntry(entry) {
    if (!entry) return null;
    if (entry.meta && entry.meta.type) {
        return buildChallengeFromSpec(entry.meta, {
            missedKey: entry.key || null,
            isMissedReplay: true
        });
    }
    const rawItem = typeof entry === 'string' ? entry : String(entry.item || '');
    const parts = rawItem.split(' — ');
    const keyPart = String((entry && entry.key) || parts[0] || '').trim();
    const ansPart = String((entry && entry.answer) || parts[1] || '').trim();

    if (/^clock\b/i.test(keyPart)) {
        const timeStr = keyPart.replace(/^clock\s*/i, '').trim() || ansPart;
        const tm = timeStr.match(/^(\d{1,2}):(\d{2})$/);
        if (!tm) return null;
        const hour = parseInt(tm[1], 10);
        const minute = parseInt(tm[2], 10);
        const ans = `${hour}:${String(minute).padStart(2, '0')}`;
        return buildChallengeFromSpec(
            { type: 'time', hour, minute },
            { missedKey: `Clock ${ans}`, legacyKey: keyPart.toLowerCase() === 'clock' ? 'Clock' : null, isMissedReplay: true }
        );
    }

    const changeMatch = keyPart.match(/^change\s+\$1\s*-\s*(\d+)\s*¢$/i);
    if (changeMatch) {
        const price = parseInt(changeMatch[1], 10);
        const targetCents = parseCentsLabel(ansPart) || (100 - price);
        return buildChallengeFromSpec(
            { type: 'money', targetCents, isChange: true, price },
            { missedKey: keyPart, isMissedReplay: true }
        );
    }

    if (/^coins\b/i.test(keyPart)) {
        const amtStr = keyPart.replace(/^coins\s*/i, '').trim() || ansPart;
        const cents = parseCentsLabel(amtStr);
        if (!cents) return null;
        return buildChallengeFromSpec(
            { type: 'money', targetCents: cents, isChange: false },
            { missedKey: `Coins ${formatCents(cents)}`, legacyKey: keyPart.toLowerCase() === 'coins' ? 'Coins' : null, isMissedReplay: true }
        );
    }

    if (/^area\b/i.test(keyPart)) {
        const areaStr = keyPart.replace(/^area\s*/i, '').trim() || ansPart;
        const am = areaStr.match(/^(\d+)/);
        if (!am) return null;
        const targetArea = parseInt(am[1], 10);
        return buildChallengeFromSpec(
            { type: 'area_build', targetArea },
            { missedKey: `Area ${targetArea} sq units`, legacyKey: keyPart.toLowerCase() === 'area' ? 'Area' : null, isMissedReplay: true }
        );
    }

    const perimMatch = keyPart.match(/^perimeter\s+(\d+)\s*[×x]\s*(\d+)$/i);
    if (perimMatch) {
        const w = parseInt(perimMatch[1], 10);
        const h = parseInt(perimMatch[2], 10);
        return buildChallengeFromSpec(
            { type: 'perim_calc', w, h },
            { missedKey: keyPart, isMissedReplay: true }
        );
    }
    return null;
}

function buildMissedQueue(entries) {
    if (!Array.isArray(entries)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of entries) {
        const parsed = parseMissedChallengeEntry(entry);
        if (!parsed) continue;
        const dedupeKey = String(parsed.missedKey || parsed.label).toLowerCase();
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        out.push(parsed);
        if (out.length >= TOTAL_ROUNDS) break;
    }
    return out;
}

function clearMissedMatch(ch) {
    if (!ch || !window.ArcadeProfile || !window.ArcadeProfile.clearMissedItem) return false;
    const ser = serializeMissedChallenge(ch);
    let cleared = false;
    if (ser && ser.key) {
        cleared = window.ArcadeProfile.clearMissedItem('life_math', ser.key) || cleared;
    }
    if (ch.missedKey && (!ser || ch.missedKey.toLowerCase() !== ser.key.toLowerCase())) {
        cleared = window.ArcadeProfile.clearMissedItem('life_math', ch.missedKey) || cleared;
    }
    const codec = CHALLENGE_CODECS[ch.type];
    const legacyPrefix = codec ? codec.legacyPrefix(ch) : null;
    if (legacyPrefix && ser) {
        const hasMatchingLegacy = ch.legacyKey === legacyPrefix || (
            window.ArcadeProfile.getMissedItems &&
            window.ArcadeProfile.getMissedItems('life_math').some(
                e => String(e.key || '').toLowerCase() === legacyPrefix.toLowerCase() && String(e.answer || '').trim() === ser.answer
            )
        );
        if (hasMatchingLegacy) {
            cleared = window.ArcadeProfile.clearMissedItem('life_math', legacyPrefix) || cleared;
        }
    }
    return cleared;
}

function updatePracticeBanner() {
    window.ArcadeShell.renderPracticeBanner({
        gameId: 'life_math',
        active: practiceMissedMode
    });
}

function updateLifeBanner() {
    const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { games: {} };
    const stats = profile.games.life_math || { bestScore: 0, bestAcc: 0 };
    document.getElementById('life-best-banner').innerText = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    updatePracticeBanner();
}

function renderMoneyWorkspace() {
    visualWorkspace.innerHTML = `<div class="money-readout">${formatCents(builtCents)}</div>`;
    const tray = document.createElement('div');
    tray.className = 'coin-tray';
    selectedCoins.forEach((c, idx) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'coin-chip';
        chip.style.cursor = 'pointer';
        chip.title = 'Click to remove this coin';
        chip.innerText = c >= 100 ? '$1 ✕' : `${c}¢ ✕`;
        chip.addEventListener('click', () => {
            if (!gameActive || gamePaused || roundLocked) return;
            selectedCoins.splice(idx, 1);
            builtCents = Math.max(0, builtCents - c);
            sounds.playClick();
            renderMoneyWorkspace();
        });
        tray.appendChild(chip);
    });
    visualWorkspace.appendChild(tray);
}

function isContiguous(cellSet) {
    if (cellSet.size <= 1) return cellSet.size === 1;
    const arr = Array.from(cellSet);
    const visited = new Set([arr[0]]);
    const queue = [arr[0]];
    while (queue.length > 0) {
        const cur = queue.shift();
        const r = Math.floor(cur / 6);
        const c = cur % 6;
        const neighbors = [];
        if (r > 0) neighbors.push((r - 1) * 6 + c);
        if (r < 5) neighbors.push((r + 1) * 6 + c);
        if (c > 0) neighbors.push(r * 6 + (c - 1));
        if (c < 5) neighbors.push(r * 6 + (c + 1));
        for (const n of neighbors) {
            if (cellSet.has(n) && !visited.has(n)) {
                visited.add(n);
                queue.push(n);
            }
        }
    }
    return visited.size === cellSet.size;
}

function renderAreaGrid(interactive, highlightW = 0, highlightH = 0) {
    const grid = document.createElement('div');
    grid.className = 'unit-grid';
    for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
            const idx = r * 6 + c;
            const cell = document.createElement('div');
            const isHighlighted = interactive ? selectedCells.has(idx) : (r < highlightH && c < highlightW);
            cell.className = `unit-cell${isHighlighted ? ' active' : ''}${interactive ? '' : ' locked'}`;
            if (interactive) {
                cell.addEventListener('click', () => {
                    if (!gameActive || gamePaused || roundLocked) return;
                    if (selectedCells.has(idx)) selectedCells.delete(idx);
                    else selectedCells.add(idx);
                    sounds.playClick();
                    renderAreaWorkspace();
                    if (FX) FX.react(visualWorkspace, 'squish');
                });
            }
            grid.appendChild(cell);
        }
    }
    return grid;
}

function renderAreaWorkspace() {
    visualWorkspace.innerHTML = '';
    visualWorkspace.appendChild(renderAreaGrid(true));
    const readout = document.createElement('div');
    readout.style.fontWeight = '900';
    readout.style.color = '#00e676';
    readout.innerText = `Selected Area: ${selectedCells.size} sq units`;
    visualWorkspace.appendChild(readout);
}

function loadNextChallenge() {
    if (!gameActive || gamePaused) return;
    if (roundIdx >= TOTAL_ROUNDS) {
        finishDash();
        return;
    }

    currentChallenge = missedQueue.length > 0 ? missedQueue.shift() : generateChallenge();
    roundLocked = false;
    awaitingNext = false;
    modeTag.innerText = currentChallenge.isMissedReplay ? `🎯 SMART REVIEW · ${currentChallenge.tag}` : currentChallenge.tag;
    challengePrompt.innerText = currentChallenge.prompt;
    window.ArcadeShell.updateFastTrackHud(Boolean(currentChallenge && currentChallenge.isFastTrack));
    feedbackBar.innerHTML = '';
    visualWorkspace.innerHTML = '';
    inputWorkspace.innerHTML = '';
    updateHUD();
    sounds.speak(currentChallenge.prompt);

    if (currentChallenge.type === 'time' || currentChallenge.type === 'perim_calc') {
        if (currentChallenge.type === 'time') {
            visualWorkspace.innerHTML = renderClockSVG(currentChallenge.hour, currentChallenge.minute);
        } else {
            const perimWrap = document.createElement('div');
            perimWrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:6px;';
            const topLbl = document.createElement('div');
            topLbl.style.cssText = 'font-weight:800;color:#ffe082;font-size:0.9rem;';
            topLbl.innerText = `↔ Width: ${currentChallenge.w} units`;
            const midRow = document.createElement('div');
            midRow.style.cssText = 'display:flex;align-items:center;gap:10px;';
            const sideLbl = document.createElement('div');
            sideLbl.style.cssText = 'font-weight:800;color:#ffe082;font-size:0.9rem;';
            sideLbl.innerText = `↕ Height:\n${currentChallenge.h} units`;
            midRow.appendChild(sideLbl);
            midRow.appendChild(renderAreaGrid(false, currentChallenge.w, currentChallenge.h));
            perimWrap.appendChild(topLbl);
            perimWrap.appendChild(midRow);
            visualWorkspace.appendChild(perimWrap);
        }

        const row = document.createElement('div');
        row.className = 'choices-row';
        currentChallenge.choices.forEach((choice, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.dataset.choice = choice;
            btn.innerText = currentChallenge.type === 'perim_calc' ? `${idx + 1}. ${choice} units` : `${idx + 1}. ${choice}`;
            btn.addEventListener('click', () => {
                if (!gameActive || gamePaused || roundLocked) return;
                roundLocked = true;
                const ok = choice === currentChallenge.answer;
                btn.classList.add(ok ? 'correct' : 'wrong');
                if (!ok) {
                    row.querySelectorAll('.choice-btn').forEach(b => {
                        if (b.dataset.choice === currentChallenge.answer) b.classList.add('correct');
                    });
                }
                finishRound(ok, `Answer: ${currentChallenge.answer}`);
            });
            row.appendChild(btn);
        });
        inputWorkspace.appendChild(row);
    } else if (currentChallenge.type === 'money') {
        builtCents = 0;
        selectedCoins = [];
        renderMoneyWorkspace();

        const coinsRow = document.createElement('div');
        coinsRow.className = 'coins-row';
        [
            { val: 100, label: '💵 $1' },
            { val: 25, label: '🪙 25¢' },
            { val: 10, label: '🪙 10¢' },
            { val: 5, label: '🪙 5¢' },
            { val: 1, label: '🪙 1¢' }
        ].forEach(c => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'coin-btn';
            b.innerText = c.label;
            b.addEventListener('click', () => {
                if (!gameActive || gamePaused || roundLocked) return;
                builtCents += c.val;
                selectedCoins.push(c.val);
                if (sounds.playAction) sounds.playAction('coin');
                else sounds.playClick();
                renderMoneyWorkspace();
                if (FX) FX.react(visualWorkspace, 'squish');
            });
            coinsRow.appendChild(b);
        });

        const actRow = document.createElement('div');
        actRow.className = 'action-row';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'dash-btn secondary';
        clearBtn.innerText = 'CLEAR';
        clearBtn.addEventListener('click', () => {
            if (!gameActive || gamePaused || roundLocked) return;
            builtCents = 0;
            selectedCoins = [];
            renderMoneyWorkspace();
        });
        const subBtn = document.createElement('button');
        subBtn.type = 'button';
        subBtn.className = 'dash-btn';
        subBtn.innerText = 'SUBMIT COINS';
        subBtn.addEventListener('click', () => {
            if (!gameActive || gamePaused || roundLocked) return;
            roundLocked = true;
            finishRound(builtCents === currentChallenge.targetCents, `Needed ${formatCents(currentChallenge.targetCents)}.`);
        });
        actRow.appendChild(clearBtn);
        actRow.appendChild(subBtn);
        inputWorkspace.appendChild(coinsRow);
        inputWorkspace.appendChild(actRow);
    } else {
        selectedCells = new Set();
        renderAreaWorkspace();
        const actRow = document.createElement('div');
        actRow.className = 'action-row';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'dash-btn secondary';
        clearBtn.innerText = 'CLEAR';
        clearBtn.addEventListener('click', () => {
            if (!gameActive || gamePaused || roundLocked) return;
            selectedCells = new Set();
            renderAreaWorkspace();
        });
        const subBtn = document.createElement('button');
        subBtn.type = 'button';
        subBtn.className = 'dash-btn';
        subBtn.innerText = 'CHECK AREA';
        subBtn.addEventListener('click', () => {
            if (!gameActive || gamePaused || roundLocked) return;
            if (selectedCells.size === currentChallenge.targetArea && !isContiguous(selectedCells)) {
                sounds.playError();
                feedbackBar.innerText = '⚠️ Connect all tiles edge-to-edge into one shape!';
                return;
            }
            roundLocked = true;
            finishRound(selectedCells.size === currentChallenge.targetArea, `Needed ${currentChallenge.targetArea} square units.`);
        });
        actRow.appendChild(clearBtn);
        actRow.appendChild(subBtn);
        inputWorkspace.appendChild(actRow);
    }
}

function advanceFromFeedback() {
    if (!gameActive || gamePaused || !awaitingNext) return;
    awaitingNext = false;
    clearNextChallengeTimer();
    loadNextChallenge();
}

function finishRound(isCorrect, hint) {
    totalAttempts++;
    if (currentChallenge) {
        const activeGrade = gradeSelect ? Number(gradeSelect.value) : 3;
        const sid = getLifeSkillId(currentChallenge.type);
        const std = currentChallenge.standard || getLifeStandard(currentChallenge.type, activeGrade);
        if (std) {
            if (!standardBreakdown[std]) standardBreakdown[std] = { correct: 0, total: 0 };
            standardBreakdown[std].total += 1;
            if (isCorrect) standardBreakdown[std].correct += 1;
            scheduleUpdates.push({
                key: `life_math:g${activeGrade}:${std}`,
                gameId: 'life_math',
                grade: activeGrade,
                standard: std,
                skillId: sid,
                correct: Boolean(isCorrect)
            });
        }
        if (!practiceMissedMode) {
            if (!skillBreakdown[sid]) skillBreakdown[sid] = { correct: 0, total: 0 };
            skillBreakdown[sid].total += 1;
            if (isCorrect) skillBreakdown[sid].correct += 1;
        }
    }
    let delayMs = 1150;
    if (isCorrect) {
        awaitingNext = false;
        clearMissedMatch(currentChallenge);
        sounds.playSuccess();
        streak++;
        const earned = 100 + streak * 15;
        score += earned;
        feedbackBar.innerText = '✅ Spot on!';
        if (FX) {
            FX.react(visualWorkspace, 'pop');
            FX.burstAtElement(visualWorkspace, 'sparkle');
            FX.floatAtElement(visualWorkspace, `+${earned}`);
            FX.flyToTarget(visualWorkspace, scoreValEl, { icon: '⭐', count: 2 });
            if (streak >= 3) {
                FX.burstAtElement(streakValEl, 'star');
                FX.floatAtElement(streakValEl, `🔥 ${streak}x!`);
            }
        }
    } else {
        sounds.playError();
        if (FX) FX.react(visualWorkspace, 'shake');
        wrongAttempts++;
        streak = 0;
        const ser = serializeMissedChallenge(currentChallenge);
        if (ser) missedItems.set(ser.key, ser);
        awaitingNext = true;
        delayMs = 5000;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        feedbackBar.innerHTML = '';
        const msg = document.createElement('span');
        msg.textContent = `❌ ${hint}`;
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'next-explain-btn';
        nextBtn.textContent = 'Next → [Space]';
        nextBtn.style.cssText = 'margin-left:12px;padding:6px 14px;border-radius:999px;border:2px solid #00e676;background:rgba(0,230,118,0.18);color:#fff;font-weight:800;font-size:0.85rem;cursor:pointer;';
        nextBtn.addEventListener('click', advanceFromFeedback);
        feedbackBar.appendChild(msg);
        feedbackBar.appendChild(nextBtn);
    }
    updateHUD();
    roundIdx++;
    scheduleNextChallenge(delayMs);
}

let nextChallengeTimer = null;
let pendingNextChallenge = false;
let pendingNextChallengeRemainingMs = 0;
let pendingNextChallengeStartedAt = 0;

function clearNextChallengeTimer() {
    if (nextChallengeTimer) {
        clearTimeout(nextChallengeTimer);
        nextChallengeTimer = null;
    }
    awaitingNext = false;
    pendingNextChallenge = false;
    pendingNextChallengeRemainingMs = 0;
    pendingNextChallengeStartedAt = 0;
}

function scheduleNextChallenge(delayMs) {
    if (nextChallengeTimer) {
        clearTimeout(nextChallengeTimer);
        nextChallengeTimer = null;
    }
    pendingNextChallenge = true;
    pendingNextChallengeRemainingMs = delayMs;
    pendingNextChallengeStartedAt = Date.now();
    nextChallengeTimer = setTimeout(() => {
        nextChallengeTimer = null;
        if (!gameActive || gamePaused) return;
        awaitingNext = false;
        pendingNextChallenge = false;
        pendingNextChallengeRemainingMs = 0;
        loadNextChallenge();
    }, delayMs);
}

function startGame() {
    clearNextChallengeTimer();
    standardBreakdown = {};
    scheduleUpdates = [];
    sounds.init();
    if (sounds.playGameStart) sounds.playGameStart('chime');
    if (window.ArcadeProfile && visualWorkspace) {
        const eq = window.ArcadeProfile.loadProfile().equipped.life;
        visualWorkspace.style.border = eq === 'life_gold'
            ? '2px solid #ffeb3b'
            : eq === 'life_cyber'
                ? '2px solid #00f0ff'
                : '';
        visualWorkspace.style.borderRadius = eq ? '14px' : '';
        visualWorkspace.style.boxShadow = eq === 'life_gold'
            ? '0 0 18px rgba(255, 235, 59, 0.35)'
            : eq === 'life_cyber'
                ? '0 0 18px rgba(0, 240, 255, 0.35)'
                : '';
        const lifeBadgeMap = {
            life_gold: {
                label: 'Golden Clock',
                border: 'rgba(255,235,59,0.55)',
                color: '#fde68a',
                svg: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">'
                    + '<circle cx="12" cy="12" r="9.5" fill="#fbbf24" stroke="#92400e" stroke-width="1.8"/>'
                    + '<circle cx="12" cy="12" r="6.8" fill="#fef08a"/>'
                    + '<path d="M12 7.5v4.8l3 1.8" stroke="#92400e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'
                    + '</svg>'
            },
            life_cyber: {
                label: 'Neon Clock',
                border: 'rgba(0,240,255,0.65)',
                color: '#7dd3fc',
                svg: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">'
                    + '<polygon points="12,2.5 21,9.5 12,21.5 3,9.5" fill="#00f0ff" stroke="#0284c7" stroke-width="1.6" stroke-linejoin="round"/>'
                    + '<polygon points="12,2.5 16,9.5 12,21.5 8,9.5" fill="#bae6fd" opacity="0.75"/>'
                    + '<line x1="3" y1="9.5" x2="21" y2="9.5" stroke="#0284c7" stroke-width="1.3"/>'
                    + '</svg>'
            }
        };
        const badgeCfg = lifeBadgeMap[eq];
        let badge = document.getElementById('life-cosmetic-badge');
        if (badgeCfg) {
            if (!badge && modeTag && modeTag.parentElement) {
                badge = document.createElement('span');
                badge.id = 'life-cosmetic-badge';
                badge.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-size:0.78rem;font-weight:800;padding:3px 10px;border-radius:999px;margin-left:8px;background:rgba(15,23,42,0.85);border:1px solid rgba(255,235,59,0.55);color:#fde68a;';
                modeTag.insertAdjacentElement('afterend', badge);
            }
            if (badge) {
                badge.innerHTML = `${badgeCfg.svg}<span>${badgeCfg.label}</span>`;
                badge.style.borderColor = badgeCfg.border;
                badge.style.color = badgeCfg.color;
            }
        } else if (badge) {
            badge.remove();
        }
    }
    score = 0;
    roundIdx = 0;
    streak = 0;
    totalAttempts = 0;
    wrongAttempts = 0;
    missedItems = new Map();
    skillBreakdown = {};
    window.ArcadeShell.updateFastTrackHud(false);
    missedQueue = (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems)
        ? buildMissedQueue(window.ArcadeProfile.getMissedItems('life_math'))
        : [];
    gameActive = true;
    gamePaused = false;

    loadNextChallenge();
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
    timeLeft = 120;
    if (val) val.innerText = timeLeft;
    timedTimerId = setInterval(() => {
        if (!gameActive || gamePaused) return;
        timeLeft--;
        if (val) val.innerText = timeLeft;
        if (timeLeft <= 0) {
            stopTimedRun();
            finishDash(false);
        }
    }, 1000);
}

function finishDash(completed = true) {
    gameActive = false;
    gamePaused = false;
    clearNextChallengeTimer();
    stopTimedRun();
    sounds.stopSpeech();
    sounds.bgmController.stop();
    if (completed) {
        sounds.playVictory();
        if (FX) FX.burstAtElement(visualWorkspace, 'confetti');
    } else {
        sounds.playDefeat();
    }

    if (completed && timedMode && timeLeft > 0) score += timeLeft * 2;
    const acc = totalAttempts === 0 ? 0 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    let stars = window.ArcadeProfile ? window.ArcadeProfile.computeMasteryStars(acc, completed, totalAttempts) : (completed && totalAttempts > 0 ? 3 : 0);
    let isNewBest = false;
    let sessionRes = null;
    if (window.ArcadeProfile) {
        const prev = window.ArcadeProfile.loadProfile().games.life_math;
        isNewBest = completed && totalAttempts > 0 && score > (prev ? prev.bestScore : 0) && score > 0;
        const hasBreakdown = !practiceMissedMode && Object.keys(skillBreakdown).length > 0;
        const hasStdBreakdown = Object.keys(standardBreakdown).length > 0;
        const res = window.ArcadeProfile.recordSession({
            gameId: 'life_math',
            grade: gradeSelect ? gradeSelect.value : '3',
            accuracy: acc,
            score,
            wpm: 0,
            missedItems: Array.from(missedItems.values()),
            badgeId: completed ? 'time_master' : null,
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
    window.ArcadeShell.updateFastTrackHud(false);

    if (endTitle && endSubtitle) {
        if (completed) {
            endTitle.innerText = '🏆 DASH COMPLETE!';
            endTitle.style.color = '';
            endSubtitle.innerText = 'Awesome real-world math skills!';
        } else {
            endTitle.innerText = "⏱️ TIME'S UP!";
            endTitle.style.color = '#ff7043';
            endSubtitle.innerText = 'The 120s timer ran out before finishing all 10 rounds. Try again!';
        }
    }

    const starsEl = document.getElementById('final-stars-val');
    if (starsEl) starsEl.innerText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('new-record-badge').style.display = isNewBest ? 'block' : 'none';
    document.getElementById('final-score-val').innerText = score;
    document.getElementById('final-acc-val').innerText = `${acc}%`;

    const rev = document.getElementById('missed-review');
    rev.innerHTML = '';
    if (missedItems.size === 0) {
        rev.innerHTML = (completed && totalAttempts > 0)
            ? '<span class="missed-pill" style="border-color:#00e676;background:rgba(0,230,118,0.18)">✨ Flawless!</span>'
            : '<span class="missed-pill">⏱️ Finish all 10 rounds before time runs out!</span>';
    } else {
        Array.from(missedItems.values()).slice(0, 8).forEach(entry => {
            const p = document.createElement('span');
            p.className = 'missed-pill';
            p.innerText = typeof entry === 'string' ? entry : entry.item;
            rev.appendChild(p);
        });
    }
    shell.end({ completed });
    shell.renderFarmRewardBar(sessionRes || {});
}

function handlePause() {
    gamePaused = true;
    if (nextChallengeTimer) {
        clearTimeout(nextChallengeTimer);
        nextChallengeTimer = null;
        pendingNextChallengeRemainingMs = Math.max(150, pendingNextChallengeRemainingMs - (Date.now() - pendingNextChallengeStartedAt));
    }
    sounds.bgmController.stop();
}

function handleResume() {
    gamePaused = false;
    if (sounds.bgmEnabled) sounds.bgmController.start();
    if (pendingNextChallenge) {
        scheduleNextChallenge(pendingNextChallengeRemainingMs || 150);
    }
}

function returnToMenu() {
    gameActive = false;
    gamePaused = false;
    clearNextChallengeTimer();
    stopTimedRun();
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    window.ArcadeShell.updateFastTrackHud(false);
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updateLifeBanner();
}

const shell = window.ArcadeShell.create({
    gameId: 'life_math',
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
        if (roundLocked) return;
        const btns = inputWorkspace.querySelectorAll('.choice-btn');
        if (btns[idx]) btns[idx].click();
    },
    onEnterKey(e) {
        if (awaitingNext) {
            e.preventDefault();
            advanceFromFeedback();
            return;
        }
        if (!roundLocked && currentChallenge && (currentChallenge.type === 'money' || currentChallenge.type === 'area_build')) {
            e.preventDefault();
            const submitBtn = inputWorkspace.querySelector('.dash-btn:not(.secondary)');
            if (submitBtn) submitBtn.click();
        }
    }
});

window.addEventListener('keydown', e => {
    if (!gameActive || gamePaused) return;
    if (awaitingNext && (e.key === ' ' || e.code === 'Space')) {
        e.preventDefault();
        advanceFromFeedback();
    }
});

document.getElementById('voice-toggle').addEventListener('click', () => sounds.toggleVoice());
document.getElementById('bgm-toggle').addEventListener('click', () => sounds.toggleBGM());
document.getElementById('sound-toggle').addEventListener('click', () => sounds.toggleSound());

challengePrompt.addEventListener('click', () => {
    if (gameActive && currentChallenge) sounds.speak(currentChallenge.prompt, true);
});
updateLifeBanner();

window.ArcadeSmartReview = window.ArcadeSmartReview || {};
window.ArcadeSmartReview.life_math = {
    serializeMissedItem: serializeMissedChallenge,
    parseMissedEntry: parseMissedChallengeEntry,
    buildMissedQueue,
    clearMissedMatch
};
})();
