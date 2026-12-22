# Design — Diagnostic Log Pipeline & Bug Snapshot

- **Spec:** `./requirements.md`
- **Status:** `Done`

## Architecture Overview

This feature adds a zero-build, first-party **Diagnostic Log** pipeline using the existing Cloudflare Pages Functions + D1 + KV stack (`wrangler.toml`) while keeping full `file://` and offline safety.

```text
Browser (Hub + 16 Games)
  ├── shared/diagnostics.js (IIFE, window.ArcadeDiagnostics)
  │     ├── Ephemeral sessionId in sessionStorage (zero PII)
  │     ├── 50-entry in-memory breadcrumb ring buffer
  │     ├── Global error listeners (onerror, unhandledrejection) + FPS jank sampler
  │     ├── Batch queue (30s flush, immediate on fatal error, pagehide/visibilitychange via sendBeacon)
  │     └── "Report Bug" modal + offline "Copy Debug JSON" fallback
  ├── shared/game-shell.js   -> emits game_start / game_complete / game_abandon + mounts Pause modal button
  ├── shared/profile.js      -> emits storage/migration error events + recordGameRun completion stats
  └── shared/cloud-adapter.js -> emits sync HTTP/offline failure events
          │
          ▼  POST /api/diagnostics (<= 20 events, <= 16 KB, same-origin; silent no-op on file://)
Cloudflare Pages Function: functions/api/diagnostics.js
  ├── Schema + size + event-type validation + defensive PII sanitizer
  ├── Ephemeral KV rate limit (hashed IP key, 60s TTL; IP hash never written to D1)
  ├── D1 batch insert -> diagnostic_events / bug_reports (migrations/0003_diagnostics.sql)
  └── Probabilistic 30-day retention prune (~2% of requests)
          │
          ▼
Developer CLI: scripts/fetch-logs.js (wraps `wrangler d1 execute`)
```

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `migrations/0003_diagnostics.sql` | Create | D1 tables `diagnostic_events` and `bug_reports` with timestamp/type/game indexes |
| `functions/api/diagnostics.js` | Create | `POST /api/diagnostics` ingest endpoint, validation, KV rate limit, D1 write, 30-day prune |
| `shared/diagnostics.js` | Create | IIFE client module (`window.ArcadeDiagnostics`): ring buffer, error/FPS capture, batching, Bug Report modal |
| `shared/ui.css` | Modify | Lightweight styles for the shared Bug Report modal and footer/pause trigger buttons |
| `shared/game-shell.js` | Modify | Emit `game_start`, `game_complete`, `game_abandon`, and inject `🐛 Report Issue` button in Pause modal |
| `shared/profile.js` | Modify | Report `localStorage` quota/parse/migration failures and run-completion metrics (`score`, `accuracy`, `missedCount`) to `ArcadeDiagnostics` |
| `shared/cloud-adapter.js` | Modify | Report cloud `pull`/`push`/`bankLoader` HTTP or network errors to `ArcadeDiagnostics` |
| `games/arcade-farm/game.js` | Modify | Report softlock or unexpected farm action failures to `ArcadeDiagnostics` (optional guard hooks) |
| `index.html` | Modify | Load `shared/diagnostics.js` and add `🐛 Report Bug` link/button in the Hub footer |
| `games/*/index.html` (16 files) | Modify | Include `<script src="../../shared/diagnostics.js"></script>` before `shared/game-shell.js` |
| `privacy.html` | Modify | Document always-on, first-party, anonymous crash/gameplay diagnostics with zero student PII |
| `scripts/fetch-logs.js` | Create | Developer CLI wrapping `wrangler d1 execute` with `--type`, `--game`, `--since`, `--limit`, `--json`, `--local`, `--prune` |
| `scripts/test-diagnostics.js` | Create | Unit tests for `shared/diagnostics.js` and `functions/api/diagnostics.js` (PII strip, caps, `file://` no-op, rate limit) |
| `scripts/check-all.js` | Modify | Register `test-diagnostics.js` in the verification harness list |

## Data & State Model

### D1 Schema (`migrations/0003_diagnostics.sql`)

```sql
CREATE TABLE IF NOT EXISTS diagnostic_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,       -- 'error' | 'funnel' | 'runtime' | 'sync' | 'farm'
    event_name TEXT NOT NULL,       -- e.g. 'window_error', 'game_start', 'game_complete', 'game_abandon', 'fps_drop', 'sync_fail'
    game_id TEXT NOT NULL DEFAULT 'hub',
    build_id TEXT NOT NULL DEFAULT '',
    payload_json TEXT NOT NULL,     -- <= 2 KB sanitized JSON per event
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_diag_created_at ON diagnostic_events(created_at);
CREATE INDEX IF NOT EXISTS idx_diag_type_game ON diagnostic_events(event_type, game_id, created_at);
CREATE INDEX IF NOT EXISTS idx_diag_session ON diagnostic_events(session_id);

CREATE TABLE IF NOT EXISTS bug_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    game_id TEXT NOT NULL DEFAULT 'hub',
    build_id TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',  -- <= 280 chars, stripped of email/phone patterns
    context_json TEXT NOT NULL,     -- device context + sanitized counters (no names)
    breadcrumbs_json TEXT NOT NULL, -- last <= 50 ring-buffer entries
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bug_reports_created_at ON bug_reports(created_at);
```

