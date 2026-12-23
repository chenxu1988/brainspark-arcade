'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const audioJsPath = path.join(rootDir, 'shared', 'audio.js');
const audioDir = path.join(rootDir, 'assets', 'audio');
const creditsPath = path.join(audioDir, 'credits.json');

// --- Mock Browser Environment ---
function createMockAudioClass(options = {}) {
    const instances = [];
    class MockAudio {
        constructor(src) {
            this.src = src;
            this.loop = false;
            this.preload = '';
            this.volume = 1;
            this.currentTime = 0;
            this.paused = true;
            this._listeners = {};
            instances.push(this);
        }
        addEventListener(evt, fn) {
            this._listeners[evt] = this._listeners[evt] || [];
            this._listeners[evt].push(fn);
        }
        emit(evt) {
            (this._listeners[evt] || []).forEach((fn) => fn());
        }
        play() {
            if (options.rejectWith) {
                const err = typeof options.rejectWith === 'function' ? options.rejectWith(this) : options.rejectWith;
                if (err) return Promise.reject(err);
            }
            this.paused = false;
            return Promise.resolve();
        }
        pause() {
            this.paused = true;
        }
    }
    return { MockAudio, instances };
}

function createMockAudioContext() {
    let bufferCalls = 0;
    let oscCalls = 0;
    let noiseCalls = 0;
    const noopParam = () => ({
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        exponentialRampToValueAtTime() {},
        cancelScheduledValues() {},
        setTargetAtTime() {}
    });
    class MockAudioContext {
        constructor() {
            this.currentTime = 0;
            this.sampleRate = 44100;
            this.state = 'running';
            this.destination = {};
        }
        resume() { return Promise.resolve(); }
        createGain() { return { gain: noopParam(), connect() {} }; }
        createOscillator() {
            oscCalls++;
            return { type: 'sine', frequency: noopParam(), connect() {}, start() {}, stop() {} };
        }
        createBiquadFilter() {
            return { type: 'lowpass', frequency: noopParam(), Q: noopParam(), connect() {} };
        }
        createBuffer(ch, len) {
            bufferCalls++;
            return { getChannelData: () => new Float32Array(len) };
        }
        createBufferSource() {
            noiseCalls++;
            return { buffer: null, connect() {}, start() {}, stop() {} };
        }
    }
    return {
        MockAudioContext,
        stats: () => ({ bufferCalls, oscCalls, noiseCalls })
    };
}

function loadAudioModule(envOverrides = {}) {
    const listeners = {};
    const mockDocument = {
        getElementById() { return null; },
        addEventListener(evt, fn) {
            listeners[evt] = listeners[evt] || [];
            listeners[evt].push(fn);
        },
        removeEventListener(evt, fn) {
            if (!listeners[evt]) return;
            listeners[evt] = listeners[evt].filter((f) => f !== fn);
        },
        dispatch(evt, evObj = {}) {
            (listeners[evt] || []).slice().forEach((fn) => fn(evObj));
        }
    };

    const sandbox = {
        window: {},
        document: mockDocument,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        Date,
        Math,
        Promise,
        Set,
        Object,
        Array,
        String,
        Number,
        Boolean,
        ...envOverrides
    };
    sandbox.window = sandbox;
    vm.runInNewContext(fs.readFileSync(audioJsPath, 'utf8'), sandbox, { filename: 'shared/audio.js' });
    return { ArcadeAudio: sandbox.ArcadeAudio, mockDocument };
}

