'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

const rootDir = path.join(__dirname, '..');
const audioJsPath = path.join(rootDir, 'shared', 'audio.js');
const generatorPath = path.join(rootDir, 'scripts', 'generate-voice-clips.js');
const manifestPath = path.join(rootDir, 'assets', 'voice', 'manifest.js');
const creditsPath = path.join(rootDir, 'assets', 'voice', 'credits.json');
const elaWordsPath = path.join(rootDir, 'db', 'ela-words.js');

function createMockVoiceEnv(options = {}) {
    const audioInstances = [];
    const utterances = [];
    let cancelCalls = 0;

    class MockAudio {
        constructor(src) {
            this.src = src;
            this.loop = false;
            this.preload = '';
            this.volume = 1;
            this.playbackRate = 1;
            this.currentTime = 0;
            this.paused = true;
            this._listeners = {};
            this.onended = null;
            this.onerror = null;
            audioInstances.push(this);
        }
        addEventListener(evt, fn) {
            this._listeners[evt] = this._listeners[evt] || [];
            this._listeners[evt].push(fn);
        }
        removeEventListener(evt, fn) {
            if (!this._listeners[evt]) return;
            this._listeners[evt] = this._listeners[evt].filter((f) => f !== fn);
        }
        emit(evt) {
            if (evt === 'ended' && typeof this.onended === 'function') this.onended();
            if (evt === 'error' && typeof this.onerror === 'function') this.onerror();
            (this._listeners[evt] || []).slice().forEach((fn) => fn());
        }
        play() {
            if (options.rejectPlay) {
                const err = typeof options.rejectPlay === 'function' ? options.rejectPlay(this) : options.rejectPlay;
                if (err) return Promise.reject(err);
            }
            this.paused = false;
            return Promise.resolve();
        }
        pause() {
            this.paused = true;
        }
    }

    class MockUtterance {
        constructor(text) {
            this.text = text;
            this.lang = '';
            this.rate = 1;
            this.pitch = 1;
            this.volume = 1;
            this.voice = null;
            this.onstart = null;
            this.onend = null;
            this.onerror = null;
        }
    }

    const mockSpeechSynthesis = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices() { return []; },
        cancel() {
            cancelCalls++;
            this.speaking = false;
            this.pending = false;
        },
        resume() { this.paused = false; },
        speak(utter) {
            utterances.push(utter);
            this.speaking = true;
            if (typeof utter.onstart === 'function') utter.onstart();
        }
    };

    const mockDocument = {
        currentScript: options.scriptSrc ? { src: options.scriptSrc } : null,
        getElementById() { return null; },
        addEventListener() {},
        removeEventListener() {}
    };

    const sandbox = {
        window: {},
        document: mockDocument,
        URL,
        Audio: options.noAudio ? undefined : MockAudio,
        SpeechSynthesisUtterance: MockUtterance,
        speechSynthesis: options.noSpeech ? undefined : mockSpeechSynthesis,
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
        Boolean
    };
    if (options.noSpeech) {
        delete sandbox.speechSynthesis;
    }
    if (options.preManifest) {
        sandbox.ArcadeVoiceManifest = options.preManifest;
    }
    sandbox.window = sandbox;
    vm.runInNewContext(fs.readFileSync(audioJsPath, 'utf8'), sandbox, { filename: 'shared/audio.js' });

    return {
        ArcadeAudio: sandbox.ArcadeAudio,
        sandbox,
        audioInstances,
        utterances,
        speechSynthesis: mockSpeechSynthesis,
        getCancelCalls: () => cancelCalls
    };
}

const COMMERCIAL_SAFE_LICENSES = new Set([
    'Apache-2.0',
    'MIT',
    'CC0-1.0',
    'CC0 1.0',
    'Public Domain',
    'BSD-3-Clause'
]);

