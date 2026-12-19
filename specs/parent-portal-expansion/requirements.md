# Requirements — Parent Portal & Analytics Expansion (`PERF-2`)

- **Slug:** `parent-portal-expansion`
- **Status:** `Approved`
- **Tracking:** `TASKS.md (PERF-2) / Linear (—)`

## Goal

Expand adult-facing analytics, classroom management, reporting, Grade 6+ curriculum progression, and live AI explanations on top of `ARCH-4`'s adult authentication (`bs_session`), `classCodes`, and entitlement contracts while keeping all 12 core Grade 3–5 games 100% free, `file://` offline-safe, and COPPA zero-kid-PII compliant.

## Functional Requirements

### Parent PIN & Adult Gate

- **REQ-1 (Optional Local Parent PIN Lock):** Adults may set, change, or remove a 4-to-6-digit numeric Parent PIN stored locally as a salted SHA-256 hash in `localStorage` (never plaintext). When enabled, opening the Hub Parent Report modal (`#report-modal`), toggling adaptive settings (`weaknessFocus`, `fastTrack`), or triggering `resetProfile()` must require valid PIN entry; student Hub navigation and gameplay must remain unlocked.
- **REQ-2 (PIN Lockout & Recovery):** Five consecutive failed Parent PIN attempts must enforce a 60-second cooldown before retry. On HTTP with an active `bs_session`, an authenticated adult may reset a forgotten PIN via `parent.html`; on `file://`, a documented local recovery action must allow clearing the PIN without blocking local gameplay.

### Teacher Multi-Student Classroom Dashboard (`ARCH-4` `teacher_dashboard`)

