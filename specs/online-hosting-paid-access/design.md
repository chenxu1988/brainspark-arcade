# Design — Online Hosting & Paid Access (`ARCH-4`)

- **Spec:** `./requirements.md`
- **Status:** `Approved`

## Architecture Overview

Deploy the existing zero-build vanilla HTML/CSS/JS arcade to **Cloudflare Pages** with same-origin **Cloudflare Pages Functions** (`functions/api/*`), **D1** (relational persistence), **KV** (ephemeral OTPs, rate-limit counters, sliding sessions, and class-code/entitlement cache), a companion **Cloudflare Cron Worker** (`workers/cron/`) sharing D1/KV bindings for scheduled purges, and **Stripe Checkout** + HMAC-SHA256 webhook verification.

All student gameplay remains zero-build and `file://`-safe: `shared/cloud-adapter.js` registers a same-origin `StorageAdapter` and `ArcadeDB` bank loader only when running over `http:`/`https:`, leaving `LocalOnlyAdapter` and static `db/*.js` `<script>` tags as the default offline/`file://` path.

## File Map

| File | Action | Purpose |
|------|--------|---------|
| `wrangler.toml` | Create | Cloudflare Pages `DB` (D1), `KV` bindings, and env vars (`RESEND_API_KEY`, `STRIPE_*`, `IP_HASH_PEPPER`) |
| `workers/cron/wrangler.toml` | Create | Companion Cloudflare Worker sharing D1 `DB` and `KV` bindings with weekly Cron Trigger (`0 6 * * 0`) |
| `workers/cron/index.js` | Create | Scheduled Worker running 12-month inactivity purge (and `PERF-2` weekly digest hook) |
| `migrations/0001_init.sql` | Create | D1 schema: `adults`, `class_links`, `profiles` (with `device_token_hash`), `entitlements`, `stripe_events` |
| `functions/api/_lib/crypto.js` | Create | Web Crypto helpers: SHA-256 hashing, HMAC-SHA256 Stripe signature verification, CSPRNG codes/tokens |
| `functions/api/_lib/auth.js` | Create | 30-day sliding `HttpOnly` cookie session validation, KV session & rate-limit lookup, adult/device-token guard |
| `functions/api/_lib/entitlements.js` | Create | Family Plus & Teacher Pro Stripe price mappings + paid `featureKey` resolution + `CORE_FREE_FEATURES` |
| `functions/api/auth/request.js` | Create | `POST /api/auth/request` — issue passwordless magic link / 6-digit OTP via Resend (`DEV_LOG_OTP=1` local fallback), 10m TTL in KV |
| `functions/api/auth/verify.js` | Create | `POST /api/auth/verify` — verify OTP/token (max 5 attempts), upsert `adults`, set 30-day sliding `HttpOnly` cookie |
| `functions/api/auth/session.js` | Create | `GET /api/auth/session` (adult session + entitlements + class codes) & `POST /api/auth/logout` |
| `functions/api/class-link.js` | Create | `POST /api/class-link` (adult creates 6-char `classCode`) & `POST /api/class-link/join` (student links `profileId` + `classCode`, receives opaque `deviceToken`) |
| `functions/api/profile/[profileId].js` | Create | `GET` / `PUT` / `DELETE /api/profile/:profileId` — pull, push/merge (`Bearer <deviceToken>` or adult `bs_session`), and immediate COPPA hard-delete |
| `functions/api/account/delete.js` | Create | `DELETE /api/account` — immediate synchronous D1 hard-delete of adult, class links, entitlements, and linked profiles |
| `functions/api/checkout.js` | Create | `POST /api/checkout` — adult-gated Stripe Checkout session creation returning `{ checkoutUrl }` (`client_reference_id = adultId`) |
| `functions/api/stripe-webhook.js` | Create | `POST /api/stripe-webhook` — verify `Stripe-Signature`, idempotently update D1 + purge KV `class:<classCode>` cache |
| `functions/api/banks/[bankName].js` | Create | `GET /api/banks/:bankName` — auth + entitlement-gated `ArcadeDB` JSON bank delivery |
| `shared/cloud-adapter.js` | Create | Registers HTTP `StorageAdapter` + `ArcadeDB.setBankLoader` on HTTP; no-op on `file://` |
| `shared/profile.js` | Modify | Export `PAID_FEATURE_KEYS` constants and ensure `syncProfile()` / `hasEntitlement()` / `ensureBank()` clean integration |
| `index.html` | Modify | Wire `shared/cloud-adapter.js`, 6-char `classCode` entry in Player Switcher, and HTTP-only link to `parent.html` (hidden on `file://`) |
| `parent.html` | Create | Adult-only portal (magic-link/OTP login, class-code generator, Stripe upgrade, "Delete Cloud Data" button) |
| `privacy.html` | Modify | Document optional adult cloud sync, 12-month inactivity purge, and immediate self-service deletion SLA |
| `_headers` | Modify | Add `Cache-Control: no-store` for `/api/*` and confirm `connect-src 'self'` + `form-action 'self'` CSP |
| `scripts/check-all.js` | Modify | Include `functions/api/**/*.js`, `workers/cron/*.js`, and `shared/cloud-adapter.js` in `node --check` & safety checks |

## Data & State Model

