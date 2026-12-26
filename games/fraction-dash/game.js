(function () {
'use strict';
// Fraction Pizza Dash — Challenge Modes: Build, Equivalent, Compare (T3.8)
const PIZZA_TRACKS = {
    main: {
        src: '../../assets/audio/bgm-fraction.mp3',
        volume: 0.28,
        bpm: 136,
        leadWave: 'triangle',
        lead: [
            'G4', 'A4', 'B4', null, 'D5', null, 'B4', 'G4',
            'C5', null, 'E5', 'D5', 'B4', null, 'G4', null,
            'A4', 'B4', 'C5', null, 'D5', null, 'E5', 'D5',
            'B4', 'A4', 'G4', null, 'D5', null, null, null
        ],
        bass: [
            'G2', 'D3', 'G2', 'D3', 'G2', 'D3', 'G2', 'D3',
            'C3', 'G3', 'C3', 'G3', 'G2', 'D3', 'G2', null,
            'D3', 'A3', 'D3', 'A3', 'D3', 'A3', 'D3', 'A3',
            'G2', 'D3', 'G2', null, 'D3', null, null, null
        ]
    }
};

class PizzaSoundManager extends window.ArcadeAudio.BaseSoundManager {
    constructor() {
        super(PIZZA_TRACKS, 'main');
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

const sounds = new PizzaSoundManager();
sounds.armAutoStart(() => !gamePaused);

const CUSTOMER_SPRITES = [
    { src: '../../assets/pizza-customer.png', alt: 'Space Kid' },
    { src: '../../assets/dino-rex.png', alt: 'Rex the Dinosaur' },
    { src: '../../assets/farm/npc-mei-happy.png', alt: 'Farmer Mei' },
    { src: '../../assets/farm/npc-leo-happy.png', alt: 'Farmer Leo' },
    { src: '../../assets/spark-dash/bolt-hero.png', alt: 'Bolt the Spark Hero' },
    { src: '../../assets/detective-hero.png', alt: 'Story Detective' }
];
const TOTAL_ORDERS = 10;

// Fraction config loaded from db/fraction-bank.js
const FRACTION_BANK = window.ArcadeDB.fractionBank || {};
const GRADE_CONFIG = FRACTION_BANK.gradeConfig || {
    3: { denoms: [2, 3, 4, 6, 8], allowImproper: false, allowReduce: false },
    4: { denoms: [2, 3, 4, 5, 6, 8, 10, 12], allowImproper: false, allowReduce: false },
    5: { denoms: [2, 3, 4, 5, 6, 8, 10, 12], allowImproper: true, allowReduce: true }
};

function gcd(a, b) {
    let x = Math.abs(a), y = Math.abs(b);
    while (y) { const t = y; y = x % y; x = t; }
    return x || 1;
}

function formatFractionLabel(num, denom, preferMixed = false) {
    if (preferMixed && num > denom && num % denom !== 0) {
        const whole = Math.floor(num / denom);
        const rem = num % denom;
        return `${whole} ${rem}/${denom}`;
    }
    return `${num}/${denom}`;
}

function syncDenomButtonsForGrade(grade, order = null) {
    const needsGrade4Plus = grade >= 4 || Boolean(
        order && order.type !== 'compare' && [order.denom, order.targetDenom].some(d => d === 5 || d === 10 || d === 12)
    );
    document.querySelectorAll('.denom-btn[data-grade4plus="1"]').forEach(btn => {
        btn.style.display = needsGrade4Plus ? '' : 'none';
    });
}

let endlessRushMode = false;
let rushRemainingSec = 90;
let rushInterval = null;
const endlessToggle = document.getElementById('endless-mode-toggle');
const rushHud = document.getElementById('rush-hud');
const rushVal = document.getElementById('rush-val');
const orderTotalSuffix = document.getElementById('order-total-suffix');

let gameActive = false;
let gamePaused = false;
let score = 0;
let orderIndex = 0;
let streak = 0;
let totalAttempts = 0;
let wrongAttempts = 0;
let totalSlices = 4;
let selectedSlices = new Set();
let currentOrder = null;
let orderLocked = false;
let awaitingNext = false;
let missedOrders = new Map();
let missedQueue = [];
let usedOrderLabels = new Set();
let skillBreakdown = {};
let fastTrackG5Tier = false;
const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());
const gradeSelect = document.getElementById('grade-select');
const ORDER_TIME_MS = 18000;
const ORDER_TIME_MS_FT5 = 12000;
let activeOrderTimeMs = ORDER_TIME_MS;
let orderRemainingMs = ORDER_TIME_MS;

let timerInterval = null;

const timerBar = document.getElementById('timer-bar');

const pizzaSvg = document.getElementById('pizza-svg');
const pizzaReadout = document.getElementById('pizza-readout');
const modeSelect = document.getElementById('mode-select');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const endScreen = document.getElementById('end-screen');
const builderControls = document.getElementById('builder-controls');
const compareControls = document.getElementById('compare-controls');
const feedbackBar = document.getElementById('feedback-bar');
const orderTag = document.getElementById('order-mode-tag');
const orderPrompt = document.getElementById('order-prompt');
const customerAvatar = document.getElementById('customer-avatar');

function renderPizzaSVG(denom, selectedSet, interactive = true) {
    pizzaSvg.innerHTML = '';
    const ns = 'http://www.w3.org/2000/svg';

    const crust = document.createElementNS(ns, 'circle');
    crust.setAttribute('cx', '0');
    crust.setAttribute('cy', '0');
    crust.setAttribute('r', '108');
    crust.setAttribute('fill', '#e65100');
    crust.setAttribute('stroke', '#ff9800');
    crust.setAttribute('stroke-width', '4');
    pizzaSvg.appendChild(crust);

    const r = 96;
    if (denom <= 1) {
        const whole = document.createElementNS(ns, 'circle');
        whole.setAttribute('cx', '0');
        whole.setAttribute('cy', '0');
        whole.setAttribute('r', String(r));
        whole.setAttribute('fill', '#4a2030');
        whole.setAttribute('stroke', '#2b121d');
        whole.setAttribute('stroke-width', '3');
        if (interactive) {
            whole.setAttribute('class', 'pizza-slice');
            whole.addEventListener('click', () => {
                if (!gameActive || gamePaused || orderLocked) return;
                feedbackBar.innerText = '🔪 Pick how many SLICES to cut first!';
                sounds.playClick();
            });
        }
        pizzaSvg.appendChild(whole);
        pizzaReadout.innerText = 'Uncut Pizza — Pick Slices!';
        return;
    }

    for (let i = 0; i < denom; i++) {
        const a1 = (i / denom) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / denom) * Math.PI * 2 - Math.PI / 2;
        const x1 = Math.cos(a1) * r;
        const y1 = Math.sin(a1) * r;
        const x2 = Math.cos(a2) * r;
        const y2 = Math.sin(a2) * r;
        const largeArc = (a2 - a1) > Math.PI ? 1 : 0;

        const path = document.createElementNS(ns, 'path');
        path.setAttribute('d', `M 0 0 L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`);
        const isSelected = selectedSet.has(i);
        path.setAttribute('fill', isSelected ? '#ffeb3b' : '#4a2030');
        path.setAttribute('stroke', '#2b121d');
        path.setAttribute('stroke-width', '3');
        if (interactive) {
            path.setAttribute('class', 'pizza-slice');
            path.addEventListener('click', () => {
                if (!gameActive || gamePaused || orderLocked) return;
                if (selectedSet.has(i)) selectedSet.delete(i);
                else selectedSet.add(i);
                if (sounds.playAction) sounds.playAction('slice');
                else sounds.playClick();
                if (window.ArcadeFX) window.ArcadeFX.react(pizzaSvg, 'squish');
                renderPizzaSVG(denom, selectedSet, true);
            });
        }
        pizzaSvg.appendChild(path);

        if (isSelected) {
            const midA = (a1 + a2) / 2;
            const tx = (Math.cos(midA) * 56).toFixed(1);
            const ty = (Math.sin(midA) * 56).toFixed(1);
            const topping = window.ArcadeProfile ? window.ArcadeProfile.loadProfile().equipped.pizza : null;
            if (topping === 'pizza_mushroom') {
                const scale = denom >= 8 ? 0.72 : 1;
                const g = document.createElementNS(ns, 'g');
                g.setAttribute('transform', `translate(${tx}, ${ty}) scale(${scale})`);
                g.setAttribute('pointer-events', 'none');
                const stem = document.createElementNS(ns, 'rect');
                stem.setAttribute('x', '-3.5');
                stem.setAttribute('y', '0');
                stem.setAttribute('width', '7');
                stem.setAttribute('height', '7.5');
                stem.setAttribute('rx', '2.5');
                stem.setAttribute('fill', '#f5e6c8');
                stem.setAttribute('stroke', '#6d4c41');
                stem.setAttribute('stroke-width', '1.1');
                const cap = document.createElementNS(ns, 'path');
                cap.setAttribute('d', 'M -9.5 1.5 C -9.5 -8.5 9.5 -8.5 9.5 1.5 Z');
                cap.setAttribute('fill', '#d84315');
                cap.setAttribute('stroke', '#6d4c41');
                cap.setAttribute('stroke-width', '1.1');
                g.appendChild(stem);
                g.appendChild(cap);
                [
                    { cx: '-4.2', cy: '-2.6', r: '1.5' },
                    { cx: '3.8', cy: '-3.2', r: '1.4' },
                    { cx: '0', cy: '-5.2', r: '1.2' }
                ].forEach(dot => {
                    const spot = document.createElementNS(ns, 'circle');
                    spot.setAttribute('cx', dot.cx);
                    spot.setAttribute('cy', dot.cy);
                    spot.setAttribute('r', dot.r);
                    spot.setAttribute('fill', '#fff8e1');
                    g.appendChild(spot);
                });
                pizzaSvg.appendChild(g);
            } else if (topping === 'pizza_star') {
                const outerR = denom >= 8 ? 7.8 : 10.8;
                const innerR = outerR * 0.45;
                const pts = [];
                const cx = Number(tx);
                const cy = Number(ty);
                for (let k = 0; k < 10; k++) {
                    const ang = (k * Math.PI) / 5 - Math.PI / 2;
                    const rad = k % 2 === 0 ? outerR : innerR;
                    pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
                }
                const star = document.createElementNS(ns, 'polygon');
                star.setAttribute('points', pts.join(' '));
                star.setAttribute('fill', '#ff9800');
                star.setAttribute('stroke', '#bf360c');
                star.setAttribute('stroke-width', '1.2');
                star.setAttribute('stroke-linejoin', 'round');
                star.setAttribute('pointer-events', 'none');
                pizzaSvg.appendChild(star);
            } else {
                const pep = document.createElementNS(ns, 'circle');
                pep.setAttribute('cx', tx);
                pep.setAttribute('cy', ty);
                pep.setAttribute('r', denom >= 8 ? '7' : '10');
                pep.setAttribute('fill', '#d32f2f');
                pep.setAttribute('pointer-events', 'none');
                pizzaSvg.appendChild(pep);
            }
        }
    }

    pizzaReadout.innerText = `${selectedSet.size} / ${denom}`;
}

function setActiveDenominator(d) {
    totalSlices = d;
    selectedSlices = new Set();
    document.querySelectorAll('.denom-btn').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.d) === d);
    });
    renderPizzaSVG(totalSlices, selectedSlices, true);
}

