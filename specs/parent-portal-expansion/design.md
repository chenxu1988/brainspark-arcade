# Design — Parent Portal & Analytics Expansion (`PERF-2`)

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`PERF-2` extends `ARCH-4`'s Cloudflare Pages + Pages Functions + D1 + KV architecture and local `shared/profile.js` / `index.html` Parent Report without introducing build steps, third-party client SDKs, or `file://` regressions:

1. **Local Parent PIN & Free Single-Student Exports (`index.html`, `shared/ui.css`, `shared/profile.js`):** Salted SHA-256 PIN lock stored in `localStorage`, `@media print` report stylesheet, and client-side RFC 4180 CSV download work 100% offline and on `file://`.
2. **Teacher Classroom Dashboard & Batch Exports (`parent.html`, `functions/api/teacher/*`):** Authenticated (`bs_session`) adults with `teacher_dashboard` query D1 `class_links` + `profiles` for opaque `profileId` / nickname / `ArcadeProfile` aggregates; `report_exports` unlocks multi-student batch CSV/PDF-print exports.
3. **Weekly Email Digests (`migrations/0002_perf2.sql`, `functions/api/digest/*`, Cron Worker):** Opt-in AES-GCM encrypted adult email (`adults.email_encrypted`, wiped on opt-out or `DELETE /api/account`) consumed by a weekly Cloudflare Workers Cron Trigger calling Resend with zero kid PII and a signed HMAC unsubscribe link.
4. **Grade 6+ Pilot Banks (`db/grade6/*` served via `/api/banks/:bankName`, 4 pilot games):** `astro-math`, `star-market`, `word-quest`, and `science-explorer` load Grade 6+ pools on demand via `ArcadeDB.ensureBank()` when `hasEntitlement('grade6_plus')` is `true`, leaving Grade 3–5 static `db/*.js` unchanged.
5. **Adult-Only AI Custom Explanations (`functions/api/explain.js`, `parent.html`):** Same-origin endpoint gated by `bs_session` + `ai_explanations` calls an external LLM API server-side with sanitized curriculum context only (`gameId`, `grade`, `skillId`, prompt/answer—never `profileId` or nickname) and returns step-by-step guidance exclusively inside `parent.html`.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `migrations/0002_perf2.sql` | Create | Add `email_encrypted`, `digest_opt_in`, `digest_class_codes` to `adults`; add `grade6_banks` / `ai_explanations` support |
| `wrangler.toml` | Modify | Add `DIGEST_ENCRYPTION_KEY`, `RESEND_API_KEY`, `AI_API_KEY` env bindings and weekly Cron Trigger schedule |
| `functions/api/_lib/entitlements.js` | Modify | Add `ai_explanations` to paid `featureKey` catalog alongside `teacher_dashboard`, `report_exports`, `grade6_plus` |
| `functions/api/_lib/crypto.js` | Modify | Add AES-GCM encrypt/decrypt helpers for `adults.email_encrypted` and HMAC-signed digest unsubscribe tokens |
| `functions/api/teacher/roster.js` | Create | `GET /api/teacher/roster` — return adult's `class_links` + aggregated `profiles` snapshots (gated by `bs_session` + `teacher_dashboard`) |
| `functions/api/teacher/class-label.js` | Create | `PATCH /api/teacher/class-label` — update non-PII `class_links.label` |
| `functions/api/digest/preferences.js` | Create | `GET` / `PUT /api/digest/preferences` — opt in/out (`email_encrypted` set or wiped immediately) (gated by `report_exports`) |
| `functions/api/digest/unsubscribe.js` | Create | `GET /api/digest/unsubscribe?token=...` — verify HMAC token and immediately clear `digest_opt_in` + `email_encrypted` |
| `functions/cron/weekly-digest.js` | Create | Scheduled Cloudflare Worker (`scheduled()`) aggregating 7-day non-PII stats and sending emails via Resend |
| `functions/api/explain.js` | Create | `POST /api/explain` — `bs_session` + `ai_explanations` gated server-side LLM explanation (zero kid PII, rate-limited in KV) |
| `functions/api/banks/[bankName].js` | Modify | Support Grade 6+ bank keys (`grade6_astro_math`, `grade6_star_market`, `grade6_word_quest`, `grade6_science_explorer`) gated by `grade6_plus` |
| `db/grade6/*.json` | Create | Private/server-served Grade 6+ banks for the 4 pilot games (not loaded via static `<script>` on `file://`) |
| `shared/profile.js` | Modify | Export `ai_explanations` in `PAID_FEATURE_KEYS`; add local salted SHA-256 Parent PIN helpers (`setParentPin`, `verifyParentPin`, `clearParentPin`, `hasParentPin`) + single-student CSV serializer |
| `shared/ui.css` | Modify | Add `@media print` stylesheet for clean single-student & classroom PDF printing and PIN modal styles |
| `index.html` | Modify | Add Parent PIN lock gate on `#report-modal` / adaptive toggles / `resetProfile()`, Print & CSV export buttons, and conditional Grade 6+ tab when `hasEntitlement('grade6_plus')` |
| `parent.html` | Modify | Add Teacher Classroom Dashboard (roster, 19-skill triage/heatmap, batch CSV/print export), Weekly Digest opt-in UI, PIN reset via `bs_session`, and "Explain Missed Item" (`ai_explanations`) drawer |
| `games/astro-math/*`, `games/star-market/*`, `games/word-quest/*`, `games/science-explorer/*` | Modify | Support `?grade=6` and Grade 6+ menu/Fast Track option via `ArcadeDB.ensureBank()` when `hasEntitlement('grade6_plus')` is `true` |
| `scripts/check-all.js` | Modify | Include new `functions/api/**/*.js`, `functions/cron/*.js`, and `db/grade6/*.json` schema checks |

