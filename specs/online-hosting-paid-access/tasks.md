# Tasks — Online Hosting & Paid Access (`ARCH-4`)

- **Spec:** `./requirements.md` | `./design.md`
- **Status:** `Not Started`

## Implementation Checklist

- [ ] **Task 1:** Add `wrangler.toml` (D1, KV, Resend + Stripe env vars), `migrations/0001_init.sql` D1 schema (including `profiles.device_token_hash` and `content_banks`), and `_headers` `/api/*` no-store + `/assets/voice/manifest.js` cache rules (`REQ-1`, `REQ-2`, `REQ-4`).
- [ ] **Task 2:** Implement `functions/api/_lib/crypto.js`, `functions/api/_lib/auth.js` (30-day sliding `HttpOnly` cookie), and `functions/api/_lib/entitlements.js` (`REQ-4`, `REQ-11`, `REQ-13`).
- [ ] **Task 3:** Implement adult passwordless auth endpoints (`functions/api/auth/request.js` via Resend with local dev console fallback, `verify.js`, `session.js`) and immediate COPPA deletion (`functions/api/account/delete.js`) + 12-month inactivity purge query (`REQ-4`, `REQ-7`).
- [ ] **Task 4:** Implement opaque student linking & cloud profile endpoints (`functions/api/class-link.js` with KV rate-limiting + 256-bit `studentToken` minting + seat-cap enforcement, `functions/api/profile/[profileId].js` with `studentToken` for `GET`/`PUT` and adult `bs_session` for `DELETE`) (`REQ-5`, `REQ-7`, `REQ-8`, `REQ-9`).
- [ ] **Task 5:** Implement Stripe Checkout (`functions/api/checkout.js` returning `{ url }` for `window.location.assign`), HMAC-SHA256 webhook (`functions/api/stripe-webhook.js` mapping Family/Classroom plans to entitlements), and D1-backed entitlement-gated content endpoint (`functions/api/banks/[bankName].js`) (`REQ-12`, `REQ-13`, `REQ-14`).
- [ ] **Task 6:** Create `shared/cloud-adapter.js` (`StorageAdapter` + `ArcadeDB.setBankLoader` with `file://` no-op) and update `shared/profile.js` with `PAID_FEATURE_KEYS` constants (`REQ-3`, `REQ-8`, `REQ-9`, `REQ-10`, `REQ-11`, `REQ-14`, `REQ-15`).
- [ ] **Task 7:** Create adult-only `parent.html` (magic-link/OTP login, `classCode` manager, Stripe checkout, "Delete Cloud Data" button), wire `classCode` entry + HTTP-only parent link in `index.html`, and update `privacy.html` (`REQ-3`, `REQ-4`, `REQ-5`, `REQ-6`, `REQ-7`, `REQ-12`).
- [ ] **Task 8:** Update `scripts/check-all.js` to validate `functions/api/**/*.js` and `shared/cloud-adapter.js`, run `node scripts/check-all.js`, add contract tests for `StorageAdapter`/`hasEntitlement`/`ensureBank`/webhook HMAC, and audit all `REQ-1`–`REQ-15` items (`REQ-1`–`REQ-15`).