function updateHUD() {
    document.getElementById('score-val').innerText = score;
    document.getElementById('order-val').innerText = endlessRushMode ? (orderIndex + 1) : Math.min(orderIndex + 1, TOTAL_ORDERS);
    if (orderTotalSuffix) orderTotalSuffix.style.display = endlessRushMode ? 'none' : '';
    const acc = totalAttempts === 0 ? 100 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    document.getElementById('acc-val').innerText = `${acc}%`;
    document.getElementById('streak-val').innerText = streak;
}

const FRACTION_TIER_STANDARDS = {
    3: { build: '3.NF.1', equiv: '3.NF.3', compare: '3.NF.3' },
    4: { build: '4.NF.1', equiv: '4.NF.1', compare: '4.NF.2' },
    5: { build: '5.NF.1', equiv: '5.NF.1', compare: '5.NF.2' }
};

function getFractionStandard(type, grade) {
    const g = Number(grade) || 3;
    const map = FRACTION_TIER_STANDARDS[g] || FRACTION_TIER_STANDARDS[3];
    return map[type] || map.build;
}

let standardBreakdown = {};
let scheduleUpdates = [];

function generateOrder() {
    const selectedMode = modeSelect.value;
    const baseGrade = gradeSelect ? Number(gradeSelect.value) : 4;
    const ftActive = window.ArcadeShell.isSkillFastTracked('math_fractions', baseGrade);
    const boostG34 = (baseGrade === 3 || baseGrade === 4) && ftActive && Math.random() < 0.5;
    const g5Challenge = baseGrade === 5 && ftActive;
    const grade = boostG34 ? (baseGrade + 1) : baseGrade;
    const cfg = GRADE_CONFIG[grade] || GRADE_CONFIG[4];
    const allowImproper = g5Challenge ? true : cfg.allowImproper;
    const allowReduce = g5Challenge ? true : cfg.allowReduce;
    const denoms = g5Challenge ? [5, 6, 8, 10, 12] : cfg.denoms;
    const isFastTrack = boostG34 || g5Challenge;
    const modes = ['build', 'equiv', 'compare'];

    for (let attempt = 0; attempt < 35; attempt++) {
        const type = selectedMode === 'mixed' ? modes[Math.floor(Math.random() * modes.length)] : selectedMode;
        let order = null;

        if (type === 'build') {
            const denom = denoms[Math.floor(Math.random() * denoms.length)];
            const num = 1 + Math.floor(Math.random() * (denom - 1));
            order = {
                type: 'build',
                tag: 'BUILD FRACTION',
                label: `${num}/${denom}`,
                prompt: `Serve me ${num}/${denom} of a pizza!`,
                num,
                denom,
                effectiveGrade: grade,
                standard: getFractionStandard('build', baseGrade),
                source: 'arcade-original',
                isFastTrack
            };
        } else if (type === 'equiv') {
            const pairs = [];
            for (const d1 of denoms) {
                for (const d2 of denoms) {
                    if (d1 === d2) continue;
                    if (!allowReduce && d2 < d1) continue;
                    for (let n1 = 1; n1 < d1; n1++) {
                        if ((n1 * d2) % d1 !== 0) continue;
                        const n2 = (n1 * d2) / d1;
                        if (n2 < 1 || n2 >= d2) continue;
                        if (d2 > d1 && gcd(n1, d1) !== 1 && Math.random() < 0.7) continue;
                        pairs.push({ num: n1, denom: d1, targetDenom: d2 });
                    }
                }
            }
            const eq = pairs[Math.floor(Math.random() * pairs.length)] || { num: 1, denom: 2, targetDenom: 4 };
            const actionVerb = eq.targetDenom < eq.denom ? 'Simplify' : 'Build';
            order = {
                type: 'equiv',
                tag: eq.targetDenom < eq.denom ? 'SIMPLIFY FRACTION' : 'EQUIVALENT FRACTION',
                label: `${eq.num}/${eq.denom} = ?/${eq.targetDenom}`,
                prompt: `${actionVerb} a pizza with ${eq.targetDenom} slices equal to ${eq.num}/${eq.denom}!`,
                num: eq.num,
                standard: getFractionStandard('equiv', baseGrade),
                source: 'arcade-original',
                denom: eq.denom,
                targetDenom: eq.targetDenom,
                effectiveGrade: grade,
                isFastTrack
            };
        } else {
            let aDen = denoms[Math.floor(Math.random() * denoms.length)];
            let bDen = denoms[Math.floor(Math.random() * denoms.length)];
            let aNum = 1 + Math.floor(Math.random() * (aDen - 1));
            let bNum = 1 + Math.floor(Math.random() * (bDen - 1));
            let aMixed = false;
            let bMixed = false;

            if (grade === 3) {
                const roll = Math.random();
                if (roll < 0.35) {
                    bDen = aDen;
                    bNum = 1 + Math.floor(Math.random() * (bDen - 1));
                    if (bNum === aNum) bNum = (aNum % (bDen - 1)) + 1;
                } else if (roll < 0.7) {
                    bNum = aNum;
                    const validD = denoms.filter(d => d > bNum && d !== aDen);
                    if (validD.length) bDen = validD[Math.floor(Math.random() * validD.length)];
                }
            } else if (allowImproper && (g5Challenge || Math.random() < 0.45)) {
                const smallDenoms = g5Challenge ? [5, 6, 8, 10, 12] : [2, 3, 4, 5, 6, 8];
                aDen = smallDenoms[Math.floor(Math.random() * smallDenoms.length)];
                bDen = smallDenoms[Math.floor(Math.random() * smallDenoms.length)];
                aNum = aDen + 1 + Math.floor(Math.random() * (aDen - 1));
                bNum = bDen + 1 + Math.floor(Math.random() * (bDen - 1));
                aMixed = Math.random() < 0.5;
                bMixed = !aMixed && Math.random() < 0.5;
            }

            if (aNum === bNum && aDen === bDen) continue;
            const lv = aNum / aDen;
            const rv = bNum / bDen;
            const op = Math.abs(lv - rv) < 1e-6 ? '=' : (lv < rv ? '<' : '>');
            const aText = formatFractionLabel(aNum, aDen, aMixed);
            const bText = formatFractionLabel(bNum, bDen, bMixed);
            order = {
                type: 'compare',
                tag: (aNum > aDen || bNum > bDen) ? 'COMPARE MIXED & IMPROPER' : 'COMPARE FRACTIONS',
                label: `${aText} ? ${bText}`,
                prompt: `Compare: ${aText}  [ ? ]  ${bText}`,
                a: [aNum, aDen],
                b: [bNum, bDen],
                aText,
                bText,
                op,
                effectiveGrade: grade,
                standard: getFractionStandard('compare', baseGrade),
                source: 'arcade-original',
                isFastTrack
            };
        }

        if (!usedOrderLabels.has(order.label) || attempt === 34) {
            usedOrderLabels.add(order.label);
            return order;
        }
    }
}