### Client Runtime State (`shared/diagnostics.js`)

- **Session identity:** Random UUID generated once per tab via `crypto.randomUUID()` (fallback hex RNG) stored in `sessionStorage` under `arcadeDiagSessionId`. Never touches `localStorage` (respects `scripts/check-all.js` `localStorage` rule) and never reads or sends `profile.name`, `profileId`, or adult email.
- **Ring buffer:** Fixed-cap array (`MAX_BREADCRUMBS = 50`) storing `{ t, type, name, gameId, data }` for every logged event, used as context when submitting a `bug_report`.
- **Outbound queue:** Array capped at 20 events per flush / 16 KB JSON.
  - Periodic timer: `setInterval(..., 30000)` active only on `http:` / `https:` origins.
  - Immediate flush on `window.onerror` / `unhandledrejection`.
  - Best-effort flush on `visibilitychange` (`document.visibilityState === 'hidden'`) and `pagehide` using `navigator.sendBeacon('/api/diagnostics', blob)` with `fetch(..., { method: 'POST', keepalive: true })` fallback.
- **Device context (coarse, non-fingerprinting):** `{ vw, vh, dpr, input: 'touch'|'mouse', browser: 'chrome'|'safari'|'firefox'|'edge'|'other', os: 'chromeos'|'ios'|'android'|'windows'|'macos'|'linux'|'other', graphicsMode, ttsAvailable }`.
- **FPS jank sampler:** Optional lightweight `requestAnimationFrame` monitor active only while a game is in `PLAYING` state; emits at most one `fps_drop` event per run if sustained frame delta exceeds 120 ms for >= 5 consecutive frames.
- **PII sanitizer (client + server):** Drops forbidden keys (`name`, `studentName`, `email`, `profileId`, `token`, `cookie`, `authorization`) recursively, truncates stack traces to 600 chars, and redacts email-like substrings in `note` or error messages.

### API Contract (`POST /api/diagnostics`)

- **Request JSON:**
  - Event batch: `{ kind: 'events', sessionId, buildId, context, events: [ { type, name, gameId, ts, data } ] }` (1..20 events, total body <= 16,384 bytes).
  - Bug report: `{ kind: 'bug_report', sessionId, buildId, gameId, note, context, breadcrumbs }` (total body <= 16,384 bytes).
- **Rate limit (KV):** Key `diag_rl:<sha256(ip + ':' + minuteBucket)>`, max 12 requests/minute for `events` and 3 requests/5 minutes for `bug_report`, TTL 300s. Returns `429` silently ignored by client.
- **Retention prune:** On ~2% of successful writes, executes `DELETE FROM diagnostic_events WHERE created_at < datetime('now', '-30 days')` and same for `bug_reports`.
- **Response:** `202 Accepted` `{ ok: true, accepted: N }` (or `400`/`413`/`429` JSON error).

### Cleanup Invariants

- `ArcadeShell.create()` wires funnel tracking cleanly:
  - `start()` records `runStartMs` and emits `game_start` (with `grade`, `mode`).
  - `end()` emits `game_complete` once per run (deduplicated if `end()` is called twice) and clears `runStartMs`.
  - `returnToMenu()` and `hubBtn` click emit `game_abandon` only if state was `PLAYING` or `PAUSED` with an active `runStartMs`, then clear `runStartMs`.
  - Opening the Bug Report modal from Pause keeps the game paused and stops `Escape` from closing Pause underneath until the Bug Report modal closes.
  - `ArcadeShell.destroy()` removes any dynamically injected Pause modal listeners cleanly.

## Verification Plan

- Syntax & parity checks: `node scripts/check-all.js` (covers `node --check`, zero direct `localStorage`, zero external trackers, HTML/CSS/JS path validation, and all test harnesses).
- Dedicated unit tests: `node scripts/test-diagnostics.js` covering:
  - Ephemeral `sessionId` generation and zero-PII key stripping / email redaction.
  - Ring buffer cap (50), batch size cap (20), and payload byte cap (16 KB).
  - `file://` protocol silent no-op for network calls while keeping ring buffer + JSON copy functional.
  - `POST /api/diagnostics` handler validation (valid batch, valid bug report, >20 events rejected `400`, >16 KB rejected `413`, KV rate limit `429`, 30-day prune SQL).
  - `ArcadeShell` funnel emission (`game_start` -> `game_complete` vs `game_start` -> `returnToMenu` -> `game_abandon`).
- CLI smoke check: `node scripts/fetch-logs.js --help` and dry-run SQL generation check.
- Requirement audit: verify `REQ-1` through `REQ-8` in `specs/diagnostic-logs/requirements.md`.

## Arcade Parity Checklist

- [x] Works via `file://` (IIFE script, no ES modules, silent network no-op, offline JSON copy fallback)
- [x] Zero direct `localStorage` usage outside `shared/profile.js` (`sessionStorage` only for ephemeral session ID)
- [x] Zero third-party trackers or external URLs (first-party `/api/diagnostics` covered by existing `_headers` `connect-src 'self'`)
- [x] Pause modal Bug Report button preserves `Esc` pause/resume safety and `MAIN MENU` / `stopSpeech()` cleanup
- [x] `node scripts/check-all.js` passes cleanly
