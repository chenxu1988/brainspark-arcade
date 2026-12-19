# Design — Tier 2 Pre-Generated Neural Voice Clips

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

This feature adds an offline neural voice clip pipeline and a `file://`-safe clip-first playback layer inside `shared/audio.js`, keeping all runtime code zero-build vanilla JS with automatic `window.speechSynthesis` fallback:

1. **Offline Generation Pipeline (`scripts/generate-voice-clips.js`):**
   - Loads `db/ela-words.js` in a sandboxed VM/context (matching `scripts/validate-db.js`), collects and deduplicates all ~799 words across `scifi`, `grade3`, `grade4`, and `grade5`, and normalizes keys using the same rules as `ArcadeAudio.normalizeSpeechText`.
   - Synthesizes each missing/changed word using a local **Kokoro** or **Piper** CLI (Apache/MIT, 100% offline, commercial-safe for `ARCH-4`), with `--engine edge` available as a dev-only opt-in.
   - Post-processes via `ffmpeg` to trim leading/trailing silence, loudness-normalize to ~-16 LUFS, and encode mono 24 kHz `.mp3` (32–48 kbps) under `assets/voice/ela/<slug>.mp3`.
   - Enforces the ≤12 MB total budget on `assets/voice/ela/` and emits `assets/voice/manifest.js` + `assets/voice/credits.json`.
2. **`file://`-Safe Manifest (`assets/voice/manifest.js`):**
   - Loaded via standard `<script>` tag (before or after `shared/audio.js` — no `fetch()`, avoiding `file://` CORS errors).
   - Populates `window.ArcadeVoiceManifest = { version: 1, baseDir: 'assets/voice', clips: { "<normalized-key>": "ela/<slug>.mp3" } }` (or merges via `ArcadeAudio.registerVoiceClips()` if loaded after `shared/audio.js`).
   - Schema is extensible to future banks (e.g., `ela/def-<slug>.mp3`, `science/<id>.mp3`) without changing the lookup contract.
3. **Clip-First Playback & Web Speech Fallback (`shared/audio.js`):**
   - At load time, `shared/audio.js` captures the repository root URL from `document.currentScript.src` (`new URL('../', scriptEl.src).href`) so both `index.html` and `games/<slug>/index.html` resolve `assets/voice/...` identically under `file://` and static HTTP.
   - `ArcadeAudio.resolveVoiceClip(text, options)` normalizes `text` (`normalizeSpeechText(text).toLowerCase()`), checks `options.clipUrl` override first, then `window.ArcadeVoiceManifest.clips[key]`, and skips any URL in `failedVoiceUrls`.
   - `speakText(text, options)` attempts `HTMLAudioElement` playback first (no `fetch()`, no `createMediaElementSource()`), applies `audio.playbackRate = clamp(rate, 0.75, 1.25)` and `audio.volume = clamp(volume, 0, 1)`, and wires `onStart` / `onEnd` (preserving `BgmPlayer` **Audio Ducking** in `BaseSoundManager.speak`).
   - On missing clip, missing manifest, audio `error` event, or `.play()` promise rejection, `speakText()` records the URL in `failedVoiceUrls` and immediately falls back to `window.speechSynthesis` with the original options and callbacks.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `scripts/generate-voice-clips.js` | Create | Offline CLI to synthesize, trim, normalize (-16 LUFS), encode `.mp3` clips from `db/ela-words.js`, enforce ≤12 MB budget, and emit `manifest.js` + `credits.json` |
