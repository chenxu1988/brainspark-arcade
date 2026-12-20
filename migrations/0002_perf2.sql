-- BrainSpark Arcade (PERF-2) D1 Schema Delta
-- Adds opt-in encrypted adult digest email storage (wiped immediately on opt-out or DELETE /api/account).

ALTER TABLE adults ADD COLUMN email_encrypted TEXT DEFAULT NULL;
ALTER TABLE adults ADD COLUMN digest_opt_in INTEGER NOT NULL DEFAULT 0 CHECK (digest_opt_in IN (0, 1));
ALTER TABLE adults ADD COLUMN digest_class_codes TEXT NOT NULL DEFAULT '[]';
