# Design — Online Hosting & Paid Access (`ARCH-4`)

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

Deploy the existing zero-build vanilla HTML/CSS/JS arcade to **Cloudflare Pages** with same-origin **Cloudflare Pages Functions** (`functions/api/*`), **D1** (relational persistence), **KV** (ephemeral OTPs, sliding sessions, and class-code/entitlement cache), and **Stripe Checkout / Payment Links** + HMAC-SHA256 webhook verification.

All student gameplay remains zero-build and `file://`-safe: `shared/cloud-adapter.js` registers a same-origin `StorageAdapter` and `ArcadeDB` bank loader only when running over `http:`/`https:`, leaving `LocalOnlyAdapter` and static `db/*.js` `<script>` tags as the default offline/`file://` path.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `wrangler.toml` | Create | Cloudflare Pages `DB` (D1), `KV` bindings, and env vars (`RESEND_API_KEY`, `EMAIL_FROM`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_FAMILY`, `STRIPE_PRICE_CLASSROOM`) |
| `migrations/0001_init.sql` | Create | D1 schema: `adults`, `class_links`, `profiles` (with `device_token_hash`), `entitlements`, `stripe_events`, `content_banks` |
| `functions/api/_lib/crypto.js` | Create | Web Crypto helpers: SHA-256 hashing, HMAC-SHA256 Stripe signature verification, CSPRNG codes/tokens |
| `functions/api/_lib/auth.js` | Create | 30-day sliding `HttpOnly` cookie session validation, KV session lookup, adult guard |
| `functions/api/_lib/entitlements.js` | Create | Paid `featureKey` resolution (`cloud_sync`, `extended_oer_banks`, `multi_device_family`, `PERF-2` keys) + `CORE_FREE_FEATURES` |
| `functions/api/auth/request.js` | Create | `POST /api/auth/request` — issue passwordless magic link / 6-digit OTP to adult email (10m TTL in KV) |
| `functions/api/auth/verify.js` | Create | `POST /api/auth/verify` — verify OTP/token, upsert `adults`, set 30-day sliding `HttpOnly` cookie |
| `functions/api/auth/session.js` | Create | `GET /api/auth/session` (adult session + entitlements + class codes) & `POST /api/auth/logout` |
| `functions/api/class-link.js` | Create | `POST /api/class-link` (adult creates 6-char `classCode`) & `POST /api/class-link/join` (student links `profileId` + `classCode`) |
| `functions/api/profile/[profileId].js` | Create | `GET` / `PUT` / `DELETE /api/profile/:profileId` — pull, push/merge, and immediate COPPA hard-delete |
| `functions/api/account/delete.js` | Create | `DELETE /api/account` — immediate synchronous D1 hard-delete of adult, class links, entitlements, and linked profiles |
| `functions/api/checkout.js` | Create | `POST /api/checkout` — adult-gated Stripe Checkout session creation (`client_reference_id = adultId`) |
| `functions/api/stripe-webhook.js` | Create | `POST /api/stripe-webhook` — verify `Stripe-Signature`, idempotently update D1 + KV entitlements |
| `functions/api/banks/[bankName].js` | Create | `GET /api/banks/:bankName` — auth (`bs_session` or `studentToken`) + entitlement-gated `ArcadeDB` JSON bank delivery from D1 `content_banks` (never public static `db/`) |
| `shared/cloud-adapter.js` | Create | Registers HTTP `StorageAdapter` + `ArcadeDB.setBankLoader` on HTTP; no-op on `file://` |
| `shared/profile.js` | Modify | Export `PAID_FEATURE_KEYS` constants and ensure `syncProfile()` / `hasEntitlement()` / `ensureBank()` clean integration |
| `index.html` | Modify | Wire `shared/cloud-adapter.js`, 6-char `classCode` entry in Player Switcher, and HTTP-only link to `parent.html` (hidden on `file://`) |
| `parent.html` | Create | Adult-only portal (magic-link/OTP login, class-code generator, Stripe upgrade, "Delete Cloud Data" button) |
| `privacy.html` | Modify | Document optional adult cloud sync, 12-month inactivity purge, and immediate self-service deletion SLA |
| `_headers` | Modify | Add `Cache-Control: no-store` for `/api/*`, `max-age=3600` for `/assets/voice/manifest.js`, and confirm `connect-src 'self'` + `form-action 'self'` CSP |
| `scripts/check-all.js` | Modify | Include `functions/api/**/*.js` and `shared/cloud-adapter.js` in `node --check` & safety checks |

## Data & State Model

### 1. D1 Relational Schema (`migrations/0001_init.sql`)
- `adults`: `id` (UUID PK), `email_hash` (unique SHA-256), `created_at`, `last_active_at`. (Raw email is used only transiently during OTP send via Resend; never stored in student records.)
- `class_links`: `class_code` (`[A-Z0-9]{6}` PK), `adult_id` (FK -> `adults.id`), `label`, `created_at`.
- `profiles`: `profile_id` (UUID PK), `class_code` (FK -> `class_links.class_code`), `adult_id`, `device_token_hash` (SHA-256 of 256-bit opaque `studentToken`), `snapshot_json` (`ArcadeProfile` v1 schema), `updated_at`, `last_active_at`.
- `entitlements`: `adult_id`, `feature_key`, `status` (`active` | `canceled` | `expired`), `stripe_customer_id`, `stripe_sub_id`, `expires_at`, `updated_at`.
- `stripe_events`: `event_id` (PK), `processed_at` (idempotency guard).
- `content_banks`: `bank_name` (PK), `required_entitlement`, `payload_json`, `updated_at` (stores private/paid `ArcadeDB` banks outside the public static Pages deploy root).

### 2. KV Namespace Keys
- `otp:<email_hash>`: `{ codeHash, expiresAt }` (TTL: 600s).
- `sess:<session_token_hash>`: `{ adultId, expiresAt }` (sliding 30-day TTL, refreshed on authenticated requests).
- `rl:join:<ip_hash>`: rate-limit counter for `/api/class-link/join` (10 attempts / 15 min / IP) to prevent 6-char `classCode` brute-forcing.
- *(Note: `class_links` and `entitlements` are read directly from D1 as the single authoritative source of truth to eliminate cache drift on Stripe webhook updates.)*

### 3. Auth, Entitlement & Profile API Contracts (Consumed by `ARCH-4` & `PERF-2`)
- **Session Cookie:** `bs_session` (`HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=2592000`), sliding 30-day renewal on `GET /api/auth/session` and authenticated API calls.
- **Student Device Token:** `POST /api/class-link/join` validates `classCode` + seat cap (5 Family / 35 Classroom), mints a 256-bit CSPRNG `studentToken` (stored hashed in `profiles.device_token_hash`), and returns `{ studentToken, entitlements }` to be persisted via `shared/profile.js` and sent as `Authorization: Bearer <studentToken>` on `GET/PUT /api/profile/:profileId` and `GET /api/banks/:bankName`. `DELETE /api/profile/:profileId` requires adult `bs_session`.
- **Stripe Checkout Redirect:** `POST /api/checkout` returns `{ url }` (Stripe hosted Checkout URL) and `parent.html` navigates via `window.location.assign(url)` so `_headers` `form-action 'self'` CSP remains strict.
- **Session Endpoint:** `GET /api/auth/session` returns `{ authenticated: boolean, adultId: string | null, entitlements: string[], classCodes: string[] }`.
- **Entitlement Keys & Plan Mapping:**
  - Free forever (`CORE_FREE_FEATURES` in `shared/profile.js`): all 13 `ALL_GAME_IDS` (including `spelling_bee`), `grade_3`, `grade_4`, `grade_5`, `local_profile`, `daily_quests`, `star_shop`, `sticker_album`, `smart_review`, `parent_report`.
  - **Family Pass (`STRIPE_PRICE_FAMILY`, up to 5 seats):** `cloud_sync`, `multi_device_family`, `extended_oer_banks`, `grade6_plus`, `report_exports`, `ai_explanations`.
  - **Classroom Pass (`STRIPE_PRICE_CLASSROOM`, up to 35 seats/classCode):** all Family keys + `teacher_dashboard`.
- **Cloud Profile Adapter (`shared/cloud-adapter.js` -> `ArcadeProfile.setStorageAdapter`):**
  - `pull(profileId)` -> `GET /api/profile/:profileId` (returns snapshot JSON or `null` on 404/offline).
  - `push(profileId, snapshot)` -> `PUT /api/profile/:profileId` (sends `ArcadeProfile` snapshot; server validates `classCode`/session and `cloud_sync` entitlement).
  - `hasEntitlement(featureKey, profile)` -> checks cached session/profile `entitlements`.
  - `ArcadeProfile.syncProfile()` pulls, merges via `mergeProfiles(local, remote)`, saves locally, and pushes merged state.
- **Optional Content API (`ArcadeDB.setBankLoader`):**
  - `ArcadeDB.ensureBank(bankName, options)` checks `window.ArcadeDB[bankName]` first (instant resolve for static `db/*.js`), otherwise calls `GET /api/banks/:bankName` when authenticated and entitled (`extended_oer_banks` or `grade6_plus`).

### 4. Retention, COPPA Deletion & Offline Invariants
- **12-Month Inactivity Auto-Purge:** `purgeInactiveRecords(env)` purges `profiles` and `adults` where `last_active_at < datetime('now', '-12 months')`, scheduled via `PERF-2`'s standalone Cloudflare Cron Worker (`workers/weekly-digest/`, sharing the `DB` binding since Pages Functions do not support Cron Triggers).
- **Immediate Self-Service Deletion:** `DELETE /api/account` and `DELETE /api/profile/:profileId` execute synchronous D1 hard-deletes and KV key purges immediately (with ≤24h backup purge SLA).
- **Offline & `file://` Invariant:** When `location.protocol === 'file:'` or offline, `shared/cloud-adapter.js` skips adapter/loader registration, `parent.html` links stay hidden in Hub, and all 13 core games run from `localStorage` + static `db/*.js` with zero console errors.

## Verification Plan

- **Syntax & Static Safety:** Run `node --check` on `shared/profile.js`, `shared/cloud-adapter.js`, and all `functions/api/**/*.js`; run `node scripts/check-all.js`.
- **Unit & Contract Tests:** Verify `mergeProfiles()`, `hasEntitlement()` (all `CORE_FREE_FEATURES` return `true`; paid keys gate properly), `ArcadeDB.ensureBank()` static-first fallback, Stripe HMAC-SHA256 signature verification, and `file://` no-op behavior.
- **Integration Smoke Check:** Run local `wrangler pages dev` to test OTP auth flow, 6-char `classCode` linking, `syncProfile()` round-trip, webhook entitlement grant, and immediate `DELETE /api/account` hard-delete; verify Hub & games via `file://` remain unchanged and upsell-free.