| `assets/voice/ela/*.mp3` | Create | Pre-generated mono 24 kHz 32–48 kbps `.mp3` clips for ~799 `db/ela-words.js` words (≤12 MB total) |
| `assets/voice/manifest.js` | Create | `file://`-safe `<script>` manifest (`window.ArcadeVoiceManifest`) mapping normalized keys to relative `.mp3` paths |
| `assets/voice/credits.json` | Create | Provenance manifest (`engine`, `voice`, `license`, `sampleRate`, `bitrate`, `clipCount`, `totalBytes`) |
| `shared/audio.js` | Modify | Add `resolveVoiceClip()`, `registerVoiceClips()`, `HTMLAudioElement` clip-first playback in `speakText()` with `playbackRate` `[0.75, 1.25]`, `failedVoiceUrls` cache, Web Speech fallback, and `stopSpeech()` clip teardown |
| `games/dino-game/game.js` / `index.html` | Modify | Include `<script src="../../assets/voice/manifest.js"></script>` in `ela-words`-using pages (and Hub voice preview) so existing `sound.speak(word)` calls automatically use neural clips |
| `scripts/test-voice.js` | Create | Dependency-free Node unit tests for `resolveVoiceClip`, clip-first playback, error -> `speechSynthesis` fallback, `playbackRate` clamping, `stopSpeech()` cleanup, manifest integrity, and ≤12 MB budget |
| `scripts/check-all.js` | Modify | Register `scripts/test-voice.js` and validate `assets/voice/manifest.js` relative paths |

## Data & State Model

- **Persistent state (`ArcadeProfile`):** Unchanged (`audioPrefs: { soundEnabled, bgmEnabled, voiceEnabled, voiceURI }`). No new `localStorage` keys.
- **Manifest contract (`window.ArcadeVoiceManifest`):**
  ```js
  window.ArcadeVoiceManifest = {
    version: 1,
    baseDir: 'assets/voice',
    clips: {
      "friend": "ela/friend.mp3"
    }
  };
  ```
- **Runtime state (`shared/audio.js`):**
  - `voiceBaseRoot`: resolved repo root URL from `document.currentScript.src` (nullable fallback in Node tests).
  - `activeVoiceAudio`: currently playing `HTMLAudioElement | null`.
  - `failedVoiceUrls`: `Set<string>` of clip URLs that failed to load/play so retries fall back immediately to `window.speechSynthesis`.
  - `voicePlayToken`: monotonically increasing integer to ignore stale `onended`/`onerror` callbacks after `stopSpeech()` or utterance replacement.
- **Cleanup invariants:**
  - Starting a new `speakText()` call increments `voicePlayToken`, stops any `activeVoiceAudio` (`pause()`, `currentTime = 0`, detaches handlers), and cancels `window.speechSynthesis`.
  - `stopSpeech()` (and `BaseSoundManager.stopSpeech()`) increments `voicePlayToken`, clears `_pendingSpeakTimer`, pauses/resets `activeVoiceAudio`, cancels `window.speechSynthesis`, and calls `bgmController.setDucking(false)`.
  - All games continue calling `stopSpeech()` on `togglePause()`, game over, restart, and `returnToMenu()`.

## Verification Plan

- Unit & asset tests: `node scripts/test-voice.js` (verifies `resolveVoiceClip`, `registerVoiceClips`, `HTMLAudioElement` clip-first playback, `playbackRate` `[0.75, 1.25]` clamping, `error`/rejection -> `speechSynthesis` fallback, `stopSpeech()` teardown + un-ducking, `manifest.js` path validity, commercial-safe `credits.json` license, and ≤12 MB `assets/voice/ela/` budget).
- Full repo verification: `node scripts/check-all.js` (syntax checks across all JS files, relative path checks, DB validation, parity checks, and unit tests).
- Manual `file://` smoke check: open `index.html` and `games/dino-game/index.html` via `file://` to verify `.mp3` word playback, **Audio Ducking**, `stopSpeech()` on pause/menu exit, and graceful fallback when a word is absent from `manifest.js`.

## Arcade Parity Checklist

- [ ] Works via `file://` (direct `HTMLAudioElement` + `<script>` manifest, no `fetch()` CORS or build step)
- [ ] Shared HUD parity preserved (`Voice: On/Off` toggle persisted in `ArcadeProfile`)
- [ ] `togglePause()`, `returnToMenu()`, and game-over call `stopSpeech()` and restore BGM ducking with zero orphaned timers or overlapping clips
- [ ] All voice assets verified commercial-safe (Apache/MIT Kokoro/Piper) in `assets/voice/credits.json` and ≤12 MB total
- [ ] Passes `node scripts/check-all.js` with zero errors
