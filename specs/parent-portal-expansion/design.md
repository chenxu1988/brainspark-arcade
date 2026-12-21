# Design — Parent Portal & Analytics Expansion (`PERF-2`)

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

`PERF-2` extends `ARCH-4`'s Cloudflare Pages + Pages Functions + D1 + KV architecture and local `shared/profile.js` / `index.html` Parent Report without introducing build steps, third-party client SDKs, or `file://` regressions:

1. **Local Parent PIN & Free Single-Student Exports (`index.html`, `shared/ui.css`, `shared/profile.js`):** Salted SHA-256 PIN lock persisted exclusively through `shared/profile.js`, `@media print` report stylesheet, and client-side RFC 4180 CSV download work 100% offline and on `file://`.
2. **Teacher Classroom Dashboard & Batch Exports (`parent.html`, `functions/api/teacher/*`):** Authenticated (`bs_session`) adults with `teacher_dashboard` query D1 `class_links` + `profiles` for opaque `profileId` / nickname / `ArcadeProfile` aggregates; `report_exports` unlocks multi-student batch CSV/PDF-print exports.
3. **Weekly Email Digests & 12-Month Inactivity Purge (`migrations/0002_perf2.sql`, `functions/api/digest/*`, `workers/weekly-digest/`):** Opt-in AES-GCM encrypted adult email (`adults.email_encrypted`, wiped on opt-out or `DELETE /api/account`) consumed by a standalone Cloudflare Worker Cron Trigger (`workers/weekly-digest/`, sharing D1/KV bindings since Pages Functions cannot host Cron Triggers) calling Resend with zero kid PII and a signed HMAC unsubscribe link, and running `ARCH-4`'s 12-month inactivity auto-purge (`purgeInactiveRecords`) on the same cron schedule.
4. **Grade 6+ Pilot Banks (`private-banks/grade6/*.json` -> D1 `content_banks` -> `/api/banks/:bankName`, 4 pilot games):** `astro-math` & `star-market` (Grade 6+ generator config specs) and `word-quest` & `science-explorer` (Grade 6+ question pools) load on demand via `ArcadeDB.ensureBank()` when `hasEntitlement('grade6_plus')` is `true`, leaving Grade 3–5 static `db/*.js` unchanged and keeping paid banks out of the public static Pages deploy root.
5. **Adult-Only AI Custom Explanations (`functions/api/explain.js`, `parent.html`):** Same-origin endpoint gated by `bs_session` + `ai_explanations` calls an external LLM REST API server-side (default Gemini 2.5 Flash via `AI_API_KEY` + `AI_MODEL`, 8s timeout) with sanitized curriculum context only (`gameId`, `grade`, `skillId`, prompt/answer—never `profileId` or nickname) and returns structured step-by-step guidance exclusively inside `parent.html`.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `migrations/0002_perf2.sql` | Create | Add `email_encrypted`, `digest_opt_in`, `digest_class_codes` to `adults` |
| `wrangler.toml` | Modify | Add `DIGEST_ENCRYPTION_KEY`, `AI_API_KEY`, `AI_MODEL` env bindings to Pages project |
| `workers/weekly-digest/wrangler.toml` & `index.js` | Create | Standalone Cloudflare Worker with weekly `[triggers] crons` sharing D1 (`DB`) + KV (`KV`) bindings, sending non-PII Resend digests |
| `functions/api/_lib/entitlements.js` | Modify | Ensure `ai_explanations` is included in Family/Classroom plan catalog alongside `teacher_dashboard`, `report_exports`, `grade6_plus` |
| `functions/api/_lib/crypto.js` | Modify | Add AES-GCM encrypt/decrypt helpers for `adults.email_encrypted` and HMAC-signed digest unsubscribe tokens |
| `functions/api/teacher/roster.js` | Create | `GET /api/teacher/roster` — return adult's `class_links` + aggregated `profiles` snapshots (gated by `bs_session` + `teacher_dashboard`) |
| `functions/api/teacher/class-label.js` | Create | `PATCH /api/teacher/class-label` — update non-PII `class_links.label` |
| `functions/api/digest/preferences.js` | Create | `GET` / `PUT /api/digest/preferences` — opt in/out (`email_encrypted` set or wiped immediately) (gated by `report_exports`) |
| `functions/api/digest/unsubscribe.js` | Create | `GET /api/digest/unsubscribe?token=...` — verify HMAC token and immediately clear `digest_opt_in` + `email_encrypted` |
| `functions/api/explain.js` | Create | `POST /api/explain` — `bs_session` + `ai_explanations` gated server-side LLM explanation (default Gemini 2.5 Flash, 8s timeout, PII scrubber, 30/day KV cap) |
| `functions/api/banks/[bankName].js` | Modify | Serve Grade 6+ bank keys (`grade6_astro_math`, `grade6_star_market`, `grade6_word_quest`, `grade6_science_explorer`) from D1 `content_banks` gated by `grade6_plus` |
| `private-banks/grade6/*.json` & `scripts/seed-paid-banks.js` | Create | Non-deployed Grade 6+ bank sources (excluded via `.assetsignore`) + CLI seeder into D1 `content_banks` |
| `shared/profile.js` | Modify | Export `ai_explanations` in `PAID_FEATURE_KEYS`; add local salted SHA-256 Parent PIN helpers (`setParentPin`, `verifyParentPin`, `clearParentPin`, `hasParentPin`) + single-student CSV serializer |
| `shared/ui.css` | Modify | Add `@media print` stylesheet for clean single-student & classroom PDF printing and PIN modal styles |
| `index.html` | Modify | Add Parent PIN lock gate (with 2-step `file://` reset modal) on `#report-modal` / adaptive toggles / `resetProfile()`, Print & CSV export buttons, and conditional Grade 6+ tab when `hasEntitlement('grade6_plus')` |
| `parent.html` | Modify | Add Teacher Classroom Dashboard (roster, 19-skill triage/heatmap, batch CSV/print export), Weekly Digest opt-in UI, PIN reset via `bs_session`, and "Explain Missed Item" (`ai_explanations`) drawer |
| `games/astro-math/*`, `games/star-market/*`, `games/word-quest/*`, `games/science-explorer/*` | Modify | Support `?grade=6` and Grade 6+ menu/Fast Track option via `ArcadeDB.ensureBank()` when `hasEntitlement('grade6_plus')` is `true` |
| `scripts/check-all.js` | Modify | Include new `functions/api/**/*.js`, `workers/weekly-digest/*.js`, and `private-banks/grade6/*.json` schema checks |