### 1. D1 Relational Schema (`migrations/0001_init.sql`)
- `adults`: `id` (UUID PK), `email_hash` (unique SHA-256), `created_at`, `last_active_at`. (Raw email is used only transiently during OTP send; never stored in student records.)
- `class_links`: `class_code` (`[A-Z0-9]{6}` PK), `adult_id` (FK -> `adults.id`), `label`, `created_at`.
- `profiles`: `profile_id` (UUID PK), `class_code` (FK -> `class_links.class_code`), `adult_id`, `device_token_hash` (SHA-256 of per-device opaque Bearer token), `snapshot_json` (`ArcadeProfile` v1 schema), `updated_at`, `last_active_at`.
- `entitlements`: `adult_id`, `feature_key`, `status` (`active` | `canceled` | `expired`), `stripe_customer_id`, `stripe_sub_id`, `expires_at`, `updated_at`.
- `stripe_events`: `event_id` (PK), `processed_at` (idempotency guard).

### 2. KV Namespace Keys
- `otp:<email_hash>`: `{ codeHash, attempts, expiresAt }` (TTL: 600s; invalidated after 5 failed verify attempts).
- `rl:<scope>:<key_hash>`: fixed-window rate-limit counter (`otp_req` 5/hr per `email_hash`, `otp_ip` 10/hr per hashed IP, `join_ip` 15/hr per hashed IP).
- `sess:<session_token_hash>`: `{ adultId, expiresAt }` (sliding 30-day TTL, refreshed on authenticated requests).
- `class:<classCode>`: `{ adultId, entitlements[] }` (invalidated on entitlement change or account delete).

### 3. Auth, Entitlement & Profile API Contracts (Consumed by `ARCH-4` & `PERF-2`)
- **Session Cookie:** `bs_session` (`HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=2592000`), sliding 30-day renewal on `GET /api/auth/session` and authenticated API calls.
- **Session Endpoint:** `GET /api/auth/session` returns `{ authenticated: boolean, adultId: string | null, entitlements: string[], classCodes: string[] }`.
- **Entitlement Keys:**
  - Free forever (`CORE_FREE_FEATURES` in `shared/profile.js`): all 13 `ALL_GAME_IDS`, `grade_3`, `grade_4`, `grade_5`, `local_profile`, `daily_quests`, `star_shop`, `sticker_album`, `smart_review`, `parent_report`.
  - Paid (`ARCH-4` Family Plus via `STRIPE_PRICE_FAMILY`): `cloud_sync`, `extended_oer_banks`, `multi_device_family`, `grade6_plus`, `ai_explanations`.
  - Paid (`PERF-2` Teacher Pro via `STRIPE_PRICE_TEACHER`): all Family Plus keys + `teacher_dashboard`, `report_exports`.
- **Stripe Checkout & Webhook Lifecycle:** `POST /api/checkout` returns `{ checkoutUrl }` over same-origin `fetch` and `parent.html` calls `window.location.assign(checkoutUrl)` (no CSP relaxation needed). `POST /api/stripe-webhook` handles `checkout.session.completed`, `customer.subscription.updated`, and `customer.subscription.deleted`, updating D1 `entitlements` and purging KV `class:<classCode>` cache immediately.
- **Cloud Profile Adapter (`shared/cloud-adapter.js` -> `ArcadeProfile.setStorageAdapter`):**
  - `POST /api/class-link/join` binds `(profileId, classCode)` and returns `{ deviceToken }`, stored in local `ArcadeProfile` sync metadata.
  - `pull(profileId)` -> `GET /api/profile/:profileId` (authenticated via `Authorization: Bearer <deviceToken>` or adult `bs_session`; returns snapshot JSON or `null` on 404/offline).
  - `push(profileId, snapshot)` -> `PUT /api/profile/:profileId` (validated via `deviceToken` or `bs_session` + active `cloud_sync` entitlement).
  - `hasEntitlement(featureKey, profile)` -> checks cached session/profile `entitlements`.
  - `ArcadeProfile.syncProfile()` pulls, merges via `mergeProfiles(local, remote)`, saves locally, and pushes merged state.
- **Optional Content API (`ArcadeDB.setBankLoader`):**
  - `ArcadeDB.ensureBank(bankName, options)` checks `window.ArcadeDB[bankName]` first (instant resolve for static `db/*.js`), otherwise calls `GET /api/banks/:bankName` when authenticated and entitled (`extended_oer_banks` or `grade6_plus`).

### 4. Retention, COPPA Deletion & Offline Invariants
- **12-Month Inactivity Auto-Purge:** Companion Worker `workers/cron/index.js` runs weekly (`0 6 * * 0`) to purge `profiles` and `adults` where `last_active_at < datetime('now', '-12 months')`.
- **Immediate Self-Service Deletion:** `DELETE /api/account` and `DELETE /api/profile/:profileId` execute synchronous D1 hard-deletes and KV key purges immediately (with ≤24h backup purge SLA).
- **Offline & `file://` Invariant:** When `location.protocol === 'file:'` or offline, `shared/cloud-adapter.js` skips adapter/loader registration, `parent.html` links stay hidden in Hub, and all 13 core games run from `localStorage` + static `db/*.js` with zero console errors.

## Verification Plan

- **Syntax & Static Safety:** Run `node --check` on `shared/profile.js`, `shared/cloud-adapter.js`, `workers/cron/*.js`, and all `functions/api/**/*.js`; run `node scripts/check-all.js`.
- **Unit & Contract Tests:** Verify `mergeProfiles()`, `hasEntitlement()` (all `CORE_FREE_FEATURES` return `true`; paid keys gate properly), `ArcadeDB.ensureBank()` static-first fallback, Stripe HMAC-SHA256 signature verification, `deviceToken` auth guard, and `file://` no-op behavior.
- **Integration Smoke Check:** Run local `wrangler pages dev` with `DEV_LOG_OTP=1` to test OTP auth flow, 6-char `classCode` linking, `syncProfile()` round-trip, webhook entitlement grant/revoke, and immediate `DELETE /api/account` hard-delete; verify Hub & games via `file://` remain unchanged and upsell-free.
