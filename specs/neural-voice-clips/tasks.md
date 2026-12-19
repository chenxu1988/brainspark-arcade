# Tasks — Tier 2 Pre-Generated Neural Voice Clips

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

- [x] **Task 1:** Build `scripts/generate-voice-clips.js` to extract deduplicated words from `db/ela-words.js` (`scifi`, `grade3`, `grade4`, `grade5`), synthesize `.mp3` clips via local Kokoro (`kokoro-js`/CLI) or Piper CLI (with `--engine edge` dev-only opt-in), trim silence + normalize to ~-16 LUFS (mono 24 kHz 32–48 kbps), enforce ≤12 MB budget, and emit `assets/voice/manifest.js` + `assets/voice/credits.json` (`REQ-1`, `REQ-2`, `REQ-3`)
- [x] **Task 2:** Run `scripts/generate-voice-clips.js` (`--engine kokoro-js --voice af_heart`) to populate `assets/voice/ela/*.mp3` (909 unique words, 2.82 MB total), `assets/voice/manifest.js`, and `assets/voice/credits.json`, verifying idempotent re-runs (`909 reusable, 0 to generate`) and total size ≤12 MB (`REQ-1`, `REQ-2`, `REQ-3`)
- [x] **Task 3:** Upgrade `shared/audio.js` with `resolveVoiceClip()`, `registerVoiceClips()`, `HTMLAudioElement` clip-first playback in `speakText()` (clamping `playbackRate` to `[0.75, 1.25]`, preserving `BgmPlayer` ducking and `onStart`/`onEnd`), `failedVoiceUrls` -> `window.speechSynthesis` fallback, and `stopSpeech()` clip teardown (`REQ-4`, `REQ-5`, `REQ-6`)
- [x] **Task 4:** Wire `<script src="...assets/voice/manifest.js">` into `index.html` (Hub voice preview) and `ela-words`-speaking pages (`games/plane-game/index.html`, `games/dino-game/index.html`) while verifying graceful fallback when `manifest.js` is empty/absent (`REQ-3`, `REQ-4`, `REQ-6`)
- [x] **Task 5:** Add `scripts/test-voice.js` (unit tests for `resolveVoiceClip`, `registerVoiceClips`, clip-first playback, `playbackRate` clamping, `speechSynthesis` fallback, `stopSpeech()` teardown, manifest path checks, license allowlist, and ≤12 MB budget) and register it in `scripts/check-all.js` (`REQ-2`, `REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`)
- [x] **Task 6:** Run `node scripts/check-all.js` (passing), update spec headers to `Done`, and update `TASKS.md` (`REQ-6`)