async function runTests() {
    // --- Seam 3: Offline Generator Helpers & Asset Audit ---
    const gen = require(generatorPath);
    const MAX_VOICE_BYTES = gen.MAX_VOICE_BYTES;

    // 3a. Extract deduplicated, normalized words from db/ela-words.js
    {
        const words = gen.extractElaWords(elaWordsPath);
        assert(Array.isArray(words) && words.length >= 750, `Expected >=750 unique words, got ${words.length}`);
        const keys = new Set(words.map((w) => w.key));
        assert.strictEqual(keys.size, words.length, 'Extracted words must be deduplicated by normalized key');
        assert(keys.has('friend'), 'Expected grade3 word "friend"');
        assert(keys.has('laser'), 'Expected scifi word "laser"');
        assert(keys.has('ecosystem'), 'Expected grade4 word "ecosystem"');
        assert(keys.has('zenith'), 'Expected grade5/scifi word "zenith"');

        // Verify deterministic slug generation and no duplicate slugs
        const slugs = new Set(words.map((w) => w.slug));
        assert.strictEqual(slugs.size, words.length, 'Each unique word key must map to a unique slug');
        for (const item of words) {
            assert(/^[a-z0-9-]+$/.test(item.slug), `Slug must be filename-safe: ${item.slug}`);
            assert.strictEqual(item.relPath, `ela/${item.slug}.mp3`);
        }
    }

    // 3b. Manifest & credits emission + idempotent skip + <=12 MB budget enforcement
    {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcade-voice-test-'));
        try {
            const elaDir = path.join(tmpDir, 'ela');
            fs.mkdirSync(elaDir, { recursive: true });
            fs.writeFileSync(path.join(elaDir, 'friend.mp3'), Buffer.alloc(1024, 1));
            fs.writeFileSync(path.join(elaDir, 'orbit.mp3'), Buffer.alloc(2048, 2));

            const clipMap = {
                friend: 'ela/friend.mp3',
                orbit: 'ela/orbit.mp3'
            };
            const outManifest = path.join(tmpDir, 'manifest.js');
            const outCredits = path.join(tmpDir, 'credits.json');

            const stats = gen.writeVoiceOutputs({
                voiceDir: tmpDir,
                manifestPath: outManifest,
                creditsPath: outCredits,
                clips: clipMap,
                engine: 'piper',
                voice: 'en_US-lessac-medium',
                license: 'MIT',
                sampleRate: 24000,
                bitrate: '40k',
                maxBytes: MAX_VOICE_BYTES
            });

            assert.strictEqual(stats.clipCount, 2);
            assert.strictEqual(stats.totalBytes, 3072);

            // Load emitted manifest.js in a browser-like VM (no fetch, file:// safe)
            const sandbox = { window: {} };
            sandbox.window = sandbox;
            vm.runInNewContext(fs.readFileSync(outManifest, 'utf8'), sandbox, { filename: 'manifest.js' });
            assert.strictEqual(sandbox.ArcadeVoiceManifest.version, 1);
            assert.strictEqual(sandbox.ArcadeVoiceManifest.baseDir, 'assets/voice');
            assert.strictEqual(sandbox.ArcadeVoiceManifest.clips.friend, 'ela/friend.mp3');
            assert.strictEqual(sandbox.ArcadeVoiceManifest.clips.orbit, 'ela/orbit.mp3');

            const credits = JSON.parse(fs.readFileSync(outCredits, 'utf8'));
            assert.strictEqual(credits.engine, 'piper');
            assert.strictEqual(credits.license, 'MIT');
            assert.strictEqual(credits.clipCount, 2);
            assert.strictEqual(credits.totalBytes, 3072);

            // Budget cap enforcement must throw when directory-wide total (including orphan .mp3) exceeds maxBytes
            fs.writeFileSync(path.join(elaDir, 'orphan.mp3'), Buffer.alloc(1024, 3));
            assert.throws(() => {
                gen.writeVoiceOutputs({
                    voiceDir: tmpDir,
                    manifestPath: outManifest,
                    creditsPath: outCredits,
                    clips: clipMap,
                    engine: 'piper',
                    voice: 'en_US-lessac-medium',
                    license: 'MIT',
                    sampleRate: 24000,
                    bitrate: '40k',
                    maxBytes: 3500
                });
            }, /budget|exceed/i, 'Must throw when directory-wide clip bytes exceed maxBytes');
        } finally {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    }

    // 3c. Repo assets/voice/manifest.js & credits.json audit
    {
        assert(fs.existsSync(manifestPath), 'assets/voice/manifest.js must exist');
        assert(fs.existsSync(creditsPath), 'assets/voice/credits.json must exist');

        const sandbox = { window: {} };
        sandbox.window = sandbox;
        vm.runInNewContext(fs.readFileSync(manifestPath, 'utf8'), sandbox, { filename: 'assets/voice/manifest.js' });
        const manifest = sandbox.ArcadeVoiceManifest;
        assert(manifest && typeof manifest === 'object', 'ArcadeVoiceManifest must be defined');
        assert.strictEqual(manifest.version, 1, 'manifest.version must be 1');
        assert.strictEqual(manifest.baseDir, 'assets/voice', 'manifest.baseDir must be assets/voice');
        assert(manifest.clips && typeof manifest.clips === 'object', 'manifest.clips must be an object');

        const voiceDir = path.join(rootDir, 'assets', 'voice');
        let totalBytes = 0;
        const clipEntries = Object.entries(manifest.clips);
        for (const [key, relPath] of clipEntries) {
            assert.strictEqual(key, key.toLowerCase().trim(), `Manifest key must be normalized lowercase: ${key}`);
            assert(typeof relPath === 'string' && relPath.endsWith('.mp3'), `Manifest path must be .mp3: ${relPath}`);
            const fullPath = path.join(voiceDir, relPath);
            assert(fs.existsSync(fullPath), `Missing voice clip referenced by manifest: ${relPath}`);
            totalBytes += fs.statSync(fullPath).size;
        }
        const diskTotalBytes = gen.sumDirectoryAudioBytes(voiceDir);
        assert(diskTotalBytes <= MAX_VOICE_BYTES, `Voice directory exceeds 12 MB cap: ${diskTotalBytes} bytes`);

        const credits = JSON.parse(fs.readFileSync(creditsPath, 'utf8'));
        assert(COMMERCIAL_SAFE_LICENSES.has(credits.license), `Non-commercial-safe voice license: ${credits.license}`);
        assert.strictEqual(credits.clipCount, clipEntries.length, 'credits.json clipCount must match manifest.clips');
        assert.strictEqual(credits.totalBytes, Math.max(totalBytes, diskTotalBytes), 'credits.json totalBytes must match disk total');
    }

    // --- Seam 1: resolveVoiceClip & registerVoiceClips ---
    {
        // Resolves file:// URL identically from nested game script path
        const env = createMockVoiceEnv({
            scriptSrc: 'file:///D:/brainspark-arcade/shared/audio.js',
            preManifest: {
                version: 1,
                baseDir: 'assets/voice',
                clips: {
                    friend: 'ela/friend.mp3'
                }
            }
        });

        assert.strictEqual(
            env.ArcadeAudio.resolveVoiceClip('  FRIEND  '),
            'file:///D:/brainspark-arcade/assets/voice/ela/friend.mp3',
            'resolveVoiceClip must normalize whitespace/case and resolve against script root'
        );
        assert.strictEqual(
            env.ArcadeAudio.resolveVoiceClip('unknownword'),
            null,
            'resolveVoiceClip must return null when word is absent'
        );
        assert.strictEqual(
            env.ArcadeAudio.resolveVoiceClip('anything', { clipUrl: 'file:///custom/override.mp3' }),
            'file:///custom/override.mp3',
            'options.clipUrl must take precedence over manifest'
        );

        // Late registration via registerVoiceClips (manifest loaded after shared/audio.js)
        env.ArcadeAudio.registerVoiceClips({
            version: 1,
            baseDir: 'assets/voice',
            clips: { Orbit: 'ela/orbit.mp3' }
        });
        assert.strictEqual(
            env.ArcadeAudio.resolveVoiceClip('orbit'),
            'file:///D:/brainspark-arcade/assets/voice/ela/orbit.mp3',
            'registerVoiceClips must merge and normalize keys'
        );
    }

    // --- Seam 2: speakText / BaseSoundManager.speak clip-first playback, ducking, fallback & teardown ---
    {
        // 2a. Clip-first playback, playbackRate clamping [0.75, 1.25], BGM ducking, and onStart/onEnd
        const env = createMockVoiceEnv({
            scriptSrc: 'file:///D:/brainspark-arcade/shared/audio.js',
            preManifest: {
                version: 1,
                baseDir: 'assets/voice',
                clips: { friend: 'ela/friend.mp3', galaxy: 'ela/galaxy.mp3' }
            }
        });

        const mgr = new env.ArcadeAudio.BaseSoundManager({}, null);
        let starts = 0;
        let ends = 0;
        mgr.speak('Friend', false, {
            rate: 1.8,
            volume: 0.9,
            onStart: () => { starts++; },
            onEnd: () => { ends++; }
        });

        assert.strictEqual(env.audioInstances.length, 1, 'Must create HTMLAudioElement for matching clip');
        assert.strictEqual(env.utterances.length, 0, 'Must NOT call speechSynthesis when clip matches');
        assert.strictEqual(env.audioInstances[0].playbackRate, 1.25, 'playbackRate must clamp upper bound to 1.25');
        assert.strictEqual(env.audioInstances[0].volume, 0.9, 'volume must apply to clip');
        assert.strictEqual(mgr.bgmController.ducked, true, 'BGM must duck while clip plays');
        assert.strictEqual(starts, 1, 'onStart must fire once');

        env.audioInstances[0].emit('ended');
        assert.strictEqual(ends, 1, 'onEnd must fire when clip finishes');
        assert.strictEqual(mgr.bgmController.ducked, false, 'BGM ducking must restore after clip ends');

        // Lower bound playbackRate clamping & default 1.0x when rate is omitted
        env.ArcadeAudio.speakText('galaxy', { rate: 0.4 });
        assert.strictEqual(env.audioInstances[1].playbackRate, 0.75, 'playbackRate must clamp lower bound to 0.75');

        env.ArcadeAudio.speakText('galaxy');
        assert.strictEqual(env.audioInstances[2].playbackRate, 1.0, 'Default clip playbackRate must be 1.0 when options.rate is omitted');

        // Single-utterance replacement: speaking again stops previous clip & ignores stale ended event
        let staleEndFired = false;
        env.ArcadeAudio.speakText('friend', { onEnd: () => { staleEndFired = true; } });
        const clipToInterrupt = env.audioInstances[3];
        env.ArcadeAudio.speakText('galaxy');
        assert.strictEqual(clipToInterrupt.paused, true, 'New speakText must pause previous clip');
        assert.strictEqual(clipToInterrupt.currentTime, 0, 'New speakText must reset previous clip currentTime');
        clipToInterrupt.emit('ended');
        assert.strictEqual(staleEndFired, false, 'Stale ended event from interrupted clip must be ignored');

        // stopSpeech() teardown + un-ducking
        mgr.speak('friend');
        const activeClip = env.audioInstances[env.audioInstances.length - 1];
        assert.strictEqual(mgr.bgmController.ducked, true);
        mgr.stopSpeech();
        assert.strictEqual(activeClip.paused, true, 'stopSpeech must pause active voice clip');
        assert.strictEqual(activeClip.currentTime, 0, 'stopSpeech must reset active voice clip');
        assert.strictEqual(mgr.bgmController.ducked, false, 'stopSpeech must restore BGM ducking');
    }

    {
        // 2b. Clip error & play() rejection -> automatic Web Speech fallback + failedVoiceUrls cache
        const env = createMockVoiceEnv({
            scriptSrc: 'file:///D:/brainspark-arcade/shared/audio.js',
            preManifest: {
                version: 1,
                baseDir: 'assets/voice',
                clips: {
                    broken: 'ela/broken.mp3',
                    rejected: 'ela/rejected.mp3'
                }
            },
            rejectPlay: (audio) => (audio.src.includes('rejected.mp3') ? new Error('Decode failed') : null)
        });

        let endCount = 0;
        env.ArcadeAudio.speakText('broken', { onEnd: () => { endCount++; } });
        assert.strictEqual(env.audioInstances.length, 1);
        assert.strictEqual(env.utterances.length, 0);

        // Simulate HTMLAudioElement error event -> falls back to speechSynthesis
        env.audioInstances[0].emit('error');
        assert.strictEqual(env.utterances.length, 1, 'Audio error must fall back to speechSynthesis');
        assert.strictEqual(env.utterances[0].text, 'broken');
        env.utterances[0].onend();
        assert.strictEqual(endCount, 1, 'onEnd must fire once after fallback speech completes');

        // Second call for same broken clip skips Audio and goes straight to speechSynthesis
        assert.strictEqual(env.ArcadeAudio.resolveVoiceClip('broken'), null, 'Failed clip URL must be cached in failedVoiceUrls');
        env.ArcadeAudio.speakText('broken');
        assert.strictEqual(env.audioInstances.length, 1, 'Must not retry failed clip URL');
        assert.strictEqual(env.utterances.length, 2, 'Retry must go directly to speechSynthesis');

        // Promise rejection from audio.play() -> falls back to speechSynthesis
        let rejectEndCount = 0;
        env.ArcadeAudio.speakText('rejected', { onEnd: () => { rejectEndCount++; } });
        await new Promise((r) => setTimeout(r, 20));
        assert.strictEqual(env.utterances.length, 3, 'play() rejection must fall back to speechSynthesis');
        assert.strictEqual(env.utterances[2].text, 'rejected');
        env.utterances[2].onend();
        assert.strictEqual(rejectEndCount, 1, 'onEnd must fire after rejection fallback');
    }

    {
        // 2c. Voice disabled (enabled: false) & force override & missing speechSynthesis safety
        const env = createMockVoiceEnv({
            scriptSrc: 'file:///D:/brainspark-arcade/shared/audio.js',
            preManifest: {
                version: 1,
                baseDir: 'assets/voice',
                clips: { friend: 'ela/friend.mp3' }
            },
            noSpeech: true
        });

        let disabledEnded = false;
        env.ArcadeAudio.speakText('friend', { enabled: false, onEnd: () => { disabledEnded = true; } });
        assert.strictEqual(env.audioInstances.length, 0, 'Must not play clip when enabled is false');
        assert.strictEqual(disabledEnded, true, 'Must still invoke onEnd when disabled');

        // force: true plays clip even when enabled is false and speechSynthesis is missing
        env.ArcadeAudio.speakText('friend', { enabled: false, force: true });
        assert.strictEqual(env.audioInstances.length, 1, 'force: true must play clip even when speechSynthesis is absent');

        // Missing clip + missing speechSynthesis -> degrades gracefully without throwing
        let fallbackEnded = false;
        env.ArcadeAudio.speakText('unmapped', { onEnd: () => { fallbackEnded = true; } });
        assert.strictEqual(fallbackEnded, true, 'Must call onEnd gracefully when neither clip nor speechSynthesis exists');
    }

    console.log('test-voice OK: resolveVoiceClip, clip-first playback, fallback, teardown, and generator/asset audit passed.');
}

runTests().catch((err) => {
    console.error('test-voice FAILED:', err);
    process.exit(1);
});
