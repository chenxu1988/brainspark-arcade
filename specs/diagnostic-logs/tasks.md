# Tasks — Diagnostic Log Pipeline & Bug Snapshot

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Done`

## Implementation Checklist

- [x] **Task 1 (D1 Migration):** Create `migrations/0003_diagnostics.sql` defining `diagnostic_events` and `bug_reports` tables with indexes for `created_at`, `(event_type, game_id, created_at)`, and `session_id`. (`REQ-5`)
- [x] **Task 2 (Ingest Endpoint):** Create `functions/api/diagnostics.js` implementing `POST /api/diagnostics` with schema/event-type validation, 20-event and 16 KB caps, recursive PII key stripping + email redaction, ephemeral KV rate limiting, D1 batch writes, and probabilistic 30-day retention pruning. (`REQ-1`, `REQ-5`)
- [x] **Task 3 (Client Diagnostics Module):** Create zero-build IIFE `shared/diagnostics.js` (`window.ArcadeDiagnostics`) with ephemeral `sessionStorage` UUID, 50-entry ring buffer, coarse device context, `window.onerror`/`unhandledrejection` capture, lightweight FPS jank sampler, 30s/`pagehide`/`visibilitychange` `sendBeacon` batching, and `file://` safe silent no-op. (`REQ-1`, `REQ-2`, `REQ-3`, `REQ-4`)
- [x] **Task 4 (Bug Report Modal & Styles):** Add the shared Bug Report modal + offline "Copy Debug JSON" fallback in `shared/diagnostics.js` and add modal/button styling to `shared/ui.css`. (`REQ-2`, `REQ-6`)
- [x] **Task 5 (Shared Module Hooks):**
  - Wire `shared/game-shell.js` to emit `game_start`, `game_complete`, `game_abandon`, toggle FPS monitoring, and inject the `🐛 Report Issue` button into Pause modals safely. (`REQ-3`, `REQ-6`)
  - Wire `shared/profile.js` to report `localStorage` quota/migration failures and forward run-completion metrics (`score`, `accuracy`, `missedCount`) to `ArcadeDiagnostics`. (`REQ-3`)
  - Wire `shared/cloud-adapter.js` to report cloud sync / remote bank HTTP and network failures. (`REQ-3`)
  - Wire `games/arcade-farm/game.js` to report softlock or unexpected farm action errors. (`REQ-3`)
- [x] **Task 6 (HTML Includes & Privacy Notice):**
  - Add `<script src="shared/diagnostics.js"></script>` and the footer `🐛 Report Bug` button to `index.html`. (`REQ-6`)
  - Add `<script src="../../shared/diagnostics.js"></script>` before `shared/game-shell.js` in all 16 `games/*/index.html` files. (`REQ-2`, `REQ-3`)
  - Update `privacy.html` to document always-on, first-party, anonymous crash and gameplay diagnostics with zero student PII. (`REQ-1`)
- [x] **Task 7 (Developer CLI Viewer):** Create `scripts/fetch-logs.js` wrapping `wrangler d1 execute` with `--type`, `--game`, `--since`, `--limit`, `--json`, `--local`, and `--prune` flags. (`REQ-7`)
- [x] **Task 8 (Tests & Verification):** Create `scripts/test-diagnostics.js`, register it in `scripts/check-all.js`, run `node scripts/check-all.js`, and audit all `REQ-1`–`REQ-8` criteria. (`REQ-8`)