function parseFractionString(str) {
    const s = String(str || '').trim();
    const mixed = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
    if (mixed) {
        const w = parseInt(mixed[1], 10);
        const n = parseInt(mixed[2], 10);
        const d = parseInt(mixed[3], 10);
        return d > 0 ? [w * d + n, d] : null;
    }
    const simple = s.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (simple) {
        const n = parseInt(simple[1], 10);
        const d = parseInt(simple[2], 10);
        return d > 0 ? [n, d] : null;
    }
    return null;
}

const ORDER_CODECS = {
    build: {
        build(spec, extra) {
            const num = Number(spec.num);
            const denom = Number(spec.denom);
            if (!Number.isFinite(num) || !Number.isFinite(denom) || denom <= 1 || num < 1 || num >= denom) return null;
            return {
                type: 'build',
                tag: 'BUILD FRACTION',
                label: `${num}/${denom}`,
                prompt: `Serve me ${num}/${denom} of a pizza!`,
                num,
                denom,
                ...extra
            };
        },
        serialize(order) {
            const key = `Build ${order.num}/${order.denom}`;
            const ans = `${order.num}/${order.denom}`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'build', num: order.num, denom: order.denom } };
        },
        legacyPrefix: () => 'Build'
    },
    equiv: {
        build(spec, extra) {
            const num = Number(spec.num);
            const denom = Number(spec.denom);
            const targetDenom = Number(spec.targetDenom);
            if (!Number.isFinite(num) || !Number.isFinite(denom) || !Number.isFinite(targetDenom) || denom <= 1 || targetDenom <= 1) return null;
            if ((num * targetDenom) % denom !== 0) return null;
            const actionVerb = targetDenom < denom ? 'Simplify' : 'Build';
            return {
                type: 'equiv',
                tag: targetDenom < denom ? 'SIMPLIFY FRACTION' : 'EQUIVALENT FRACTION',
                label: `${num}/${denom} = ?/${targetDenom}`,
                prompt: `${actionVerb} a pizza with ${targetDenom} slices equal to ${num}/${denom}!`,
                num,
                denom,
                targetDenom,
                ...extra
            };
        },
        serialize(order) {
            const targetNum = (order.num * order.targetDenom) / order.denom;
            const key = `${order.num}/${order.denom} = ?/${order.targetDenom}`;
            const ans = `${targetNum}/${order.targetDenom}`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'equiv', num: order.num, denom: order.denom, targetDenom: order.targetDenom } };
        },
        legacyPrefix: () => null
    },
    compare: {
        build(spec, extra) {
            if (!Array.isArray(spec.a) || !Array.isArray(spec.b)) return null;
            const [aNum, aDen] = spec.a.map(Number);
            const [bNum, bDen] = spec.b.map(Number);
            if (!aDen || !bDen || Number.isNaN(aNum) || Number.isNaN(bNum)) return null;
            const lv = aNum / aDen;
            const rv = bNum / bDen;
            const op = spec.op || (Math.abs(lv - rv) < 1e-6 ? '=' : (lv < rv ? '<' : '>'));
            const aText = spec.aText || `${aNum}/${aDen}`;
            const bText = spec.bText || `${bNum}/${bDen}`;
            return {
                type: 'compare',
                tag: (aNum > aDen || bNum > bDen) ? 'COMPARE MIXED & IMPROPER' : 'COMPARE FRACTIONS',
                label: `${aText} ? ${bText}`,
                prompt: `Compare: ${aText}  [ ? ]  ${bText}`,
                a: [aNum, aDen],
                b: [bNum, bDen],
                aText,
                bText,
                op,
                ...extra
            };
        },
        serialize(order) {
            const aLbl = order.aText || `${order.a[0]}/${order.a[1]}`;
            const bLbl = order.bText || `${order.b[0]}/${order.b[1]}`;
            const key = `${aLbl} ? ${bLbl}`;
            const ans = `${aLbl} ${order.op} ${bLbl}`;
            return { item: `${key} — ${ans}`, key, answer: ans, meta: { type: 'compare', a: order.a, b: order.b, aText: aLbl, bText: bLbl, op: order.op } };
        },
        legacyPrefix: () => null
    }
};