## Data & State Model

- **Local Parent PIN (`localStorage` key `arcadeParentPin`, managed strictly inside `shared/profile.js`):**
  - Schema: `{ saltHex: string, hashHex: string, failedAttempts: number, lockedUntilMs: number }`.
  - Verification uses `crypto.subtle.digest('SHA-256', ...)` with fallback for non-secure contexts; 5 failed attempts set `lockedUntilMs = Date.now() + 60000`.
  - Never synced to cloud `ArcadeProfile` snapshot (remains device-local) and never blocks game pages.
- **D1 Schema Delta (`migrations/0002_perf2.sql`):**
  - `adults`: add `email_encrypted TEXT DEFAULT NULL`, `digest_opt_in INTEGER NOT NULL DEFAULT 0`, `digest_class_codes TEXT DEFAULT '[]'`.
  - `DELETE /api/account` (`ARCH-4`) and opt-out (`PUT /api/digest/preferences` with `optIn: false`) immediately set `email_encrypted = NULL, digest_opt_in = 0`.
- **AI Explanation Request/Response (`POST /api/explain`):**
  - Input: `{ gameId, grade, skillId, prompt, expectedAnswer, studentAnswer? }` (strictly validated/truncated strings; rejected/scrubbed if `profileId`, UUID, phone, or email-like patterns are present).
  - Provider & Timeout: Provider-agnostic REST call (default Gemini 2.5 Flash via `AI_API_KEY` + `AI_MODEL`), 8-second `AbortController` timeout.
  - Rate limit: KV key `ai_rl:<adultId>:<YYYY-MM-DD>` capped at 30/day.
  - Response: `{ ok: true, explanation: string, steps: string[] }` (max 4 steps, ≤120 words) or `{ ok: false, fallback: true }` so `parent.html` falls back to static `missedLog` hints on error.
- **Cleanup & Offline Invariants:**
  - `file://` and offline sessions never call `/api/teacher/*`, `/api/digest/*`, `/api/explain`, or `/api/banks/grade6_*`; Grade 6+ UI stays hidden when `hasEntitlement('grade6_plus')` is `false`.
  - Pilot games using `ArcadeDB.ensureBank()` cancel any pending async UI loaders on `returnToMenu()` / `togglePause()` and fall back to Grade 5 if bank loading fails.

## Verification Plan

- **Syntax & Static Safety:** `node --check` on `shared/profile.js`, all `functions/api/**/*.js`, `workers/weekly-digest/*.js`, `scripts/seed-paid-banks.js`, and modified pilot game JS files; run `node scripts/check-all.js`.
- **Contract & Unit Checks:**
  - Parent PIN hash/verify, 5-attempt 60s lockout, and `file://` 2-step recovery.
  - Single-student CSV export (RFC 4180 escaping) & `@media print` offline operation.
  - AES-GCM `email_encrypted` round-trip, immediate wipe on opt-out/`DELETE /api/account`, and HMAC unsubscribe token verification.
  - Entitlement gating: `teacher_dashboard`, `report_exports`, `grade6_plus`, `ai_explanations` deny when unentitled while `CORE_FREE_FEATURES` always return `true`.
  - Grade 6+ pilot games (`astro-math`, `star-market`, `word-quest`, `science-explorer`) stay Grade 3–5 identical on `file://` and load Grade 6+ cleanly when entitled.