async function runTests() {
    // 1. BgmPlayer HTMLAudioElement playback, ducking, and teardown
    {
        const { MockAudio, instances } = createMockAudioClass();
        const { MockAudioContext } = createMockAudioContext();
        const { ArcadeAudio } = loadAudioModule({ Audio: MockAudio, AudioContext: MockAudioContext });

        const mgr = new ArcadeAudio.BaseSoundManager({
            main: { src: '../../assets/audio/bgm-astro.mp3', volume: 0.28, bpm: 120, lead: ['C5'], bass: ['C3'] },
            boss: { src: '../../assets/audio/bgm-boss.mp3', volume: 0.30, bpm: 150, lead: ['E5'], bass: ['E2'] }
        }, 'main');
        mgr.init();
        mgr.bgmController.start();
        await new Promise((r) => setTimeout(r, 320));

        assert.strictEqual(instances.length, 1, 'Creates one HTMLAudioElement for main track');
        assert.strictEqual(instances[0].loop, true, 'BGM audio loops continuously');
        assert.strictEqual(instances[0].paused, false, 'BGM audio is playing');
        assert(Math.abs(instances[0].volume - 0.28) < 0.02, `Expected nominal volume ~0.28, got ${instances[0].volume}`);

        // Audio Ducking
        mgr.bgmController.setDucking(true);
        await new Promise((r) => setTimeout(r, 180));
        assert(Math.abs(instances[0].volume - 0.07) < 0.02, `Expected ducked volume ~0.07, got ${instances[0].volume}`);

        mgr.bgmController.setDucking(false);
        await new Promise((r) => setTimeout(r, 180));
        assert(Math.abs(instances[0].volume - 0.28) < 0.02, `Expected restored volume ~0.28, got ${instances[0].volume}`);

        // Track switch
        mgr.bgmController.setTrack('boss');
        await new Promise((r) => setTimeout(r, 320));
        assert.strictEqual(instances.length, 2, 'Creates second HTMLAudioElement for boss track');
        assert.strictEqual(instances[0].paused, true, 'Previous track paused on switch');
        assert.strictEqual(instances[1].paused, false, 'Boss track playing after switch');

        // Teardown
        mgr.bgmController.stop();
        assert.strictEqual(instances[1].paused, true, 'Active track paused on stop()');
        assert.strictEqual(mgr.bgmController.rampTimer, null, 'Volume ramp timer cleared on stop()');
    }

    // 2. Fallback to ChiptuneSequencer on error, but preserve src on NotAllowedError
    {
        let blockAutoplay = true;
        const { MockAudio, instances } = createMockAudioClass({
            rejectWith: () => (blockAutoplay ? Object.assign(new Error('Autoplay blocked'), { name: 'NotAllowedError' }) : null)
        });
        const { MockAudioContext } = createMockAudioContext();
        const { ArcadeAudio, mockDocument } = loadAudioModule({ Audio: MockAudio, AudioContext: MockAudioContext });

        const mgr = new ArcadeAudio.BaseSoundManager({
            main: { src: '../../assets/audio/bgm-hub.mp3', volume: 0.24, bpm: 120, lead: ['C5'], bass: ['C3'] }
        }, 'main');

        mgr.armAutoStart();
        await new Promise((r) => setTimeout(r, 30));
        assert.strictEqual(mgr.bgmController.failedSrcs.size, 0, 'NotAllowedError must not mark src as failed');

        // User gesture unlocks playback
        blockAutoplay = false;
        mockDocument.dispatch('pointerdown', { target: { id: 'other' } });
        await new Promise((r) => setTimeout(r, 30));
        assert.strictEqual(instances[0].paused, false, 'armAutoStart starts BGM on first user gesture');

        // Simulate decode/load error -> falls back to ChiptuneSequencer
        instances[0].emit('error');
        assert.strictEqual(mgr.bgmController.failedSrcs.has('../../assets/audio/bgm-hub.mp3'), true, 'Error marks src failed');
        assert.strictEqual(mgr.bgmController.fallback.isPlaying, true, 'Fallback ChiptuneSequencer starts on audio error');
        mgr.bgmController.stop();
        assert.strictEqual(mgr.bgmController.fallback.isPlaying, false, 'Fallback stops cleanly on stop()');
    }

    // 2b. armAutoStart must not throw synchronously when shouldPlayFn references a TDZ let/const
    {
        const { MockAudio } = createMockAudioClass();
        const { MockAudioContext } = createMockAudioContext();
        const { ArcadeAudio } = loadAudioModule({ Audio: MockAudio, AudioContext: MockAudioContext });
        const mgr = new ArcadeAudio.BaseSoundManager({
            main: { src: '../../assets/audio/bgm-life.mp3', volume: 0.28 }
        }, 'main');
        mgr.armAutoStart(() => !laterPausedFlag);
        let laterPausedFlag = false;
        await new Promise((r) => setTimeout(r, 30));
        mgr.bgmController.stop();
    }

    // 3. Upgraded procedural SFX + cached noise buffer + new shared stingers
    {
        const { MockAudioContext, stats } = createMockAudioContext();
        const { ArcadeAudio } = loadAudioModule({ AudioContext: MockAudioContext });
        const mgr = new ArcadeAudio.BaseSoundManager({}, null);

        mgr.playClick();
        mgr.playSuccess();
        mgr.playError();
        mgr.playVictory();
        mgr.playDefeat();
        mgr.playStreak(4);
        mgr.playBossAlert();
        ['explosion', 'hit', 'shield_up', 'shield_down', 'unlock', 'laser', 'castle_hit', 'coin', 'pin', 'stamp'].forEach((k) => {
            mgr.playAction(k);
        });
        mgr.playGameStart('launch');
        mgr.playGameStart('roar');

        const s = stats();
        assert.strictEqual(s.bufferCalls, 1, `Noise buffer must be created once and cached, got ${s.bufferCalls}`);
        assert(s.oscCalls >= 20, `Expected layered oscillator calls, got ${s.oscCalls}`);
        assert(s.noiseCalls >= 5, `Expected noise burst calls, got ${s.noiseCalls}`);
    }

    // 3b. Arcade Farm procedural SFX cues (FEN-106)
    {
        const { MockAudioContext, stats } = createMockAudioContext();
        const { ArcadeAudio } = loadAudioModule({ AudioContext: MockAudioContext });
        const mgr = new ArcadeAudio.BaseSoundManager({}, null);
        let fallbackClicks = 0;
        const origClick = mgr.playClick.bind(mgr);
        mgr.playClick = () => {
            fallbackClicks++;
            origClick();
        };

        const farmCues = [
            'farm_plant',
            'farm_water',
            'farm_harvest',
            'farm_fertilize',
            'farm_animal',
            'farm_craft',
            'farm_levelup'
        ];
        farmCues.forEach((cue) => {
            const before = stats();
            mgr.playAction(cue);
            const after = stats();
            const delta = (after.oscCalls - before.oscCalls) + (after.noiseCalls - before.noiseCalls);
            assert(delta >= 2, `Expected layered Web Audio synthesis for ${cue}, got ${delta} nodes`);
        });
        assert.strictEqual(fallbackClicks, 0, `Farm SFX cues must not fall through to playClick(), got ${fallbackClicks}`);
    }

    // 3c. Math Tanks procedural SFX cues (FEN-117)
    {
        const { MockAudioContext, stats } = createMockAudioContext();
        const { ArcadeAudio } = loadAudioModule({ AudioContext: MockAudioContext });
        const mgr = new ArcadeAudio.BaseSoundManager({}, null);
        let fallbackClicks = 0;
        const origClick = mgr.playClick.bind(mgr);
        mgr.playClick = () => {
            fallbackClicks++;
            origClick();
        };

        const tankCues = [
            'tank_fire',
            'tank_brick',
            'tank_steel',
            'tank_ricochet',
            'tank_pop',
            'tank_powerup',
            'tank_door_open'
        ];
        tankCues.forEach((cue) => {
            const before = stats();
            mgr.playAction(cue);
            const after = stats();
            const delta = (after.oscCalls - before.oscCalls) + (after.noiseCalls - before.noiseCalls);
            assert(delta >= 2, `Expected layered Web Audio synthesis for ${cue}, got ${delta} nodes`);
        });
        assert.strictEqual(fallbackClicks, 0, `Math Tanks SFX cues must not fall through to playClick(), got ${fallbackClicks}`);

        // Spark Dash procedural SFX cues (FEN-177)
        const sparkCues = [
            'spark_ring',
            'spark_spring',
            'spark_spin',
            'spark_homing',
            'spark_mach',
            'spark_scatter'
        ];
        sparkCues.forEach((cue) => {
            const before = stats();
            mgr.playAction(cue);
            const after = stats();
            const delta = (after.oscCalls - before.oscCalls) + (after.noiseCalls - before.noiseCalls);
            assert(delta >= 2, `Expected layered Web Audio synthesis for ${cue}, got ${delta} nodes`);
        });
        assert.strictEqual(fallbackClicks, 0, `Spark Dash SFX cues must not fall through to playClick(), got ${fallbackClicks}`);
    }

    // 4. Audio asset & provenance audit (REQ-1, REQ-2)
    {
        assert(fs.existsSync(creditsPath), 'assets/audio/credits.json must exist');
        const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf8'));
        const allowedLicenses = new Set(['CC0 1.0', 'Public Domain', 'CC BY 4.0']);
        const requiredFiles = [
            'bgm-hub.mp3', 'bgm-astro.mp3', 'bgm-castle.mp3', 'bgm-dino.mp3',
            'bgm-fraction.mp3', 'bgm-life.mp3', 'bgm-logic.mp3', 'bgm-plane.mp3',
            'bgm-science.mp3', 'bgm-word.mp3', 'bgm-boss.mp3', 'bgm-farm.mp3', 'bgm-spark-dash.mp3'
        ];
        for (const removed of ['bgm-detective.mp3', 'bgm-us-states.mp3']) {
            assert(!fs.existsSync(path.join(audioDir, removed)), `Deduplicated audio file should stay removed: ${removed}`);
        }

        assert(Array.isArray(credits.tracks), 'credits.json must contain tracks array');
        const byFile = new Map(credits.tracks.map((t) => [t.file, t]));
        let totalBytes = 0;

        for (const file of requiredFiles) {
            const fullPath = path.join(audioDir, file);
            assert(fs.existsSync(fullPath), `Missing audio asset: assets/audio/${file}`);
            const stat = fs.statSync(fullPath);
            assert(stat.size > 10 * 1024, `Audio asset unexpectedly tiny: ${file} (${stat.size} bytes)`);
            totalBytes += stat.size;

            const entry = byFile.get(file);
            assert(entry, `Missing credits.json entry for ${file}`);
            assert(allowedLicenses.has(entry.license), `Non-commercial-safe license for ${file}: ${entry.license}`);
            assert(entry.sourceUrl && /^https?:\/\//.test(entry.sourceUrl), `Missing sourceUrl for ${file}`);
        }

        const maxBytes = 5 * 1024 * 1024;
        assert(totalBytes <= maxBytes, `Total audio bundle exceeds 5 MB cap: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB`);
    }

    console.log('test-audio OK: BgmPlayer, armAutoStart, ducking, fallback, SFX stingers, Spark Dash SFX, and 13 CC0/CC-BY assets verified.');
}

runTests().catch((err) => {
    console.error('test-audio FAILED:', err);
    process.exit(1);
});
