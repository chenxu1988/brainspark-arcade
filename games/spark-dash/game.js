(function () {
    'use strict';

    const GAME_ID = 'spark_dash';
    const FORKS_PER_RUN = 10;

    const Engine = window.SparkDashEngine;
    const Curriculum = window.SparkDashCurriculum;
    const C = Engine.ENGINE_CONSTANTS;

    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');

    const elScore = document.getElementById('hud-score');
    const elRings = document.getElementById('hud-rings');
    const elFork = document.getElementById('hud-fork');
    const elStreak = document.getElementById('hud-streak');
    const elHudZone = document.getElementById('hud-zone');
    const elMenuZoneBadge = document.getElementById('menu-zone-badge');
    const elZoneSelect = document.getElementById('zone-select');
    const elGradeSelect = document.getElementById('grade-select');
    const elModeSelect = document.getElementById('mode-select');
    const elBestBanner = document.getElementById('best-banner');
    const elSpeakBtn = document.getElementById('speak-btn');
    const elAutoReadToggle = document.getElementById('auto-read-toggle');
    const elBgmToggle = document.getElementById('bgm-toggle');
    const elSoundToggle = document.getElementById('sound-toggle');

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
    const elEndStars = document.getElementById('end-stars');
    const elEndMissedWrap = document.getElementById('end-missed-wrap');
    const elEndMissedList = document.getElementById('end-missed-list');

    // Acts 1-2 use upbeat ChiptuneSequencer loop; Act 3 Boss Chase switches to bgm-boss.mp3.
    const BGM_TRACKS = {
        zone: {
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

    function syncBgmForAct(forkIndex) {
        const target = forkIndex >= ACT3_START_FORK_INDEX ? 'boss' : 'zone';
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
        if (!window.ArcadeProfile || !elBestBanner) return;
        const profile = window.ArcadeProfile.getProfile();
        const stats = (profile && profile.games && profile.games[GAME_ID]) || { bestScore: 0, bestAcc: 0 };
        elBestBanner.textContent = `BEST: ${stats.bestScore} PTS | ${stats.bestAcc}% ACC`;
    }

    function updateHud() {
        if (!run) return;
        elScore.textContent = String(run.score);
        elRings.textContent = String(run.rings);
        const shownFork = Math.min(run.currentForkIndex + 1, run.prompts.length);
        elFork.textContent = `${shownFork}/${run.prompts.length}`;
        elStreak.textContent = String(run.streak);

        if (run.phase === 'detour' && run.detour) {
            elDetourAnswer.textContent = `Correct Answer: ${run.detour.correctChoice}`;
            elDetourExplain.textContent = run.detour.explain;
            elDetourBanner.classList.remove('hidden');
        } else {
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

    function drawBackground(camX) {
        const sky = ctx.createLinearGradient(0, 0, 0, C.canvasHeight);
        sky.addColorStop(0, '#072227');
        sky.addColorStop(0.55, '#0b3b49');
        sky.addColorStop(1, '#064e3b');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, C.canvasWidth, C.canvasHeight);

        // Distant speed hills (parallax 0.2x)
        ctx.fillStyle = '#0c4a55';
        const hillSpacing = 320;
        const offset = -(camX * 0.2) % hillSpacing;
        for (let x = offset - hillSpacing; x < C.canvasWidth + hillSpacing; x += hillSpacing) {
            ctx.beginPath();
            ctx.moveTo(x, C.groundY);
            ctx.quadraticCurveTo(x + hillSpacing * 0.5, 290, x + hillSpacing, C.groundY);
            ctx.closePath();
            ctx.fill();
        }

        // Checkered emerald track ground following continuous hills
        const stepPx = 24;
        ctx.beginPath();
        ctx.moveTo(0, C.canvasHeight);
        for (let sx = 0; sx <= C.canvasWidth + stepPx; sx += stepPx) {
            const gy = run ? Engine.groundY(run, sx + camX) : C.groundY;
            ctx.lineTo(sx, gy);
        }
        ctx.lineTo(C.canvasWidth + stepPx, C.canvasHeight);
        ctx.closePath();
        ctx.fillStyle = '#065f46';
        ctx.fill();

        // Checkered dirt stripes clipped to ground shape
        ctx.save();
        ctx.clip();
        const tileW = 48;
        const gOff = -(camX % (tileW * 2));
        ctx.fillStyle = '#047857';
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

    function drawRings(camX, elapsed) {
        if (!run) return;
        const pulse = 0.8 + 0.2 * Math.sin(elapsed * 8);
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
            ? 'FOCUS CRUISE — PRESS 1–' + prompt.choices.length + ' OR CLICK A TIER'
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
            const isCorrectReveal = run.phase === 'detour' && i === prompt.answerIndex;
            const isWrongReveal = run.phase === 'detour' && run.detour && i === run.detour.tierIndex;

            ctx.save();
            ctx.fillStyle = isCorrectReveal
                ? 'rgba(6, 95, 70, 0.92)'
                : isWrongReveal
                    ? 'rgba(127, 29, 29, 0.92)'
                    : isHovered
                        ? 'rgba(14, 116, 144, 0.95)'
                        : isInteractive
                            ? 'rgba(15, 41, 61, 0.88)'
                            : 'rgba(15, 41, 61, 0.42)';
            ctx.strokeStyle = isCorrectReveal
                ? '#34d399'
                : isWrongReveal
                    ? '#f87171'
                    : isHovered
                        ? '#fde047'
                        : isInteractive
                            ? '#38bdf8'
                            : 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = isHovered || isCorrectReveal || isWrongReveal ? 4 : 2;
            ctx.beginPath();
            ctx.roundRect(panelLeft, tier.top, panelWidth, tier.height, 14);
            ctx.fill();
            ctx.stroke();

            // Key badge pill [1]-[4]
            ctx.fillStyle = isHovered ? '#fde047' : '#0ea5e9';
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

    function drawBolt(camX) {
        if (!run) return;
        const px = run.loop
            ? run.player.x - camX
            : Math.max(90, Math.min(300, run.player.x - camX));
        const py = run.player.y;
        const boost = run.phase === 'mach_boost' || run.player.speedPadBoostTimer > 0;
        const bounce = (run.player.onGround && !run.loop)
            ? Math.abs(Math.sin(run.player.runCycle)) * (boost ? 6 : 4)
            : 0;

        ctx.save();
        ctx.translate(px, py - bounce);
        ctx.rotate(run.player.tilt || 0);

        // Speed lines during Mach-Boost
        if (boost) {
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
            ctx.lineWidth = 4;
            for (let i = -2; i <= 2; i++) {
                ctx.beginPath();
                ctx.moveTo(-36 - Math.abs(i) * 14, i * 11);
                ctx.lineTo(-96 - Math.abs(i) * 20, i * 11);
                ctx.stroke();
            }
        }

        // Bolt cyber-cheetah placeholder silhouette
        ctx.fillStyle = boost ? '#fde047' : '#22d3ee';
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 20, -0.08, 0, Math.PI * 2);
        ctx.fill();

        // Tail streak
        ctx.strokeStyle = boost ? '#facc15' : '#34d399';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-22, 2);
        ctx.lineTo(-46, -6);
        ctx.stroke();

        // Visor
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(6, -12, 18, 10, 4);
        ctx.fill();

        ctx.fillStyle = '#ecfeff';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BOLT', 0, -28);
        ctx.restore();
    }

    function render() {
        ctx.clearRect(0, 0, C.canvasWidth, C.canvasHeight);
        if (!run) {
            drawBackground(0);
            return;
        }
        drawBackground(run.cameraX);
        drawPlatformingProps(run.cameraX, run.elapsedSec);
        drawRings(run.cameraX, run.elapsedSec);
        if (run.activePrompt) {
            drawPromptBand(run.activePrompt);
            if (run.phase === 'focus_cruise' || run.phase === 'detour') {
                drawForkTiers();
            }
        }
        drawBolt(run.cameraX);
    }

    function handleCommit(tierIdx) {
        if (!run || run.phase !== 'focus_cruise') return;
        stopSpeechSafe();
        const committed = Engine.commitTier(run, tierIdx);
        if (!committed) return;
        playSparkSfx('spark_homing');
        if (run.phase === 'mach_boost') {
            playSparkSfx('spark_mach');
        } else if (run.phase === 'detour' && sound) {
            sound.playError();
        }
        updateHud();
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
        elEndTitle.textContent = '🏁 ZONE COMPLETE!';
        elEndSubtitle.textContent = `${zoneMeta.name} cleared — ${summary.correct}/${summary.attempts} forks nailed.`;
        elEndScore.textContent = String(summary.score);
        elEndAcc.textContent = `${summary.accuracy}%`;
        elEndRings.textContent = String(summary.rings);

        let reward = null;
        if (window.ArcadeProfile && typeof window.ArcadeProfile.recordSession === 'function') {
            reward = window.ArcadeProfile.recordSession({
                gameId: GAME_ID,
                grade: summary.grade,
                accuracy: summary.accuracy,
                score: summary.score,
                completed: summary.completed,
                bossDefeated: summary.bossDefeated,
                attempts: summary.attempts,
                missedItems: summary.missedItems,
                skillBreakdown: summary.skillBreakdown,
                standardBreakdown: summary.standardBreakdown,
                scheduleUpdates: summary.scheduleUpdates
            });
        }

        const starsEarned = reward ? (reward.starsEarned + (reward.questStarsEarned || 0)) : 0;
        elEndStars.textContent = `+${starsEarned} ⭐`;

        if (reward && typeof shell.renderFarmRewardBar === 'function') {
            shell.renderFarmRewardBar(reward);
        }

        if (summary.missedItems.length > 0) {
            elEndMissedWrap.classList.remove('hidden');
            elEndMissedList.innerHTML = '';
            summary.missedItems.forEach((m) => {
                const div = document.createElement('div');
                div.className = 'missed-pill';
                div.textContent = `${m.prompt} → ${m.correctChoice} (${m.explain})`;
                elEndMissedList.appendChild(div);
            });
        } else {
            elEndMissedWrap.classList.add('hidden');
        }

        refreshBestBanner();
        if (sound) sound.playVictory();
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
        Engine.step(run, dt);

        if (run.rings > prevRings) {
            playSparkSfx('spark_ring');
        } else if (run.rings < prevRings) {
            playSparkSfx('spark_scatter');
        }

        if (run.currentForkIndex !== prevForkIndex) {
            syncBgmForAct(run.currentForkIndex);
        }

        if (run.phase !== prevPhase) {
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

    function startNewRun() {
        cancelLoop();
        stopSpeechSafe();
        stopBgmSafe();
        sessionRecorded = false;
        lastSpokenKey = null;
        hoveredTier = -1;

        const grade = getActiveGrade();
        const zoneId = getActiveZone();
        const zoneMeta = getZoneMeta(zoneId);
        const mode = elModeSelect ? elModeSelect.value : 'relaxed';
        refreshZoneLabels();
        const prompts = Curriculum.buildZoneQueue(zoneId, {
            grade,
            count: FORKS_PER_RUN,
            db: window.ArcadeDB,
            shell: window.ArcadeShell
        });
        activeBgmTrack = 'zone';
        run = Engine.createRun({
            prompts,
            mode,
            grade,
            zone: zoneMeta.slug
        });

        startBgmForRun();
        updateHud();
        render();
        rafId = window.requestAnimationFrame(loop);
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
        if (x < 340 || x > 1150) return -1;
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
            handleCommit(idx);
        }
    });

    if (elDetourNextBtn) {
        elDetourNextBtn.addEventListener('click', handleDismissDetour);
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
            run.phase === 'running' &&
            (ev.code === 'Space' || ev.code === 'KeyW' || ev.code === 'ArrowUp')
        ) {
            ev.preventDefault();
            Engine.jump(run);
        } else if (ev.key === 'r' || ev.key === 'R') {
            if (run.activePrompt) {
                ev.preventDefault();
                speakPrompt(run.activePrompt.prompt, true);
            }
        }
    });

    window.addEventListener('pagehide', stopSpeechSafe);
    window.addEventListener('beforeunload', stopSpeechSafe);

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
            elDetourBanner.classList.add('hidden');
            refreshBestBanner();
            render();
        },
        onChoiceKey(digit) {
            if (!run) return;
            if (run.phase === 'focus_cruise') {
                handleCommit(digit - 1);
            }
        },
        onEnterKey() {
            if (!run) return;
            if (run.phase === 'detour') {
                handleDismissDetour();
            }
        }
    });

    if (elZoneSelect) {
        elZoneSelect.addEventListener('change', refreshZoneLabels);
    }

    refreshZoneLabels();
    syncAudioButtons();
    refreshBestBanner();
    render();
})();