function buildOrderObjectFromSpec(spec, extra = {}) {
    const codec = spec && ORDER_CODECS[spec.type];
    return codec ? codec.build(spec, extra) : null;
}

function serializeMissedOrder(order) {
    if (!order) return null;
    const codec = ORDER_CODECS[order.type] || ORDER_CODECS.build;
    return codec.serialize(order);
}

function parseMissedOrderEntry(entry) {
    if (!entry) return null;
    if (entry.meta && entry.meta.type) {
        return buildOrderObjectFromSpec(entry.meta, {
            missedKey: entry.key || null,
            isMissedReplay: true
        });
    }
    const rawItem = typeof entry === 'string' ? entry : String(entry.item || '');
    const parts = rawItem.split(' — ');
    const keyPart = String((entry && entry.key) || parts[0] || '').trim();
    const ansPart = String((entry && entry.answer) || parts[1] || '').trim();

    if (/^build\b/i.test(keyPart)) {
        const fracStr = keyPart.replace(/^build\s*/i, '').trim() || ansPart;
        const parsed = parseFractionString(fracStr);
        if (!parsed) return null;
        return buildOrderObjectFromSpec(
            { type: 'build', num: parsed[0], denom: parsed[1] },
            { missedKey: `Build ${parsed[0]}/${parsed[1]}`, legacyKey: keyPart.toLowerCase() === 'build' ? 'Build' : null, isMissedReplay: true }
        );
    }

    const eqMatch = keyPart.match(/^(\d+)\s*\/\s*(\d+)\s*=\s*\?\s*\/\s*(\d+)$/);
    if (eqMatch) {
        return buildOrderObjectFromSpec(
            { type: 'equiv', num: parseInt(eqMatch[1], 10), denom: parseInt(eqMatch[2], 10), targetDenom: parseInt(eqMatch[3], 10) },
            { missedKey: keyPart, isMissedReplay: true }
        );
    }

    const cmpMatch = keyPart.match(/^(.+?)\s*\?\s*(.+)$/);
    if (cmpMatch) {
        const aText = cmpMatch[1].trim();
        const bText = cmpMatch[2].trim();
        const a = parseFractionString(aText);
        const b = parseFractionString(bText);
        if (a && b) {
            return buildOrderObjectFromSpec(
                { type: 'compare', a, b, aText, bText },
                { missedKey: keyPart, isMissedReplay: true }
            );
        }
    }
    return null;
}

