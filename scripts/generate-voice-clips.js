#!/usr/bin/env node
'use strict';

/**
 * Offline Neural Voice Clip Pipeline (ARCH-6 / REQ-1, REQ-2, REQ-3)
 *
 * Generates mono 24 kHz 32-48 kbps .mp3 clips for static curriculum banks
 * (starting with db/ela-words.js) using free, local commercial-safe TTS engines
 * (Piper / Kokoro, MIT/Apache-2.0), with Edge TTS as an optional dev-only opt-in.
 *
 * Usage:
 *   node scripts/generate-voice-clips.js --engine piper --model path/to/en_US-lessac-medium.onnx
 *   node scripts/generate-voice-clips.js --engine kokoro --voice af_heart
 *   node scripts/generate-voice-clips.js --engine edge --voice en-US-AriaNeural  # dev-only
 *   node scripts/generate-voice-clips.js --dry-run
 *   node scripts/generate-voice-clips.js --init-empty
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const DEFAULT_ELA_WORDS_PATH = path.join(rootDir, 'db', 'ela-words.js');
const DEFAULT_VOICE_DIR = path.join(rootDir, 'assets', 'voice');
const DEFAULT_MANIFEST_PATH = path.join(DEFAULT_VOICE_DIR, 'manifest.js');
const DEFAULT_CREDITS_PATH = path.join(DEFAULT_VOICE_DIR, 'credits.json');
const MAX_VOICE_BYTES = 12 * 1024 * 1024; // 12 MB hard cap (REQ-2)

const ENGINE_DEFAULTS = {
    piper: {
        bin: 'piper',
        rawExt: '.wav',
        voice: 'en_US-lessac-medium',
        license: 'MIT',
        commercialSafe: true,
        sourceUrl: 'https://github.com/rhasspy/piper'
    },
    kokoro: {
        bin: 'kokoro-tts',
        rawExt: '.wav',
        voice: 'af_heart',
        license: 'Apache-2.0',
        commercialSafe: true,
        sourceUrl: 'https://github.com/hexgrad/kokoro'
    },
    edge: {
        bin: 'edge-tts',
        rawExt: '.mp3',
        voice: 'en-US-AriaNeural',
        license: 'DEV-ONLY-NON-COMMERCIAL',
        commercialSafe: false,
        sourceUrl: 'https://github.com/rany2/edge-tts'
    }
};

function loadNormalizeSpeechText() {
    const audioPath = path.join(rootDir, 'shared', 'audio.js');
    const sandbox = {
        window: {},
        document: { getElementById() { return null; }, addEventListener() {}, removeEventListener() {} },
        URL,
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
    sandbox.window = sandbox;
    vm.runInNewContext(fs.readFileSync(audioPath, 'utf8'), sandbox, { filename: 'shared/audio.js' });
    return sandbox.ArcadeAudio.normalizeSpeechText;
}

const normalizeSpeechText = loadNormalizeSpeechText();

/**
 * Matches ArcadeAudio.normalizeSpeechText(text).toLowerCase() directly (single source of truth).
 */
function normalizeKey(text) {
    return normalizeSpeechText(text).toLowerCase();
}

function slugifyKey(key) {
    const base = String(key || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return base || 'clip';
}

function loadElaWordsBank(elaWordsPath = DEFAULT_ELA_WORDS_PATH) {
    const sandbox = { window: {}, globalThis: {} };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(elaWordsPath, 'utf8'), sandbox, {
        filename: path.relative(rootDir, elaWordsPath)
    });
    const bank = sandbox.ArcadeDB && sandbox.ArcadeDB.elaWords;
    if (!bank || typeof bank !== 'object') {
        throw new Error(`Failed to load ArcadeDB.elaWords from ${elaWordsPath}`);
    }
    return bank;
}

