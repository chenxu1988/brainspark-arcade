# LAUSD Grade 3+ Arcade — Active Task Tracker

**Source of Truth:** [Linear — LAUSD Grade 3+ Arcade](https://linear.app/fengyan-studio/project/lausd-grade-3-arcade-69c47bf92ea8) (`FEN-*`) | Platform Spec: `./requirements.md` & `./design.md` | Release History: `./CHANGELOG.md`
**Status Legend:** `TODO` | `IN_PROGRESS` | `BLOCKED` *(completed items move to `CHANGELOG.md` on each release)*
**Priority Legend:** `P0` (Critical) | `P1` (Core) | `P2` (Polish / Future)
**Workflow:** Pick ticket -> Spec (`specs/<slug>/` for big features) -> Implement -> Verify (`node scripts/check-all.js`) -> Release to `CHANGELOG.md`.

---

## Future Games & Architecture Backlog *(Next Up)*

| ID | Linear | Priority | Status | Task | Spec |
|----|--------|----------|--------|------|------|
| `CURRIC-1` | `FEN-48` | `P1` | `DONE` | Standards Alignment, Provenance & Offline OER Ingestion — add `db/standards-catalog.json` (CA CCSS/NGSS/HSS via Learning Commons + CA CDE) and `db/sources.json` (commercial-safe non-SA registry + Hub attribution modal), enforce `standard`/`source` & CAASPP wording lint in `scripts/validate-db.js` with gradual backfill, build staged offline ingestion scripts (Illustrative Math, OpenSciEd, Datamuse, WordNet, Project Gutenberg, NASA/LoC), and surface Standards Mastery in Parent Report (ADR `0002`) | *Wayfinder `FEN-48` -> `specs/standards-oer-ingestion/`* |
| `CURRIC-2` | `FEN-48` | `P1` | `DONE` | Year-Long Practice Longevity — expand template-driven generation into ELA, Science, and History (`Question Templates`), tag procedural math generator tiers with `standard` codes, and add Leitner-style `Mastery Schedule` spaced repetition in `shared/profile.js` + adaptive pacing contract in `shared/game-shell.js` to sustain 180 days/grade of daily practice (ADR `0002`) | *Wayfinder `FEN-48` -> `specs/year-long-longevity/`* |
| `RETENT-1` | `FEN-48` | `P1` | `DONE` | v2.0 Retention & Meta-Loop — 1-click **Daily Mission** wrapping Daily Quests, **Interactive Sticker Board / Trophy Room** on Hub, and balanced 180-day Star Economy | *Wayfinder `FEN-48` -> `specs/retention-meta-loop/`* |
| `ARCH-6` | `—` | `P2` | `DONE` | Tier 2 Pre-Generated Neural Voice Clips — generate free offline neural `.mp3`/`.ogg` clips (Kokoro-82M `af_heart` via `kokoro-js`, 909 ELA words, 2.82 MB) for static word & question banks (`db/ela-words.js`, future `TRIAGE-13` Spelling Bee), with `shared/audio.js` automatic clip-first -> Web Speech fallback while staying `file://` safe *(prerequisite for `TRIAGE-13`)* | `specs/neural-voice-clips/` |
| `TRIAGE-13` | `—` | `P2` | `DONE` | Future Game — **Spelling Bee** (audio-recall spelling using `ARCH-6` neural clips + `shared/audio.js` TTS fallback & `db/ela-words.js` Grade 3–5 / custom spelling lists, hear-word / hear-definition / letter-slot hints, letter-by-letter diff feedback, and `missedLog` integration) | `specs/spelling-bee/` |
| `ARCH-4` | `—` | `P2` | `DONE` | Online Hosting & Paid Access — static deploy + lightweight auth/cloud profile sync (`shared/profile.js` adapter) + optional auth-gated `ArcadeDB` content API for multi-student online play | `specs/online-hosting-paid-access/` |
| `PERF-2` | `—` | `P2` | `DONE` | Future Parent Portal & Analytics Expansion — Parent PIN & Teacher multi-student classroom dashboard (ties to `ARCH-4`), printable PDF/CSV report export & emailed weekly digests, Grade 6+ curriculum banks, and AI-generated live custom explanations *(out-of-scope follow-ups from `FEN-70`)* | `specs/parent-portal-expansion/` |
| `PERF-2B` | `—` | `P2` | `TODO` | Post-Review Cleanup (`PERF-2` Refactor) — centralize Grade 6+ loader in `shared/game-shell.js`, extract `functions/api/_lib/analytics.js` for teacher/digest parity, share RFC 4180 CSV download helpers from `shared/profile.js`, extract `parent.html` inline script to `shared/parent-portal.js`, and replace raw entitlement literals with `PAID_FEATURE_KEYS` | `specs/parent-portal-expansion/design.md` |
| `SCI-1` | `—` | `P1` | `DONE` | New Science Game — **Fossil Miner** (Gold Miner-style CA NGSS excavation across Earth/Life/Physical science for Grades 3–5, Field-as-Answer Dig Missions + `science-bank.js` Mystery Bag quizzes, cumulative-cash 5-stage Expedition + 6-tool Gear Shop, TNT/Moles escalation, Timed + Hook-Limited Relaxed Dig modes) | `specs/fossil-miner/` |