function buildMissedQueue(entries) {
    if (!Array.isArray(entries)) return [];
    const seen = new Set();
    const out = [];
    for (const entry of entries) {
        const parsed = parseMissedOrderEntry(entry);
        if (!parsed) continue;
        const dedupeKey = String(parsed.missedKey || parsed.label).toLowerCase();
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        out.push(parsed);
        if (out.length >= TOTAL_ORDERS) break;
    }
    return out;
}

function clearMissedMatch(order) {
    if (!order || !window.ArcadeProfile || !window.ArcadeProfile.clearMissedItem) return false;
    const ser = serializeMissedOrder(order);
    let cleared = false;
    if (ser && ser.key) {
        cleared = window.ArcadeProfile.clearMissedItem('fraction_dash', ser.key) || cleared;
    }
    if (order.missedKey && (!ser || order.missedKey.toLowerCase() !== ser.key.toLowerCase())) {
        cleared = window.ArcadeProfile.clearMissedItem('fraction_dash', order.missedKey) || cleared;
    }
    const codec = ORDER_CODECS[order.type];
    const legacyPrefix = codec ? codec.legacyPrefix(order) : null;
    if (legacyPrefix && ser) {
        const hasMatchingLegacy = order.legacyKey === legacyPrefix || (
            window.ArcadeProfile.getMissedItems &&
            window.ArcadeProfile.getMissedItems('fraction_dash').some(
                e => String(e.key || '').toLowerCase() === legacyPrefix.toLowerCase() && String(e.answer || '').trim() === ser.answer
            )
        );
        if (hasMatchingLegacy) {
            cleared = window.ArcadeProfile.clearMissedItem('fraction_dash', legacyPrefix) || cleared;
        }
    }
    return cleared;
}

function formatMissedOrder(order) {
    const ser = serializeMissedOrder(order);
    return ser ? ser.item : '';
}

function startOrderTimer() {
    clearInterval(timerInterval);
    orderRemainingMs = activeOrderTimeMs;
    timerBar.style.width = '100%';
    timerInterval = setInterval(() => {
        if (!gameActive || gamePaused || orderLocked) return;
        orderRemainingMs -= 100;
        timerBar.style.width = `${Math.max(0, (orderRemainingMs / activeOrderTimeMs) * 100)}%`;
        if (orderRemainingMs <= 0) {
            clearInterval(timerInterval);
            handleOrderResult(false, `Time's up! Order was ${formatMissedOrder(currentOrder)}.`);
        }
    }, 100);
}

function loadNextOrder() {
    if (!gameActive || gamePaused) return;
    if (!endlessRushMode && orderIndex >= TOTAL_ORDERS) {
        finishShift();
        return;
    }

    if (orderIndex === 0) usedOrderLabels = new Set();
    currentOrder = missedQueue.length > 0 ? missedQueue.shift() : generateOrder();
    orderLocked = false;
    awaitingNext = false;
    const cust = CUSTOMER_SPRITES[orderIndex % CUSTOMER_SPRITES.length];
    customerAvatar.innerHTML = `<img src="${cust.src}" style="width:52px;height:52px;object-fit:contain;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.45));" alt="${cust.alt}">`;
    orderTag.innerText = currentOrder.isMissedReplay ? `🎯 SMART REVIEW · ${currentOrder.tag}` : currentOrder.tag;
    orderPrompt.innerText = currentOrder.prompt;
    window.ArcadeShell.updateFastTrackHud(Boolean(currentOrder.isFastTrack || fastTrackG5Tier));
    feedbackBar.innerHTML = '';
    updateHUD();
    startOrderTimer();
    sounds.speak(currentOrder.prompt);

    if (currentOrder.type === 'compare') {
        builderControls.style.display = 'none';
        compareControls.style.display = 'flex';
        pizzaSvg.style.display = 'none';
        let cmpWrap = document.getElementById('compare-pizzas-wrap');
        if (!cmpWrap) {
            cmpWrap = document.createElement('div');
            cmpWrap.id = 'compare-pizzas-wrap';
            cmpWrap.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:14px;margin-bottom:8px;';
            pizzaSvg.parentElement.insertBefore(cmpWrap, pizzaReadout);
        }
        cmpWrap.style.display = 'flex';
        const aLbl = currentOrder.aText || `${currentOrder.a[0]}/${currentOrder.a[1]}`;
        const bLbl = currentOrder.bText || `${currentOrder.b[0]}/${currentOrder.b[1]}`;
        cmpWrap.innerHTML = `
            <div style="text-align:center;">
                <div style="min-width:110px;height:110px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:4px;">${buildMiniPizzaSVG(currentOrder.a[0], currentOrder.a[1])}</div>
                <div style="font-weight:900;color:#ffe082;">${aLbl}</div>
            </div>
            <div style="font-size:1.8rem;font-weight:900;color:#00e5ff;">?</div>
            <div style="text-align:center;">
                <div style="min-width:110px;height:110px;margin:0 auto;display:flex;align-items:center;justify-content:center;gap:4px;">${buildMiniPizzaSVG(currentOrder.b[0], currentOrder.b[1])}</div>
                <div style="font-weight:900;color:#ffe082;">${bLbl}</div>
            </div>
        `;
        pizzaReadout.innerText = `${aLbl}  vs  ${bLbl}`;
    } else {
        const cmpWrap = document.getElementById('compare-pizzas-wrap');
        if (cmpWrap) cmpWrap.style.display = 'none';
        pizzaSvg.style.display = '';
        compareControls.style.display = 'none';
        builderControls.style.display = 'flex';
        const grade = currentOrder.effectiveGrade || (gradeSelect ? Number(gradeSelect.value) : 4);
        syncDenomButtonsForGrade(grade, currentOrder);
        setActiveDenominator(1);
    }
}