function extractElaWords(elaWordsPath = DEFAULT_ELA_WORDS_PATH) {
    const bank = loadElaWordsBank(elaWordsPath);
    const sections = ['scifi', 'grade3', 'grade4', 'grade5'];
    const seenKeys = new Set();
    const usedSlugs = new Set();
    const items = [];

    for (const section of sections) {
        const list = Array.isArray(bank[section]) ? bank[section] : [];
        for (const rawWord of list) {
            const text = String(rawWord || '').trim();
            const key = normalizeKey(text);
            if (!key || seenKeys.has(key)) continue;
            seenKeys.add(key);

            let slug = slugifyKey(key);
            if (usedSlugs.has(slug)) {
                let suffix = 2;
                while (usedSlugs.has(`${slug}-${suffix}`)) suffix++;
                slug = `${slug}-${suffix}`;
            }
            usedSlugs.add(slug);

            items.push({
                key,
                text,
                slug,
                relPath: `ela/${slug}.mp3`,
                section
            });
        }
    }

    items.sort((a, b) => a.key.localeCompare(b.key));
    return items;
}

function buildManifestSource(clips, baseDir = 'assets/voice') {
    const sorted = {};
    for (const key of Object.keys(clips || {}).sort()) {
        sorted[key] = clips[key];
    }
    const payload = {
        version: 1,
        baseDir,
        clips: sorted
    };
    return [
        '(function (global) {',
        "    'use strict';",
        `    const manifest = ${JSON.stringify(payload, null, 4)};`,
        '    global.ArcadeVoiceManifest = manifest;',
        '    if (global.ArcadeAudio && typeof global.ArcadeAudio.registerVoiceClips === \'function\') {',
        '        global.ArcadeAudio.registerVoiceClips(manifest);',
        '    }',
        '})(window);',
        ''
    ].join('\n');
}

function sumDirectoryAudioBytes(dirPath) {
    if (!fs.existsSync(dirPath)) return 0;
    let total = 0;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
        const fullPath = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            total += sumDirectoryAudioBytes(fullPath);
        } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.mp3')) {
            total += fs.statSync(fullPath).size;
        }
    }
    return total;
}

function writeVoiceOutputs({
    voiceDir = DEFAULT_VOICE_DIR,
    manifestPath = DEFAULT_MANIFEST_PATH,
    creditsPath = DEFAULT_CREDITS_PATH,
    clips = {},
    engine = 'piper',
    voice = ENGINE_DEFAULTS.piper.voice,
    license = ENGINE_DEFAULTS.piper.license,
    sourceUrl = ENGINE_DEFAULTS.piper.sourceUrl,
    sampleRate = 24000,
    bitrate = '40k',
    maxBytes = MAX_VOICE_BYTES
}) {
    const entries = Object.entries(clips);
    let referencedBytes = 0;

    for (const [key, relPath] of entries) {
        const fullPath = path.join(voiceDir, relPath);
        if (!fs.existsSync(fullPath)) {
            throw new Error(`Manifest clip missing on disk for "${key}": ${fullPath}`);
        }
        referencedBytes += fs.statSync(fullPath).size;
    }

    const totalBytes = Math.max(referencedBytes, sumDirectoryAudioBytes(voiceDir));

    if (totalBytes > maxBytes) {
        throw new Error(
            `Voice clip bundle budget exceeded: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB > ${(maxBytes / (1024 * 1024)).toFixed(2)} MB cap`
        );
    }

    fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
    fs.mkdirSync(path.dirname(creditsPath), { recursive: true });

    fs.writeFileSync(manifestPath, buildManifestSource(clips), 'utf8');

    const credits = {
        version: 1,
        engine,
        voice,
        license,
        sourceUrl,
        format: 'mp3',
        channels: 1,
        sampleRate,
        bitrate,
        loudnessTarget: '-16 LUFS',
        clipCount: entries.length,
        totalBytes,
        maxBytes
    };
    fs.writeFileSync(creditsPath, JSON.stringify(credits, null, 2) + '\n', 'utf8');

    return {
        clipCount: entries.length,
        totalBytes
    };
}

function checkBinary(bin, args = ['--version']) {
    const res = spawnSync(bin, args, { encoding: 'utf8', stdio: 'pipe' });
    return !res.error && (res.status === 0 || res.status === 1);
}

