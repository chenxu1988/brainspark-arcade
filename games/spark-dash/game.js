(function () {
    'use strict';

    const GAME_ID = 'spark_dash';
    const FORKS_PER_RUN = 10;
    const ASSET_BASE = '../../assets/spark-dash/';

    const Engine = window.SparkDashEngine;
    const Curriculum = window.SparkDashCurriculum;
    const C = Engine.ENGINE_CONSTANTS;

    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    const elScore = document.getElementById('hud-score');
    const elRings = document.getElementById('hud-rings');
    const elRingsPill = document.getElementById('hud-rings-pill');
    const elFork = document.getElementById('hud-fork');
    const elStreak = document.getElementById('hud-streak');
    const elHudZone = document.getElementById('hud-zone');
    const elHudAct = document.getElementById('hud-act');
    const elHudModeBadge = document.getElementById('hud-mode-badge');
    const elMenuZoneBadge = document.getElementById('menu-zone-badge');
    const elZoneSelect = document.getElementById('zone-select');
    const elGradeSelect = document.getElementById('grade-select');
    const elModeSelect = document.getElementById('mode-select');
    const elBestBanner = document.getElementById('best-banner');
    const elSpeakBtn = document.getElementById('speak-btn');
    const elAutoReadToggle = document.getElementById('auto-read-toggle');
    const elBgmToggle = document.getElementById('bgm-toggle');
    const elSoundToggle = document.getElementById('sound-toggle');
    const elGfxToggle = document.getElementById('gfx-toggle');

    const SUBJECT_PILLS = Object.freeze({
        math: { label: 'MATH', bg: '#047857', fg: '#ecfdf5' },
        ela: { label: 'ELA', bg: '#1d4ed8', fg: '#eff6ff' },
        science: { label: 'SCI', bg: '#7c3aed', fg: '#f5f3ff' },
        history: { label: 'HIST', bg: '#b45309', fg: '#fffbeb' }
    });

    const elDetourBanner = document.getElementById('detour-banner');
    const elDetourAnswer = document.getElementById('detour-answer');
    const elDetourExplain = document.getElementById('detour-explain');
    const elDetourNextBtn = document.getElementById('detour-next-btn');

    const elEndTitle = document.getElementById('end-title');
    const elEndSubtitle = document.getElementById('end-subtitle');
    const elEndScore = document.getElementById('end-score');
    const elEndAcc = document.getElementById('end-acc');
    const elEndRings = document.getElementById('end-rings');
    const elEndRingBonus = document.getElementById('end-ring-bonus');
    const elEndStreak = document.getElementById('end-streak');
    const elEndStars = document.getElementById('end-stars');
    const elEndMissedWrap = document.getElementById('end-missed-wrap');
    const elEndMissedList = document.getElementById('end-missed-list');
    const elPracticeDrillBtn = document.getElementById('practice-drill-btn');
    const elPracticeBanner = document.getElementById('practice-banner');
    const elEndScreen = document.getElementById('end-screen');
    const elFarmRewardBar = document.getElementById('farm-reward-bar');

    // Acts 1-2 use bgm-spark-dash.mp3 with upbeat ChiptuneSequencer fallback; Act 3 Boss Chase switches to bgm-boss.mp3.
    const BGM_TRACKS = {
        zone: {
            src: '../../assets/audio/bgm-spark-dash.mp3',
            volume: 0.28,
            bpm: 152,
            drums: true,
            leadWave: 'square',
            bassWave: 'triangle',
            leadVol: 0.036,
            bassVol: 0.028,
            lead: [
                'E5', 'G5', 'B5', 'A5', 'G5', 'E5', 'D5', 'E5',
                'F5', 'A5', 'C6', 'B5', 'A5', 'G5', 'F5', 'D5'
            ],
            bass: [
                'C3', 'C3', 'G2', 'G2', 'A2', 'A2', 'E2', 'E2',
                'F2', 'F2', 'C3', 'C3', 'G2', 'G2', 'G2', 'B2'
            ]
        },
        boss: {
            src: '../../assets/audio/bgm-boss.mp3',
            volume: 0.30,
            bpm: 148,
            drums: true,
            leadWave: 'sawtooth',
            bassWave: 'triangle',
            lead: ['E5', 'E5', 'G5', 'E5', 'A5', null, 'G5', 'Fs5', 'E5', 'D5', 'C5', 'B4', 'E5', null, 'B4', null],
            bass: ['E2', 'E3', 'E2', 'E3', 'A2', 'A3', 'B2', 'B3']
        }
    };

    const ACT3_START_FORK_INDEX = C.actForkCounts[0] + C.actForkCounts[1];

    const sound = window.ArcadeAudio && window.ArcadeAudio.BaseSoundManager
        ? new window.ArcadeAudio.BaseSoundManager(BGM_TRACKS, 'zone')
        : null;

    // Zone visual themes: sky gradient for Performance mode / fallback, midground silhouettes, foreground track
    const ZONE_THEMES = Object.freeze({
        emerald_circuit: {
            backdrop: 'zone-emerald-circuit.jpg',
            skyTop: '#072227',
            skyMid: '#0b3b49',
            skyBot: '#064e3b',
            midColor: '#0c4a55',
            midAccent: '#14b8a6',
            groundTop: '#10b981',
            groundDark: '#065f46',
            groundAlt: '#047857'
        },
        cloudspire_library: {
            backdrop: 'zone-cloudspire-library.jpg',
            skyTop: '#0c4a6e',
            skyMid: '#0284c7',
            skyBot: '#92400e',
            midColor: '#1e3a5f',
            midAccent: '#fbbf24',
            groundTop: '#f59e0b',
            groundDark: '#78350f',
            groundAlt: '#92400e'
        },
        volt_canyon: {
            backdrop: 'zone-volt-canyon.jpg',
            skyTop: '#1e3a8a',
            skyMid: '#7c2d12',
            skyBot: '#431407',
            midColor: '#5c1f0e',
            midAccent: '#22d3ee',
            groundTop: '#f97316',
            groundDark: '#7c2d12',
            groundAlt: '#9a3412'
        },
        sunstone_ruins: {
            backdrop: 'zone-sunstone-ruins.jpg',
            skyTop: '#312e81',
            skyMid: '#78350f',
            skyBot: '#451a03',
            midColor: '#581c0c',
            midAccent: '#fde047',
            groundTop: '#eab308',
            groundDark: '#713f12',
            groundAlt: '#854d0e'
        },
        starlight_speedway: {
            backdrop: 'zone-starlight-speedway.jpg',
            skyTop: '#020617',
            skyMid: '#1e1b4b',
            skyBot: '#312e81',
            midColor: '#17153b',
            midAccent: '#e879f9',
            groundTop: '#38bdf8',
            groundDark: '#0f172a',
            groundAlt: '#1e293b'
        }
    });

    // PLAT-9 sprite & backdrop manifest
    const SPRITE_FILES = Object.freeze({
        boltHero: 'bolt-hero.png',
        boltRun1: 'bolt-run-1.png',
        boltRun2: 'bolt-run-2.png',
        boltRun3: 'bolt-run-3.png',
        boltSpinOrb: 'bolt-spin-orb.png',
        boltMachBoost: 'bolt-mach-boost.png',
        boltHurt: 'bolt-hurt.png',
        boltVictory: 'bolt-victory.png',
        clankbotRoller: 'clankbot-roller.png',
        clankbotBuzz: 'clankbot-buzz.png',
        drStaticPod: 'dr-static-pod.png'
    });

    const assets = {
        sprites: {},
        backdrops: {}
    };

    function preloadImage(fileName, targetMap, key) {
        const img = new Image();
        img.decoding = 'async';
        img.onload = function () {
            if (!run && typeof render === 'function') render();
        };
        img.src = ASSET_BASE + fileName;
        targetMap[key] = img;
    }

    Object.keys(SPRITE_FILES).forEach((key) => {
        preloadImage(SPRITE_FILES[key], assets.sprites, key);
    });
    Object.keys(ZONE_THEMES).forEach((zoneKey) => {
        preloadImage(ZONE_THEMES[zoneKey].backdrop, assets.backdrops, zoneKey);
    });

    function isImgReady(img) {
        return Boolean(img && img.complete && img.naturalWidth > 0);
    }

    // Graphics Mode & particle / afterimage budgets (PLAT-10)
    const PARTICLE_CAP_RICH = 48;
    const PARTICLE_CAP_PERF = 12;
    const MAX_GHOSTS = 4;

    function detectInitialMode() {
        if (window.ArcadeFX && typeof window.ArcadeFX.getMode === 'function') {
            return window.ArcadeFX.getMode();
        }
        try {
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return 'performance';
            }
        } catch (_err) {}
        return 'rich';
    }

    let graphicsMode = detectInitialMode();
    let currentDpr = 1;
    let particles = [];
    let afterimages = [];
    let floatingCallouts = [];
    let ringPopTimer = null;
    let lastRingCount = 0;

    let run = null;
    let rafId = null;
    let lastFrameTime = null;
    let hoveredTier = -1;
    let lastSpokenKey = null;
    let sessionRecorded = false;
    // Auto-Read is OFF by default for Math/Science/History/Mixed; ELA prompts auto-read unless muted or toggled off.
    let autoReadEnabled = false;
    let autoReadUserDisabled = false;
    let activeBgmTrack = 'zone';
    let unsubscribeMode = null;
    let lastBurstEventId = 0;
    let bossRetreatTimer = 0;
    let equippedTrailId = null;
    let lastMissedItems = [];
    let pendingPracticeDrillPrompts = null;
    let smartReviewActive = false;

    function isSmartReviewParam() {
        try {
            const params = new URLSearchParams(window.location.search || '');
            return params.get('practice') === 'missed';
        } catch (_err) {
            return false;
        }
    }

    function getAdaptiveOptions(grade, isPractice) {
        const opts = {
            grade,
            db: window.ArcadeDB,
            shell: window.ArcadeShell,
            practiceMode: Boolean(isPractice)
        };
        if (window.ArcadeSkills && typeof window.ArcadeSkills.getSkillsForGame === 'function') {
            const skillList = window.ArcadeSkills.getSkillsForGame(GAME_ID);
            const skillIds = Array.isArray(skillList)
                ? skillList.map((s) => (typeof s === 'string' ? s : s && s.id)).filter(Boolean)
                : [];
            if (skillIds.length > 0) {
                opts.skillIds = skillIds;
                if (window.ArcadeProfile && typeof window.ArcadeProfile.getSkillWeights === 'function') {
                    opts.skillWeights = window.ArcadeProfile.getSkillWeights(skillIds);
                    if (typeof window.ArcadeProfile.getSkillPerformance === 'function') {
                        opts.weakSkills = skillIds.filter((id) => {
                            const perf = window.ArcadeProfile.getSkillPerformance(id, grade);
                            return perf && perf.status === 'weak';
                        });
                    }
                }
            }
        }
        if (window.ArcadeShell && typeof window.ArcadeShell.isSkillFastTracked === 'function') {
            opts.isSkillFastTracked = (skillId, g) => window.ArcadeShell.isSkillFastTracked(skillId, g);
        }
        if (
            !isPractice &&
            grade === 5 &&
            window.ArcadeShell &&
            typeof window.ArcadeShell.shouldLoadGrade6Bank === 'function'
        ) {
            opts.allowGrade6 = window.ArcadeShell.shouldLoadGrade6Bank({
                grade: 5,
                skillIds: opts.skillIds || [],
                practiceMode: false
            });
        } else {
            opts.allowGrade6 = false;
        }
        return opts;
    }

    function applyCanvasResolution(mode) {
        const isRich = mode === 'rich';
        const deviceDpr = window.devicePixelRatio || 1;
        currentDpr = isRich ? Math.min(deviceDpr, 1.5) : 1.0;
        const targetW = Math.round(C.canvasWidth * currentDpr);
        const targetH = Math.round(C.canvasHeight * currentDpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }
        ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    }

    function applyGraphicsMode(mode) {
        graphicsMode = (mode === 'performance') ? 'performance' : 'rich';
        applyCanvasResolution(graphicsMode);
        if (graphicsMode === 'performance') {
            afterimages.length = 0;
            floatingCallouts.length = 0;
            if (particles.length > PARTICLE_CAP_PERF) {
                particles.length = PARTICLE_CAP_PERF;
            }
        }
        // Immediate live redraw without restarting run or losing state
        render();
    }

    if (window.ArcadeFX) {
        if (elGfxToggle && typeof window.ArcadeFX.bindToggle === 'function') {
            window.ArcadeFX.bindToggle(elGfxToggle);
        }
        if (typeof window.ArcadeFX.onModeChange === 'function') {
            unsubscribeMode = window.ArcadeFX.onModeChange(applyGraphicsMode);
        }
    }
    applyCanvasResolution(graphicsMode);

    function getActiveZoneTheme() {
        const key = (run && run.zone && ZONE_THEMES[run.zone]) ? run.zone : 'emerald_circuit';
        return { key, theme: ZONE_THEMES[key] };
    }

    function refreshEquippedTrail() {
        if (!window.ArcadeProfile || typeof window.ArcadeProfile.loadProfile !== 'function') {
            equippedTrailId = null;
            return null;
        }
        const profile = window.ArcadeProfile.loadProfile();
        equippedTrailId = (profile && profile.equipped && profile.equipped[GAME_ID]) || null;
        return equippedTrailId;
    }

    function getEquippedTrailId() {
        return equippedTrailId;
    }

    function spawnParticles(x, y, count, colors, opts) {
        const cap = graphicsMode === 'rich' ? PARTICLE_CAP_RICH : PARTICLE_CAP_PERF;
        const essential = Boolean(opts && opts.essential);
        if (graphicsMode === 'performance' && !essential) return;
        const toSpawn = Math.min(count, cap);
        for (let i = 0; i < toSpawn; i++) {
            if (particles.length >= cap) particles.shift();
            const ang = (Math.PI * 2 * i) / Math.max(1, toSpawn) + (Math.random() - 0.5) * 0.5;
            const spd = 70 + Math.random() * 140;
            particles.push({
                x,
                y,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 60,
                life: 0,
                maxLife: 0.35 + Math.random() * 0.3,
                size: 3 + Math.random() * 3.5,
                color: colors[i % colors.length]
            });
        }
    }

    function updateParticles(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.life += dt;
            if (p.life >= p.maxLife) {
                particles.splice(i, 1);
                continue;
            }
            p.vy += 320 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }
    }

    function spawnCallout(x, y, text, color) {
        if (graphicsMode !== 'rich') return;
        floatingCallouts.push({
            x,
            y,
            text,
            color: color || '#fde047',
            life: 0,
            maxLife: 0.72
        });
        if (floatingCallouts.length > 10) floatingCallouts.shift();
    }

    function updateCallouts(dt) {
        for (let i = floatingCallouts.length - 1; i >= 0; i--) {
            const c = floatingCallouts[i];
            c.life += dt;
            if (c.life >= c.maxLife) {
                floatingCallouts.splice(i, 1);
                continue;
            }
            c.y -= 48 * dt;
        }
    }

    function drawCallouts() {
        if (graphicsMode !== 'rich' || floatingCallouts.length === 0) return;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 19px system-ui, sans-serif';
        for (let i = 0; i < floatingCallouts.length; i++) {
            const c = floatingCallouts[i];
            const alpha = Math.max(0, 1 - c.life / c.maxLife);
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = 'rgba(7, 25, 38, 0.9)';
            ctx.lineWidth = 4;
            ctx.strokeText(c.text, c.x, c.y);
            ctx.fillStyle = c.color;
            ctx.fillText(c.text, c.x, c.y);
        }
        ctx.restore();
    }

    function pulseRingsHud() {
        if (!elRingsPill) return;
        elRingsPill.classList.add('ring-pop');
        if (ringPopTimer !== null) window.clearTimeout(ringPopTimer);
        ringPopTimer = window.setTimeout(() => {
            elRingsPill.classList.remove('ring-pop');
            ringPopTimer = null;
        }, 140);
    }

    function drawParticles() {
        if (particles.length === 0) return;
        ctx.save();
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const alpha = Math.max(0, 1 - p.life / p.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function getActiveGrade() {
        const val = elGradeSelect ? Number(elGradeSelect.value) : 4;
        return (val === 3 || val === 4 || val === 5) ? val : 4;
    }

    function getActiveZone() {
        const raw = elZoneSelect ? elZoneSelect.value : 'math';
        return Curriculum.normalizeZone(raw);
    }

    function getZoneMeta(zoneId) {
        return Curriculum.ZONES[Curriculum.normalizeZone(zoneId)] || Curriculum.ZONES.math;
    }

    function refreshZoneLabels() {
        const meta = getZoneMeta(getActiveZone());
        if (elHudZone) elHudZone.textContent = meta.name.toUpperCase();
        if (elMenuZoneBadge) elMenuZoneBadge.textContent = meta.badge;
    }

    function syncAudioButtons() {
        if (sound) {
            if (elBgmToggle) {
                elBgmToggle.classList.toggle('active', Boolean(sound.bgmEnabled));
                elBgmToggle.setAttribute('aria-pressed', sound.bgmEnabled ? 'true' : 'false');
            }
            if (elSoundToggle) {
                elSoundToggle.classList.toggle('active', Boolean(sound.soundEnabled));
                elSoundToggle.setAttribute('aria-pressed', sound.soundEnabled ? 'true' : 'false');
            }
        }
        if (elAutoReadToggle) {
            elAutoReadToggle.classList.toggle('active', autoReadEnabled);
            elAutoReadToggle.setAttribute('aria-pressed', autoReadEnabled ? 'true' : 'false');
        }
    }

    function playSparkSfx(kind) {
        if (sound && typeof sound.playAction === 'function') {
            sound.playAction(kind);
        }
    }

    function startBgmForRun() {
        if (!sound || !sound.bgmEnabled || !sound.bgmController) return;
        sound.init();
        if (typeof sound.bgmController.setTrack === 'function') {
            sound.bgmController.setTrack(activeBgmTrack);
        }
        sound.bgmController.start();
    }

    function stopBgmSafe() {
        if (sound && sound.bgmController && typeof sound.bgmController.stop === 'function') {
            sound.bgmController.stop();
        }
    }

    function syncBgmForAct(actOrForkIndex) {
        const isBoss = run ? (run.act === 3 || run.bossActive) : (actOrForkIndex >= ACT3_START_FORK_INDEX);
        const target = isBoss ? 'boss' : 'zone';
        if (target === activeBgmTrack) return;
        activeBgmTrack = target;
        if (sound && sound.bgmController && typeof sound.bgmController.setTrack === 'function') {
            sound.bgmController.setTrack(target);
        }
    }

    function stopSpeechSafe() {
        if (sound && typeof sound.stopSpeech === 'function') {
            sound.stopSpeech();
        } else if (window.ArcadeAudio && typeof window.ArcadeAudio.stopSpeech === 'function') {
            window.ArcadeAudio.stopSpeech();
        }
    }

    function speakPrompt(text, force) {
        if (!text) return;
        stopSpeechSafe();
        if (sound && typeof sound.speak === 'function') {
            sound.speak(text, Boolean(force));
        }
    }

    function shouldAutoReadPrompt(promptItem) {
        if (!promptItem) return false;
        if (sound && sound.voiceEnabled === false) return false;
        if (autoReadEnabled) return true;
        if (promptItem.subject === 'ela' && !autoReadUserDisabled) return true;
        return false;
    }

    function refreshBestBanner() {
        if (!window.ArcadeProfile || typeof window.ArcadeProfile.loadProfile !== 'function' || !elBestBanner) return;
        const profile = window.ArcadeProfile.loadProfile();
        const stats = (profile && profile.games && profile.games[GAME_ID]) || { bestScore: 0, bestAcc: 0 };
        elBestBanner.textContent = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    }

    function formatClock(sec) {
        const clamped = Math.max(0, Math.ceil(Number(sec) || 0));
        const m = Math.floor(clamped / 60);
        const s = clamped % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    }

    function syncModeBadgeFromSelect() {
        if (!elHudModeBadge) return;
        const mode = elModeSelect ? elModeSelect.value : 'timed';
        if (mode === 'timed') {
            elHudModeBadge.textContent = `⏱ ${formatClock(C.timedDashSec)}`;
            elHudModeBadge.classList.add('timed');
            elHudModeBadge.classList.remove('paused', 'urgent');
            elHudModeBadge.title = 'Timed Dash countdown';
        } else {
            elHudModeBadge.textContent = 'RELAXED';
            elHudModeBadge.classList.remove('timed', 'paused', 'urgent');
            elHudModeBadge.title = 'Relaxed mode (No Timer)';
        }
    }

    function updateHud() {
        if (!run) return;
        elScore.textContent = String(run.score);
        elRings.textContent = String(run.rings);
        elRings.style.color = run.goldenAura ? '#fde047' : '';
        if (elRingsPill) {
            elRingsPill.classList.toggle('golden-aura', Boolean(run.goldenAura));
        }
        if (elHudAct) {
            if (run.isPracticeDrill) {
                elHudAct.textContent = 'DRILL';
                elHudAct.classList.remove('boss');
            } else {
                const act = run.act || 1;
                elHudAct.textContent = act === 3 ? 'ACT 3 BOSS' : `ACT ${act}`;
                elHudAct.classList.toggle('boss', act === 3);
            }
        }
        if (elHudModeBadge) {
            if (run.isPracticeDrill) {
                elHudModeBadge.textContent = 'PRACTICE DRILL';
                elHudModeBadge.classList.add('drill');
                elHudModeBadge.classList.remove('timed', 'paused', 'urgent');
                elHudModeBadge.title = 'Uncredited flat-track Practice Drill (No Timer)';
            } else if (run.mode === 'timed') {
                const paused = run.phase === 'detour';
                const clock = formatClock(run.timeRemainingSec);
                elHudModeBadge.textContent = paused ? `⏸ ${clock}` : `⏱ ${clock}`;
                elHudModeBadge.classList.add('timed');
                elHudModeBadge.classList.toggle('paused', paused);
                elHudModeBadge.classList.toggle('urgent', !paused && run.timeRemainingSec <= 30);
                elHudModeBadge.classList.remove('drill');
                elHudModeBadge.title = paused ? 'Timer paused during Detour' : 'Timed Dash countdown';
            } else {
                elHudModeBadge.textContent = 'RELAXED';
                elHudModeBadge.classList.remove('timed', 'paused', 'urgent', 'drill');
                elHudModeBadge.title = 'Relaxed mode (No Timer)';
            }
        }
        const shownFork = Math.min(run.currentForkIndex + 1, run.prompts.length);
        elFork.textContent = `${shownFork}/${run.prompts.length}`;
        elStreak.textContent = String(run.streak);

        if (run.phase === 'detour' && run.detour) {
            elDetourAnswer.textContent = `Correct Answer: ${run.detour.correctChoice}`;
            elDetourExplain.textContent = run.detour.explain;
            if (elDetourNextBtn) {
                elDetourNextBtn.textContent = run.mode === 'timed'
                    ? `Next (${Math.max(1, Math.ceil(run.detourTimer))}s) →`
                    : 'Next →';
            }
            elDetourBanner.classList.remove('hidden');
        } else {
            if (elDetourNextBtn) elDetourNextBtn.textContent = 'Next →';
            elDetourBanner.classList.add('hidden');
        }
    }

    function cancelLoop() {
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastFrameTime = null;
    }

    function drawMirroredBackdrop(img, camX) {
        const tileW = C.canvasWidth;
        const scroll = ((camX * 0.15) % (tileW * 2) + tileW * 2) % (tileW * 2);
        const startX = -scroll;
        for (let i = 0; i < 3; i++) {
            const x = startX + i * tileW;
            if (x > C.canvasWidth || x + tileW < 0) continue;
            const flipped = (i % 2) === 1;
            ctx.save();
            if (flipped) {
                ctx.translate(x + tileW, 0);
                ctx.scale(-1, 1);
                ctx.drawImage(img, 0, 0, tileW, C.canvasHeight);
            } else {
                ctx.drawImage(img, x, 0, tileW, C.canvasHeight);
            }
            ctx.restore();
        }
    }

    function drawMidgroundSilhouettes(theme, camX) {
        const spacing = 320;
        const offset = -(camX * 0.45) % spacing;
        ctx.save();
        ctx.fillStyle = theme.midColor;
        ctx.globalAlpha = 0.72;
        for (let x = offset - spacing; x < C.canvasWidth + spacing; x += spacing) {
            ctx.beginPath();
            ctx.moveTo(x, C.groundY);
            ctx.quadraticCurveTo(x + spacing * 0.5, 315, x + spacing, C.groundY);
            ctx.closePath();
            ctx.fill();

            // Subtle Zone accent pillar/arch
            ctx.strokeStyle = theme.midAccent;
            ctx.globalAlpha = 0.25;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(x + spacing * 0.5, C.groundY - 40, 62, Math.PI, 0);
            ctx.stroke();
            ctx.globalAlpha = 0.72;
        }
        ctx.restore();
    }

    function drawForegroundTrack(theme, camX) {
        // Layer 2 (1.0x): foreground ground track following continuous hills
        const stepPx = 24;
        ctx.beginPath();
        ctx.moveTo(0, C.canvasHeight);
        for (let sx = 0; sx <= C.canvasWidth + stepPx; sx += stepPx) {
            const gy = run ? Engine.groundY(run, sx + camX) : C.groundY;
            ctx.lineTo(sx, gy);
        }
        ctx.lineTo(C.canvasWidth + stepPx, C.canvasHeight);
        ctx.closePath();
        ctx.fillStyle = theme.groundDark;
        ctx.fill();

        // Checkered dirt stripes clipped to ground shape
        ctx.save();
        ctx.clip();
        const tileW = 48;
        const gOff = -(camX % (tileW * 2));
        ctx.fillStyle = theme.groundAlt;
        for (let x = gOff - tileW * 2; x < C.canvasWidth + tileW * 2; x += tileW * 2) {
            ctx.fillRect(x, C.groundY - 120, tileW, C.canvasHeight + 140);
        }
        ctx.restore();

        // Top emerald grass rim following continuous hills
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 14;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let sx = -stepPx; sx <= C.canvasWidth + stepPx; sx += stepPx) {
            const gy = run ? Engine.groundY(run, sx + camX) : C.groundY;
            if (sx === -stepPx) ctx.moveTo(sx, gy + 7);
            else ctx.lineTo(sx, gy + 7);
        }
        ctx.stroke();
    }

    function drawPlatformingProps(camX, elapsed) {
        if (!run || !Array.isArray(run.segments)) return;
        for (let i = 0; i < run.segments.length; i++) {
            const seg = run.segments[i];
            if (seg.endX < camX - 200 || seg.startX > camX + C.canvasWidth + 200) continue;

            // Loop-de-loop track ring + pre-entry Speed Pad
            if (seg.type === 'loop' && seg.loopCenter) {
                const cx = seg.startX + seg.loopCenter.dx - camX;
                const cy = C.groundY - seg.loopCenter.radius;
                const r = seg.loopCenter.radius;

                ctx.save();
                // Support glow
                ctx.strokeStyle = '#065f46';
                ctx.lineWidth = 28;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.stroke();

                // Emerald running surface
                ctx.strokeStyle = '#10b981';
                ctx.lineWidth = 12;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.stroke();

                // Animated direction dashes
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
                ctx.lineWidth = 3;
                ctx.setLineDash([12, 16]);
                ctx.lineDashOffset = -elapsed * 120;
                ctx.beginPath();
                ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();

                if (seg.speedPad) {
                    const px = seg.startX + seg.speedPad.dx - camX;
                    const pw = seg.speedPad.width;
                    const py = C.groundY - 6;
                    ctx.save();
                    ctx.fillStyle = '#0ea5e9';
                    ctx.fillRect(px - pw / 2, py, pw, 12);
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 3;
                    for (let c = -1; c <= 1; c++) {
                        const ox = px + c * 16 + ((elapsed * 60) % 10) - 5;
                        ctx.beginPath();
                        ctx.moveTo(ox - 6, py - 8);
                        ctx.lineTo(ox + 4, py - 2);
                        ctx.lineTo(ox - 6, py + 4);
                        ctx.stroke();
                    }
                    ctx.restore();
                }
            }

            // Springs at segment-local dx offsets
            if (Array.isArray(seg.springs)) {
                for (let j = 0; j < seg.springs.length; j++) {
                    const sp = seg.springs[j];
                    const wx = seg.startX + sp.dx;
                    const sx = wx - camX;
                    if (sx < -60 || sx > C.canvasWidth + 60) continue;
                    const wy = Engine.groundY(run, wx);
                    const ext = sp.bounceTimer > 0 ? 22 : 12;

                    ctx.save();
                    // Base plate
                    ctx.fillStyle = '#475569';
                    ctx.fillRect(sx - 18, wy - 6, 36, 6);
                    // Coil
                    ctx.strokeStyle = '#cbd5e1';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(sx - 10, wy - 6);
                    ctx.lineTo(sx + 10, wy - 6 - ext * 0.5);
                    ctx.lineTo(sx - 10, wy - 6 - ext);
                    ctx.stroke();
                    // Red bouncy cap
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath();
                    ctx.roundRect(sx - 20, wy - 16 - ext, 40, 12, 5);
                    ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(sx - 12, wy - 13 - ext, 24, 4);
                    ctx.restore();
                }
            }
        }
    }

    function drawBackground(camX) {
        const { key, theme } = getActiveZoneTheme();
        const isRich = graphicsMode === 'rich';

        if (!isRich) {
            // Performance mode: skip .jpg backdrop draw, flat Zone sky gradient + 1 foreground ground layer
            const sky = ctx.createLinearGradient(0, 0, 0, C.canvasHeight);
            sky.addColorStop(0, theme.skyTop);
            sky.addColorStop(0.55, theme.skyMid);
            sky.addColorStop(1, theme.skyBot);
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, C.canvasWidth, C.canvasHeight);
            drawForegroundTrack(theme, camX);
            return;
        }

        // Rich mode: 3-layer parallax
        const bgImg = assets.backdrops[key];
        if (isImgReady(bgImg)) {
            drawMirroredBackdrop(bgImg, camX);
            // Soft top vignette so HUD/prompt band stay ultra-readable
            const tint = ctx.createLinearGradient(0, 0, 0, C.canvasHeight);
            tint.addColorStop(0, 'rgba(6, 20, 34, 0.35)');
            tint.addColorStop(0.65, 'rgba(6, 20, 34, 0.08)');
            tint.addColorStop(1, 'rgba(6, 20, 34, 0.32)');
            ctx.fillStyle = tint;
            ctx.fillRect(0, 0, C.canvasWidth, C.canvasHeight);
        } else {
            const sky = ctx.createLinearGradient(0, 0, 0, C.canvasHeight);
            sky.addColorStop(0, theme.skyTop);
            sky.addColorStop(0.55, theme.skyMid);
            sky.addColorStop(1, theme.skyBot);
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, C.canvasWidth, C.canvasHeight);
        }

        drawMidgroundSilhouettes(theme, camX);
        drawForegroundTrack(theme, camX);
    }

    function drawRings(camX, elapsed) {
        if (!run) return;
        const pulse = graphicsMode === 'rich' ? (0.8 + 0.2 * Math.sin(elapsed * 8)) : 1;
        for (let i = 0; i < run.ringsList.length; i++) {
            const ring = run.ringsList[i];
            if (ring.collected) continue;
            const sx = ring.x - camX;
            if (sx < -40 || sx > C.canvasWidth + 40) continue;
            ctx.save();
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.ellipse(sx, ring.y, 13 * pulse, 15, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawRingScatter(camX) {
        if (!run || !Array.isArray(run.ringScatter) || run.ringScatter.length === 0) return;
        for (let i = 0; i < run.ringScatter.length; i++) {
            const r = run.ringScatter[i];
            const sx = r.x - camX;
            if (sx < -40 || sx > C.canvasWidth + 40) continue;
            const alpha = Math.max(0, 1 - (r.age / r.life));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(sx, r.y, 10, 12, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
    }

    function drawPromptBand(prompt) {
        ctx.save();
        ctx.fillStyle = 'rgba(7, 25, 38, 0.92)';
        ctx.fillRect(0, 0, C.canvasWidth, C.promptBandHeight);
        ctx.strokeStyle = '#14b8a6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, C.promptBandHeight);
        ctx.lineTo(C.canvasWidth, C.promptBandHeight);
        ctx.stroke();

        // Compact subject pill (explicit per-fork label in Mixed Track and all Zones)
        const subj = SUBJECT_PILLS[prompt.subject] || SUBJECT_PILLS.math;
        ctx.fillStyle = subj.bg;
        ctx.beginPath();
        ctx.roundRect(22, 16, 86, 26, 13);
        ctx.fill();
        ctx.fillStyle = subj.fg;
        ctx.font = '800 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(subj.label, 65, 29);

        // Prompt status
        const statusText = run.phase === 'focus_cruise'
            ? 'FOCUS CRUISE — W/S · ↑/↓ · SPACE/ENTER · 1–' + prompt.choices.length + ' OR CLICK'
            : run.phase === 'mach_boost'
                ? 'MACH-BOOST!'
                : run.phase === 'detour'
                    ? 'DETOUR'
                    : 'APPROACHING FORK ' + (run.currentForkIndex + 1);
        ctx.fillStyle = run.phase === 'mach_boost' ? '#fde047' : '#5eead4';
        ctx.font = '800 12px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(statusText, C.canvasWidth - 24, 29);

        // Main prompt text
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 28px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(prompt.prompt, C.canvasWidth / 2, 64);
        ctx.restore();
    }

    function drawForkTiers() {
        if (!run || !run.activePrompt) return;
        const prompt = run.activePrompt;
        const tiers = run.activeTiers;
        const isInteractive = run.phase === 'focus_cruise';

        const panelLeft = 360;
        const panelWidth = 760;

        // Vertical Decision Gate
        const gateX = panelLeft + panelWidth + 20;
        ctx.save();
        ctx.strokeStyle = isInteractive ? '#2dd4bf' : 'rgba(45, 212, 191, 0.35)';
        ctx.lineWidth = 6;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(gateX, C.promptBandHeight + 6);
        ctx.lineTo(gateX, C.groundY);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < tiers.length; i++) {
            const tier = tiers[i];
            const choice = prompt.choices[i];
            const isHovered = isInteractive && hoveredTier === i;
            const isSelected = isInteractive && run.player && run.player.selectedTier === i;
            const isCorrectReveal = run.phase === 'detour' && i === prompt.answerIndex;
            const isWrongReveal = run.phase === 'detour' && run.detour && i === run.detour.tierIndex;

            ctx.save();
            // Full-width clickable tier band highlight
            if (isInteractive) {
                ctx.fillStyle = isHovered
                    ? 'rgba(253, 224, 71, 0.14)'
                    : isSelected
                        ? 'rgba(45, 212, 191, 0.16)'
                        : 'rgba(15, 41, 61, 0.12)';
                ctx.fillRect(0, tier.top, gateX, tier.height);
                if (isSelected || isHovered) {
                    ctx.strokeStyle = isHovered ? 'rgba(253, 224, 71, 0.55)' : 'rgba(45, 212, 191, 0.55)';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(0, tier.top, gateX, tier.height);
                }
            }

            ctx.fillStyle = isCorrectReveal
                ? 'rgba(6, 95, 70, 0.92)'
                : isWrongReveal
                    ? 'rgba(127, 29, 29, 0.92)'
                    : isHovered
                        ? 'rgba(14, 116, 144, 0.95)'
                        : isSelected
                            ? 'rgba(13, 89, 108, 0.92)'
                            : isInteractive
                                ? 'rgba(15, 41, 61, 0.88)'
                                : 'rgba(15, 41, 61, 0.42)';
            ctx.strokeStyle = isCorrectReveal
                ? '#34d399'
                : isWrongReveal
                    ? '#f87171'
                    : isHovered
                        ? '#fde047'
                        : isSelected
                            ? '#2dd4bf'
                            : isInteractive
                                ? '#38bdf8'
                                : 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = isHovered || isSelected || isCorrectReveal || isWrongReveal ? 4 : 2;
            ctx.beginPath();
            ctx.roundRect(panelLeft, tier.top, panelWidth, tier.height, 14);
            ctx.fill();
            ctx.stroke();

            // Key badge pill [1]-[4]
            ctx.fillStyle = isHovered ? '#fde047' : isSelected ? '#2dd4bf' : '#0ea5e9';
            ctx.beginPath();
            ctx.roundRect(panelLeft + 16, tier.centerY - 22, 44, 44, 10);
            ctx.fill();
            ctx.fillStyle = '#082f49';
            ctx.font = '900 22px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i + 1), panelLeft + 38, tier.centerY);

            // Answer label
            ctx.fillStyle = isInteractive || run.phase === 'detour' ? '#f8fafc' : 'rgba(248, 250, 252, 0.6)';
            ctx.font = '800 26px system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(choice, panelLeft + 80, tier.centerY);
            ctx.restore();
        }
    }

    function selectBoltSprite() {
        if (!run) return assets.sprites.boltHero;
        if (run.phase === 'ended' && run.completed) return assets.sprites.boltVictory;
        if (run.phase === 'mach_boost') return assets.sprites.boltMachBoost;
        if (run.phase === 'detour' || (run.player && run.player.hurtTimer > 0)) return assets.sprites.boltHurt;
        if (run.player && (run.player.homingTimer > 0 || run.player.spinning)) return assets.sprites.boltSpinOrb;
        const frame = Math.floor(run.player.runCycle * 1.4) % 3;
        if (frame === 0) return assets.sprites.boltRun1;
        if (frame === 1) return assets.sprites.boltRun2;
        return assets.sprites.boltRun3;
    }

    function drawStarShopTrail(px, py) {
        if (graphicsMode !== 'rich' || !run) return;
        const trailId = getEquippedTrailId();
        if (!trailId) return;
        const t = run.elapsedSec || 0;
        ctx.save();
        if (trailId === 'sd_starlight_aura') {
            // Hyper Starlight Aura: radiant magenta/cyan halo + trailing star sparkles
            const pulse = 1 + 0.08 * Math.sin(t * 9);
            const aura = ctx.createRadialGradient(px, py, 10, px, py, 50 * pulse);
            aura.addColorStop(0, 'rgba(232, 121, 249, 0.42)');
            aura.addColorStop(0.55, 'rgba(56, 189, 248, 0.22)');
            aura.addColorStop(1, 'rgba(232, 121, 249, 0)');
            ctx.fillStyle = aura;
            ctx.beginPath();
            ctx.arc(px, py, 50 * pulse, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = 'rgba(232, 121, 249, 0.65)';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px - 22, py + 2);
            ctx.lineTo(px - 92, py + 6);
            ctx.stroke();

            for (let i = 0; i < 4; i++) {
                const ox = px - 28 - i * 18 - ((t * 40 + i * 7) % 14);
                const oy = py - 8 + Math.sin(t * 10 + i * 1.9) * 14;
                const r = 3.5 + (i % 2) * 1.5;
                ctx.fillStyle = i % 2 === 0 ? '#fdf4ff' : '#67e8f9';
                ctx.beginPath();
                ctx.arc(ox, oy, r, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (trailId === 'sd_neon_trail') {
            // Electric Neon Trail: dual cyan & yellow lightning ribbons
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(px - 18, py + 2);
            ctx.lineTo(px - 44, py - 5 + Math.sin(t * 24) * 3);
            ctx.lineTo(px - 68, py + 6 + Math.cos(t * 20) * 3);
            ctx.lineTo(px - 92, py + 2);
            ctx.stroke();

            ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(px - 18, py + 2);
            ctx.lineTo(px - 42, py - 4 + Math.sin(t * 24) * 3);
            ctx.lineTo(px - 66, py + 5 + Math.cos(t * 20) * 3);
            ctx.lineTo(px - 88, py + 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawGoldenAura(px, py, elapsed) {
        if (graphicsMode !== 'rich' || !run || run.rings < C.goldenAuraRings) return;
        const pulse = 1 + 0.08 * Math.sin(elapsed * 10);
        ctx.save();
        const grad = ctx.createRadialGradient(px, py, 14, px, py, 56 * pulse);
        grad.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
        grad.addColorStop(0.6, 'rgba(250, 204, 21, 0.18)');
        grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 56 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawBolt(camX) {
        if (!run) return;
        const px = run.loop
            ? run.player.x - camX
            : Math.max(90, Math.min(300, run.player.x - camX));
        const py = run.player.y;
        const boost = run.phase === 'mach_boost' || run.player.speedPadBoostTimer > 0;
        const invulnBlink = run.player.invulnTimer > 0 && Math.floor(run.elapsedSec * 16) % 2 === 0;
        const bounce = (run.player.onGround && !run.loop)
            ? Math.abs(Math.sin(run.player.runCycle)) * (boost ? 6 : 4)
            : 0;
        const sprite = selectBoltSprite();

        // Rich mode: 4-ghost afterimage trail during Mach-Boost
        if (graphicsMode === 'rich' && boost && afterimages.length > 0) {
            for (let i = 0; i < afterimages.length; i++) {
                const g = afterimages[i];
                const alpha = 0.14 + (i / MAX_GHOSTS) * 0.22;
                ctx.save();
                ctx.globalAlpha = alpha;
                const gx = Math.max(20, px - (MAX_GHOSTS - i) * 26);
                if (isImgReady(g.sprite)) {
                    ctx.drawImage(g.sprite, gx - 42, g.y - 46, 84, 84);
                } else {
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath();
                    ctx.ellipse(gx, g.y, 26, 18, -0.08, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        }

        // Rich mode: Star Shop trail + 25-ring Golden Aura hooks
        drawStarShopTrail(px, py - bounce);
        drawGoldenAura(px, py - bounce, run.elapsedSec);

        // Rich mode: Mach-Boost speed lines
        if (graphicsMode === 'rich' && boost) {
            ctx.save();
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
            ctx.lineWidth = 4;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(px - 36 - Math.abs(i) * 14, py - bounce + i * 11);
                ctx.lineTo(px - 108 - Math.abs(i) * 22, py - bounce + i * 11);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.save();
        ctx.translate(px, py - bounce);
        ctx.rotate(run.player.tilt || 0);
        if (invulnBlink) {
            ctx.globalAlpha = 0.45;
        }
        if (isImgReady(sprite)) {
            const drawSize = boost ? 96 : 88;
            ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2 - 4, drawSize, drawSize);
        } else {
            // Graceful procedural fallback
            ctx.fillStyle = boost ? '#fde047' : '#22d3ee';
            ctx.beginPath();
            ctx.ellipse(0, 0, 28, 20, -0.08, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = boost ? '#facc15' : '#34d399';
            ctx.lineWidth = 7;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-22, 2);
            ctx.lineTo(-46, -6);
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.roundRect(6, -12, 18, 10, 4);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawEntities(camX) {
        if (!run) return;
        // Optional Clankbot sprite rendering hook (populated by platforming engine ticket)
        if (Array.isArray(run.clankbots)) {
            for (let i = 0; i < run.clankbots.length; i++) {
                const bot = run.clankbots[i];
                if (bot.defeated) continue;
                const sx = bot.x - camX;
                if (sx < -80 || sx > C.canvasWidth + 80) continue;
                const img = bot.type === 'buzz' ? assets.sprites.clankbotBuzz : assets.sprites.clankbotRoller;
                ctx.save();
                if (isImgReady(img)) {
                    ctx.drawImage(img, sx - 32, bot.y - 32, 64, 64);
                } else {
                    ctx.fillStyle = bot.type === 'buzz' ? '#a855f7' : '#ef4444';
                    ctx.beginPath();
                    ctx.arc(sx, bot.y, 20, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        }
        // Dr. Static hover-pod during Act 3 Boss Chase (recoil, hit-flash, 3-HP pips, defeat retreat)
        if (run.bossActive || bossRetreatTimer > 0) {
            const hitFlash = run.bossHitFlashTimer > 0;
            const retreating = run.bossDefeated && bossRetreatTimer > 0;
            const retreatOffset = retreating ? (1.2 - bossRetreatTimer) * 260 : 0;
            const recoilX = hitFlash ? Math.sin(run.elapsedSec * 55) * 14 + 24 : 0;
            const bobY = Math.sin(run.elapsedSec * 3.8) * 16;
            const bx = C.canvasWidth - 130 + recoilX + retreatOffset;
            const by = 220 + bobY - (retreating ? (1.2 - bossRetreatTimer) * 90 : 0);
            const pod = assets.sprites.drStaticPod;

            ctx.save();
            if (retreating) {
                ctx.globalAlpha = Math.max(0.2, bossRetreatTimer / 1.2);
            }
            if (hitFlash) {
                ctx.filter = 'brightness(2.2)';
            }
            if (isImgReady(pod)) {
                ctx.drawImage(pod, bx - 74, by - 74, 148, 148);
            } else {
                ctx.fillStyle = hitFlash ? '#fef08a' : '#f59e0b';
                ctx.beginPath();
                ctx.ellipse(bx, by, 48, 28, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#991b1b';
                ctx.beginPath();
                ctx.arc(bx, by - 16, 20, Math.PI, 0);
                ctx.fill();
            }
            ctx.restore();

            // 3-HP pips above Dr. Static
            if (!retreating) {
                const maxHp = run.bossMaxHp || C.bossMaxHp;
                const hp = Math.max(0, run.bossHp);
                const pipW = 24;
                const gap = 8;
                const totalW = maxHp * pipW + (maxHp - 1) * gap;
                const startX = bx - totalW / 2;
                const pipY = by - 88;
                ctx.save();
                ctx.fillStyle = 'rgba(7, 25, 38, 0.85)';
                ctx.beginPath();
                ctx.roundRect(startX - 8, pipY - 18, totalW + 16, 30, 10);
                ctx.fill();
                ctx.fillStyle = '#fef3c7';
                ctx.font = '900 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('DR. STATIC', bx, pipY - 9);
                for (let p = 0; p < maxHp; p++) {
                    const filled = p < hp;
                    ctx.fillStyle = filled ? '#ef4444' : '#334155';
                    ctx.strokeStyle = filled ? '#fde047' : '#64748b';
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.roundRect(startX + p * (pipW + gap), pipY - 2, pipW, 10, 4);
                    ctx.fill();
                    ctx.stroke();
                }
                ctx.restore();
            }
        }
    }

    function render() {
        ctx.clearRect(0, 0, C.canvasWidth, C.canvasHeight);
        if (!run) {
            drawBackground(0);
            if (isImgReady(assets.sprites.boltHero)) {
                ctx.drawImage(assets.sprites.boltHero, 150, C.groundY - 128, 132, 132);
            }
            return;
        }
        drawBackground(run.cameraX);
        drawPlatformingProps(run.cameraX, run.elapsedSec);
        drawRings(run.cameraX, run.elapsedSec);
        drawEntities(run.cameraX);
        drawRingScatter(run.cameraX);
        if (run.activePrompt) {
            drawPromptBand(run.activePrompt);
            if (run.phase === 'focus_cruise' || run.phase === 'detour') {
                drawForkTiers();
            }
        }
        drawBolt(run.cameraX);
        drawParticles();
        drawCallouts();
    }

    function triggerCommitFeedback() {
        const px = Math.max(90, Math.min(300, run.player.x - run.cameraX));
        if (run.phase === 'mach_boost') {
            playSparkSfx('spark_mach');
            spawnParticles(px, run.player.y, 18, ['#fde047', '#38f0e8', '#34d399']);
            spawnCallout(px + 20, run.player.y - 52, `+${C.machBoostRings} ◎ / +${C.machBoostRings * C.ringScore}`, '#fde047');
            pulseRingsHud();
        } else if (run.phase === 'detour') {
            if (sound) sound.playError();
            spawnParticles(px, run.player.y, 8, ['#f87171', '#fca5a5'], { essential: true });
        }
    }

    function handleHomingDash(tierIdx) {
        if (!run || run.phase !== 'focus_cruise') return;
        stopSpeechSafe();
        const started = Engine.startHomingDash(run, tierIdx);
        if (!started) return;
        playSparkSfx('spark_homing');
        updateHud();
    }

    function handleEarlyCommit() {
        if (!run || run.phase !== 'focus_cruise' || !run.activePrompt) return;
        const tierIdx = run.player.selectedTier >= 0
            ? run.player.selectedTier
            : Math.max(0, run.activeTiers.length - 1);
        handleHomingDash(tierIdx);
    }

    function handleDismissDetour() {
        if (!run || run.phase !== 'detour') return;
        stopSpeechSafe();
        Engine.dismissDetour(run);
        updateHud();
    }

    function showEndScreen() {
        if (sessionRecorded || !run) return;
        sessionRecorded = true;
        cancelLoop();
        stopSpeechSafe();
        stopBgmSafe();

        const summary = Engine.getState(run);
        const zoneMeta = getZoneMeta(getActiveZone());
        const isDrill = Boolean(summary.isPracticeDrill);
        const isTimeoutDefeat = !isDrill && (summary.endReason === 'timeout' || summary.defeat);
        const isVictory = !isDrill && !isTimeoutDefeat && (summary.endReason === 'victory' || (summary.bossDefeated && summary.victory));
        lastMissedItems = Array.isArray(summary.missedItems) ? summary.missedItems.slice() : [];

        if (isDrill) {
            elEndTitle.textContent = '🎯 PRACTICE DRILL COMPLETE!';
            elEndTitle.classList.remove('defeat');
            elEndSubtitle.textContent = `Great review! ${summary.correct}/${summary.attempts} missed forks nailed (uncredited practice).`;
        } else if (isTimeoutDefeat) {
            elEndTitle.textContent = "TIME'S UP — Dr. Static Escaped!";
            elEndTitle.classList.add('defeat');
            elEndSubtitle.textContent = `Out of time in ${zoneMeta.name}. Dr. Static escaped — review missed forks and try again!`;
        } else if (isVictory) {
            elEndTitle.textContent = '🏆 VICTORY — DR. STATIC DEFEATED!';
            elEndTitle.classList.remove('defeat');
            elEndSubtitle.textContent = `${zoneMeta.name} saved! You beat Dr. Static with ${summary.correct}/${summary.attempts} forks nailed.`;
        } else {
            elEndTitle.textContent = '🏁 ZONE COMPLETE!';
            elEndTitle.classList.remove('defeat');
            elEndSubtitle.textContent = `${zoneMeta.name} cleared — ${summary.correct}/${summary.attempts} forks nailed.`;
        }
        elEndScore.textContent = String(summary.score);
        elEndAcc.textContent = `${summary.accuracy}%`;
        elEndRings.textContent = String(summary.rings);
        if (elEndRingBonus) elEndRingBonus.textContent = `+${summary.ringBonus || 0}`;
        if (elEndStreak) elEndStreak.textContent = String(summary.maxStreak || 0);

        const serializedMissed = summary.missedItems.map((m) => ({
            key: m.key,
            item: `${m.key} — ${m.correctChoice}`,
            answer: m.correctChoice,
            prompt: m.prompt,
            rule: m.explain,
            meta: m.meta
        }));

        let reward = null;
        if (window.ArcadeProfile && typeof window.ArcadeProfile.recordSession === 'function') {
            reward = window.ArcadeProfile.recordSession({
                gameId: GAME_ID,
                grade: summary.grade,
                accuracy: summary.accuracy,
                score: isDrill ? 0 : summary.score,
                completed: isDrill ? true : (isTimeoutDefeat ? false : summary.completed),
                bossDefeated: isDrill ? false : (isTimeoutDefeat ? false : summary.bossDefeated),
                isPracticeDrill: isDrill,
                attempts: summary.attempts,
                missedItems: isDrill ? [] : serializedMissed,
                skillBreakdown: summary.skillBreakdown,
                standardBreakdown: summary.standardBreakdown,
                scheduleUpdates: summary.scheduleUpdates
            });
        }

        const starsEarned = isDrill ? 0 : (reward ? (reward.starsEarned + (reward.questStarsEarned || 0)) : 0);
        elEndStars.textContent = `+${starsEarned} ⭐`;

        if (isDrill) {
            if (elFarmRewardBar) elFarmRewardBar.classList.add('hidden');
        } else if (reward && typeof shell.renderFarmRewardBar === 'function') {
            shell.renderFarmRewardBar(reward);
        }

        if (summary.missedItems.length > 0) {
            elEndMissedWrap.classList.remove('hidden');
            elEndMissedList.innerHTML = '';
            summary.missedItems.forEach((m) => {
                const div = document.createElement('div');
                div.className = 'missed-pill';

                const pEl = document.createElement('div');
                pEl.className = 'missed-pill-prompt';
                pEl.textContent = m.prompt;
                div.appendChild(pEl);

                const aEl = document.createElement('div');
                aEl.className = 'missed-pill-answer';
                aEl.textContent = `Correct: ${m.correctChoice}`;
                div.appendChild(aEl);

                if (m.explain) {
                    const eEl = document.createElement('div');
                    eEl.className = 'missed-pill-explain';
                    eEl.textContent = m.explain;
                    div.appendChild(eEl);
                }

                elEndMissedList.appendChild(div);
            });
            if (elPracticeDrillBtn) elPracticeDrillBtn.classList.remove('hidden');
        } else {
            elEndMissedWrap.classList.add('hidden');
            if (elPracticeDrillBtn) elPracticeDrillBtn.classList.add('hidden');
        }

        refreshBestBanner();
        if (isTimeoutDefeat) {
            if (sound && typeof sound.playDefeat === 'function') {
                sound.playDefeat();
            } else if (sound && typeof sound.playError === 'function') {
                sound.playError();
            }
        } else if (sound) {
            sound.playVictory();
        }
    }

    function loop(now) {
        if (shell.getState() !== window.ArcadeShell.STATES.PLAYING || !run) {
            rafId = null;
            return;
        }
        if (lastFrameTime === null) lastFrameTime = now;
        const dt = Math.min(C.maxFrameDt, (now - lastFrameTime) / 1000);
        lastFrameTime = now;

        const prevPhase = run.phase;
        const prevRings = run.rings;
        const prevForkIndex = run.currentForkIndex;
        const prevScore = run.score;
        const prevDisplaySec = run.mode === 'timed' ? Math.ceil(run.timeRemainingSec) : null;
        const prevDetourSec = run.mode === 'timed' && run.phase === 'detour' ? Math.ceil(run.detourTimer) : null;
        Engine.step(run, dt);
        updateParticles(dt);
        updateCallouts(dt);

        if (bossRetreatTimer > 0) {
            bossRetreatTimer = Math.max(0, bossRetreatTimer - dt);
        }

        // Consume engine burst events for boss hit / defeat smoke FX
        if (Array.isArray(run.burstEvents)) {
            for (let i = 0; i < run.burstEvents.length; i++) {
                const ev = run.burstEvents[i];
                if (!ev || ev.id <= lastBurstEventId) continue;
                lastBurstEventId = ev.id;
                if (ev.type === 'boss_hit') {
                    spawnParticles(C.canvasWidth - 130, 220, 14, ['#fde047', '#f97316', '#f8fafc'], { essential: true });
                } else if (ev.type === 'boss_defeat') {
                    bossRetreatTimer = 1.2;
                    spawnParticles(C.canvasWidth - 130, 220, 24, ['#94a3b8', '#cbd5e1', '#fde047', '#fb7185'], { essential: true });
                }
            }
        }

        if (run.rings > lastRingCount) {
            const gained = run.rings - lastRingCount;
            const px = Math.max(90, Math.min(300, run.player.x - run.cameraX));
            spawnParticles(px + 12, run.player.y - 6, 6, ['#fde047', '#fef08a']);
            if (prevPhase !== 'focus_cruise') {
                spawnCallout(px + 18, run.player.y - 40, `+${gained * C.ringScore}`, '#fde047');
            }
            pulseRingsHud();
            lastRingCount = run.rings;
        }

        if (graphicsMode === 'rich' && run.phase === 'mach_boost') {
            afterimages.push({ y: run.player.y, sprite: selectBoltSprite() });
            if (afterimages.length > MAX_GHOSTS) afterimages.shift();
        } else if (afterimages.length > 0) {
            afterimages.length = 0;
        }

        if (run.rings > prevRings) {
            playSparkSfx('spark_ring');
        } else if (run.rings < prevRings) {
            playSparkSfx('spark_scatter');
        }

        if (run.currentForkIndex !== prevForkIndex) {
            syncBgmForAct(run.currentForkIndex);
        }

        const curDisplaySec = run.mode === 'timed' ? Math.ceil(run.timeRemainingSec) : null;
        const curDetourSec = run.mode === 'timed' && run.phase === 'detour' ? Math.ceil(run.detourTimer) : null;
        if (
            run.phase !== prevPhase ||
            run.rings !== prevRings ||
            run.score !== prevScore ||
            curDisplaySec !== prevDisplaySec ||
            curDetourSec !== prevDetourSec
        ) {
            if (prevPhase === 'focus_cruise' && (run.phase === 'mach_boost' || run.phase === 'detour')) {
                triggerCommitFeedback();
            }
            updateHud();
            if (run.phase === 'ended') {
                render();
                shell.end(Engine.getState(run));
                return;
            }
        }

        if (run.phase === 'focus_cruise' && run.activePrompt && run.activePrompt.key !== lastSpokenKey) {
            lastSpokenKey = run.activePrompt.key;
            if (shouldAutoReadPrompt(run.activePrompt)) {
                speakPrompt(run.activePrompt.prompt, false);
            }
        }

        render();
        rafId = window.requestAnimationFrame(loop);
    }

    function startNewRun(overrideOpts) {
        cancelLoop();
        stopSpeechSafe();
        stopBgmSafe();
        sessionRecorded = false;
        lastSpokenKey = null;
        hoveredTier = -1;
        particles = [];
        afterimages = [];
        floatingCallouts = [];
        if (ringPopTimer !== null) {
            window.clearTimeout(ringPopTimer);
            ringPopTimer = null;
        }
        if (elRingsPill) elRingsPill.classList.remove('ring-pop', 'golden-aura');
        lastRingCount = 0;
        lastBurstEventId = 0;
        bossRetreatTimer = 0;

        const grade = getActiveGrade();
        const zoneId = getActiveZone();
        const zoneMeta = getZoneMeta(zoneId);
        const mode = elModeSelect ? elModeSelect.value : 'timed';
        const isPracticeDrill = Boolean(
            (overrideOpts && overrideOpts.isPracticeDrill) ||
            pendingPracticeDrillPrompts
        );
        const drillPrompts = pendingPracticeDrillPrompts;
        pendingPracticeDrillPrompts = null;

        refreshZoneLabels();
        let prompts = [];
        if (isPracticeDrill && Array.isArray(drillPrompts) && drillPrompts.length > 0) {
            prompts = drillPrompts;
        } else if (smartReviewActive && window.ArcadeProfile && typeof window.ArcadeProfile.getMissedItems === 'function') {
            const missed = window.ArcadeProfile.getMissedItems(GAME_ID);
            const rebuilt = Curriculum.reconstructFromMissed(missed, {
                db: window.ArcadeDB,
                grade
            });
            prompts = rebuilt.length > 0 ? rebuilt : Curriculum.buildZoneQueue(
                zoneId,
                Object.assign({ count: FORKS_PER_RUN }, getAdaptiveOptions(grade, true))
            );
        } else {
            prompts = Curriculum.buildZoneQueue(
                zoneId,
                Object.assign({ count: FORKS_PER_RUN }, getAdaptiveOptions(grade, false))
            );
        }

        activeBgmTrack = 'zone';
        run = Engine.createRun({
            prompts,
            mode: isPracticeDrill ? 'relaxed' : mode,
            isPracticeDrill,
            grade,
            zone: zoneMeta.slug
        });

        applyCanvasResolution(graphicsMode);
        refreshEquippedTrail();
        startBgmForRun();
        updateHud();
        render();
        rafId = window.requestAnimationFrame(loop);
    }

    function launchPracticeDrill() {
        if (!lastMissedItems || lastMissedItems.length === 0) return;
        const grade = getActiveGrade();
        let drillPrompts = Curriculum.reconstructFromMissed(lastMissedItems, {
            db: window.ArcadeDB,
            grade
        });
        // Fallback: preserve direct missed prompt objects if any bank item could not reconstruct
        if (drillPrompts.length === 0) {
            drillPrompts = lastMissedItems
                .filter((m) => m && m.prompt && m.correctChoice)
                .map((m, i) => ({
                    id: m.id || `drill_${i}`,
                    key: m.key || `drill:${i}`,
                    subject: m.subject || 'math',
                    grade: m.grade || grade,
                    skillId: m.skillId || 'math_add_sub',
                    standard: m.standard || `${grade}.OA.1`,
                    prompt: m.prompt,
                    choices: [m.correctChoice, m.chosenChoice || 'Try again', 'Skip'].slice(0, 3),
                    answerIndex: 0,
                    explain: m.explain || `The correct answer is ${m.correctChoice}.`,
                    sourceBank: m.sourceBank || 'practiceDrill',
                    meta: m.meta || { subject: m.subject || 'math', bank: m.sourceBank || 'practiceDrill', grade }
                }));
        }
        if (drillPrompts.length === 0) return;
        pendingPracticeDrillPrompts = drillPrompts;
        if (elEndScreen) elEndScreen.classList.add('hidden');
        shell.restart();
    }

    function getCanvasCoords(ev) {
        const rect = canvas.getBoundingClientRect();
        return {
            x: (ev.clientX - rect.left) * (C.canvasWidth / rect.width),
            y: (ev.clientY - rect.top) * (C.canvasHeight / rect.height)
        };
    }

    function hitTestTier(x, y) {
        if (!run || run.phase !== 'focus_cruise') return -1;
        if (x < 0 || x > C.canvasWidth) return -1;
        for (let i = 0; i < run.activeTiers.length; i++) {
            const t = run.activeTiers[i];
            if (y >= t.top && y <= t.bottom) return i;
        }
        return -1;
    }

    canvas.addEventListener('mousemove', (ev) => {
        const pt = getCanvasCoords(ev);
        hoveredTier = hitTestTier(pt.x, pt.y);
    });

    canvas.addEventListener('mouseleave', () => {
        hoveredTier = -1;
    });

    canvas.addEventListener('click', (ev) => {
        if (shell.getState() !== window.ArcadeShell.STATES.PLAYING) return;
        const pt = getCanvasCoords(ev);
        const idx = hitTestTier(pt.x, pt.y);
        if (idx >= 0) {
            handleHomingDash(idx);
        }
    });

    if (elDetourNextBtn) {
        elDetourNextBtn.addEventListener('click', handleDismissDetour);
    }

    if (elPracticeDrillBtn) {
        elPracticeDrillBtn.addEventListener('click', launchPracticeDrill);
    }

    if (elSpeakBtn) {
        elSpeakBtn.addEventListener('click', () => {
            if (run && run.activePrompt) speakPrompt(run.activePrompt.prompt, true);
        });
    }

    if (elAutoReadToggle) {
        elAutoReadToggle.addEventListener('click', () => {
            autoReadEnabled = !autoReadEnabled;
            autoReadUserDisabled = !autoReadEnabled;
            syncAudioButtons();
            if (!autoReadEnabled) {
                stopSpeechSafe();
            } else if (run && run.phase === 'focus_cruise' && run.activePrompt) {
                speakPrompt(run.activePrompt.prompt, true);
            }
        });
    }

    if (elBgmToggle) {
        elBgmToggle.addEventListener('click', () => {
            if (!sound) return;
            sound.bgmEnabled = !sound.bgmEnabled;
            if (typeof sound.saveAudioPrefs === 'function') sound.saveAudioPrefs();
            if (sound.bgmEnabled && shell.getState() === window.ArcadeShell.STATES.PLAYING) {
                startBgmForRun();
            } else {
                stopBgmSafe();
            }
            syncAudioButtons();
        });
    }

    if (elSoundToggle) {
        elSoundToggle.addEventListener('click', () => {
            if (!sound) return;
            sound.soundEnabled = !sound.soundEnabled;
            if (typeof sound.saveAudioPrefs === 'function') sound.saveAudioPrefs();
            syncAudioButtons();
        });
    }

    window.addEventListener('keydown', (ev) => {
        if (shell.getState() !== window.ArcadeShell.STATES.PLAYING || !run) return;
        const tag = ev.target && ev.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (ev.code === 'Space' && run.phase === 'detour') {
            ev.preventDefault();
            handleDismissDetour();
        } else if (
            run.phase === 'focus_cruise' &&
            ev.code === 'Space'
        ) {
            ev.preventDefault();
            if (!ev.repeat) handleEarlyCommit();
        } else if (
            run.phase === 'focus_cruise' &&
            (ev.code === 'KeyW' || ev.code === 'ArrowUp')
        ) {
            ev.preventDefault();
            Engine.moveTierUp(run);
        } else if (
            run.phase === 'focus_cruise' &&
            (ev.code === 'KeyS' || ev.code === 'ArrowDown')
        ) {
            ev.preventDefault();
            Engine.moveTierDown(run);
        } else if (
            run.phase === 'running' &&
            (ev.code === 'Space' || ev.code === 'KeyW' || ev.code === 'ArrowUp')
        ) {
            ev.preventDefault();
            if (!ev.repeat) Engine.jump(run);
        } else if (ev.key === 'r' || ev.key === 'R') {
            if (run.activePrompt) {
                ev.preventDefault();
                speakPrompt(run.activePrompt.prompt, true);
            }
        } else if (
            run.phase === 'running' &&
            (ev.code === 'KeyS' || ev.code === 'ArrowDown')
        ) {
            ev.preventDefault();
            Engine.setSpinning(run, true);
        }
    });

    window.addEventListener('keyup', (ev) => {
        if (!run) return;
        if (ev.code === 'KeyS' || ev.code === 'ArrowDown') {
            Engine.setSpinning(run, false);
        } else if (ev.code === 'Space' || ev.code === 'KeyW' || ev.code === 'ArrowUp') {
            Engine.releaseJump(run);
        }
    });

    function handleBeforeUnload() {
        stopSpeechSafe();
        if (typeof unsubscribeMode === 'function') unsubscribeMode();
    }

    window.addEventListener('pagehide', stopSpeechSafe);
    window.addEventListener('beforeunload', handleBeforeUnload);

    const shell = window.ArcadeShell.create({
        gameId: GAME_ID,
        modalMode: 'hidden',
        sound,
        elements: {
            menuScreen: document.getElementById('start-screen'),
            pauseModal: document.getElementById('pause-screen'),
            endModal: document.getElementById('end-screen'),
            startBtn: document.getElementById('start-btn'),
            restartBtn: document.getElementById('restart-btn'),
            pauseBtn: document.getElementById('hud-pause-btn'),
            resumeBtn: document.getElementById('resume-btn'),
            pauseMenuBtn: document.getElementById('pause-menu-btn'),
            endMenuBtn: document.getElementById('end-menu-btn'),
            gradeSelect: elGradeSelect
        },
        onStart() {
            startNewRun();
        },
        onPause() {
            cancelLoop();
            stopSpeechSafe();
            stopBgmSafe();
        },
        onResume() {
            lastFrameTime = null;
            if (run && run.phase !== 'ended') {
                startBgmForRun();
                rafId = window.requestAnimationFrame(loop);
            }
        },
        onRestart() {
            stopSpeechSafe();
            stopBgmSafe();
            startNewRun();
        },
        onEnd() {
            showEndScreen();
        },
        onReturnToMenu() {
            cancelLoop();
            stopSpeechSafe();
            stopBgmSafe();
            activeBgmTrack = 'zone';
            run = null;
            particles = [];
            afterimages = [];
            floatingCallouts = [];
            if (ringPopTimer !== null) {
                window.clearTimeout(ringPopTimer);
                ringPopTimer = null;
            }
            if (elRingsPill) elRingsPill.classList.remove('ring-pop', 'golden-aura');
            lastBurstEventId = 0;
            bossRetreatTimer = 0;
            if (elHudAct) {
                elHudAct.textContent = 'ACT 1';
                elHudAct.classList.remove('boss');
            }
            if (elEndTitle) elEndTitle.classList.remove('defeat');
            syncModeBadgeFromSelect();
            elDetourBanner.classList.add('hidden');
            refreshBestBanner();
            render();
        },
        onChoiceKey(digit) {
            if (!run) return;
            if (run.phase === 'focus_cruise') {
                handleHomingDash(digit - 1);
            }
        },
        onEnterKey() {
            if (!run) return;
            if (run.phase === 'focus_cruise') {
                handleEarlyCommit();
            } else if (run.phase === 'detour') {
                handleDismissDetour();
            }
        }
    });

    if (elZoneSelect) {
        elZoneSelect.addEventListener('change', refreshZoneLabels);
    }
    if (elModeSelect) {
        elModeSelect.addEventListener('change', syncModeBadgeFromSelect);
    }

    refreshZoneLabels();
    syncModeBadgeFromSelect();
    syncAudioButtons();
    refreshBestBanner();
    smartReviewActive = isSmartReviewParam();
    if (smartReviewActive && elPracticeBanner) {
        const missed = (window.ArcadeProfile && typeof window.ArcadeProfile.getMissedItems === 'function')
            ? window.ArcadeProfile.getMissedItems(GAME_ID)
            : [];
        elPracticeBanner.textContent = missed.length > 0
            ? `Smart Review: ${missed.length} missed fork(s) ready to replay`
            : 'Smart Review: No missed forks saved yet — playing fresh run';
        elPracticeBanner.classList.remove('hidden');
    }
    render();
})();