function buildSingleMiniPizzaSVG(num, denom) {
    let slices = '';
    const r = 40;
    for (let i = 0; i < denom; i++) {
        const a1 = (i / denom) * Math.PI * 2 - Math.PI / 2;
        const a2 = ((i + 1) / denom) * Math.PI * 2 - Math.PI / 2;
        const x1 = Math.cos(a1) * r;
        const y1 = Math.sin(a1) * r;
        const x2 = Math.cos(a2) * r;
        const y2 = Math.sin(a2) * r;
        const largeArc = (a2 - a1) > Math.PI ? 1 : 0;
        const fill = i < num ? '#ffeb3b' : '#4a2030';
        slices += `<path d="M 0 0 L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${fill}" stroke="#2b121d" stroke-width="2"/>`;
    }
    return `<svg class="mini-pizza-svg" viewBox="-46 -46 92 92"><circle cx="0" cy="0" r="44" fill="#e65100"/>${slices}</svg>`;
}

function buildMiniPizzaSVG(num, denom) {
    if (num <= denom) return buildSingleMiniPizzaSVG(num, denom);
    const wholes = Math.floor(num / denom);
    const rem = num % denom;
    let out = '';
    for (let w = 0; w < wholes; w++) out += buildSingleMiniPizzaSVG(denom, denom);
    if (rem > 0) out += buildSingleMiniPizzaSVG(rem, denom);
    return out;
}

function advanceFromFeedback() {
    if (!gameActive || gamePaused || !awaitingNext) return;
    awaitingNext = false;
    clearNextOrderTimer();
    loadNextOrder();
}

function handleOrderResult(isCorrect, hintText) {
    orderLocked = true;
    clearInterval(timerInterval);
    totalAttempts++;
    const activeGrade = gradeSelect ? Number(gradeSelect.value) : 3;
    const orderStd = (currentOrder && currentOrder.standard) || getFractionStandard(currentOrder ? currentOrder.type : 'build', activeGrade);
    if (orderStd) {
        if (!standardBreakdown[orderStd]) standardBreakdown[orderStd] = { correct: 0, total: 0 };
        standardBreakdown[orderStd].total += 1;
        if (isCorrect) standardBreakdown[orderStd].correct += 1;
        scheduleUpdates.push({
            key: `fraction_dash:g${activeGrade}:${orderStd}`,
            gameId: 'fraction_dash',
            grade: activeGrade,
            standard: orderStd,
            skillId: 'math_fractions',
            correct: Boolean(isCorrect)
        });
    }
    if (!practiceMissedMode) {
        if (!skillBreakdown.math_fractions) skillBreakdown.math_fractions = { correct: 0, total: 0 };
        skillBreakdown.math_fractions.total += 1;
        if (isCorrect) skillBreakdown.math_fractions.correct += 1;
    }
    let delayMs = 1150;
    if (isCorrect) {
        awaitingNext = false;
        clearMissedMatch(currentOrder);
        sounds.playSuccess();
        streak++;
        const pts = 100 + streak * 15;
        score += pts;
        feedbackBar.innerText = `✅ Delicious! Exact fraction!`;
        if (window.ArcadeFX) {
            const originEl = (pizzaSvg && pizzaSvg.style.display !== 'none') ? pizzaSvg : document.getElementById('workspace');
            const customerEl = document.getElementById('customer-avatar');
            const scoreEl = document.getElementById('score-val');
            if (customerEl) window.ArcadeFX.react(customerEl, 'pop');
            window.ArcadeFX.burstAtElement(originEl, streak >= 3 ? 'confetti' : 'sparkle');
            window.ArcadeFX.floatAtElement(
                originEl,
                streak >= 3 ? `🔥 x${streak}! +${pts}` : `+${pts} pts`,
                { color: '#fef08a' }
            );
            if (scoreEl) {
                window.ArcadeFX.flyToTarget(originEl, scoreEl, {
                    icon: '🍕',
                    count: streak >= 3 ? 4 : 2
                });
            }
        }
    } else {
        sounds.playError();
        if (window.ArcadeFX) {
            const wsEl = document.getElementById('workspace');
            if (wsEl) window.ArcadeFX.react(wsEl, 'shake');
        }
        wrongAttempts++;
        streak = 0;
        const ser = serializeMissedOrder(currentOrder);
        if (ser) missedOrders.set(ser.key, ser);
        awaitingNext = true;
        delayMs = 5000;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        feedbackBar.innerHTML = `<div>❌ ${hintText}</div>`;
        if (currentOrder.type === 'equiv') {
            const targetNum = (currentOrder.num * currentOrder.targetDenom) / currentOrder.denom;
            feedbackBar.innerHTML += `<div class="equiv-viz-row">
                <div class="mini-pizza-box">${buildMiniPizzaSVG(currentOrder.num, currentOrder.denom)}<span>${currentOrder.num}/${currentOrder.denom}</span></div>
                <span>=</span>
                <div class="mini-pizza-box">${buildMiniPizzaSVG(targetNum, currentOrder.targetDenom)}<span>${targetNum}/${currentOrder.targetDenom}</span></div>
            </div>`;
        } else if (currentOrder.type === 'compare') {
            const aLbl = currentOrder.aText || `${currentOrder.a[0]}/${currentOrder.a[1]}`;
            const bLbl = currentOrder.bText || `${currentOrder.b[0]}/${currentOrder.b[1]}`;
            feedbackBar.innerHTML += `<div class="equiv-viz-row">
                <div class="mini-pizza-box">${buildMiniPizzaSVG(currentOrder.a[0], currentOrder.a[1])}<span>${aLbl}</span></div>
                <span>${currentOrder.op}</span>
                <div class="mini-pizza-box">${buildMiniPizzaSVG(currentOrder.b[0], currentOrder.b[1])}<span>${bLbl}</span></div>
            </div>`;
        }
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'next-explain-btn';
        nextBtn.textContent = 'Next → [Space]';
        nextBtn.style.cssText = 'margin-top:8px;padding:6px 14px;border-radius:999px;border:2px solid #ff9800;background:rgba(255,152,0,0.2);color:#fff;font-weight:800;font-size:0.85rem;cursor:pointer;';
        nextBtn.addEventListener('click', advanceFromFeedback);
        feedbackBar.appendChild(nextBtn);
    }
    updateHUD();
    orderIndex++;
    scheduleNextOrder(delayMs);
}

