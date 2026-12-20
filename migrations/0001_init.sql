-- BrainSpark Arcade (ARCH-4) D1 Schema
-- Zero student PII: only adult email hashes, opaque UUIDs, and 6-char class codes.

CREATE TABLE IF NOT EXISTS adults (
    id TEXT PRIMARY KEY,
    email_hash TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_active_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS class_links (
    class_code TEXT PRIMARY KEY CHECK (length(class_code) = 6),
    adult_id TEXT NOT NULL,
    label TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (adult_id) REFERENCES adults(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_class_links_adult_id ON class_links(adult_id);

CREATE TABLE IF NOT EXISTS profiles (
    profile_id TEXT PRIMARY KEY,
    class_code TEXT NOT NULL,
    adult_id TEXT NOT NULL,
    device_token_hash TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_active_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (class_code) REFERENCES class_links(class_code) ON DELETE CASCADE,
    FOREIGN KEY (adult_id) REFERENCES adults(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_profiles_class_code ON profiles(class_code);
CREATE INDEX IF NOT EXISTS idx_profiles_adult_id ON profiles(adult_id);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON profiles(last_active_at);

CREATE TABLE IF NOT EXISTS entitlements (
    adult_id TEXT NOT NULL,
    feature_key TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'expired')),
    stripe_customer_id TEXT,
    stripe_sub_id TEXT,
    expires_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (adult_id, feature_key),
    FOREIGN KEY (adult_id) REFERENCES adults(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_entitlements_stripe_sub ON entitlements(stripe_sub_id);

CREATE TABLE IF NOT EXISTS stripe_events (
    event_id TEXT PRIMARY KEY,
    processed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS content_banks (
    bank_name TEXT PRIMARY KEY,
    required_entitlement TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
