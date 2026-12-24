(function () {
    'use strict';

    const Logic = window.MathTanksLogic;
    const Bank = window.ArcadeDB && window.ArcadeDB.MATH_TANKS_BANK;
    const C = Logic.ARENA_CONSTANTS;
    const TILE = Logic.TILE;

    const BGM_TRACKS = {
        castle: {
            src: '../../assets/audio/bgm-castle.mp3',
            volume: 0.28,
            bpm: 136,
            drums: true,
            leadWave: 'square',
            bassWave: 'triangle',
            lead: ['C5', null, 'E5', 'G5', 'A5', null, 'G5', 'E5', 'F5', null, 'D5', 'B4', 'C5', null, 'G4', null],
            bass: ['C3', 'C3', 'G2', 'G2', 'F2', 'F2', 'G2', 'G2']
        },
        boss: {
            src: '../../assets/audio/bgm-boss.mp3',
            volume: 0.30,
            bpm: 136,
            drums: true,
            leadWave: 'sawtooth',
            bassWave: 'triangle',
            lead: ['E5', 'E5', 'G5', 'E5', 'A5', null, 'G5', 'Fs5', 'E5', 'D5', 'C5', 'B4', 'E5', null, 'B4', null],
            bass: ['E2', 'E3', 'E2', 'E3', 'A2', 'A3', 'B2', 'B3']
        }
    };

    class TankSoundManager extends window.ArcadeAudio.BaseSoundManager {
        constructor() {
            super(BGM_TRACKS, 'castle');
            this.voiceEnabled = false;
        }
    }

    const sound = new TankSoundManager();

    const els = {
        canvas: document.getElementById('game-canvas'),
        hudHearts: document.getElementById('hud-hearts'),
        hudShields: document.getElementById('hud-shields'),
        hudWave: document.getElementById('hud-wave'),
        hudStreak: document.getElementById('hud-streak'),
        hudPowerup: document.getElementById('hud-powerup'),
        missionBanner: document.getElementById('mission-banner'),
        stageBadge: document.getElementById('stage-badge'),
        missionPrompt: document.getElementById('mission-prompt'),
        targetsLeft: document.getElementById('targets-left'),
        speakBtn: document.getElementById('speak-btn'),
        autoReadToggle: document.getElementById('auto-read-toggle'),
        bgmToggle: document.getElementById('bgm-toggle'),
        soundToggle: document.getElementById('sound-toggle'),
        coachStrip: document.getElementById('coach-strip'),
        coachText: document.getElementById('coach-text'),
        gradeSelect: document.getElementById('grade-select'),
        topicSelect: document.getElementById('topic-select'),
        modeSelect: document.getElementById('mode-select'),
        bestBanner: document.getElementById('best-banner'),
        startScreen: document.getElementById('start-screen'),
        pauseScreen: document.getElementById('pause-screen'),
        endScreen: document.getElementById('end-screen'),
        endTitle: document.getElementById('end-title'),
        endSubtitle: document.getElementById('end-subtitle'),
        endWaves: document.getElementById('end-waves'),
        endAcc: document.getElementById('end-acc'),
        endStreak: document.getElementById('end-streak'),
        endStars: document.getElementById('end-stars'),
        endMissedWrap: document.getElementById('end-missed-wrap'),
        endMissedList: document.getElementById('end-missed-list'),
        practiceDrillBtn: document.getElementById('practice-drill-btn'),
        startBtn: document.getElementById('start-btn'),
        restartBtn: document.getElementById('restart-btn'),
        pauseBtn: document.getElementById('hud-pause-btn'),
        resumeBtn: document.getElementById('resume-btn'),
        pauseMenuBtn: document.getElementById('pause-menu-btn'),
        endMenuBtn: document.getElementById('end-menu-btn'),
        practiceBanner: document.getElementById('practice-banner')
    };

    const ctx = els.canvas.getContext('2d');

    function loadSprite(src) {
        const img = new Image();
        img._ready = false;
        img.onload = () => { img._ready = true; };
        img.src = src;
        return img;
    }

    const sprites = {
        player: loadSprite('../../assets/math-tanks-player.png'),
        enemy: loadSprite('../../assets/math-tanks-enemy.png'),
        boss: loadSprite('../../assets/math-tanks-boss.png'),
        base: loadSprite('../../assets/math-tanks-base.png'),
        crate: loadSprite('../../assets/math-tanks-crate.png'),
        tiles: loadSprite('../../assets/math-tanks-tiles.png')
    };

    const state = {
        game: null,
        waves: [],
        rafId: null,
        lastTs: 0,
        keys: { up: false, down: false, left: false, right: false, fire: false },
        sparks: [],
        coachTimerId: null,
        isPracticeDrill: false,
        pendingPracticeDrill: false,
        drillWaves: [],
        lastMissedItems: []
    };

    function drawRightAngleMarker(c, vx, vy, ux, uy, rx, ry, m) {
        c.beginPath();
        c.moveTo(vx + ux * m, vy + uy * m);
        c.lineTo(vx + (ux + rx) * m, vy + (uy + ry) * m);
        c.lineTo(vx + rx * m, vy + ry * m);
        c.stroke();
    }

    function drawTickMark(c, mx, my, nx, ny, len) {
        c.beginPath();
        c.moveTo(mx - nx * len, my - ny * len);
        c.lineTo(mx + nx * len, my + ny * len);
        c.stroke();
    }

    function drawPolygon(c, pts) {
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
            c.lineTo(pts[i][0], pts[i][1]);
        }
        c.closePath();
        c.fill();
        c.stroke();
    }

    /**
     * Renders crisp 28x28px procedural vector geometry glyphs inside overhead answer pills.
     */
    function drawGeometryGlyph(c, glyphName, cx, cy, size) {
        const r = (size || 28) * 0.42;
        c.save();
        c.translate(cx, cy);
        c.strokeStyle = '#0f172a';
        c.fillStyle = '#38bdf8';
        c.lineWidth = 2.4;
        c.lineCap = 'round';
        c.lineJoin = 'round';

        switch (glyphName) {
            case 'square':
            case 'square_ticks':
                drawPolygon(c, [[-r, -r], [r, -r], [r, r], [-r, r]]);
                if (glyphName === 'square_ticks') {
                    drawRightAngleMarker(c, -r, r, 1, 0, 0, -1, 5);
                    drawTickMark(c, 0, -r, 0, 1, 3);
                    drawTickMark(c, 0, r, 0, 1, 3);
                    drawTickMark(c, -r, 0, 1, 0, 3);
                    drawTickMark(c, r, 0, 1, 0, 3);
                }
                break;
            case 'rectangle':
            case 'rectangle_ticks':
                drawPolygon(c, [[-r * 1.15, -r * 0.72], [r * 1.15, -r * 0.72], [r * 1.15, r * 0.72], [-r * 1.15, r * 0.72]]);
                if (glyphName === 'rectangle_ticks') {
                    drawRightAngleMarker(c, -r * 1.15, r * 0.72, 1, 0, 0, -1, 5);
                    drawTickMark(c, 0, -r * 0.72, 0, 1, 3);
                    drawTickMark(c, 0, r * 0.72, 0, 1, 3);
                }
                break;
            case 'rhombus':
            case 'rhombus_ticks':
                drawPolygon(c, [[0, -r * 1.05], [r * 0.85, 0], [0, r * 1.05], [-r * 0.85, 0]]);
                if (glyphName === 'rhombus_ticks') {
                    drawTickMark(c, r * 0.425, -r * 0.525, 0.7, 0.7, 2.5);
                    drawTickMark(c, -r * 0.425, -r * 0.525, -0.7, 0.7, 2.5);
                    drawTickMark(c, r * 0.425, r * 0.525, -0.7, 0.7, 2.5);
                    drawTickMark(c, -r * 0.425, r * 0.525, 0.7, 0.7, 2.5);
                }
                break;
            case 'trapezoid':
            case 'trapezoid_ticks':
                drawPolygon(c, [[-r * 0.65, -r * 0.78], [r * 0.65, -r * 0.78], [r * 1.1, r * 0.78], [-r * 1.1, r * 0.78]]);
                if (glyphName === 'trapezoid_ticks') {
                    drawTickMark(c, 0, -r * 0.78, 0, 1, 3);
                }
                break;
            case 'parallelogram_ticks':
                drawPolygon(c, [[-r * 0.65, -r * 0.72], [r * 1.05, -r * 0.72], [r * 0.65, r * 0.72], [-r * 1.05, r * 0.72]]);
                drawTickMark(c, 0.2 * r, -r * 0.72, 0, 1, 3);
                drawTickMark(c, -0.2 * r, r * 0.72, 0, 1, 3);
                break;
            case 'kite_glyph':
                drawPolygon(c, [[0, -r * 1.05], [r * 0.85, -r * 0.2], [0, r * 1.05], [-r * 0.85, -r * 0.2]]);
                break;
            case 'triangle':
            case 'sym_isosceles':
                drawPolygon(c, [[0, -r], [r, r * 0.85], [-r, r * 0.85]]);
                if (glyphName === 'sym_isosceles') {
                    c.setLineDash([2, 2]);
                    c.beginPath();
                    c.moveTo(0, -r * 1.1);
                    c.lineTo(0, r * 1.05);
                    c.stroke();
                    c.setLineDash([]);
                }
                break;
            case 'right_triangle':
                drawPolygon(c, [[-r * 0.85, -r * 0.9], [-r * 0.85, r * 0.9], [r * 0.95, r * 0.9]]);
                drawRightAngleMarker(c, -r * 0.85, r * 0.9, 1, 0, 0, -1, 5);
                break;
            case 'right_triangle_flip':
                drawPolygon(c, [[r * 0.85, -r * 0.9], [r * 0.85, r * 0.9], [-r * 0.95, r * 0.9]]);
                drawRightAngleMarker(c, r * 0.85, r * 0.9, -1, 0, 0, -1, 5);
                break;
            case 'acute_triangle':
                drawPolygon(c, [[0, -r * 0.95], [r * 0.8, r * 0.85], [-r * 0.8, r * 0.85]]);
                break;
            case 'obtuse_triangle':
                drawPolygon(c, [[-r * 1.05, -r * 0.6], [r * 1.05, r * 0.8], [-r * 0.4, r * 0.8]]);
                break;
            case 'asym_scalene':
                drawPolygon(c, [[-r * 0.7, -r * 0.9], [r * 1.05, r * 0.85], [-r * 0.95, r * 0.4]]);
                break;
            case 'pentagon':
            case 'hexagon': {
                const sides = glyphName === 'pentagon' ? 5 : 6;
                const pts = [];
                for (let i = 0; i < sides; i++) {
                    const a = -Math.PI / 2 + (i * Math.PI * 2) / sides;
                    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
                }
                drawPolygon(c, pts);
                break;
            }
            case 'right_angle':
                c.beginPath();
                c.moveTo(-r * 0.7, -r * 0.8);
                c.lineTo(-r * 0.7, r * 0.7);
                c.lineTo(r * 0.8, r * 0.7);
                c.stroke();
                drawRightAngleMarker(c, -r * 0.7, r * 0.7, 1, 0, 0, -1, 6);
                break;
            case 'right_angle_rot':
                c.beginPath();
                c.moveTo(-r * 0.8, -r * 0.7);
                c.lineTo(r * 0.7, -r * 0.7);
                c.lineTo(r * 0.7, r * 0.8);
                c.stroke();
                drawRightAngleMarker(c, r * 0.7, -r * 0.7, -1, 0, 0, 1, 6);
                break;
            case 'acute_angle':
            case 'acute_angle_wide': {
                const ang = glyphName === 'acute_angle' ? -0.95 : -0.72;
                c.beginPath();
                c.moveTo(-r * 0.75 + Math.cos(ang) * r * 1.5, r * 0.65 + Math.sin(ang) * r * 1.5);
                c.lineTo(-r * 0.75, r * 0.65);
                c.lineTo(r * 0.85, r * 0.65);
                c.stroke();
                c.beginPath();
                c.arc(-r * 0.75, r * 0.65, r * 0.45, ang, 0);
                c.stroke();
                break;
            }
            case 'obtuse_angle':
            case 'obtuse_angle_wide': {
                const ang = glyphName === 'obtuse_angle' ? -2.25 : -2.55;
                c.beginPath();
                c.moveTo(0 + Math.cos(ang) * r * 1.15, r * 0.65 + Math.sin(ang) * r * 1.15);
                c.lineTo(0, r * 0.65);
                c.lineTo(r * 1.0, r * 0.65);
                c.stroke();
                c.beginPath();
                c.arc(0, r * 0.65, r * 0.42, ang, 0);
                c.stroke();
                break;
            }
            case 'parallel_lines':
                c.beginPath();
                c.moveTo(-r, -r * 0.4);
                c.lineTo(r, -r * 0.4);
                c.moveTo(-r, r * 0.4);
                c.lineTo(r, r * 0.4);
                c.stroke();
                break;
            case 'parallel_lines_v':
                c.beginPath();
                c.moveTo(-r * 0.4, -r);
                c.lineTo(-r * 0.4, r);
                c.moveTo(r * 0.4, -r);
                c.lineTo(r * 0.4, r);
                c.stroke();
                break;
            case 'perp_lines':
                c.beginPath();
                c.moveTo(-r, 0);
                c.lineTo(r, 0);
                c.moveTo(0, -r);
                c.lineTo(0, r);
                c.stroke();
                drawRightAngleMarker(c, 0, 0, 1, 0, 0, -1, 5);
                break;
            case 'perp_lines_rot':
                c.beginPath();
                c.moveTo(-r * 0.85, -r * 0.85);
                c.lineTo(r * 0.85, r * 0.85);
                c.moveTo(-r * 0.85, r * 0.85);
                c.lineTo(r * 0.85, -r * 0.85);
                c.stroke();
                drawRightAngleMarker(c, 0, 0, 0.707, -0.707, 0.707, 0.707, 5);
                break;
            case 'sym_heart':
                c.fillStyle = '#fb7185';
                c.beginPath();
                c.moveTo(0, r * 0.9);
                c.bezierCurveTo(-r * 1.3, r * 0.1, -r * 0.9, -r * 1.0, 0, -r * 0.35);
                c.bezierCurveTo(r * 0.9, -r * 1.0, r * 1.3, r * 0.1, 0, r * 0.9);
                c.fill();
                c.stroke();
                break;
            case 'sym_butterfly':
                c.fillStyle = '#a78bfa';
                drawPolygon(c, [[0, 0], [-r, -r * 0.85], [-r * 0.8, r * 0.85]]);
                drawPolygon(c, [[0, 0], [r, -r * 0.85], [r * 0.8, r * 0.85]]);
                break;
            case 'asym_flag':
                c.beginPath();
                c.moveTo(-r * 0.65, -r);
                c.lineTo(-r * 0.65, r);
                c.stroke();
                drawPolygon(c, [[-r * 0.65, -r], [r * 0.85, -r * 0.45], [-r * 0.65, 0.1 * r]]);
                break;
            case 'asym_parallelogram':
                drawPolygon(c, [[-r * 0.5, -r * 0.7], [r, -r * 0.7], [r * 0.5, r * 0.7], [-r, r * 0.7]]);
                break;
            default:
                c.beginPath();
                c.arc(0, 0, r * 0.8, 0, Math.PI * 2);
                c.fill();
                c.stroke();
                break;
        }
        c.restore();
    }

    window.MathTanksRenderGlyph = drawGeometryGlyph;

    function formatArmoryPrompt(text) {
        return String(text || '').replace(/^SHOOT:/i, 'ENTER:');
    }

    function formatArmorySpeech(text) {
        return String(text || '')
            .replace(/^Shoot all\b/i, 'Drive into all')
            .replace(/^SHOOT:\s*/i, 'Enter ');
    }

    window.MathTanksFormatPrompt = formatArmoryPrompt;
    window.MathTanksFormatSpeech = formatArmorySpeech;

    const POWERUP_LABELS = {
        dual_shot: '🔫 Dual Shot',
        turbo: '⚡ Turbo Bolt',
        shield: '🛡️ Star Shield',
        freeze: '⏱️ Freeze Clock',
        overcharge: '🔥 Overcharge'
    };

    const MATH_TANKS_SKILL_IDS = ['math_multiplication', 'math_logic_patterns', 'math_geometry', 'math_order_of_ops', 'math_place_value', 'math_area_perimeter'];
    const practiceMissedMode = Boolean(window.ArcadeProfile && window.ArcadeProfile.getPracticeParam && window.ArcadeProfile.getPracticeParam());

    function buildWaveList(grade, topic) {
        if (!Bank) return [];
        if (state.isPracticeDrill && state.lastMissedItems.length > 0) {
            const seenDrill = new Set();
            const drillList = [];
            for (let i = 0; i < state.lastMissedItems.length; i++) {
                const m = state.lastMissedItems[i];
                const wave = m && m.meta && Bank.reconstruct ? Bank.reconstruct(m.meta) : null;
                if (wave && !seenDrill.has(wave.key)) {
                    seenDrill.add(wave.key);
                    drillList.push(wave);
                }
            }
            if (drillList.length > 0) {
                return drillList;
            }
        }

        const weights = (!state.isPracticeDrill && window.ArcadeProfile && window.ArcadeProfile.getSkillWeights)
            ? window.ArcadeProfile.getSkillWeights(MATH_TANKS_SKILL_IDS)
            : null;
        const baseSeed = (Date.now() % 100000) + 17;
        const freshPool = [];
        for (let i = 0; i < C.totalWaves + 6; i++) {
            freshPool.push(Bank.generateWave(grade, topic, baseSeed + i * 31, { waveIndex: i, skillWeights: weights }));
        }

        const missedWaves = [];
        if (practiceMissedMode && window.ArcadeProfile && window.ArcadeProfile.getMissedItems) {
            const rawMissed = window.ArcadeProfile.getMissedItems('math_tanks') || [];
            for (let i = 0; i < rawMissed.length; i++) {
                const entry = rawMissed[i];
                const wave = entry && entry.meta && Bank.reconstruct ? Bank.reconstruct(entry.meta) : null;
                if (wave) {
                    wave._missedKey = entry.key || entry.item;
                    missedWaves.push(wave);
                }
            }
        }

        let list;
        if (window.ArcadeShell && typeof window.ArcadeShell.buildPacedQueue === 'function') {
            list = window.ArcadeShell.buildPacedQueue({
                gameId: 'math_tanks',
                grade,
                count: C.totalWaves,
                freshItems: freshPool,
                missedItems: missedWaves,
                resolveDueItem: (entry) => (entry && entry.meta && Bank.reconstruct ? Bank.reconstruct(entry.meta) : null),
                resolveKey: (w) => (w && w.key) || '',
                skillIds: MATH_TANKS_SKILL_IDS,
                practiceMode: practiceMissedMode
            });
        } else {
            list = missedWaves.concat(freshPool).slice(0, C.totalWaves);
        }

        for (let i = 0; list.length < C.totalWaves && i < freshPool.length; i++) {
            if (!list.includes(freshPool[i])) list.push(freshPool[i]);
        }

        return list;
    }

    function clearCoachTimer() {
        if (state.coachTimerId) {
            shell.clearTimer(state.coachTimerId);
            state.coachTimerId = null;
        }
    }

    function resetKeys() {
        state.keys.up = false;
        state.keys.down = false;
        state.keys.left = false;
        state.keys.right = false;
        state.keys.fire = false;
    }

    function updateCoachStrip(msg, kind) {
        clearCoachTimer();
        els.coachStrip.classList.remove('good', 'warn');
        if (kind === 'good' || kind === 'warn') {
            els.coachStrip.classList.add(kind);
        }
        els.coachText.textContent = msg;
        state.coachTimerId = shell.setTimeout(() => {
            els.coachStrip.classList.remove('good', 'warn');
            els.coachText.textContent = 'Blast all enemy tanks, then drive into the matching Armory Blast Door!';
            state.coachTimerId = null;
        }, C.coachStripMs);
    }

    function updateHud() {
        const g = state.game;
        if (!g) return;
        const totalWavesForRun = state.isPracticeDrill && state.waves.length > 0 ? state.waves.length : C.totalWaves;
        els.hudHearts.textContent = `${g.player.hearts}/${g.player.maxHearts}`;
        els.hudShields.textContent = `${g.baseShields}/${g.maxBaseShields}`;
        els.hudWave.textContent = `${Math.min(totalWavesForRun, g.waveIndex + 1)}/${totalWavesForRun}`;
        els.hudStreak.textContent = String(g.stats.streak);

        const activePu = [];
        if (g.activePowerUp && POWERUP_LABELS[g.activePowerUp]) {
            activePu.push(POWERUP_LABELS[g.activePowerUp]);
        }
        if (g.timers.freeze > 0) activePu.push(`⏱️ ${Math.ceil(g.timers.freeze)}s`);
        if (g.timers.turbo > 0 && g.activePowerUp !== 'turbo' && g.activePowerUp !== 'overcharge') {
            activePu.push(`⚡ ${Math.ceil(g.timers.turbo)}s`);
        }
        if (g.baseSteelActive) {
            activePu.push('🧱 Base Steel');
        } else if (g.timers.fortress > 0) {
            activePu.push(`🧱 Steel ${Math.ceil(g.timers.fortress)}s`);
        }
        if (activePu.length > 0) {
            els.hudPowerup.textContent = activePu.join(' | ');
            els.hudPowerup.classList.remove('hidden');
        } else {
            els.hudPowerup.classList.add('hidden');
        }

        const ws = g.waveState;
        if (ws) {
            const stage = Logic.STAGES[g.stageIndex];
            els.stageBadge.textContent = `STAGE ${g.stageIndex + 1}: ${stage ? stage.name.toUpperCase() : ''}`;

            if (els.missionBanner) {
                els.missionBanner.classList.remove('phase-combat', 'phase-armory', 'phase-boss');
            }

            if (g.phase === 'armory_doors') {
                if (els.missionBanner) els.missionBanner.classList.add('phase-armory');
                const mappedPrompt = formatArmoryPrompt(ws.prompt).slice(0, 44);
                els.missionPrompt.textContent = `ARMORY DOORS: ${mappedPrompt}`;
                if (ws.waveType === 'sweep' || ws.targetsNeeded > 1) {
                    els.targetsLeft.textContent = `Targets Left: ${ws.targetsLeft}/${ws.targetsNeeded}`;
                    els.targetsLeft.classList.remove('hidden');
                } else {
                    els.targetsLeft.classList.add('hidden');
                }
            } else if (g.phase === 'boss_phase_1' || g.phase === 'boss_phase_2') {
                if (els.missionBanner) els.missionBanner.classList.add('phase-boss');
                const aliveCount = g.enemies.filter((e) => e.alive).length;
                els.missionPrompt.textContent = g.phase === 'boss_phase_1'
                    ? `BOSS PHASE 1: ${aliveCount} TANKS LEFT`
                    : `BOSS PHASE 2: ENRAGED COMMANDER (${aliveCount} LEFT)`;
                els.targetsLeft.classList.add('hidden');
            } else {
                if (els.missionBanner) els.missionBanner.classList.add('phase-combat');
                const aliveCount = g.enemies.filter((e) => e.alive).length;
                els.missionPrompt.textContent = g.phase === 'wave_transition'
                    ? 'WAVE CLEAR!'
                    : `COMBAT: ${aliveCount} TANKS LEFT`;
                els.targetsLeft.classList.add('hidden');
            }
        }
    }

    function loadCurrentWave() {
        const g = state.game;
        if (!g) return;
        const waveData = state.waves[g.waveIndex] || Bank.generateWave(g.grade, els.topicSelect.value, Date.now());
        const isBoss = !state.isPracticeDrill && g.waveIndex === C.totalWaves - 1 && g.mode === 'arcade';
        const stageIdx = Math.min(Logic.STAGES.length - 1, Math.floor(g.waveIndex / C.wavesPerStage));
        Logic.loadWave(g, waveData, {
            stageIndex: stageIdx,
            isBossWave: isBoss,
            practiceDrill: state.isPracticeDrill
        });

        if (isBoss) {
            sound.bgmController.setTrack('boss');
            sound.playBossAlert();
        } else {
            sound.bgmController.setTrack('castle');
        }
        if (sound.bgmEnabled) sound.bgmController.start();

        if (window.ArcadeShell.updateFastTrackHud) {
            const ft = !state.isPracticeDrill
                && window.ArcadeProfile
                && window.ArcadeProfile.isFastTrackActive
                ? window.ArcadeProfile.isFastTrackActive(waveData.skillId, String(g.grade))
                : false;
            window.ArcadeShell.updateFastTrackHud(ft);
        }

        updateHud();
        if (Array.isArray(g.events) && g.events.length > 0) {
            const initEvents = g.events.slice();
            g.events = [];
            handleEvents(initEvents);
        }
    }

    function finishGame(victory) {
        stopLoop();
        clearCoachTimer();
        resetKeys();
        sound.bgmController.stop();
        sound.stopSpeech();
        if (window.ArcadeShell.updateFastTrackHud) {
            window.ArcadeShell.updateFastTrackHud(false);
        }

        const g = state.game;
        const summary = Logic.getRunSummary(g);
        if (victory) sound.playVictory();
        else sound.playDefeat();

        let sessionRes = null;
        if (!state.isPracticeDrill && window.ArcadeProfile && window.ArcadeProfile.recordSession) {
            sessionRes = window.ArcadeProfile.recordSession({
                gameId: 'math_tanks',
                grade: String(g.grade),
                accuracy: summary.accuracy,
                score: summary.correctShots * 100,
                missedItems: summary.missedItems,
                bossDefeated: summary.bossDefeated,
                badgeId: summary.completed && summary.attempts >= 4 ? 'math_tanks' : null,
                completed: summary.completed,
                attempts: summary.attempts,
                skillBreakdown: practiceMissedMode ? undefined : summary.skillBreakdown,
                standardBreakdown: practiceMissedMode ? undefined : summary.standardBreakdown,
                scheduleUpdates: (!practiceMissedMode && Array.isArray(summary.scheduleUpdates) && summary.scheduleUpdates.length > 0)
                    ? summary.scheduleUpdates
                    : null
            });
        }

        const totalWavesForRun = state.isPracticeDrill && state.waves.length > 0 ? state.waves.length : C.totalWaves;
        els.endTitle.textContent = victory ? '🏆 MISSION COMPLETE!' : '🛡️ BASE BREACHED!';
        els.endSubtitle.textContent = state.isPracticeDrill
            ? `Practice Drill complete (${totalWavesForRun} missed Armory waves)!`
            : (victory
                ? (g.mode === 'relaxed'
                    ? `Relaxed Patrol complete across all ${totalWavesForRun} waves!`
                    : `Commander Tank defeated across all ${totalWavesForRun} waves!`)
                : `Defended ${g.waveIndex + 1} waves. Review missed targets and deploy again!`);
        els.endWaves.textContent = `${Math.min(totalWavesForRun, g.waveIndex + (victory ? 1 : 0))}/${totalWavesForRun}`;
        els.endAcc.textContent = `${summary.accuracy}%`;
        els.endStreak.textContent = String(summary.maxStreak);
        els.endStars.textContent = state.isPracticeDrill ? '+0 ⭐ (Drill)' : `+${(sessionRes && sessionRes.starsEarned) || 0} ⭐`;

        state.lastMissedItems = summary.missedItems.slice();
        if (summary.missedItems.length > 0) {
            els.endMissedWrap.classList.remove('hidden');
            els.endMissedList.innerHTML = '';
            summary.missedItems.slice(0, 6).forEach((m) => {
                const row = document.createElement('div');
                row.textContent = `• ${formatArmoryPrompt(m.prompt)} — ${m.answer}`;
                els.endMissedList.appendChild(row);
            });
            els.practiceDrillBtn.classList.remove('hidden');
        } else {
            els.endMissedWrap.classList.add('hidden');
            els.practiceDrillBtn.classList.add('hidden');
        }

        shell.end({ victory });
        if (shell.renderFarmRewardBar) {
            shell.renderFarmRewardBar(sessionRes || {});
        }
    }

    function clearWaveIfClean() {
        if (state.isPracticeDrill) return;
        const clearedWave = state.waves[state.game.waveIndex];
        if (practiceMissedMode && state.game.stats.wrongInWave === 0 && clearedWave && window.ArcadeProfile && window.ArcadeProfile.clearMissedItem) {
            window.ArcadeProfile.clearMissedItem('math_tanks', clearedWave._missedKey || clearedWave.key);
        }
    }

    const FX = window.ArcadeFX || null;
    if (FX) {
        FX.bindToggle('graphics-toggle', { compact: true });
    }

    function pushSpark(spark) {
        if (state.sparks.length >= 24) state.sparks.shift();
        state.sparks.push(spark);
    }

    function handleEvents(events) {
        for (let i = 0; i < events.length; i++) {
            const ev = events[i];
            if (ev.type === 'tank_fire' || ev.type === 'tank_brick' || ev.type === 'tank_steel' || ev.type === 'tank_ricochet' || ev.type === 'tank_pop' || ev.type === 'tank_powerup' || ev.type === 'tank_door_open') {
                sound.playAction(ev.type);
            }
            if (ev.type === 'tank_armor_hit') {
                sound.playAction('tank_steel');
                pushSpark({ x: ev.x, y: ev.y, ttl: 0.22, color: '#93c5fd' });
            }
            if (ev.type === 'tank_pop' || ev.type === 'tank_ricochet') {
                if (!(ev.type === 'tank_pop' && FX && FX.getMode() !== 'rich')) {
                    pushSpark({ x: ev.x, y: ev.y, ttl: 0.25, color: ev.type === 'tank_pop' ? '#fde047' : '#f87171' });
                }
            }
            if (ev.type === 'armory_doors_open') {
                updateHud();
                if (sound.voiceEnabled && state.game && state.game.waveState) {
                    const speech = formatArmorySpeech(state.game.waveState.speechText || state.game.waveState.prompt);
                    if (speech) sound.speak(speech, false);
                }
            }
            if (ev.type === 'armory_door_correct') {
                sound.playAction('tank_pop');
                pushSpark({ x: ev.x, y: ev.y, ttl: 0.28, color: '#34d399' });
                if (FX) {
                    const shieldEl = document.getElementById('hud-shields');
                    const streakEl = document.getElementById('hud-streak');
                    FX.burstAtElement(shieldEl, 'star');
                    FX.flyToTarget(document.getElementById('hud-wave'), shieldEl, { icon: '🛡️', count: 2 });
                    if (state.game && state.game.stats.streak >= 2) {
                        FX.floatAtElement(streakEl, `🔥 ${state.game.stats.streak}x!`);
                    }
                }
                if (state.game && state.game.stats.streak >= 2) {
                    sound.playStreak(state.game.stats.streak);
                }
            }
            if (ev.type === 'armory_door_wrong') {
                pushSpark({ x: ev.x, y: ev.y, ttl: 0.25, color: '#f87171' });
                if (FX) FX.react(document.getElementById('hud'), 'shake');
            }
            if (ev.type === 'armory_reward') {
                updateHud();
                if (FX) FX.floatAtElement(document.getElementById('hud-shields'), '+ARMORY!');
            }
            if (ev.type === 'boss_defeated') {
                pushSpark({ x: ev.x, y: ev.y, ttl: 0.35, color: '#fde047' });
                if (FX) FX.burstAtElement(document.getElementById('hud-wave'), 'confetti');
            }
            if (ev.type === 'ready_next_wave') {
                sound.stopSpeech();
                clearWaveIfClean();
                if (state.isPracticeDrill && state.game.waveIndex + 1 >= state.waves.length) {
                    state.game.status = 'victory';
                    finishGame(true);
                    return;
                }
                state.game.waveIndex += 1;
                loadCurrentWave();
            } else if (ev.type === 'victory') {
                clearWaveIfClean();
                if (FX) FX.burstAtElement(document.getElementById('hud-wave'), 'confetti');
                finishGame(true);
                return;
            } else if (ev.type === 'defeat') {
                finishGame(false);
                return;
            } else if (ev.type === 'boss_phase_2') {
                sound.playBossAlert();
                updateHud();
            }
        }
        if (state.game && state.game.coachMessage) {
            updateCoachStrip(state.game.coachMessage.text, state.game.coachMessage.kind);
            state.game.coachMessage = null;
        }
    }

    function drawTile(col, row, tile) {
        const t = C.tilePx;
        const x = col * t;
        const y = row * t;
        if (tile === TILE.EMPTY) return;

        if (tile === TILE.BASE) {
            if (sprites.base._ready) {
                ctx.drawImage(sprites.base, x + 2, y + 2, t - 4, t - 4);
            } else {
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(x + 6, y + 6, t - 12, t - 12);
            }
            return;
        }

        if (tile === TILE.BUSH) {
            if (sprites.tiles._ready) {
                ctx.save();
                ctx.globalAlpha = 0.88;
                ctx.drawImage(sprites.tiles, 192, 0, 64, 64, x, y, t, t);
                ctx.restore();
            } else {
                ctx.fillStyle = 'rgba(22, 101, 52, 0.78)';
                ctx.fillRect(x + 2, y + 2, t - 4, t - 4);
                ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
                ctx.fillRect(x + 8, y + 8, t - 16, t - 16);
            }
            return;
        }

        if (sprites.tiles._ready) {
            let sx = 0;
            if (tile === TILE.BRICK || tile === TILE.BRICK_DAMAGED) sx = 0;
            else if (tile === TILE.STEEL) sx = 64;
            else if (tile === TILE.WATER) sx = 128;
            ctx.drawImage(sprites.tiles, sx, 0, 64, 64, x, y, t, t);
            if (tile === TILE.BRICK_DAMAGED) {
                ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
                ctx.fillRect(x, y, t, t);
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x + 8, y + 10);
                ctx.lineTo(x + 22, y + 24);
                ctx.lineTo(x + 14, y + 38);
                ctx.moveTo(x + 34, y + 12);
                ctx.lineTo(x + 26, y + 28);
                ctx.stroke();
            }
            return;
        }

        if (tile === TILE.BRICK || tile === TILE.BRICK_DAMAGED) {
            ctx.fillStyle = tile === TILE.BRICK ? '#b45309' : '#78350f';
            ctx.fillRect(x + 1, y + 1, t - 2, t - 2);
        } else if (tile === TILE.STEEL) {
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(x + 1, y + 1, t - 2, t - 2);
        } else if (tile === TILE.WATER) {
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(x, y, t, t);
        }
    }

    function drawRotatedSprite(img, cx, cy, size, dir, fallbackColor) {
        ctx.save();
        ctx.translate(cx, cy);
        let angle = 0;
        if (dir === 'right') angle = Math.PI / 2;
        else if (dir === 'down') angle = Math.PI;
        else if (dir === 'left') angle = -Math.PI / 2;
        ctx.rotate(angle);
        if (img && img._ready) {
            ctx.drawImage(img, -size / 2, -size / 2, size, size);
        } else {
            ctx.fillStyle = fallbackColor;
            ctx.fillRect(-size / 2, -size / 2, size, size);
        }
        ctx.restore();
    }

    function drawRoundedPill(x, y, w, h, r, fill, stroke) {
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, r);
        } else {
            ctx.rect(x, y, w, h);
        }
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }

    function renderArena() {
        const g = state.game;
        if (!g) return;
        const w = els.canvas.width;
        const h = els.canvas.height;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);

        // Subtle 48px lane grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let c = 1; c < C.cols; c++) {
            const gx = c * C.tilePx + 0.5;
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, h);
        }
        for (let r = 1; r < C.rows; r++) {
            const gy = r * C.tilePx + 0.5;
            ctx.moveTo(0, gy);
            ctx.lineTo(w, gy);
        }
        ctx.stroke();

        // 1. Base & solid terrain (below tanks)
        for (let r = 0; r < C.rows; r++) {
            for (let c = 0; c < C.cols; c++) {
                const tile = g.grid[r][c];
                if (tile !== TILE.BUSH) {
                    drawTile(c, r, tile);
                }
            }
        }

        // 2. Power-up crate
        if (g.crate) {
            if (sprites.crate._ready) {
                ctx.drawImage(sprites.crate, g.crate.x - 18, g.crate.y - 18, 36, 36);
            } else {
                drawRoundedPill(g.crate.x - 16, g.crate.y - 16, 32, 32, 6, '#fde047', '#0f172a');
            }
        }

        // 3. Player tank
        const blink = g.player.invulnTimer > 0 && Math.floor(g.player.invulnTimer * 12) % 2 === 0;
        if (!blink) {
            drawRotatedSprite(sprites.player, g.player.x, g.player.y, 44, g.player.dir, '#22c55e');
        }

        // 4. Enemy tanks (100% text-free: standard, scout, heavy, 2-phase boss)
        for (let i = 0; i < g.enemies.length; i++) {
            const e = g.enemies[i];
            if (!e.alive) continue;
            if (g.timers.spawnTelegraph > 0) {
                const blink = Math.floor(g.timers.spawnTelegraph * 14) % 2 === 0;
                ctx.save();
                ctx.globalAlpha = blink ? 0.95 : 0.4;
                ctx.strokeStyle = blink ? '#fde047' : '#38bdf8';
                ctx.lineWidth = blink ? 2.5 : 1.5;
                const inset = blink ? 18 : 13;
                ctx.strokeRect(e.x - inset, e.y - inset, inset * 2, inset * 2);
                ctx.beginPath();
                ctx.moveTo(e.x - 8, e.y);
                ctx.lineTo(e.x + 8, e.y);
                ctx.moveTo(e.x, e.y - 8);
                ctx.lineTo(e.x, e.y + 8);
                ctx.stroke();
                ctx.restore();
            } else {
                const spr = e.isBoss ? sprites.boss : sprites.enemy;
                const sz = e.isBoss ? 50 : (e.type === 'scout' ? 38 : (e.type === 'heavy' ? 46 : 44));

                if (e.isBoss && e.enraged) {
                    ctx.save();
                    ctx.strokeStyle = '#f43f5e';
                    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(e.x, e.y, 29, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                } else if (e.type === 'scout') {
                    ctx.save();
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(e.x, e.y, 21, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                } else if (e.type === 'heavy') {
                    ctx.save();
                    ctx.strokeStyle = '#94a3b8';
                    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
                    ctx.lineWidth = 2.5;
                    ctx.fillRect(e.x - 23, e.y - 23, 46, 46);
                    ctx.strokeRect(e.x - 23, e.y - 23, 46, 46);
                    ctx.restore();
                }

                const fallbackColor = e.isBoss ? '#f43f5e' : (e.type === 'scout' ? '#38bdf8' : (e.type === 'heavy' ? '#64748b' : '#ef4444'));
                drawRotatedSprite(spr, e.x, e.y, sz, e.dir, fallbackColor);

                // Visual-only HP indicators (zero text) for Heavy (2-HP) & Commander Boss
                if (e.isBoss) {
                    const barW = 44;
                    const barH = 6;
                    const bx = e.x - barW / 2;
                    const by = Math.max(4, e.y - 31);
                    ctx.fillStyle = '#0f172a';
                    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
                    const segW = (barW - 2) / Math.max(1, e.maxHp || 2);
                    for (let hpIdx = 0; hpIdx < (e.maxHp || 2); hpIdx++) {
                        ctx.fillStyle = hpIdx < e.hp ? (e.enraged ? '#f43f5e' : '#fbbf24') : '#334155';
                        ctx.fillRect(bx + hpIdx * (segW + 2), by, segW, barH);
                    }
                } else if (e.type === 'heavy' && (e.maxHp || 2) > 1) {
                    const py = Math.max(4, e.y - 27);
                    for (let hpIdx = 0; hpIdx < e.maxHp; hpIdx++) {
                        ctx.fillStyle = hpIdx < e.hp ? '#38bdf8' : '#334155';
                        ctx.strokeStyle = '#0f172a';
                        ctx.lineWidth = 1;
                        const px = e.x - 10 + hpIdx * 11;
                        ctx.fillRect(px, py, 9, 5);
                        ctx.strokeRect(px, py, 9, 5);
                    }
                }
            }
        }

        // 5. Bullets & pellets
        ctx.fillStyle = '#fde047';
        for (let i = 0; i < g.bullets.length; i++) {
            const b = g.bullets[i];
            ctx.beginPath();
            ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#fb7185';
        for (let i = 0; i < g.pellets.length; i++) {
            const p = g.pellets[i];
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // 6. Bush canopy (drawn OVER tanks, UNDER badges)
        for (let r = 0; r < C.rows; r++) {
            for (let c = 0; c < C.cols; c++) {
                if (g.grid[r][c] === TILE.BUSH) {
                    drawTile(c, r, TILE.BUSH);
                }
            }
        }

        // 7. Procedural Top-Wall Armory Blast Doors (open / claimed / shuttered + 0.25s lock-in ring)
        if ((g.phase === 'armory_doors' || g.phase === 'wave_transition') && Array.isArray(g.armoryDoors) && g.armoryDoors.length > 0) {
            for (let i = 0; i < g.armoryDoors.length; i++) {
                const door = g.armoryDoors[i];
                const dx = door.x;
                const dy = door.y;

                // Glowing bay along top wall
                const bayFill = door.state === 'claimed'
                    ? '#064e3b'
                    : (door.state === 'shuttered' ? '#1e293b' : '#0c4a6e');
                const bayStroke = door.state === 'claimed'
                    ? '#10b981'
                    : (door.state === 'shuttered' ? '#64748b' : '#38bdf8');
                drawRoundedPill(dx - 22, dy - 22, 44, 44, 7, bayFill, bayStroke);

                if (door.state === 'open') {
                    // Inner glowing bay chevron
                    ctx.save();
                    ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(dx - 8, dy + 4);
                    ctx.lineTo(dx, dy - 6);
                    ctx.lineTo(dx + 8, dy + 4);
                    ctx.stroke();
                    ctx.restore();
                } else if (door.state === 'shuttered') {
                    // Diagonal shutter bars
                    ctx.save();
                    ctx.strokeStyle = '#475569';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(dx - 16, dy - 10);
                    ctx.lineTo(dx + 16, dy - 10);
                    ctx.moveTo(dx - 16, dy);
                    ctx.lineTo(dx + 16, dy);
                    ctx.moveTo(dx - 16, dy + 10);
                    ctx.lineTo(dx + 16, dy + 10);
                    ctx.stroke();
                    ctx.restore();
                }

                // 0.25s lock-in progress ring
                if (door.state === 'open' && door.lockProgress > 0) {
                    ctx.save();
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(dx, dy, 21, -Math.PI / 2, -Math.PI / 2 + Math.min(1, door.lockProgress) * Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }

                // Uniform neutral high-contrast answer pill below bay
                const bx = Math.max(28, Math.min(w - 28, dx));
                const by = dy + 32;
                const pillFill = door.state === 'claimed'
                    ? '#d1fae5'
                    : (door.state === 'shuttered' ? '#cbd5e1' : '#f8fafc');
                if (door.glyph) {
                    drawRoundedPill(bx - 20, by - 20, 40, 40, 8, pillFill, '#0f172a');
                    drawGeometryGlyph(ctx, door.glyph, bx, by, 28);
                } else {
                    drawRoundedPill(bx - 24, by - 12, 48, 24, 7, pillFill, '#0f172a');
                    ctx.fillStyle = '#0f172a';
                    ctx.font = 'bold 16px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(String(door.label || '').slice(0, 4), bx, by + 1);
                }

                // Claimed ✓ or Shuttered ✗ indicator
                if (door.state === 'claimed') {
                    ctx.fillStyle = '#34d399';
                    ctx.font = 'bold 20px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('✓', dx, dy + 1);
                } else if (door.state === 'shuttered') {
                    ctx.fillStyle = '#dc2626';
                    ctx.font = 'bold 20px system-ui, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText('✗', dx, dy + 1);
                }
            }
        }

        // 8. Pop / ricochet sparks
        for (let i = state.sparks.length - 1; i >= 0; i--) {
            const s = state.sparks[i];
            ctx.strokeStyle = s.color;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(s.x, s.y, Math.max(0, (0.28 - s.ttl) * 70), 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    function frame(ts) {
        if (!state.game) return;
        const dt = state.lastTs ? Math.min(0.05, (ts - state.lastTs) / 1000) : 0.016;
        state.lastTs = ts;

        for (let i = state.sparks.length - 1; i >= 0; i--) {
            state.sparks[i].ttl -= dt;
            if (state.sparks[i].ttl <= 0) state.sparks.splice(i, 1);
        }

        const events = Logic.step(state.game, dt, state.keys);
        if (events.length > 0) {
            handleEvents(events);
        }
        if (!state.game || state.game.status === 'victory' || state.game.status === 'defeat') {
            return;
        }
        updateHud();
        renderArena();
        state.rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
        stopLoop();
        state.lastTs = 0;
        state.rafId = requestAnimationFrame(frame);
    }

    function stopLoop() {
        if (state.rafId !== null) {
            cancelAnimationFrame(state.rafId);
            state.rafId = null;
        }
    }

    function startMission(isDrill) {
        stopLoop();
        clearCoachTimer();
        resetKeys();
        sound.stopSpeech();
        state.isPracticeDrill = Boolean(isDrill);
        const grade = Number(els.gradeSelect.value) || 4;
        const topic = els.topicSelect.value || 'mixed';
        const mode = els.modeSelect.value === 'relaxed' ? 'relaxed' : 'arcade';

        state.game = Logic.createGame({ grade, mode });
        state.waves = buildWaveList(grade, topic);
        state.sparks = [];
        sound.playGameStart('horn');
        loadCurrentWave();
        renderArena();
        startLoop();
    }

    function returnToMenu() {
        stopLoop();
        clearCoachTimer();
        resetKeys();
        state.sparks = [];
        sound.bgmController.stop();
        sound.stopSpeech();
        if (window.ArcadeShell.updateFastTrackHud) {
            window.ArcadeShell.updateFastTrackHud(false);
        }
        state.isPracticeDrill = false;
        state.pendingPracticeDrill = false;
        state.game = null;
        updateBestBanner();
    }

    function updateBestBanner() {
        if (!window.ArcadeProfile || !window.ArcadeProfile.getProfile) return;
        const prof = window.ArcadeProfile.getProfile();
        const gStats = prof && prof.games && prof.games.math_tanks;
        const best = gStats ? (gStats.bestScore || 0) : 0;
        const acc = gStats ? (gStats.bestAcc || gStats.bestAccuracy || 0) : 0;
        els.bestBanner.textContent = `BEST: ${best} PTS | ${acc}% ACC`;
    }

    const shell = window.ArcadeShell.create({
        gameId: 'math_tanks',
        modalMode: 'hidden',
        sound,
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
            gradeSelect: els.gradeSelect,
            practiceBanner: els.practiceBanner
        },
        canPause() {
            const s = shell.getState();
            return s === 'PLAYING' || s === 'PAUSED';
        },
        onStart() {
            const isDrill = state.pendingPracticeDrill;
            state.pendingPracticeDrill = false;
            startMission(isDrill);
        },
        onRestart() {
            state.pendingPracticeDrill = false;
            startMission(false);
        },
        onPause() {
            stopLoop();
            clearCoachTimer();
            resetKeys();
            sound.bgmController.stop();
            sound.stopSpeech();
        },
        onResume() {
            if (sound.bgmEnabled) sound.bgmController.start();
            startLoop();
        },
        onReturnToMenu() {
            returnToMenu();
        }
    });

    function handleKey(e, isDown) {
        const k = e.key;
        if (k === 'ArrowUp' || k === 'w' || k === 'W') state.keys.up = isDown;
        else if (k === 'ArrowDown' || k === 's' || k === 'S') state.keys.down = isDown;
        else if (k === 'ArrowLeft' || k === 'a' || k === 'A') state.keys.left = isDown;
        else if (k === 'ArrowRight' || k === 'd' || k === 'D') state.keys.right = isDown;
        else if (k === ' ') {
            state.keys.fire = isDown;
            if (isDown && shell.getState() === 'PLAYING') e.preventDefault();
        }
    }

    document.addEventListener('keydown', (e) => {
        if ((e.key === 'p' || e.key === 'P') && (shell.getState() === 'PLAYING' || shell.getState() === 'PAUSED')) {
            e.preventDefault();
            shell.togglePause();
            return;
        }
        handleKey(e, true);
    });
    document.addEventListener('keyup', (e) => handleKey(e, false));

    els.speakBtn.addEventListener('click', () => {
        if (state.game && state.game.waveState) {
            const raw = state.game.waveState.speechText || state.game.waveState.prompt;
            sound.speak(formatArmorySpeech(raw), true);
        }
    });

    els.autoReadToggle.addEventListener('click', () => {
        sound.voiceEnabled = !sound.voiceEnabled;
        els.autoReadToggle.classList.toggle('active', sound.voiceEnabled);
        els.autoReadToggle.setAttribute('aria-pressed', String(sound.voiceEnabled));
        els.autoReadToggle.textContent = sound.voiceEnabled ? '🗣️ Auto-Read: On' : '🗣️ Auto-Read: Off';
        if (!sound.voiceEnabled) sound.stopSpeech();
    });

    els.bgmToggle.addEventListener('click', () => {
        sound.bgmEnabled = !sound.bgmEnabled;
        els.bgmToggle.classList.toggle('active', sound.bgmEnabled);
        els.bgmToggle.setAttribute('aria-pressed', String(sound.bgmEnabled));
        if (sound.bgmEnabled && shell.getState() === 'PLAYING') sound.bgmController.start();
        else sound.bgmController.stop();
    });

    els.soundToggle.addEventListener('click', () => {
        sound.soundEnabled = !sound.soundEnabled;
        els.soundToggle.classList.toggle('active', sound.soundEnabled);
        els.soundToggle.setAttribute('aria-pressed', String(sound.soundEnabled));
    });

    els.practiceDrillBtn.addEventListener('click', () => {
        state.pendingPracticeDrill = true;
        shell.start();
    });

    if (practiceMissedMode && shell.updatePracticeBanner) {
        shell.updatePracticeBanner({ gameId: 'math_tanks', active: true });
    }
    // Stub renderFarmRewardBar check in case ArcadeShell didn't attach it in unit mocks
    void (typeof shell.renderFarmRewardBar === 'function');
    updateBestBanner();
})();