function servePizzaOrder() {
    if (!gameActive || gamePaused || orderLocked || !currentOrder || currentOrder.type === 'compare') return;
    if (totalSlices <= 1) {
        feedbackBar.innerText = '🔪 Pick how many SLICES to cut first!';
        sounds.playError();
        return;
    }
    const builtVal = selectedSlices.size / totalSlices;
    const targetVal = currentOrder.num / currentOrder.denom;
    const isEqual = Math.abs(builtVal - targetVal) < 1e-6;

    if (currentOrder.type === 'equiv') {
        const ok = isEqual && totalSlices === currentOrder.targetDenom;
        handleOrderResult(ok, `Set slices to ${currentOrder.targetDenom} and pick ${(currentOrder.num * currentOrder.targetDenom) / currentOrder.denom} slices.`);
    } else {
        handleOrderResult(isEqual, `Needed ${currentOrder.num}/${currentOrder.denom} (${currentOrder.num} of ${currentOrder.denom} slices).`);
    }
}

function submitCompare(op) {
    if (!gameActive || gamePaused || orderLocked || !currentOrder || currentOrder.type !== 'compare') return;
    const ok = op === currentOrder.op;
    handleOrderResult(ok, `${currentOrder.a[0]}/${currentOrder.a[1]} ${currentOrder.op} ${currentOrder.b[0]}/${currentOrder.b[1]}`);
}

function updatePracticeBanner() {
    window.ArcadeShell.renderPracticeBanner({
        gameId: 'fraction_dash',
        active: practiceMissedMode
    });
}

function updatePizzaBanner() {
    const profile = window.ArcadeProfile ? window.ArcadeProfile.loadProfile() : { games: {} };
    const stats = profile.games.fraction_dash || { bestScore: 0, bestAcc: 0 };
    document.getElementById('pizza-best-banner').innerText = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    updatePracticeBanner();
}

let nextOrderTimer = null;
let pendingNextOrder = false;
let pendingNextOrderRemainingMs = 0;
let pendingNextOrderStartedAt = 0;

function clearNextOrderTimer() {
    if (nextOrderTimer) {
        clearTimeout(nextOrderTimer);
        nextOrderTimer = null;
    }
    awaitingNext = false;
    pendingNextOrder = false;
    pendingNextOrderRemainingMs = 0;
    pendingNextOrderStartedAt = 0;
}

function scheduleNextOrder(delayMs) {
    if (nextOrderTimer) {
        clearTimeout(nextOrderTimer);
        nextOrderTimer = null;
    }
    pendingNextOrder = true;
    pendingNextOrderRemainingMs = delayMs;
    pendingNextOrderStartedAt = Date.now();
    nextOrderTimer = setTimeout(() => {
        nextOrderTimer = null;
        if (!gameActive || gamePaused) return;
        awaitingNext = false;
        pendingNextOrder = false;
        pendingNextOrderRemainingMs = 0;
        loadNextOrder();
    }, delayMs);
}

function startGame() {
    clearNextOrderTimer();
    clearInterval(rushInterval);
    rushInterval = null;
    sounds.init();
    if (sounds.playGameStart) sounds.playGameStart('bell');
    const grade = gradeSelect ? Number(gradeSelect.value) : 4;
    fastTrackG5Tier = !practiceMissedMode && grade === 5 && window.ArcadeShell.isSkillFastTracked('math_fractions', 5);
    activeOrderTimeMs = fastTrackG5Tier ? ORDER_TIME_MS_FT5 : ORDER_TIME_MS;
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    window.ArcadeShell.updateFastTrackHud(fastTrackG5Tier);
    syncDenomButtonsForGrade(grade);
    endlessRushMode = !!(endlessToggle && endlessToggle.checked);
    rushRemainingSec = 90;
    if (rushHud) rushHud.style.display = endlessRushMode ? '' : 'none';
    if (rushVal) rushVal.innerText = rushRemainingSec;

    score = 0;
    orderIndex = 0;
    streak = 0;
    totalAttempts = 0;
    wrongAttempts = 0;
    missedOrders = new Map();
    missedQueue = (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems)
        ? buildMissedQueue(window.ArcadeProfile.getMissedItems('fraction_dash'))
        : [];
    gameActive = true;
    gamePaused = false;

    loadNextOrder();
    if (endlessRushMode) {
        rushInterval = setInterval(() => {
            if (!gameActive || gamePaused) return;
            rushRemainingSec--;
            if (rushVal) rushVal.innerText = Math.max(0, rushRemainingSec);
            if (rushRemainingSec <= 0) {
                clearInterval(rushInterval);
                rushInterval = null;
                finishShift(true);
            }
        }, 1000);
    }
    if (sounds.bgmEnabled) sounds.bgmController.start();
}