## Follow-Up Refactor Decisions (`PERF-2B` — Post-Review Grill-with-Doc)

Resolved using recommended options for the remaining non-blocking Standards review smells:

1. **Grade 6+ Entitlement & Bank Loader (`shared/game-shell.js`):** Centralize `hasGrade6Entitlement()`, `mountGrade6Option()`, and a lifecycle-bound cancellable `loadGrade6Bank()` helper in `shared/game-shell.js` (auto-invalidated on start/pause/restart/menu), removing the duplicated `grade6LoadSeq` + `ensureBank()` boilerplate across the 4 pilot games without adding new `<script>` tags.
2. **Backend Analytics & Class-Code Helpers (`functions/api/_lib/analytics.js`):** Extract shared `CLASS_CODE_RE`, `CANONICAL_SKILL_IDS`, `sanitizeNickname()`, `classifyAccuracy()`, and `summarizeProfileSnapshot()` used by both `functions/api/teacher/*` and `workers/weekly-digest/index.js` so Teacher Dashboard and Weekly Digest metrics never drift.
3. **Shared RFC 4180 CSV & Download Helpers (`shared/profile.js`):** Export `escapeCsvCell()`, `buildCsv()`, and `downloadCsvFile()` from `shared/profile.js` and reuse them in `index.html` and `parent.html`.
4. **Portal Script Extraction & `localStorage` Boundary (`shared/parent-portal.js`):** Move `parent.html`'s inline `<script>` into an IIFE-wrapped `shared/parent-portal.js` so `scripts/check-all.js` syntax-checks and lints it automatically, while keeping Parent PIN inside `shared/profile.js` to preserve the single-module `localStorage` invariant.
5. **Typed Entitlement Constants (`PAID_FEATURE_KEYS`):** Replace raw `'grade6_plus'`, `'teacher_dashboard'`, `'ai_explanations'`, and `'report_exports'` string literals in `shared/game-shell.js`, `index.html`, `shared/parent-portal.js`, and pilot games with `ArcadeProfile.PAID_FEATURE_KEYS.*`.

### Post-`PERF-2B` Review Decisions (Resolved via Grill-with-Doc)

1. **`shared/parent-portal.js` Structure (Keep Single File):** Keep `shared/parent-portal.js` as one IIFE file to avoid multiplying `<script>` tags on `parent.html` in a zero-build static app; decompose `renderTeacherDashboardView()` into internal helpers (`renderRosterTable`, `renderSkillsTriageTable`, `renderTopMissedList`) only when next touched (`PERF-2C`).
2. **Grade 6+ Fast-Track Predicate (`shared/game-shell.js`):** Add a pure `ArcadeShell.shouldLoadGrade6Bank({ grade, skillIds, practiceMode })` helper in `shared/game-shell.js` and call it from the 4 pilot games so Grade 6+ + Grade 5 Fast-Track gating is defined once (`PERF-2C`).
3. **`downloadCsvFile()` Boundary (`shared/profile.js`):** Keep `downloadCsvFile()` alongside `exportProfileCSV()` in `shared/profile.js` (accepted minor UI-helper exception to avoid adding another `<script>` include to `index.html` and `parent.html`).

### Post-`PERF-2C` Review Decisions (Resolved via Grill-with-Doc)

1. **Table Scaffolding in `shared/parent-portal.js` (Accept As-Is — No Generic Table Helper):** Keep `renderRosterTable()` and `renderSkillsTriageTable()` separate rather than introducing a generic `renderDataTable()` abstraction. Only two tables exist and their cell rendering already diverges (plain text cells vs. `.status-tag` badge spans), so extracting a generic builder would add Speculative Generality. Revisit only if a third table is added to `parent.html`.
2. **AI Explain Prefill Coupling in `shared/parent-portal.js` (Defer Until Next Touch — No `PERF-2D` Ticket):** Keep `renderTopMissedList()`'s inline form prefill as-is for now rather than opening a standalone micro-ticket for an 8-line internal helper inside the same IIFE. When the AI Explain panel in `shared/parent-portal.js` is next modified, extract a direct `prefillAndExplain(item)` / `submitExplainRequest(payload)` helper so the click handler invokes the explain routine directly instead of synthetically clicking `#explain-submit-btn`.
