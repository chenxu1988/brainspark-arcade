(function (global) {
    'use strict';

    const NOTE_FREQ = {
        C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, B2: 123.47,
        C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
        C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99,
        G4: 392.00, Gs4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
        C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99,
        G5: 783.99, A5: 880.00, B5: 987.77, C6: 1046.50, D6: 1174.66, E6: 1318.51
    };

    const DEFAULT_BGM_VOLUME = 0.28;
    const DUCK_MULTIPLIER = 0.25;

    class ChiptuneSequencer {
        constructor(tracks = {}, defaultTrack = null) {
            this.tracks = tracks;
            this.currentTrack = defaultTrack || Object.keys(tracks)[0] || null;
            this.isPlaying = false;
            this.step = 0;
            this.timerId = null;
            this.ctx = null;
            this.masterGain = null;
            this.ducked = false;
        }

        setContext(ctx) {
            this.ctx = ctx;
            if (ctx && typeof ctx.createGain === 'function') {
                this.masterGain = ctx.createGain();
                this.masterGain.gain.setValueAtTime(this.ducked ? DUCK_MULTIPLIER : 1.0, ctx.currentTime);
                this.masterGain.connect(ctx.destination);
            }
        }

        setDucking(isDucked) {
            this.ducked = Boolean(isDucked);
            if (this.ctx && this.masterGain) {
                const now = this.ctx.currentTime;
                const target = this.ducked ? DUCK_MULTIPLIER : 1.0;
                this.masterGain.gain.cancelScheduledValues(now);
                this.masterGain.gain.setTargetAtTime(target, now, 0.08);
            }
        }

        setTracks(tracks, defaultTrack = null) {
            this.tracks = tracks || {};
            this.currentTrack = defaultTrack || Object.keys(this.tracks)[0] || null;
        }

        setTrack(trackName) {
            if (!this.tracks[trackName]) return;
            if (this.currentTrack === trackName) return;
            this.currentTrack = trackName;
            this.step = 0;
            if (this.isPlaying) {
                this.restartLoop();
            }
        }

        start() {
            if (this.isPlaying || !this.ctx || !this.currentTrack || !this.tracks[this.currentTrack]) return;
            this.isPlaying = true;
            this.step = 0;
            this.restartLoop();
        }

        stop() {
            this.isPlaying = false;
            if (this.timerId) {
                clearInterval(this.timerId);
                this.timerId = null;
            }
        }

        restartLoop() {
            if (this.timerId) {
                clearInterval(this.timerId);
                this.timerId = null;
            }
            const track = this.tracks[this.currentTrack];
            if (!track) return;
            const stepMs = (60 / (track.bpm || 132) / 2) * 1000;
            this.playStep();
            this.timerId = setInterval(() => this.playStep(), stepMs);
        }

        playTone(freq, duration, type, volume) {
            if (!this.ctx || !freq) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type || 'square';
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(this.masterGain || this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        }

        playDrum(isKick) {
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            if (isKick) {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(135, now);
                osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.09);
            } else {
                osc.type = 'square';
                osc.frequency.setValueAtTime(980, now);
                gain.gain.setValueAtTime(0.012, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
                osc.connect(gain);
                gain.connect(this.masterGain || this.ctx.destination);
                osc.start(now);
                osc.stop(now + 0.025);
            }
        }

        playStep() {
            if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;
            const track = this.tracks[this.currentTrack];
            if (!track || !track.lead || track.lead.length === 0) return;

            const idx = this.step % track.lead.length;
            const stepSec = 60 / (track.bpm || 132) / 2;

            const leadNote = track.lead[idx];
            const bassNote = track.bass ? track.bass[idx % track.bass.length] : null;

            if (leadNote && NOTE_FREQ[leadNote]) {
                this.playTone(NOTE_FREQ[leadNote], stepSec * 0.85, track.leadWave || 'square', track.leadVol || 0.032);
            }
            if (bassNote && NOTE_FREQ[bassNote]) {
                this.playTone(NOTE_FREQ[bassNote], stepSec * 0.9, track.bassWave || 'triangle', track.bassVol || 0.055);
            }

            if (track.drums !== false) {
                if (idx % 4 === 0) this.playDrum(true);
                else if (idx % 2 === 1) this.playDrum(false);
            }

            this.step++;
        }
    }

    /**
     * File-safe hybrid BGM player (ADR 0003).
     * Plays curated .mp3 loops via HTMLAudioElement (no fetch/CORS on file://)
     * with smooth JS volume ramping for fade-in/out and Audio Ducking,
     * falling back automatically to ChiptuneSequencer if a track omits src or fails.
     */
    class BgmPlayer {
        constructor(tracks = {}, defaultTrack = null) {
            this.tracks = tracks || {};
            this.currentTrack = defaultTrack || Object.keys(this.tracks)[0] || null;
            this.isPlaying = false;
            this.autoplayBlocked = false;
            this.onStateChange = null;
            this.ducked = false;
            this.ctx = null;
            this.audioCache = {};
            this.failedSrcs = new Set();
            this.activeAudio = null;
            this.rampTimer = null;
            this.fallback = new ChiptuneSequencer(this.tracks, this.currentTrack);
        }

        setContext(ctx) {
            this.ctx = ctx;
            this.fallback.setContext(ctx);
        }

        setTracks(tracks, defaultTrack = null) {
            this.tracks = tracks || {};
            this.currentTrack = defaultTrack || Object.keys(this.tracks)[0] || null;
            this.fallback.setTracks(this.tracks, this.currentTrack);
        }

        _nominalVolume(track) {
            if (track && typeof track.volume === 'number' && Number.isFinite(track.volume)) {
                return Math.max(0, Math.min(1, track.volume));
            }
            return DEFAULT_BGM_VOLUME;
        }

        _targetVolume(track) {
            const base = this._nominalVolume(track || this.tracks[this.currentTrack]);
            return this.ducked ? base * DUCK_MULTIPLIER : base;
        }

        _clearRamp() {
            if (this.rampTimer) {
                clearInterval(this.rampTimer);
                this.rampTimer = null;
            }
        }

        _rampTo(audio, target, durationMs = 240) {
            this._clearRamp();
            if (!audio) return;
            const clamped = Math.max(0, Math.min(1, target));
            const startVol = typeof audio.volume === 'number' ? audio.volume : clamped;
            if (durationMs <= 0 || Math.abs(startVol - clamped) < 0.004) {
                try {
                    audio.volume = clamped;
                } catch {
                    // Ignore audio volume assignment errors
                }
                return;
            }
            const startTime = Date.now();
            this.rampTimer = setInterval(() => {
                const ratio = Math.min(1, (Date.now() - startTime) / durationMs);
                const next = startVol + (clamped - startVol) * ratio;
                try {
                    audio.volume = Math.max(0, Math.min(1, next));
                } catch {
                    // Ignore
                }
                if (ratio >= 1 || !this.isPlaying || this.activeAudio !== audio) {
                    this._clearRamp();
                }
            }, 20);
        }

        _getOrCreateAudio(src) {
            if (this.audioCache[src]) return this.audioCache[src];
            if (typeof global.Audio !== 'function') return null;
            const audio = new global.Audio(src);
            audio.loop = true;
            audio.preload = 'auto';
            if (typeof audio.addEventListener === 'function') {
                audio.addEventListener('error', () => {
                    this.failedSrcs.add(src);
                    if (this.activeAudio === audio) {
                        this._clearRamp();
                        this.activeAudio = null;
                        if (this.isPlaying) {
                            this.fallback.start();
                        }
                    }
                });
            }
            this.audioCache[src] = audio;
            return audio;
        }

        setDucking(isDucked) {
            this.ducked = Boolean(isDucked);
            this.fallback.setDucking(this.ducked);
            if (this.activeAudio && this.isPlaying) {
                this._rampTo(this.activeAudio, this._targetVolume(), 120);
            }
        }

        setTrack(trackName) {
            if (!this.tracks[trackName]) return;
            if (this.currentTrack === trackName) return;
            const wasPlaying = this.isPlaying;
            if (this.activeAudio) {
                this._clearRamp();
                try {
                    this.activeAudio.pause();
                    this.activeAudio.currentTime = 0;
                } catch {
                    // Ignore
                }
                this.activeAudio = null;
            }
            this.fallback.stop();
            this.currentTrack = trackName;
            this.fallback.setTrack(trackName);
            this.isPlaying = false;
            if (wasPlaying) {
                this.start();
            }
        }

        start() {
            if (!this.currentTrack || !this.tracks[this.currentTrack]) return false;
            const track = this.tracks[this.currentTrack];

            if (this.isPlaying) {
                if (this.activeAudio && !this.activeAudio.paused) return true;
                if (this.fallback.isPlaying) return true;
            }

            this.isPlaying = true;

            if (track.src && !this.failedSrcs.has(track.src) && typeof global.Audio === 'function') {
                this.fallback.stop();
                const audio = this._getOrCreateAudio(track.src);
                if (audio) {
                    this.activeAudio = audio;
                    try {
                        audio.volume = 0;
                    } catch {
                        // Ignore
                    }
                    let playResult;
                    try {
                        playResult = audio.play();
                    } catch (err) {
                        playResult = Promise.reject(err);
                    }
                    if (playResult && typeof playResult.then === 'function') {
                        playResult.then(() => {
                            this.autoplayBlocked = false;
                            if (this.isPlaying && this.activeAudio === audio) {
                                this._rampTo(audio, this._targetVolume(track), 280);
                            }
                            if (typeof this.onStateChange === 'function') this.onStateChange('playing');
                        }).catch((err) => {
                            if (err && err.name === 'NotAllowedError') {
                                // Browser autoplay policy blocked start before gesture; keep src valid
                                if (this.activeAudio === audio) {
                                    this.isPlaying = false;
                                    this.autoplayBlocked = true;
                                }
                                if (typeof this.onStateChange === 'function') this.onStateChange('blocked');
                                return;
                            }
                            this.failedSrcs.add(track.src);
                            if (this.activeAudio === audio) {
                                this._clearRamp();
                                this.activeAudio = null;
                                if (this.isPlaying) {
                                    this.fallback.start();
                                }
                            }
                        });
                    } else {
                        this._rampTo(audio, this._targetVolume(track), 280);
                    }
                    return true;
                }
            }

            this.fallback.start();
            return this.fallback.isPlaying;
        }

        stop() {
            this.isPlaying = false;
            this.autoplayBlocked = false;
            this._clearRamp();
            if (this.activeAudio) {
                try {
                    this.activeAudio.pause();
                } catch {
                    // Ignore
                }
            }
            this.fallback.stop();
            if (typeof this.onStateChange === 'function') this.onStateChange('stopped');
        }

        reset() {
            this.stop();
            Object.keys(this.audioCache).forEach((src) => {
                try {
                    this.audioCache[src].currentTime = 0;
                } catch {
                    // Ignore
                }
            });
            this.activeAudio = null;
        }
    }

    const PREFERRED_NATURAL_RE = /\b(aria|jenny|ana|ava|emma|andrew|guy|brian|michelle|sonia|libby)\b/i;
    const ROBOTIC_VOICE_RE = /\b(david|zira|mark|hazel|george|susan|espeak|festival|compact)\b/i;

    let cachedVoices = [];

    function refreshVoices() {
        if (!('speechSynthesis' in global) || typeof global.speechSynthesis.getVoices !== 'function') {
            cachedVoices = [];
            return cachedVoices;
        }
        try {
            const list = global.speechSynthesis.getVoices() || [];
            if (list.length > 0) {
                cachedVoices = list.slice();
            }
        } catch {
            // Ignore synthesis errors
        }
        return cachedVoices;
    }

    if ('speechSynthesis' in global) {
        refreshVoices();
        if (typeof global.speechSynthesis.addEventListener === 'function') {
            global.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
        } else if ('onvoiceschanged' in global.speechSynthesis) {
            global.speechSynthesis.onvoiceschanged = refreshVoices;
        }
    }

    function scoreVoice(voice, targetLang = 'en-US') {
        if (!voice) return -999;
        const name = String(voice.name || '');
        const lang = String(voice.lang || '').toLowerCase();
        const target = String(targetLang || 'en-US').toLowerCase();
        const targetBase = target.split('-')[0];

        if (targetBase && !lang.startsWith(targetBase)) return -500;

        let score = 0;
        if (lang === target) score += 40;
        else if (lang.startsWith('en-us')) score += 32;
        else if (lang.startsWith('en-')) score += 16;

        if (/\bnatural\b/i.test(name)) {
            score += 120;
            if (PREFERRED_NATURAL_RE.test(name)) score += 18;
        } else if (/\b(premium|enhanced|siri)\b/i.test(name)) {
            score += 95;
        } else if (/google us english/i.test(name)) {
            score += 80;
        } else if (/^google /i.test(name)) {
            score += 70;
        } else if (/\b(samantha|alex|karen|daniel|moira|tessa|nicky|aaron)\b/i.test(name)) {
            score += 55;
        }

        if (/online/i.test(name) && /\bnatural\b/i.test(name)) {
            score += 10;
        }

        if (ROBOTIC_VOICE_RE.test(name) && !/\b(natural|premium|enhanced)\b/i.test(name)) {
            score -= 40;
        }

        if (voice.default) score += 2;
        return score;
    }

    function isNaturalVoice(voice) {
        if (!voice) return false;
        const name = String(voice.name || '');
        return /\b(natural|premium|enhanced|siri)\b/i.test(name) || /^google /i.test(name);
    }

    function getVoices(lang = 'en-US') {
        const list = refreshVoices();
        const targetBase = String(lang || 'en-US').toLowerCase().split('-')[0];
        return list
            .filter((v) => !targetBase || String(v.lang || '').toLowerCase().startsWith(targetBase))
            .map((v) => ({
                voice: v,
                name: v.name || '',
                voiceURI: v.voiceURI || v.name || '',
                lang: v.lang || '',
                localService: Boolean(v.localService),
                isNatural: isNaturalVoice(v),
                score: scoreVoice(v, lang)
            }))
            .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    }

    function getPreferredVoiceURI() {
        try {
            if (global.ArcadeProfile && typeof global.ArcadeProfile.getGameData === 'function') {
                const prefs = global.ArcadeProfile.getGameData('audioPrefs', null);
                if (prefs && typeof prefs.voiceURI === 'string') return prefs.voiceURI;
            }
        } catch {
            // Ignore storage errors
        }
        return '';
    }

    function setPreferredVoiceURI(voiceURI) {
        const cleanURI = typeof voiceURI === 'string' ? voiceURI.trim() : '';
        try {
            if (global.ArcadeProfile && typeof global.ArcadeProfile.getGameData === 'function' && typeof global.ArcadeProfile.setGameData === 'function') {
                const existing = global.ArcadeProfile.getGameData('audioPrefs', null);
                const next = (existing && typeof existing === 'object') ? { ...existing } : {};
                next.voiceURI = cleanURI;
                global.ArcadeProfile.setGameData('audioPrefs', next);
            }
        } catch {
            // Ignore storage errors
        }
        return cleanURI;
    }

    function pickBestVoice(lang = 'en-US', preferredURI = null) {
        const ranked = getVoices(lang);
        if (ranked.length === 0) return null;
        const targetURI = typeof preferredURI === 'string' ? preferredURI : getPreferredVoiceURI();
        if (targetURI) {
            const match = ranked.find((item) => item.voiceURI === targetURI || item.name === targetURI);
            if (match) return match.voice;
        }
        return ranked[0].voice;
    }

    function normalizeSpeechText(text) {
        return String(text || '')
            .replace(/_{2,}/g, ' blank ')
            .replace(/\s*×\s*/g, ' times ')
            .replace(/\s*÷\s*/g, ' divided by ')
            .replace(/\s*−\s*/g, ' minus ')
            .replace(/\s*≤\s*/g, ' less than or equal to ')
            .replace(/\s*≥\s*/g, ' greater than or equal to ')
            .replace(/\s*≠\s*/g, ' not equal to ')
            .replace(/\s*=\s*/g, ' equals ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    let voiceBaseRoot = null;
    try {
        const scriptEl = global.document && global.document.currentScript;
        if (scriptEl && scriptEl.src && typeof global.URL === 'function') {
            voiceBaseRoot = new global.URL('../', scriptEl.src).href;
        }
    } catch {
        voiceBaseRoot = null;
    }

    const voiceClips = Object.create(null);
    let voiceBaseDir = 'assets/voice';
    let activeVoiceAudio = null;
    let activeVoiceCleanup = null;
    const failedVoiceUrls = new Set();
    let voicePlayToken = 0;

    function registerVoiceClips(manifest) {
        if (!manifest || typeof manifest !== 'object') return;
        if (typeof manifest.baseDir === 'string' && manifest.baseDir.trim()) {
            voiceBaseDir = manifest.baseDir.trim().replace(/\/+$/, '');
        }
        const entries = (manifest.clips && typeof manifest.clips === 'object') ? manifest.clips : manifest;
        Object.keys(entries).forEach((rawKey) => {
            if (rawKey === 'version' || rawKey === 'baseDir' || rawKey === 'clips') return;
            const relPath = entries[rawKey];
            if (typeof relPath !== 'string' || !relPath.trim()) return;
            const normKey = normalizeSpeechText(rawKey).toLowerCase();
            if (normKey) {
                voiceClips[normKey] = relPath.trim();
            }
        });
    }

    if (global.ArcadeVoiceManifest) {
        registerVoiceClips(global.ArcadeVoiceManifest);
    }

    function resolveVoiceClip(text, options = {}) {
        if (options && typeof options.clipUrl === 'string' && options.clipUrl.trim()) {
            const directUrl = options.clipUrl.trim();
            return failedVoiceUrls.has(directUrl) ? null : directUrl;
        }
        const key = normalizeSpeechText(text).toLowerCase();
        if (!key) return null;

        let relPath = voiceClips[key];
        let baseDir = voiceBaseDir;
        if (!relPath && global.ArcadeVoiceManifest && global.ArcadeVoiceManifest.clips) {
            const manifestClips = global.ArcadeVoiceManifest.clips;
            if (typeof manifestClips[key] === 'string' && manifestClips[key].trim()) {
                relPath = manifestClips[key].trim();
                if (typeof global.ArcadeVoiceManifest.baseDir === 'string' && global.ArcadeVoiceManifest.baseDir.trim()) {
                    baseDir = global.ArcadeVoiceManifest.baseDir.trim().replace(/\/+$/, '');
                }
            }
        }
        if (!relPath) return null;

        let resolvedUrl;
        if (/^(?:https?:|file:|data:|blob:)/i.test(relPath)) {
            resolvedUrl = relPath;
        } else {
            const cleanRel = relPath.replace(/^\/+/, '');
            const joined = baseDir ? `${baseDir}/${cleanRel}` : cleanRel;
            if (voiceBaseRoot && typeof global.URL === 'function') {
                try {
                    resolvedUrl = new global.URL(joined, voiceBaseRoot).href;
                } catch {
                    resolvedUrl = joined;
                }
            } else {
                resolvedUrl = joined;
            }
        }
        return failedVoiceUrls.has(resolvedUrl) ? null : resolvedUrl;
    }

    function resetVoiceAudioElement(audio) {
        if (!audio) return;
        try {
            audio.pause();
            audio.currentTime = 0;
        } catch {
            // Ignore audio teardown errors
        }
    }

    function stopActiveVoiceClip() {
        if (typeof activeVoiceCleanup === 'function') {
            const cleanup = activeVoiceCleanup;
            activeVoiceCleanup = null;
            activeVoiceAudio = null;
            cleanup();
            return;
        }
        if (activeVoiceAudio) {
            const audio = activeVoiceAudio;
            activeVoiceAudio = null;
            resetVoiceAudioElement(audio);
        }
    }

    function speakText(text, options = {}) {
        const {
            enabled = true,
            force = false,
            lang = 'en-US',
            rate,
            pitch = 1.0,
            volume = 1.0,
            voiceURI = null,
            onStart = null,
            onEnd = null
        } = options;
        const hasCustomRate = typeof rate === 'number' && Number.isFinite(rate);
        const speechRate = hasCustomRate ? rate : 0.96;
        const spoken = normalizeSpeechText(text);
        if ((!enabled && !force) || !spoken) {
            if (typeof onEnd === 'function') onEnd();
            return;
        }

        const token = ++voicePlayToken;
        stopActiveVoiceClip();

        if ('speechSynthesis' in global) {
            try {
                if (global.speechSynthesis.speaking || global.speechSynthesis.pending) {
                    global.speechSynthesis.cancel();
                }
            } catch {
                // Ignore synthesis cancel errors
            }
        }

        const speakWithWebSpeech = (alreadyStarted) => {
            if (token !== voicePlayToken) return;
            if (!('speechSynthesis' in global)) {
                if (typeof onEnd === 'function') onEnd();
                return;
            }
            try {
                if (global.speechSynthesis.paused) {
                    global.speechSynthesis.resume();
                }
                const utter = new SpeechSynthesisUtterance(spoken);
                const selectedVoice = pickBestVoice(lang, voiceURI);
                if (selectedVoice) {
                    utter.voice = selectedVoice;
                    utter.lang = selectedVoice.lang || lang;
                } else {
                    utter.lang = lang;
                }
                utter.rate = speechRate;
                utter.pitch = pitch;
                utter.volume = volume;
                let ended = false;
                const finish = () => {
                    if (ended || token !== voicePlayToken) return;
                    ended = true;
                    if (typeof onEnd === 'function') onEnd();
                };
                let started = Boolean(alreadyStarted);
                const notifyStart = () => {
                    if (started || token !== voicePlayToken) return;
                    started = true;
                    if (typeof onStart === 'function') onStart();
                };
                utter.onstart = notifyStart;
                utter.onend = finish;
                utter.onerror = finish;
                notifyStart();
                global.speechSynthesis.speak(utter);
            } catch {
                if (token === voicePlayToken && typeof onEnd === 'function') onEnd();
            }
        };

        const clipUrl = resolveVoiceClip(spoken, options);
        if (clipUrl && typeof global.Audio === 'function') {
            try {
                const audio = new global.Audio(clipUrl);
                audio.preload = 'auto';
                const clampedRate = hasCustomRate ? Math.max(0.75, Math.min(1.25, rate)) : 1.0;
                const clampedVol = Math.max(0, Math.min(1, typeof volume === 'number' && Number.isFinite(volume) ? volume : 1.0));
                try {
                    audio.playbackRate = clampedRate;
                    audio.volume = clampedVol;
                } catch {
                    // Ignore audio property assignment errors
                }

                let settled = false;
                const detach = () => {
                    if (typeof audio.removeEventListener === 'function') {
                        audio.removeEventListener('ended', onClipEnded);
                        audio.removeEventListener('error', onClipFailed);
                    }
                    if (audio.onended === onClipEnded) audio.onended = null;
                    if (audio.onerror === onClipFailed) audio.onerror = null;
                    if (activeVoiceAudio === audio) {
                        activeVoiceAudio = null;
                        activeVoiceCleanup = null;
                    }
                };

                const onClipEnded = () => {
                    if (settled || token !== voicePlayToken) return;
                    settled = true;
                    detach();
                    if (typeof onEnd === 'function') onEnd();
                };

                const onClipFailed = () => {
                    if (settled || token !== voicePlayToken) return;
                    settled = true;
                    failedVoiceUrls.add(clipUrl);
                    detach();
                    resetVoiceAudioElement(audio);
                    speakWithWebSpeech(true);
                };

                if (typeof audio.addEventListener === 'function') {
                    audio.addEventListener('ended', onClipEnded);
                    audio.addEventListener('error', onClipFailed);
                } else {
                    audio.onended = onClipEnded;
                    audio.onerror = onClipFailed;
                }

                activeVoiceAudio = audio;
                activeVoiceCleanup = () => {
                    settled = true;
                    detach();
                    resetVoiceAudioElement(audio);
                };

                if (typeof onStart === 'function') onStart();

                let playResult;
                try {
                    playResult = audio.play();
                } catch (err) {
                    playResult = Promise.reject(err);
                }
                if (playResult && typeof playResult.then === 'function') {
                    playResult.catch(() => {
                        onClipFailed();
                    });
                }
                return;
            } catch {
                failedVoiceUrls.add(clipUrl);
                stopActiveVoiceClip();
            }
        }

        speakWithWebSpeech(false);
    }

    function stopSpeech() {
        voicePlayToken++;
        stopActiveVoiceClip();
        if ('speechSynthesis' in global) {
            try {
                global.speechSynthesis.cancel();
            } catch {
                // Ignore
            }
        }
    }

    const STREAK_SCALE = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];

    class BaseSoundManager {
        constructor(tracks = {}, defaultTrack = null) {
            this.ctx = null;
            this._noiseBuffer = null;
            this._noiseBufferCtx = null;
            this.soundEnabled = true;
            this.bgmEnabled = true;
            this.voiceEnabled = true;
            this._startSfxUntil = 0;
            this._pendingSpeakTimer = null;
            this._autoStartCleanup = null;
            this.bgmController = new BgmPlayer(tracks, defaultTrack);
            this.loadAudioPrefs();
            if (typeof setTimeout === 'function') {
                setTimeout(() => this.syncAudioButtons(), 0);
            }
        }

        loadAudioPrefs() {
            try {
                if (global.ArcadeProfile && typeof global.ArcadeProfile.getGameData === 'function') {
                    const prefs = global.ArcadeProfile.getGameData('audioPrefs', null);
                    if (prefs && typeof prefs === 'object') {
                        if (typeof prefs.soundEnabled === 'boolean') this.soundEnabled = prefs.soundEnabled;
                        if (typeof prefs.bgmEnabled === 'boolean') this.bgmEnabled = prefs.bgmEnabled;
                        if (typeof prefs.voiceEnabled === 'boolean') this.voiceEnabled = prefs.voiceEnabled;
                    }
                }
            } catch {
                // Ignore storage errors
            }
        }

        saveAudioPrefs() {
            try {
                if (global.ArcadeProfile && typeof global.ArcadeProfile.setGameData === 'function') {
                    const existing = typeof global.ArcadeProfile.getGameData === 'function'
                        ? global.ArcadeProfile.getGameData('audioPrefs', null)
                        : null;
                    const base = (existing && typeof existing === 'object') ? existing : {};
                    global.ArcadeProfile.setGameData('audioPrefs', {
                        ...base,
                        soundEnabled: Boolean(this.soundEnabled),
                        bgmEnabled: Boolean(this.bgmEnabled),
                        voiceEnabled: Boolean(this.voiceEnabled)
                    });
                }
            } catch {
                // Ignore storage errors
            }
        }

        syncAudioButtons() {
            if (!global.document) return;
            const soundBtn = global.document.getElementById('sound-toggle');
            if (soundBtn) {
                soundBtn.innerText = this.soundEnabled ? '🔊 Sound: On' : '🔇 Sound: Off';
                soundBtn.classList.toggle('active', this.soundEnabled);
            }
            const bgmBtn = global.document.getElementById('bgm-toggle');
            if (bgmBtn) {
                const blocked = Boolean(this.bgmEnabled && this.bgmController && this.bgmController.autoplayBlocked);
                bgmBtn.innerText = blocked
                    ? '🎵 Tap for Music'
                    : (this.bgmEnabled ? '🎵 Music: On' : '🎵 Music: Off');
                bgmBtn.classList.toggle('active', this.bgmEnabled && !blocked);
                bgmBtn.classList.toggle('needs-unlock', blocked);
            }
            const voiceBtn = global.document.getElementById('voice-toggle');
            if (voiceBtn) {
                voiceBtn.innerText = this.voiceEnabled ? '🗣️ Voice: On' : '🔇 Voice: Off';
                voiceBtn.classList.toggle('active', this.voiceEnabled);
            }
        }

        init() {
            if (!this.ctx) {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                    this.bgmController.setContext(this.ctx);
                }
            }
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
        }

        /**
         * Attempts to start BGM immediately (respecting bgmEnabled), and if blocked
         * by browser autoplay policy, unlocks cleanly on the first user gesture.
         */
        armAutoStart(shouldPlayFn = null) {
            this.disarmAutoStart();
            if (this.bgmController) {
                this.bgmController.onStateChange = () => this.syncAudioButtons();
            }
            const canPlay = () => {
                if (typeof shouldPlayFn !== 'function') return true;
                try {
                    return Boolean(shouldPlayFn());
                } catch {
                    return true;
                }
            };
            const tryStart = () => {
                if (!this.bgmEnabled) return false;
                if (!canPlay()) return false;
                this.init();
                return Boolean(this.bgmController.start());
            };

            // Defer initial autoplay attempt until after caller module finishes initializing
            if (typeof setTimeout === 'function') {
                setTimeout(() => tryStart(), 0);
            } else {
                tryStart();
            }

            if (!global.document || typeof global.document.addEventListener !== 'function') return;
            const events = ['pointerdown', 'keydown', 'click', 'touchstart'];
            const onGesture = (ev) => {
                // If user clicks #bgm-toggle while autoplay is blocked, let the button handler unlock it
                if (ev && ev.target && ev.target.id === 'bgm-toggle') {
                    this.disarmAutoStart();
                    return;
                }
                this.disarmAutoStart();
                tryStart();
            };
            events.forEach((evt) => global.document.addEventListener(evt, onGesture, { capture: true, passive: true }));
            this._autoStartCleanup = () => {
                events.forEach((evt) => global.document.removeEventListener(evt, onGesture, { capture: true }));
                this._autoStartCleanup = null;
            };
        }

        disarmAutoStart() {
            if (typeof this._autoStartCleanup === 'function') {
                this._autoStartCleanup();
            }
        }

        _ttsScale() {
            return (activeVoiceAudio || (global.speechSynthesis && global.speechSynthesis.speaking)) ? 0.65 : 1.0;
        }

        _jitter(freq, pct = 0.05) {
            return freq * (1 + (Math.random() * 2 - 1) * pct);
        }

        _getNoiseBuffer() {
            if (!this.ctx || typeof this.ctx.createBuffer !== 'function') return null;
            if (this._noiseBuffer && this._noiseBufferCtx === this.ctx) return this._noiseBuffer;
            const length = Math.max(1, Math.floor((this.ctx.sampleRate || 44100) * 1.0));
            const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate || 44100);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            this._noiseBuffer = buffer;
            this._noiseBufferCtx = this.ctx;
            return buffer;
        }

        _playNote({
            freq,
            endFreq = null,
            duration = 0.14,
            type = 'triangle',
            volume = 0.08,
            delay = 0,
            attack = 0.008,
            filterFreq = null
        }) {
            if (!this.ctx || !freq) return;
            const start = this.ctx.currentTime + delay;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(Math.max(1, freq), start);
            if (endFreq !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), start + duration);
            }

            const peak = Math.max(0.002, volume * this._ttsScale());
            const attackEnd = start + Math.min(attack, duration * 0.35);
            gain.gain.setValueAtTime(0.001, start);
            gain.gain.linearRampToValueAtTime(peak, attackEnd);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

            if (filterFreq && typeof this.ctx.createBiquadFilter === 'function') {
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(filterFreq, start);
                osc.connect(filter);
                filter.connect(gain);
            } else {
                osc.connect(gain);
            }

            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + duration + 0.02);
        }

        _playNoiseBurst({
            duration = 0.12,
            filterType = 'bandpass',
            startFreq = 1200,
            endFreq = null,
            q = 1.2,
            volume = 0.08,
            delay = 0
        }) {
            if (!this.ctx || typeof this.ctx.createBufferSource !== 'function') return;
            const buffer = this._getNoiseBuffer();
            if (!buffer) return;

            const start = this.ctx.currentTime + delay;
            const src = this.ctx.createBufferSource();
            src.buffer = buffer;

            const gain = this.ctx.createGain();
            const peak = Math.max(0.002, volume * this._ttsScale());
            gain.gain.setValueAtTime(peak, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

            if (typeof this.ctx.createBiquadFilter === 'function') {
                const filter = this.ctx.createBiquadFilter();
                filter.type = filterType;
                filter.Q.setValueAtTime(q, start);
                filter.frequency.setValueAtTime(Math.max(20, startFreq), start);
                if (endFreq !== null) {
                    filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
                }
                src.connect(filter);
                filter.connect(gain);
            } else {
                src.connect(gain);
            }

            gain.connect(this.ctx.destination);
            src.start(start);
            src.stop(start + duration + 0.02);
        }

        playTone(freq, duration = 0.12, type = 'sine', volume = 0.08, endFreq = null) {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            if (endFreq !== null) {
                osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), now + duration);
            }
            gain.gain.setValueAtTime(Math.max(0.002, volume * this._ttsScale()), now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        }

        playFanfare(notes = [523.25, 659.25, 783.99], stepDelay = 0.085) {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            notes.forEach((freq, idx) => {
                const delay = idx * stepDelay;
                this._playNote({ freq, duration: 0.22, type: 'triangle', volume: 0.08, delay, filterFreq: 3200 });
                this._playNote({ freq: freq * 2, duration: 0.16, type: 'sine', volume: 0.028, delay: delay + 0.01 });
            });
        }

        playClick() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            const base = this._jitter(680, 0.06);
            this._playNote({ freq: base, endFreq: base * 0.45, duration: 0.045, type: 'triangle', volume: 0.065, attack: 0.003 });
            this._playNoiseBurst({ duration: 0.022, filterType: 'bandpass', startFreq: 2200, q: 2.0, volume: 0.03 });
        }

        playError() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            // Gentle, kid-friendly double woody thud
            this._playNote({ freq: 210, endFreq: 145, duration: 0.11, type: 'triangle', volume: 0.09, filterFreq: 680 });
            this._playNote({ freq: 160, endFreq: 110, duration: 0.14, type: 'sawtooth', volume: 0.045, delay: 0.085, filterFreq: 480 });
        }

        playSuccess() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            const chord = [523.25, 659.25, 783.99];
            chord.forEach((f, idx) => {
                const d = idx * 0.065;
                this._playNote({ freq: f, duration: 0.19, type: 'triangle', volume: 0.075, delay: d, filterFreq: 3600 });
                this._playNote({ freq: f * 2, duration: 0.14, type: 'sine', volume: 0.025, delay: d + 0.01 });
            });
        }

        playStreak(count = 1) {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            const idx = Math.max(0, Math.min(STREAK_SCALE.length - 1, (Number(count) || 1) - 1));
            const root = STREAK_SCALE[idx];
            this._playNote({ freq: root, duration: 0.14, type: 'triangle', volume: 0.08, filterFreq: 4000 });
            this._playNote({ freq: root * 1.25, duration: 0.18, type: 'sine', volume: 0.06, delay: 0.055 });
            if (count >= 3) {
                this._playNote({ freq: root * 2, duration: 0.22, type: 'sine', volume: 0.038, delay: 0.095 });
            }
        }

        playVictory() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            const melody = [523.25, 659.25, 783.99, 1046.50];
            melody.forEach((f, idx) => {
                const d = idx * 0.085;
                this._playNote({ freq: f, duration: 0.24, type: 'triangle', volume: 0.085, delay: d, filterFreq: 3800 });
                this._playNote({ freq: f * 0.5, duration: 0.22, type: 'sine', volume: 0.04, delay: d });
            });
            // Warm final C-major chord shimmer
            [523.25, 659.25, 783.99, 1046.50].forEach((f) => {
                this._playNote({ freq: f, duration: 0.52, type: 'triangle', volume: 0.045, delay: 0.34, attack: 0.02, filterFreq: 3400 });
            });
            this._playNote({ freq: 2093.0, duration: 0.36, type: 'sine', volume: 0.022, delay: 0.38 });
        }

        playDefeat() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            // Sympathetic descending minor cadence (distinct from Victory, never harsh)
            const notes = [392.00, 349.23, 311.13, 261.63];
            notes.forEach((f, idx) => {
                const d = idx * 0.13;
                const dur = idx === notes.length - 1 ? 0.42 : 0.19;
                this._playNote({ freq: f, duration: dur, type: 'triangle', volume: 0.08, delay: d, filterFreq: 1400 });
                this._playNote({ freq: f * 0.5, duration: dur, type: 'sine', volume: 0.04, delay: d });
            });
        }

        playBossAlert() {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            [0, 0.22].forEach((d) => {
                this._playNote({ freq: 146.83, endFreq: 130.81, duration: 0.18, type: 'sawtooth', volume: 0.08, delay: d, filterFreq: 720 });
                this._playNote({ freq: 440, endFreq: 660, duration: 0.17, type: 'triangle', volume: 0.055, delay: d });
            });
            this._playNoiseBurst({ duration: 0.26, filterType: 'bandpass', startFreq: 500, endFreq: 1800, q: 2.5, volume: 0.045, delay: 0.12 });
        }

        playAction(kind) {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            switch (kind) {
                case 'summon':
                    this._playNote({ freq: this._jitter(440, 0.04), endFreq: 880, duration: 0.13, type: 'triangle', volume: 0.075, filterFreq: 3200 });
                    this._playNote({ freq: 659.25, endFreq: 1318.5, duration: 0.12, type: 'sine', volume: 0.04, delay: 0.03 });
                    break;
                case 'clash':
                    this._playNoiseBurst({ duration: 0.11, filterType: 'bandpass', startFreq: 2400, endFreq: 700, q: 1.5, volume: 0.075 });
                    this._playNote({ freq: this._jitter(220, 0.05), endFreq: 85, duration: 0.13, type: 'sawtooth', volume: 0.06, filterFreq: 900 });
                    break;
                case 'castle_hit':
                    this._playNote({ freq: 120, endFreq: 42, duration: 0.2, type: 'sine', volume: 0.11 });
                    this._playNoiseBurst({ duration: 0.18, filterType: 'lowpass', startFreq: 420, endFreq: 90, q: 1.0, volume: 0.09 });
                    break;
                case 'laser':
                    this._playNote({ freq: this._jitter(920, 0.05), endFreq: 210, duration: 0.11, type: 'sawtooth', volume: 0.06, filterFreq: 2200 });
                    this._playNote({ freq: 1400, endFreq: 420, duration: 0.07, type: 'sine', volume: 0.035 });
                    break;
                case 'plane_laser':
                    this._playNote({ freq: this._jitter(860, 0.05), endFreq: 140, duration: 0.10, type: 'sawtooth', volume: 0.055, filterFreq: 2000 });
                    break;
                case 'explosion':
                    this._playNoiseBurst({ duration: 0.36, filterType: 'lowpass', startFreq: 900, endFreq: 80, q: 1.1, volume: 0.14 });
                    this._playNote({ freq: 135, endFreq: 36, duration: 0.28, type: 'sine', volume: 0.11 });
                    break;
                case 'hit':
                    this._playNote({ freq: 140, endFreq: 70, duration: 0.22, type: 'sawtooth', volume: 0.085, filterFreq: 600 });
                    this._playNoiseBurst({ duration: 0.14, filterType: 'bandpass', startFreq: 450, endFreq: 150, q: 1.2, volume: 0.07 });
                    break;
                case 'shield_up':
                    this._playNote({ freq: 260, endFreq: 1180, duration: 0.30, type: 'sine', volume: 0.07, attack: 0.03 });
                    this._playNote({ freq: 520, endFreq: 1560, duration: 0.26, type: 'triangle', volume: 0.04, delay: 0.04 });
                    break;
                case 'shield_down':
                    this._playNote({ freq: 380, endFreq: 75, duration: 0.24, type: 'sawtooth', volume: 0.075, filterFreq: 950 });
                    this._playNoiseBurst({ duration: 0.22, filterType: 'bandpass', startFreq: 1400, endFreq: 240, q: 1.4, volume: 0.075 });
                    break;
                case 'unlock':
                    this._playNote({ freq: 440, endFreq: 660, duration: 0.09, type: 'triangle', volume: 0.065 });
                    break;
                case 'slice':
                    this._playNoiseBurst({ duration: 0.08, filterType: 'highpass', startFreq: 2600, endFreq: 1200, q: 1.0, volume: 0.055 });
                    this._playNote({ freq: this._jitter(640, 0.05), endFreq: 1180, duration: 0.08, type: 'triangle', volume: 0.055 });
                    break;
                case 'coin':
                    this._playNote({ freq: 1318.51, duration: 0.07, type: 'sine', volume: 0.07 });
                    this._playNote({ freq: 1760.00, duration: 0.14, type: 'sine', volume: 0.075, delay: 0.055 });
                    break;
                case 'plank':
                    this._playNote({ freq: this._jitter(260, 0.05), endFreq: 155, duration: 0.09, type: 'triangle', volume: 0.075, filterFreq: 900 });
                    this._playNoiseBurst({ duration: 0.04, filterType: 'bandpass', startFreq: 700, q: 1.8, volume: 0.04 });
                    break;
                case 'rover_ping':
                    this._playNote({ freq: 980, endFreq: 1320, duration: 0.12, type: 'sine', volume: 0.07 });
                    this._playNote({ freq: 1960, duration: 0.14, type: 'sine', volume: 0.025, delay: 0.03 });
                    break;
                case 'dino_step':
                    this._playNote({ freq: this._jitter(150, 0.08), endFreq: 75, duration: 0.055, type: 'sine', volume: 0.055 });
                    this._playNoiseBurst({ duration: 0.035, filterType: 'lowpass', startFreq: 380, q: 1.0, volume: 0.03 });
                    break;
                case 'dino_jump':
                    this._playNote({ freq: 290, endFreq: 660, duration: 0.13, type: 'sine', volume: 0.075 });
                    this._playNote({ freq: 580, endFreq: 990, duration: 0.09, type: 'triangle', volume: 0.035, delay: 0.02 });
                    break;
                case 'pin': {
                    const startPin = this._jitter(520, 0.05);
                    this._playNote({ freq: startPin, endFreq: startPin * 2, duration: 0.07, type: 'triangle', volume: 0.075, attack: 0.004 });
                    this._playNote({ freq: startPin * 1.5, endFreq: startPin * 2, duration: 0.06, type: 'sine', volume: 0.04, attack: 0.004 });
                    this._playNoiseBurst({ duration: 0.02, filterType: 'bandpass', startFreq: 2100, q: 2.2, volume: 0.035 });
                    break;
                }
                case 'stamp':
                    this._playNote({ freq: 145, endFreq: 58, duration: 0.09, type: 'sine', volume: 0.10, filterFreq: 380 });
                    this._playNoiseBurst({ duration: 0.05, filterType: 'lowpass', startFreq: 420, endFreq: 120, q: 1.0, volume: 0.07 });
                    this._playNote({ freq: 523.25, duration: 0.14, type: 'triangle', volume: 0.075, delay: 0.07, filterFreq: 3400 });
                    this._playNote({ freq: 783.99, duration: 0.22, type: 'triangle', volume: 0.08, delay: 0.14, filterFreq: 3600 });
                    break;
                case 'claw':
                    this._playNote({ freq: this._jitter(460, 0.04), endFreq: 210, duration: 0.10, type: 'triangle', volume: 0.07, filterFreq: 1800 });
                    this._playNoiseBurst({ duration: 0.06, filterType: 'bandpass', startFreq: 1600, endFreq: 700, q: 1.6, volume: 0.045 });
                    break;
                case 'blast':
                    this._playNoiseBurst({ duration: 0.34, filterType: 'lowpass', startFreq: 1100, endFreq: 95, q: 1.0, volume: 0.14 });
                    this._playNote({ freq: 150, endFreq: 38, duration: 0.26, type: 'sawtooth', volume: 0.10, filterFreq: 520 });
                    break;
                case 'shop':
                    this._playNote({ freq: 659.25, duration: 0.08, type: 'triangle', volume: 0.075 });
                    this._playNote({ freq: 880.0, duration: 0.09, type: 'triangle', volume: 0.075, delay: 0.06 });
                    this._playNote({ freq: 1318.51, duration: 0.16, type: 'sine', volume: 0.08, delay: 0.12 });
                    break;
                case 'reel_light':
                    this._playNote({ freq: this._jitter(620, 0.05), endFreq: 740, duration: 0.04, type: 'triangle', volume: 0.032, filterFreq: 2200 });
                    break;
                case 'reel_heavy':
                    this._playNote({ freq: this._jitter(165, 0.06), endFreq: 120, duration: 0.07, type: 'sawtooth', volume: 0.042, filterFreq: 520 });
                    break;
                case 'mole_squeak':
                    this._playNote({ freq: 980, endFreq: 1480, duration: 0.07, type: 'sine', volume: 0.065 });
                    this._playNote({ freq: 1320, endFreq: 1760, duration: 0.06, type: 'sine', volume: 0.05, delay: 0.05 });
                    break;
                case 'farm_plant':
                    // Soft earthy soil pat + seed drop
                    this._playNoiseBurst({ duration: 0.075, filterType: 'lowpass', startFreq: 520, endFreq: 180, q: 1.1, volume: 0.065 });
                    this._playNote({ freq: this._jitter(240, 0.06), endFreq: 130, duration: 0.085, type: 'triangle', volume: 0.07, filterFreq: 900 });
                    this._playNote({ freq: 392.0, endFreq: 493.88, duration: 0.06, type: 'sine', volume: 0.035, delay: 0.045 });
                    break;
                case 'farm_water':
                    // Gentle watering-can splash + bubbly droplets
                    this._playNoiseBurst({ duration: 0.16, filterType: 'bandpass', startFreq: 1600, endFreq: 2600, q: 1.8, volume: 0.055 });
                    this._playNote({ freq: this._jitter(680, 0.05), endFreq: 1040, duration: 0.07, type: 'sine', volume: 0.05, delay: 0.02 });
                    this._playNote({ freq: this._jitter(880, 0.05), endFreq: 1320, duration: 0.08, type: 'sine', volume: 0.045, delay: 0.075 });
                    break;
                case 'farm_harvest':
                    // Crisp pop + bright harvest coin sparkle
                    this._playNote({ freq: this._jitter(523.25, 0.03), endFreq: 783.99, duration: 0.08, type: 'triangle', volume: 0.075, filterFreq: 3200 });
                    this._playNote({ freq: 1046.5, duration: 0.11, type: 'sine', volume: 0.065, delay: 0.055 });
                    this._playNote({ freq: 1318.51, duration: 0.14, type: 'sine', volume: 0.055, delay: 0.105 });
                    break;
                case 'farm_fertilize':
                    // Warm golden sparkle arpeggio
                    this._playNote({ freq: 587.33, duration: 0.10, type: 'triangle', volume: 0.065, filterFreq: 3400 });
                    this._playNote({ freq: 880.0, duration: 0.12, type: 'sine', volume: 0.06, delay: 0.055 });
                    this._playNote({ freq: 1174.66, duration: 0.16, type: 'sine', volume: 0.055, delay: 0.11 });
                    this._playNoiseBurst({ duration: 0.09, filterType: 'highpass', startFreq: 3200, endFreq: 4800, q: 1.0, volume: 0.025, delay: 0.06 });
                    break;
                case 'farm_animal':
                    // Friendly cozy pasture chime + gentle chirp
                    this._playNote({ freq: this._jitter(520, 0.05), endFreq: 680, duration: 0.09, type: 'triangle', volume: 0.07, filterFreq: 2600 });
                    this._playNote({ freq: this._jitter(660, 0.05), endFreq: 880, duration: 0.12, type: 'sine', volume: 0.06, delay: 0.075 });
                    break;
                case 'farm_craft':
                    // Cozy wooden workbench tap + warm bell
                    this._playNoiseBurst({ duration: 0.045, filterType: 'bandpass', startFreq: 950, endFreq: 520, q: 1.6, volume: 0.05 });
                    this._playNote({ freq: 330.0, endFreq: 240.0, duration: 0.07, type: 'triangle', volume: 0.065, filterFreq: 1200 });
                    this._playNote({ freq: 783.99, duration: 0.15, type: 'triangle', volume: 0.07, delay: 0.065, filterFreq: 3400 });
                    this._playNote({ freq: 1046.5, duration: 0.18, type: 'sine', volume: 0.05, delay: 0.11 });
                    break;
                case 'farm_levelup':
                    // Celebratory pastoral major fanfare
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
                        const d = idx * 0.075;
                        this._playNote({ freq: f, duration: 0.22, type: 'triangle', volume: 0.08, delay: d, filterFreq: 3800 });
                        this._playNote({ freq: f * 2, duration: 0.16, type: 'sine', volume: 0.032, delay: d + 0.015 });
                    });
                    break;
                case 'tank_fire':
                    // Crisp retro cartoon cannon pop
                    this._playNote({ freq: this._jitter(420, 0.05), endFreq: 130, duration: 0.09, type: 'triangle', volume: 0.075, filterFreq: 1800 });
                    this._playNoiseBurst({ duration: 0.045, filterType: 'bandpass', startFreq: 1100, endFreq: 420, q: 1.4, volume: 0.045 });
                    break;
                case 'tank_brick':
                    // Soft masonry tap/crumble
                    this._playNote({ freq: this._jitter(190, 0.06), endFreq: 75, duration: 0.09, type: 'triangle', volume: 0.08, filterFreq: 720 });
                    this._playNoiseBurst({ duration: 0.08, filterType: 'lowpass', startFreq: 680, endFreq: 180, q: 1.0, volume: 0.065 });
                    break;
                case 'tank_steel':
                    // Bright metallic clang
                    this._playNote({ freq: this._jitter(980, 0.03), endFreq: 740, duration: 0.10, type: 'triangle', volume: 0.065, filterFreq: 3600 });
                    this._playNote({ freq: 1480, endFreq: 1120, duration: 0.08, type: 'sine', volume: 0.04, delay: 0.01 });
                    break;
                case 'tank_ricochet':
                    // Non-violent playful metallic deflect boing
                    this._playNote({ freq: 520, endFreq: 260, duration: 0.11, type: 'sine', volume: 0.075 });
                    this._playNote({ freq: 780, endFreq: 1160, duration: 0.09, type: 'triangle', volume: 0.045, delay: 0.035, filterFreq: 2800 });
                    break;
                case 'tank_pop':
                    // Celebratory non-violent cartoon pop + sparkle
                    this._playNote({ freq: 340, endFreq: 860, duration: 0.085, type: 'sine', volume: 0.085 });
                    this._playNote({ freq: 1046.5, duration: 0.13, type: 'triangle', volume: 0.06, delay: 0.04, filterFreq: 3600 });
                    this._playNoiseBurst({ duration: 0.04, filterType: 'highpass', startFreq: 2400, endFreq: 1200, q: 1.0, volume: 0.03 });
                    break;
                case 'tank_powerup':
                    // Classic 4-note arcade power-up arpeggio
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
                        this._playNote({ freq: f, duration: 0.12, type: 'triangle', volume: 0.07, delay: idx * 0.05, filterFreq: 3400 });
                    });
                    break;
                case 'tank_door_open':
                    // Metallic Armory blast-door slide + bright hydraulic unlock chime
                    this._playNoiseBurst({ duration: 0.16, filterType: 'bandpass', startFreq: 420, endFreq: 1180, q: 1.8, volume: 0.055 });
                    this._playNote({ freq: 392, endFreq: 587.33, duration: 0.13, type: 'triangle', volume: 0.07, delay: 0.03, filterFreq: 2600 });
                    this._playNote({ freq: 783.99, endFreq: 1046.5, duration: 0.14, type: 'sine', volume: 0.065, delay: 0.09 });
                    break;
                case 'spark_ring':
                    // Bright crisp two-note golden ring chime
                    this._playNote({ freq: this._jitter(987.77, 0.015), duration: 0.065, type: 'sine', volume: 0.07 });
                    this._playNote({ freq: this._jitter(1318.51, 0.015), duration: 0.18, type: 'triangle', volume: 0.065, delay: 0.05, filterFreq: 4200 });
                    this._playNote({ freq: 2637.02, duration: 0.12, type: 'sine', volume: 0.022, delay: 0.055 });
                    break;
                case 'spark_spring':
                    // Bouncy upward spring boing
                    this._playNote({ freq: 190, endFreq: 920, duration: 0.22, type: 'sine', volume: 0.09, attack: 0.006 });
                    this._playNote({ freq: 380, endFreq: 1180, duration: 0.16, type: 'triangle', volume: 0.04, delay: 0.02, filterFreq: 3200 });
                    break;
                case 'spark_spin':
                    // Fast spin-rev charge
                    this._playNote({ freq: 160, endFreq: 680, duration: 0.18, type: 'sawtooth', volume: 0.065, filterFreq: 1600 });
                    this._playNoiseBurst({ duration: 0.15, filterType: 'bandpass', startFreq: 450, endFreq: 2400, q: 2.2, volume: 0.045 });
                    break;
                case 'spark_homing':
                    // Snappy Homing Dash whoosh + lock-on zip
                    this._playNoiseBurst({ duration: 0.11, filterType: 'bandpass', startFreq: 900, endFreq: 3600, q: 1.6, volume: 0.065 });
                    this._playNote({ freq: 440, endFreq: 1320, duration: 0.12, type: 'triangle', volume: 0.075, filterFreq: 3600 });
                    break;
                case 'spark_mach':
                    // Mach-Boost sonic boom + electric shimmer
                    this._playNote({ freq: 140, endFreq: 44, duration: 0.26, type: 'sine', volume: 0.12 });
                    this._playNoiseBurst({ duration: 0.24, filterType: 'bandpass', startFreq: 620, endFreq: 3800, q: 1.1, volume: 0.095 });
                    this._playNote({ freq: 523.25, endFreq: 1046.5, duration: 0.20, type: 'triangle', volume: 0.065, delay: 0.04, filterFreq: 3800 });
                    this._playNote({ freq: 1567.98, duration: 0.22, type: 'sine', volume: 0.035, delay: 0.09 });
                    break;
                case 'spark_scatter':
                    // Cascading non-violent Ring Scatter jingle
                    [1567.98, 1396.91, 1174.66, 1046.5, 880.0].forEach((f, idx) => {
                        const d = idx * 0.045;
                        this._playNote({ freq: this._jitter(f, 0.04), duration: 0.11, type: 'sine', volume: 0.055, delay: d });
                        this._playNote({ freq: this._jitter(f * 2, 0.04), duration: 0.07, type: 'triangle', volume: 0.02, delay: d + 0.01, filterFreq: 4400 });
                    });
                    break;
                default:
                    this.playClick();
            }
        }

        playGameStart(theme = 'chime') {
            if (!this.soundEnabled) return;
            this.init();
            if (!this.ctx) return;

            this._startSfxUntil = Date.now() + 700;

            switch (theme) {
                case 'horn':
                    this._playNote({ freq: 174.61, endFreq: 220, duration: 0.24, type: 'sawtooth', volume: 0.09, attack: 0.03, filterFreq: 1200 });
                    this._playNote({ freq: 261.63, duration: 0.45, type: 'sawtooth', volume: 0.095, delay: 0.18, attack: 0.03, filterFreq: 1400 });
                    this._playNote({ freq: 130.81, duration: 0.45, type: 'triangle', volume: 0.09, delay: 0.18, attack: 0.03 });
                    break;
                case 'launch':
                    this._playNoiseBurst({ duration: 0.38, filterType: 'bandpass', startFreq: 320, endFreq: 1800, q: 1.2, volume: 0.075 });
                    this._playNote({ freq: 130, endFreq: 660, duration: 0.36, type: 'sawtooth', volume: 0.075, filterFreq: 1800 });
                    this._playNote({ freq: 880, endFreq: 1320, duration: 0.18, type: 'sine', volume: 0.07, delay: 0.22 });
                    break;
                case 'roar':
                    this._playNoiseBurst({ duration: 0.38, filterType: 'bandpass', startFreq: 520, endFreq: 140, q: 1.4, volume: 0.10 });
                    this._playNote({ freq: 155, endFreq: 56, duration: 0.42, type: 'sawtooth', volume: 0.11, filterFreq: 680 });
                    this._playNote({ freq: 78, endFreq: 42, duration: 0.38, type: 'triangle', volume: 0.10, delay: 0.04 });
                    break;
                case 'powerup':
                    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
                        this._playNote({ freq: f, duration: 0.15, type: 'triangle', volume: 0.07, delay: i * 0.055, filterFreq: 3200 });
                        this._playNote({ freq: f * 2, duration: 0.11, type: 'sine', volume: 0.025, delay: i * 0.055 + 0.01 });
                    });
                    break;
                case 'quest':
                    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
                        this._playNote({ freq: f, duration: 0.2, type: 'triangle', volume: 0.085, delay: i * 0.07, filterFreq: 3400 });
                    });
                    break;
                case 'bell':
                    this._playNote({ freq: 987.77, duration: 0.22, type: 'sine', volume: 0.095 });
                    this._playNote({ freq: 1975.53, duration: 0.16, type: 'sine', volume: 0.03, delay: 0.01 });
                    this._playNote({ freq: 1318.51, duration: 0.34, type: 'sine', volume: 0.095, delay: 0.09 });
                    break;
                case 'sonar':
                    this._playNote({ freq: 880, duration: 0.16, type: 'sine', volume: 0.085 });
                    this._playNote({ freq: 1318.51, duration: 0.26, type: 'sine', volume: 0.085, delay: 0.16 });
                    break;
                case 'chime':
                default:
                    this._playNote({ freq: 1318.51, duration: 0.16, type: 'triangle', volume: 0.085 });
                    this._playNote({ freq: 1975.53, duration: 0.30, type: 'sine', volume: 0.085, delay: 0.08 });
                    break;
            }
        }

        speak(text, force = false, extraOptions = {}) {
            if (this._pendingSpeakTimer) {
                clearTimeout(this._pendingSpeakTimer);
                this._pendingSpeakTimer = null;
            }
            const opts = {
                ...extraOptions,
                enabled: this.voiceEnabled,
                force,
                onStart: () => {
                    if (this.bgmController) this.bgmController.setDucking(true);
                    if (typeof extraOptions.onStart === 'function') extraOptions.onStart();
                },
                onEnd: () => {
                    if (this.bgmController) this.bgmController.setDucking(false);
                    if (typeof extraOptions.onEnd === 'function') extraOptions.onEnd();
                }
            };
            const delay = !force ? Math.max(0, this._startSfxUntil - Date.now()) : 0;
            if (delay > 0) {
                this._pendingSpeakTimer = setTimeout(() => {
                    this._pendingSpeakTimer = null;
                    speakText(text, opts);
                }, delay);
            } else {
                speakText(text, opts);
            }
        }

        stopSpeech() {
            if (this._pendingSpeakTimer) {
                clearTimeout(this._pendingSpeakTimer);
                this._pendingSpeakTimer = null;
            }
            if (this.bgmController) this.bgmController.setDucking(false);
            stopSpeech();
        }
    }

    global.ArcadeAudio = {
        NOTE_FREQ,
        ChiptuneSequencer,
        BgmPlayer,
        BaseSoundManager,
        speakText,
        stopSpeech,
        resolveVoiceClip,
        registerVoiceClips,
        getVoices,
        pickBestVoice,
        getPreferredVoiceURI,
        setPreferredVoiceURI,
        normalizeSpeechText
    };
})(window);
