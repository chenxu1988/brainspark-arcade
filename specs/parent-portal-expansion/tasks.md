# Tasks — Parent Portal & Analytics Expansion (`PERF-2`)

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1:** Add `migrations/0002_perf2.sql` (`email_encrypted`, `digest_opt_in`, `digest_class_codes`), update `wrangler.toml` bindings (`DIGEST_ENCRYPTION_KEY`, `AI_API_KEY`, `AI_MODEL`), and register `ai_explanations` in `functions/api/_lib/entitlements.js` and `shared/profile.js` (`REQ-7`, `REQ-10`, `REQ-12`).
- [ ] **Task 2:** Implement AES-GCM email encryption and HMAC digest unsubscribe tokens in `functions/api/_lib/crypto.js`, plus `functions/api/digest/preferences.js`, `functions/api/digest/unsubscribe.js`, and standalone Cron Worker `workers/weekly-digest/` (`wrangler.toml` + `index.js`) using Resend and running `ARCH-4`'s 12-month inactivity purge (`REQ-7`, `REQ-12`).
- [ ] **Task 3:** Implement Teacher Dashboard APIs (`functions/api/teacher/roster.js`, `functions/api/teacher/class-label.js`) gated by `bs_session` + `teacher_dashboard` with zero kid PII (`REQ-3`, `REQ-4`, `REQ-5`, `REQ-12`).
- [ ] **Task 4:** Implement server-side adult-only `POST /api/explain` (`functions/api/explain.js`) gated by `bs_session` + `ai_explanations` with KV rate limiting (30/day), 8s timeout, and PII-free prompt sanitization (`REQ-10`, `REQ-11`, `REQ-12`).
- [ ] **Task 5:** Add local salted SHA-256 Parent PIN helpers (`setParentPin`, `verifyParentPin`, `clearParentPin`, `hasParentPin`) and single-student RFC 4180 CSV export helper in `shared/profile.js`, plus `@media print` and PIN modal styles in `shared/ui.css` (`REQ-1`, `REQ-2`, `REQ-6`).
- [ ] **Task 6:** Wire Parent PIN gate, 60s lockout, 2-step `file://` recovery modal, free local Print/CSV export buttons, and conditional Grade 6+ Hub filter in `index.html` (`REQ-1`, `REQ-2`, `REQ-6`, `REQ-9`, `REQ-12`).
- [ ] **Task 7:** Expand `parent.html` with Teacher Classroom Dashboard (roster, 19-skill triage/heatmap, `report_exports`-gated batch CSV/print), Weekly Digest opt-in controls, `bs_session` PIN reset, and `ai_explanations`-gated "Explain Missed Item" drawer (`REQ-2`, `REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`, `REQ-10`, `REQ-11`).
- [ ] **Task 8:** Create non-deployed Grade 6+ curriculum bank sources (`private-banks/grade6/*.json`, excluded via `.assetsignore`) + D1 seeder (`scripts/seed-paid-banks.js`) for the 4 pilot games (`word-quest` & `science-explorer` pools; `astro-math` & `star-market` procedural config specs), wire `functions/api/banks/[bankName].js` (`grade6_plus` gate), and integrate `ArcadeDB.ensureBank()` + Grade 6+ selection/Fast Track in the 4 pilot games (`REQ-8`, `REQ-9`, `REQ-12`).
- [ ] **Task 9:** Update `scripts/check-all.js` for new API/worker/Grade 6+ bank files, run `node scripts/check-all.js`, verify `file://` offline parity + zero kid PII, and audit all `REQ-1`–`REQ-12` items (`REQ-1`–`REQ-12`).
