# Tasks — Online Hosting & Paid Access (`ARCH-4`)

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1:** Add `wrangler.toml`, `workers/cron/{wrangler.toml,index.js}` (shared D1/KV bindings for weekly inactivity purge), `migrations/0001_init.sql` D1 schema (including `profiles.device_token_hash`), and `_headers` `/api/*` no-store cache rules (`REQ-1`, `REQ-2`, `REQ-4`).
- [ ] **Task 2:** Implement `functions/api/_lib/crypto.js`, `functions/api/_lib/auth.js` (30-day sliding `HttpOnly` cookie + KV rate-limit helper), and `functions/api/_lib/entitlements.js` (Family Plus & Teacher Pro Stripe price mappings + all 13 `CORE_FREE_FEATURES`) (`REQ-4`, `REQ-11`, `REQ-13`).
- [ ] **Task 3:** Implement adult passwordless auth endpoints via Resend + `DEV_LOG_OTP=1` fallback (`functions/api/auth/request.js`, `verify.js`, `session.js`) and immediate COPPA deletion (`functions/api/account/delete.js`) (`REQ-4`, `REQ-7`).
- [ ] **Task 4:** Implement opaque student linking (`functions/api/class-link.js` issuing per-device `deviceToken`) & cloud profile endpoints (`functions/api/profile/[profileId].js`) authenticating via `Bearer <deviceToken>` or adult `bs_session` (`REQ-5`, `REQ-7`, `REQ-8`, `REQ-9`).
- [ ] **Task 5:** Implement Stripe Checkout (`functions/api/checkout.js` returning `{ checkoutUrl }`), HMAC-SHA256 webhook (`functions/api/stripe-webhook.js` handling `completed`/`updated`/`deleted` + KV purge), and entitlement-gated content endpoint (`functions/api/banks/[bankName].js`) (`REQ-12`, `REQ-13`, `REQ-14`).
- [ ] **Task 6:** Create `shared/cloud-adapter.js` (`StorageAdapter` + `ArcadeDB.setBankLoader` with `file://` no-op) and update `shared/profile.js` with `PAID_FEATURE_KEYS` constants (`REQ-3`, `REQ-8`, `REQ-9`, `REQ-10`, `REQ-11`, `REQ-14`, `REQ-15`).
- [ ] **Task 7:** Create adult-only `parent.html` (magic-link/OTP login, `classCode` manager, Stripe checkout, "Delete Cloud Data" button), wire `classCode` entry + HTTP-only parent link in `index.html`, and update `privacy.html` (`REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`, `REQ-12`).
- [ ] **Task 8:** Update `scripts/check-all.js` to validate `functions/api/**/*.js`, `workers/cron/*.js`, and `shared/cloud-adapter.js`, run `node scripts/check-all.js`, add contract tests for `StorageAdapter`/`hasEntitlement`/`ensureBank`/webhook HMAC/`deviceToken`, and audit all `REQ-1`–`REQ-15` items (`REQ-1`–`REQ-15`).