function finishShift(rushExpired = false) {
    gameActive = false;
    gamePaused = false;
    clearNextOrderTimer();
    clearInterval(timerInterval);
    clearInterval(rushInterval);
    rushInterval = null;
    sounds.stopSpeech();
    sounds.bgmController.stop();
    if (rushExpired) {
        sounds.playDefeat();
    } else {
        sounds.playVictory();
    }

    const endTitle = endScreen.querySelector('.pizza-title');
    const endSub = endScreen.querySelector('.subtitle');
    if (endTitle) endTitle.innerText = rushExpired ? '⏱️ RUSH COMPLETE!' : '🏆 SHIFT COMPLETE!';
    if (endSub) endSub.innerText = rushExpired
        ? `You served ${orderIndex} orders during the 90s Kitchen Rush!`
        : 'Every customer got their exact fraction order!';

    const acc = totalAttempts === 0 ? 0 : Math.max(0, Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100));
    let isNewBest = false;
    let sessionRes = null;
    if (window.ArcadeProfile) {
        const prev = window.ArcadeProfile.loadProfile().games.fraction_dash;
        isNewBest = score > (prev ? prev.bestScore : 0) && score > 0;
        const hasBreakdown = !practiceMissedMode && Object.keys(skillBreakdown).length > 0;
        const hasStdBreakdown = Object.keys(standardBreakdown).length > 0;
        sessionRes = window.ArcadeProfile.recordSession({
            gameId: 'fraction_dash',
            grade: gradeSelect ? gradeSelect.value : '3',
            accuracy: acc,
            score,
            wpm: 0,
            missedItems: Array.from(missedOrders.values()),
            badgeId: 'fraction_chef',
            completed: totalAttempts > 0,
            attempts: totalAttempts,
            skillBreakdown: hasBreakdown ? skillBreakdown : null,
            standardBreakdown: hasStdBreakdown ? standardBreakdown : null,
            scheduleUpdates: scheduleUpdates.length > 0 ? scheduleUpdates : null
        });
    }
    skillBreakdown = {};
    standardBreakdown = {};
    scheduleUpdates = [];
    fastTrackG5Tier = false;
    window.ArcadeShell.updateFastTrackHud(false);

    document.getElementById('new-record-badge').style.display = isNewBest ? 'block' : 'none';
    document.getElementById('final-score-val').innerText = score;
    document.getElementById('final-acc-val').innerText = `${acc}%`;

    const review = document.getElementById('missed-fractions');
    review.innerHTML = '';
    if (missedOrders.size === 0) {
        review.innerHTML = '<span class="missed-pill" style="border-color:#4caf50;background:rgba(76,175,80,0.2)">✨ Master Fraction Chef!</span>';
    } else {
        Array.from(missedOrders.values()).slice(0, 8).forEach(entry => {
            const p = document.createElement('span');
            p.className = 'missed-pill';
            p.innerText = typeof entry === 'string' ? entry : entry.item;
            review.appendChild(p);
        });
    }
    shell.end({ rushExpired });
    shell.renderFarmRewardBar(sessionRes || {});
}

function handlePause() {
    gamePaused = true;
    if (nextOrderTimer) {
        clearTimeout(nextOrderTimer);
        nextOrderTimer = null;
        pendingNextOrderRemainingMs = Math.max(150, pendingNextOrderRemainingMs - (Date.now() - pendingNextOrderStartedAt));
    }
    sounds.bgmController.stop();
}

function handleResume() {
    gamePaused = false;
    if (sounds.bgmEnabled) sounds.bgmController.start();
    if (pendingNextOrder) {
        scheduleNextOrder(pendingNextOrderRemainingMs || 150);
    }
}

function returnToMenu() {
    gameActive = false;
    gamePaused = false;
    clearNextOrderTimer();
    clearInterval(timerInterval);
    clearInterval(rushInterval);
    rushInterval = null;
    if (rushHud) rushHud.style.display = 'none';
    standardBreakdown = {};
    scheduleUpdates = [];
    sounds.stopSpeech();
    sounds.bgmController.stop();
    updatePizzaBanner();
}

const shell = window.ArcadeShell.create({
    gameId: 'fraction_dash',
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
        if (orderLocked || !currentOrder || currentOrder.type !== 'compare' || idx > 2) return;
        const ops = ['<', '=', '>'];
        submitCompare(ops[idx]);
    },
    onEnterKey(e) {
        if (awaitingNext) {
            e.preventDefault();
            advanceFromFeedback();
            return;
        }
        if (!orderLocked && currentOrder && currentOrder.type !== 'compare') {
            e.preventDefault();
            servePizzaOrder();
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

orderPrompt.addEventListener('click', () => {
    if (gameActive && currentOrder) sounds.speak(currentOrder.prompt, true);
});

document.querySelectorAll('.denom-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (!gameActive || gamePaused || orderLocked) return;
        setActiveDenominator(Number(btn.dataset.d));
    });
});
document.querySelectorAll('#compare-controls .compare-btn').forEach(btn => {
    btn.addEventListener('click', () => submitCompare(btn.dataset.op));
});
document.getElementById('clear-pizza-btn').addEventListener('click', () => {
    if (!gameActive || gamePaused || orderLocked) return;
    selectedSlices = new Set();
    renderPizzaSVG(totalSlices, selectedSlices, true);
});
document.getElementById('serve-btn').addEventListener('click', servePizzaOrder);
document.getElementById('voice-toggle').addEventListener('click', () => sounds.toggleVoice());
document.getElementById('bgm-toggle').addEventListener('click', () => sounds.toggleBGM());
document.getElementById('sound-toggle').addEventListener('click', () => sounds.toggleSound());
if (window.ArcadeFX) window.ArcadeFX.bindToggle('graphics-toggle');

renderPizzaSVG(totalSlices, selectedSlices, true);
updatePizzaBanner();

window.ArcadeSmartReview = window.ArcadeSmartReview || {};
window.ArcadeSmartReview.fraction_dash = {
    serializeMissedItem: serializeMissedOrder,
    parseMissedEntry: parseMissedOrderEntry,
    buildMissedQueue,
    clearMissedMatch
};
})();