## Data & State Model

- **Local Parent PIN (`localStorage` key `arcadeParentPin`):**
  - Schema: `{ saltHex: string, hashHex: string, failedAttempts: number, lockedUntilMs: number }`.
  - Verification uses `crypto.subtle.digest('SHA-256', ...)` with fallback for non-secure contexts; 5 failed attempts set `lockedUntilMs = Date.now() + 60000`.
  - Never synced to cloud `ArcadeProfile` snapshot (remains device-local) and never blocks game pages.
- **D1 Schema Delta (`migrations/0002_perf2.sql`):**
  - `adults`: add `email_encrypted TEXT DEFAULT NULL`, `digest_opt_in INTEGER NOT NULL DEFAULT 0`, `digest_class_codes TEXT DEFAULT '[]'`.
  - `DELETE /api/account` (`ARCH-4`) and opt-out (`PUT /api/digest/preferences` with `optIn: false`) immediately set `email_encrypted = NULL, digest_opt_in = 0`.
- **AI Explanation Request/Response (`POST /api/explain`):**
  - Input: `{ gameId, grade, skillId, prompt, expectedAnswer, studentAnswer? }` (strictly validated/truncated strings; rejected if `profileId` or email-like patterns are present).
  - Rate limit: KV key `ai_rl:<adultId>:<YYYY-MM-DD>` capped (e.g., 30/day).
  - Response: `{ ok: true, explanation: string, steps: string[] }` or `{ ok: false, fallback: true }` so `parent.html` falls back to static `missedLog` hints on error.
- **Cleanup & Offline Invariants:**
  - `file://` and offline sessions never call `/api/teacher/*`, `/api/digest/*`, `/api/explain`, or `/api/banks/grade6_*`; Grade 6+ UI stays hidden when `hasEntitlement('grade6_plus')` is `false`.
  - Pilot games using `ArcadeDB.ensureBank()` cancel any pending async UI loaders on `returnToMenu()` / `togglePause()` and fall back to Grade 5 if bank loading fails.

## Verification Plan

- **Syntax & Static Safety:** `node --check` on `shared/profile.js`, all `functions/api/**/*.js`, `functions/cron/*.js`, and modified pilot game JS files; run `node scripts/check-all.js`.
- **Contract & Unit Checks:**
  - Parent PIN hash/verify, 5-attempt 60s lockout, and `file://` recovery.
  - Single-student CSV export (RFC 4180 escaping) & `@media print` offline operation.
  - AES-GCM `email_encrypted` round-trip, immediate wipe on opt-out/`DELETE /api/account`, and HMAC unsubscribe token verification.
  - Entitlement gating: `teacher_dashboard`, `report_exports`, `grade6_plus`, `ai_explanations` deny when unentitled while `CORE_FREE_FEATURES` always return `true`.
  - Grade 6+ pilot games (`astro-math`, `star-market`, `word-quest`, `science-explorer`) stay Grade 3–5 identical on `file://` and load Grade 6+ cleanly when entitled.