- **REQ-3 (Authenticated Classroom Roster View):** On HTTP when authenticated (`bs_session` via `GET /api/auth/session`) and entitled to `teacher_dashboard`, `parent.html` must render a Teacher Dashboard listing student `profileId`s linked to each of the adult's `classCodes` using only opaque `profileId`s, non-identifying local nicknames (≤24 characters), and synced `ArcadeProfile` metrics—never real names, emails, or kid PII.
- **REQ-4 (Classroom Aggregate & Triage Analytics):** The Teacher Dashboard must compute per-class and per-student summaries across all 19 skill areas (`skillStats`), Mastery Ranks, Explorer Rank XP, session counts, and top `missedLog` items, supporting filtering by `classCode`, skill status (`Needs a Boost` <70%, `Developing` 70–84%, `Thriving` ≥85%), and game.
- **REQ-5 (Classroom Roster Management):** Authenticated teachers must be able to assign/edit non-PII labels on `classCodes` and unlink individual student `profileId`s (invoking `ARCH-4`'s `DELETE /api/profile/:profileId`) without altering local student stars or badges.

### Printable PDF/CSV Exports & Weekly Email Digests (`ARCH-4` `report_exports`)

- **REQ-6 (Printable Report & CSV Export):** Single-student printable summary (`@media print` layout) and single-student RFC 4180 CSV export (`skillStats`, `games`, and `missedLog`) must be free in `#report-modal` (`parent_report` in `CORE_FREE_FEATURES`) and operate 100% client-side on both HTTP and `file://` with zero network calls. Multi-student classroom batch CSV/PDF-print exports in `parent.html` must be gated by `report_exports`.
- **REQ-7 (Opt-In Weekly Email Digests):** On HTTP when authenticated (`bs_session`) and entitled to `report_exports`, adults may opt in or out of a weekly progress digest per `classCode` or household, delivered via Resend from a scheduled Cloudflare Worker to the adult's opt-in encrypted email (`adults.email_encrypted`, wiped immediately on opt-out or `DELETE /api/account`). Digest payloads must include only aggregated skill/session metrics and opaque nicknames (zero kid PII) and provide a one-click signed unsubscribe link.

### Grade 6+ Curriculum Banks (`ARCH-4` `grade6_plus`)

- **REQ-8 (Entitlement-Gated Grade 6+ Bank Delivery):** Grade 6+ curriculum banks for the 4 pilot cross-subject games (`astro-math`, `star-market`, `word-quest`, `science-explorer`) must be served exclusively through `ARCH-4`'s `ArcadeDB.ensureBank(bankName)` / `GET /api/banks/:bankName` endpoint gated by `grade6_plus`, keeping static `db/*.js` Grade 3–5 banks 100% free and `file://`-safe.
- **REQ-9 (Grade 6+ Hub & Game Integration):** When `ArcadeProfile.hasEntitlement('grade6_plus')` returns `true`, the Hub grade selector and the 4 pilot games (`astro-math`, `star-market`, `word-quest`, `science-explorer`) must expose Grade 6+ selection (`?grade=6`, etc.) and Fast Track promotion beyond Grade 5; when `false` or on `file://`, Grade 6+ options must remain hidden with zero kid-facing upsell banners.

### AI-Generated Live Custom Explanations

- **REQ-10 (Same-Origin Adult-Only Live Explanation Endpoint):** On HTTP when authenticated (`bs_session`) and entitled to `ai_explanations`, a same-origin `/api/*` endpoint invoked exclusively from the Parent/Teacher portal (`parent.html`) may generate concise, grade-appropriate step-by-step explanations for a missed item (`gameId`, `grade`, `skillId`, sanitized prompt/answer) without transmitting `profileId`, nickname, or any student PII to the model provider, and without exposing unfiltered LLM output directly to students.
- **REQ-11 (Offline & Error Fallback):** When on `file://`, offline, unauthenticated, or when the AI endpoint times out or errors, the UI must fall back immediately to static hints/explanations with zero uncaught exceptions or blocked gameplay.

### COPPA, Zero-Kid-PII & `ARCH-4` Contract Alignment

- **REQ-12 (`ARCH-4` Boundary & Core-Free Guarantee):** All `PERF-2` features must consume `ARCH-4`'s `bs_session`, `classCodes`, `StorageAdapter`, `ArcadeDB.ensureBank()`, and `ArcadeProfile.hasEntitlement()` contracts unchanged, preserve all `CORE_FREE_FEATURES` (12 core games, Grades 3–5, local profiles, Daily Quests, Star Shop, Sticker Album, Smart Review, local Parent Report) as 100% free forever, and enforce zero third-party trackers, zero ads, and zero kid-facing purchase prompts.

## Non-Goals (Out of Scope)

- Real-time classroom multiplayer, WebSockets, or student-to-student messaging.
- Storing student real names, student emails, school/district SIS roster integrations (Clever/ClassLink), or teacher-assigned grades/homework.
- Client-side LLM API keys, direct browser calls to external AI providers (prohibited by `connect-src 'self'` CSP), or open-ended student AI chat.
- Third-party PDF generation libraries or build steps/bundlers (printing relies on native browser `@media print` PDF output).
- Modifying core Grade 3–5 game loops or gating any `CORE_FREE_FEATURES`.

## Open Questions

None (resolved at Gate 1 approval):
- **AI Explanations Entitlement & Surface:** New `ai_explanations` entitlement key (bundled into premium plans), surfaced in the Parent/Teacher portal (`parent.html`) only—adult-mediated, with zero unfiltered LLM output shown directly to students.
- **Export Gating:** Single-student local Print (`@media print`) and CSV export are free in `#report-modal` (`file://` safe); `report_exports` gates multi-student classroom batch CSV/PDF exports and weekly email digests.
- **Adult Digest Email Storage & Provider:** Opt-in only; stored encrypted in `adults.email_encrypted` (wiped immediately on opt-out or `DELETE /api/account`), delivered via Resend from Cloudflare Workers Cron Triggers.
- **Initial Grade 6+ Bank Scope:** Pilot 4 core cross-subject games (`astro-math`, `star-market`, `word-quest`, `science-explorer`) via `ArcadeDB.ensureBank()`.