function synthesizeRawAudio({ engine, text, voice, modelPath, rawOutPath }) {
    if (engine === 'piper') {
        const args = ['--output_file', rawOutPath];
        if (modelPath) {
            args.push('--model', modelPath);
        } else if (voice) {
            args.push('--model', voice);
        }
        const res = spawnSync('piper', args, { input: `${text}\n`, encoding: 'utf8' });
        if (res.error || res.status !== 0) {
            throw new Error(`piper failed for "${text}": ${(res.error && res.error.message) || res.stderr || res.stdout}`);
        }
        return rawOutPath;
    }

    if (engine === 'kokoro') {
        const args = ['--voice', voice, '--output', rawOutPath];
        const res = spawnSync('kokoro-tts', args, { input: `${text}\n`, encoding: 'utf8' });
        if (res.error || res.status !== 0) {
            throw new Error(`kokoro-tts failed for "${text}": ${(res.error && res.error.message) || res.stderr || res.stdout}`);
        }
        return rawOutPath;
    }

    if (engine === 'edge') {
        const res = spawnSync('edge-tts', ['--voice', voice, '--text', text, '--write-media', rawOutPath], { encoding: 'utf8' });
        if (res.error || res.status !== 0) {
            throw new Error(`edge-tts failed for "${text}": ${(res.error && res.error.message) || res.stderr || res.stdout}`);
        }
        return rawOutPath;
    }

    throw new Error(`Unsupported TTS engine "${engine}". Use piper, kokoro, or edge.`);
}

function postProcessToMp3({ inputPath, outputPath, bitrate = '40k', sampleRate = 24000 }) {
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    // Trim leading/trailing silence and loudness-normalize to ~-16 LUFS, mono 24 kHz .mp3
    const filterChain = [
        'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB',
        'areverse',
        'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB',
        'areverse',
        'loudnorm=I=-16:TP=-1.5:LRA=11'
    ].join(',');

    const args = [
        '-y',
        '-i', inputPath,
        '-af', filterChain,
        '-ac', '1',
        '-ar', String(sampleRate),
        '-codec:a', 'libmp3lame',
        '-b:a', bitrate,
        outputPath
    ];
    const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
    if (res.error || res.status !== 0) {
        throw new Error(`ffmpeg failed for "${outputPath}": ${(res.error && res.error.message) || res.stderr || res.stdout}`);
    }
}

function parseCliArgs(argv) {
    const opts = {
        engine: 'piper',
        voice: null,
        model: null,
        bitrate: '40k',
        sampleRate: 24000,
        force: false,
        dryRun: false,
        initEmpty: false,
        limit: Infinity
    };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--engine' && argv[i + 1]) opts.engine = argv[++i].toLowerCase();
        else if (arg === '--voice' && argv[i + 1]) opts.voice = argv[++i];
        else if (arg === '--model' && argv[i + 1]) opts.model = argv[++i];
        else if (arg === '--bitrate' && argv[i + 1]) opts.bitrate = argv[++i];
        else if (arg === '--force') opts.force = true;
        else if (arg === '--dry-run') opts.dryRun = true;
        else if (arg === '--init-empty') opts.initEmpty = true;
        else if (arg === '--limit' && argv[i + 1]) opts.limit = Math.max(1, parseInt(argv[++i], 10) || 1);
    }
    const defaults = ENGINE_DEFAULTS[opts.engine];
    if (!defaults) {
        throw new Error(`Unknown engine "${opts.engine}". Expected piper, kokoro, or edge.`);
    }
    opts.bin = defaults.bin;
    opts.rawExt = defaults.rawExt;
    opts.voice = opts.voice || defaults.voice;
    opts.license = defaults.license;
    opts.sourceUrl = defaults.sourceUrl;
    opts.commercialSafe = defaults.commercialSafe;
    return opts;
}

function hasSameGenerationConfig(creditsPath, opts) {
    if (!fs.existsSync(creditsPath)) return false;
    try {
        const prev = JSON.parse(fs.readFileSync(creditsPath, 'utf8'));
        return prev.engine === opts.engine
            && prev.voice === opts.voice
            && prev.bitrate === opts.bitrate
            && prev.sampleRate === opts.sampleRate;
    } catch {
        return false;
    }
}

