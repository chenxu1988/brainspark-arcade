# Requirements — Diagnostic Log Pipeline & Bug Snapshot

- **Slug:** `diagnostic-logs`
- **Status:** `Done`
- **Tracking:** `TASKS.md` (`DIAG-1`) / Linear (`—`)

## Goal

Provide an anonymous, zero-PII, first-party **Diagnostic Log** pipeline on Cloudflare Pages Functions and D1 — plus an in-app "Report Bug" snapshot flow — so the developer can capture crashes, device/runtime context, gameplay funnel metrics, and state/sync errors from friends playing the live site and inspect them via CLI.

## Functional Requirements

- **REQ-1 (Zero-PII Anonymous Identity & Privacy Notice):**
  - Every browser session generates an ephemeral random `sessionId` (UUID, stored in `sessionStorage` only; never persisted across sessions or linked to student names, emails, or `profile_id`).
  - Payloads stored in D1 must contain zero student PII (no student names, no email addresses, no raw IP addresses, no free-text student answers).
  - Update `privacy.html` to clearly document always-on, first-party, anonymous crash and gameplay diagnostics while preserving **Zero Student PII**, **100% Ad-Free**, and **Zero Third-Party Trackers**.

- **REQ-2 (Offline & `file://` Safe Client Module):**
  - Add a zero-build, IIFE-wrapped client module `shared/diagnostics.js` (`window.ArcadeDiagnostics`).
  - On `file://` or when offline, network transmission must silently no-op without console noise or errors, while keeping the in-memory ring buffer (last 50 breadcrumbs) active for manual JSON copy/export.
  - Failures in `shared/diagnostics.js` must never break gameplay, profile saves, or page navigation.

- **REQ-3 (Four Diagnostic Data Buckets):**
  - **Bucket 1 — Crashes & Errors:** Capture `window.onerror`, `unhandledrejection`, error message, truncated stack trace, active `gameId`/screen, and app build/version tag.
  - **Bucket 2 — Device & Runtime Context:** Capture viewport dimensions, coarse input type (`touch` / `mouse`), coarse browser/OS family (no full raw User-Agent fingerprinting), `graphicsMode` (`Rich` / `Performance`), audio/TTS availability, and severe FPS drop / long-frame warnings.
  - **Bucket 3 — Gameplay Funnel & Balance:** Capture `game_start`, `game_complete`, and `game_abandon` events with `gameId`, `grade`, `mode` (`normal`, `smart_review`, `practice_drill`, `daily_mission`), duration (ms), score, accuracy percentage, and missed-item count.
  - **Bucket 4 — State, Sync & Farm Diagnostics:** Capture `Arcade Farm` action errors / softlock detections, cloud-sync HTTP/offline failures (`shared/cloud-adapter.js`), and `localStorage` quota or migration failures (`shared/profile.js`).

- **REQ-4 (Client Batching & Transport):**
  - Buffer events in memory and flush automatically every 30 seconds (when non-empty), immediately on fatal error (`window.onerror` / `unhandledrejection`), and on `visibilitychange` (`hidden`) / `pagehide` using `navigator.sendBeacon` (with `fetch(..., { keepalive: true })` fallback).
  - Enforce client-side caps: max 20 events per batch and max 16 KB serialized payload per request.

- **REQ-5 (First-Party Ingest API, Rate Limiting & Retention):**
  - Add Cloudflare Pages Function `POST /api/diagnostics` validating schema, event types, batch size (<= 20), and payload size (<= 16 KB).
  - Apply ephemeral KV rate limiting per hashed IP window (IP hash lives only in KV with short TTL and is never written to D1).
  - Store validated events and bug snapshots in D1 via new migration `migrations/0003_diagnostics.sql`.
  - Enforce 30-day retention by pruning rows older than 30 days (opportunistic probabilistic cleanup on ingest and/or CLI-triggerable prune).

- **REQ-6 (In-App "Report Bug" Snapshot UI):**
  - Add a "🐛 Report Bug" entry in the Hub footer (`index.html`) and a "🐛 Report Issue" button in the shared in-game Pause modal (`shared/game-shell.js`).
  - Clicking opens a lightweight modal with an optional short note (max 280 chars, labeled "What happened? — do not enter names or personal info") and submits a `bug_report` snapshot containing the last 50 **Diagnostic Log** breadcrumbs, device context, and sanitized non-PII game/profile counters (grade, gameId, stars/coins totals, farm plot count — no student names).
  - Include a 1-click "Copy Debug JSON" fallback button for offline / `file://` use or when upload fails.

- **REQ-7 (Developer CLI Log Viewer):**
  - Add `scripts/fetch-logs.js` wrapping `wrangler d1 execute` (remote or local) to query recent errors, bug reports, and gameplay funnel summaries with filters (`--type`, `--game`, `--since`, `--limit`, `--json`).

- **REQ-8 (Verification & Tests):**
  - Add automated unit/schema tests (`scripts/test-diagnostics.js`) covering PII stripping, ring-buffer capping, batch size/byte limits, `file://` safe no-op, and ingest handler validation/rate-limiting.
  - Integrate into `scripts/check-all.js` so `node scripts/check-all.js` passes cleanly.

## Non-Goals (Out of Scope)

- Third-party telemetry or crash-reporting SaaS (Sentry, PostHog, Google Analytics, etc.).
- Public or private web admin dashboard UI (deferred to a future follow-up if CLI volume outgrows terminal inspection).
- Session replay video/DOM recording or keystroke logging.
- Storing student names, parent emails, raw IP addresses, or cross-session persistent user tracking IDs.
- Linking **Diagnostic Log** rows to `profiles.profile_id` or `adults.id`.

## Open Questions

- None (all questions resolved via Wayfinder grilling).
