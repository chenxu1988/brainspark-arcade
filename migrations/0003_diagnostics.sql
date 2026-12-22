-- BrainSpark Arcade (DIAG-1) D1 Schema
-- Anonymous first-party Diagnostic Logs & Bug Reports (zero student PII).

CREATE TABLE IF NOT EXISTS diagnostic_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    event_name TEXT NOT NULL,
    game_id TEXT NOT NULL DEFAULT 'hub',
    build_id TEXT NOT NULL DEFAULT '',
    payload_json TEXT NOT NULL,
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
    note TEXT NOT NULL DEFAULT '',
    context_json TEXT NOT NULL,
    breadcrumbs_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bug_reports_created_at ON bug_reports(created_at);