function runCli(argv = process.argv.slice(2)) {
    const opts = parseCliArgs(argv);
    const outputConfig = {
        voiceDir: DEFAULT_VOICE_DIR,
        manifestPath: DEFAULT_MANIFEST_PATH,
        creditsPath: DEFAULT_CREDITS_PATH,
        engine: opts.engine,
        voice: opts.voice,
        license: opts.license,
        sourceUrl: opts.sourceUrl,
        sampleRate: opts.sampleRate,
        bitrate: opts.bitrate
    };

    if (!opts.commercialSafe) {
        console.warn('WARNING: --engine edge is dev-only and NOT commercial-safe. Use piper or kokoro for release assets.');
    }

    if (opts.initEmpty) {
        const stats = writeVoiceOutputs({ ...outputConfig, clips: {} });
        console.log(`Initialized empty voice manifest (${stats.clipCount} clips, ${stats.totalBytes} bytes).`);
        return;
    }

    const words = extractElaWords(DEFAULT_ELA_WORDS_PATH).slice(0, opts.limit);
    const elaDir = path.join(DEFAULT_VOICE_DIR, 'ela');
    const canReuseExisting = !opts.force && hasSameGenerationConfig(DEFAULT_CREDITS_PATH, opts);

    if (opts.dryRun) {
        let existing = 0;
        for (const item of words) {
            const target = path.join(DEFAULT_VOICE_DIR, item.relPath);
            if (canReuseExisting && fs.existsSync(target) && fs.statSync(target).size > 0) existing++;
        }
        console.log(`Dry run: ${words.length} unique words (${existing} reusable, ${words.length - existing} to generate) via ${opts.engine} (${opts.voice}).`);
        return;
    }

    if (!checkBinary(opts.bin, ['--help'])) {
        throw new Error(`Required TTS binary "${opts.bin}" not found on PATH. Install ${opts.engine} before running.`);
    }
    if (!checkBinary('ffmpeg', ['-version'])) {
        throw new Error('Required binary "ffmpeg" not found on PATH. Install ffmpeg before running.');
    }

    fs.mkdirSync(elaDir, { recursive: true });
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'arcade-voice-gen-'));
    const clips = {};
    let generated = 0;
    let skipped = 0;

    try {
        for (const item of words) {
            const outMp3 = path.join(DEFAULT_VOICE_DIR, item.relPath);
            if (canReuseExisting && fs.existsSync(outMp3) && fs.statSync(outMp3).size > 0) {
                clips[item.key] = item.relPath;
                skipped++;
                continue;
            }
            const rawPath = path.join(tmpDir, `${item.slug}${opts.rawExt}`);
            synthesizeRawAudio({
                engine: opts.engine,
                text: item.text,
                voice: opts.voice,
                modelPath: opts.model,
                rawOutPath: rawPath
            });
            postProcessToMp3({
                inputPath: rawPath,
                outputPath: outMp3,
                bitrate: opts.bitrate,
                sampleRate: opts.sampleRate
            });
            fs.unlinkSync(rawPath);
            clips[item.key] = item.relPath;
            generated++;
        }
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }

    const stats = writeVoiceOutputs({ ...outputConfig, clips });

    console.log(
        `generate-voice-clips OK: ${generated} generated, ${skipped} skipped, ${stats.clipCount} total clips (${(stats.totalBytes / (1024 * 1024)).toFixed(2)} MB / 12.00 MB cap).`
    );
}

if (require.main === module) {
    try {
        runCli();
    } catch (err) {
        console.error('generate-voice-clips FAILED:', err.message);
        process.exit(1);
    }
}

module.exports = {
    MAX_VOICE_BYTES,
    ENGINE_DEFAULTS,
    normalizeKey,
    slugifyKey,
    extractElaWords,
    buildManifestSource,
    sumDirectoryAudioBytes,
    writeVoiceOutputs,
    parseCliArgs
};
