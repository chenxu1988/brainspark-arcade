# Requirements — Tier 2 Pre-Generated Neural Voice Clips

- **Slug:** `neural-voice-clips`
- **Status:** `Approved`
- **Tracking:** `TASKS.md (ARCH-6) / Linear (—)`

## Goal

Replace robotic OS Web Speech synthesis with crisp, pre-generated offline neural voice clips for static curriculum word and question banks—starting with `db/ela-words.js` as a prerequisite for `TRIAGE-13` (Spelling Bee)—while keeping `shared/audio.js` 100% zero-build, `file://`-safe, and backed by automatic Web Speech fallback.

## Functional Requirements

- **REQ-1 (Offline Neural Clip Generation Pipeline):** Provide a reproducible offline CLI script under `scripts/` that reads `db/ela-words.js` (initial scope: all ~799 Grade 3–5/scifi words; extensible to definitions and other static `db/*.js` banks) and generates neural voice clips using a free, 100% local commercial-safe TTS engine (**Kokoro** / **Piper**, Apache/MIT), with **Edge TTS** as an optional dev-only opt-in. The script must support incremental/idempotent runs (skipping existing unchanged clips) and require zero runtime dependencies in the browser app.
- **REQ-2 (Audio Format, Loudness & Bundle Budget):** Generated clips must be `.mp3` only (mono, 24 kHz, 32–48 kbps, matching `ADR-0003` Safari/iOS/`file://` compatibility), trimmed of leading/trailing silence, loudness-normalized (~-16 LUFS to balance with BGM ducking), stored under `assets/voice/ela/`, and capped at ≤12 MB total enforced during generation and verification.
- **REQ-3 (`file://`-Safe Clip Manifest & Provenance):** The generation pipeline must emit a `file://`-safe manifest (loadable via `<script>` without `fetch()`, avoiding `file://` CORS errors) mapping normalized spoken text keys (matching `ArcadeAudio.normalizeSpeechText`) to relative clip paths, along with generator, voice name, and commercial-safe license provenance metadata.
- **REQ-4 (Clip-First Playback with Automatic Web Speech Fallback):** Upgrade `speakText()` and `BaseSoundManager.speak()` in `shared/audio.js` to resolve normalized text against the loaded clip manifest first. When a matching clip exists, play it directly via `HTMLAudioElement` (no `fetch()` or `createMediaElementSource()`), applying `audio.playbackRate` clamped to `[0.75, 1.25]` when a custom `rate` is requested, while triggering `onStart`/`onEnd` and `BgmPlayer` **Audio Ducking**. When no clip exists, the manifest is absent, or clip loading/playback fails, automatically fall back to `window.speechSynthesis` without throwing or dropping callbacks.
- **REQ-5 (Lifecycle, Teardown & Preference Parity):** Clip playback must honor `voiceEnabled` persisted in `shared/profile.js` (`audioPrefs`), the `force` override, and single-utterance replacement (starting a new clip or speech stops any active clip). `stopSpeech()` must immediately pause/reset any playing clip, clear pending speech timers, and restore BGM volume across `togglePause()`, restart, and `returnToMenu()`.
- **REQ-6 (Zero-Build & Verification Parity):** All runtime changes, manifest files, and relative asset paths must remain 100% zero-build vanilla HTML/CSS/JS (`file://` and static HTTP compatible), degrade gracefully if `assets/voice/` is empty or omitted, and pass `node scripts/check-all.js`.

## Non-Goals (Out of Scope)

- `TRIAGE-13` **Spelling Bee** game implementation, UI, hints, or `missedLog` gameplay loop.
- Dynamic/runtime TTS generation for procedural math problems (`astro_math`, `fraction_dash`, `star_market`, `life_math`) or user-typed custom word lists (these continue using `window.speechSynthesis` fallback).
- Live cloud TTS API calls, paid TTS subscriptions, or service-worker/bundler audio pipelines.
- Per-voice selector UI or volume sliders in game HUDs (binary `Voice: On/Off` toggle remains).

## Open Questions

- None (all Gate 1 decisions resolved: `.mp3`-only mono 24 kHz 32–48 kbps; `db/ela-words.js` words-only initial scope under `assets/voice/ela/` with ≤12 MB cap and extensible manifest schema; Kokoro/Piper primary local engine with Edge TTS dev-only opt-in; `audio.playbackRate` clamped to `[0.75, 1.25]`).
