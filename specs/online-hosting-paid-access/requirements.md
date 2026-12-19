# Requirements — Online Hosting & Paid Access (`ARCH-4`)

- **Slug:** `online-hosting-paid-access`
- **Status:** `Approved`
- **Tracking:** `TASKS.md (ARCH-4) / Linear (—)`

## Goal

Enable zero-build static online deployment, COPPA-compliant adult-owned authentication and cloud profile sync via `shared/profile.js`, adult-gated paid entitlements, and optional auth-gated `ArcadeDB` content delivery while keeping all 12 core Grade 3–5 games 100% free and `file://` offline-safe.

## Functional Requirements

### Static Deploy & Offline Parity

- **REQ-1 (Zero-Build Static Deployment):** The Hub (`index.html`), `privacy.html`, `shared/*`, `db/*`, `games/*`, and `assets/*` must deploy directly to static HTTP hosting (e.g., Cloudflare Pages) with zero build step, bundler, or runtime npm dependencies (`PLAT-1`).
- **REQ-2 (Security Headers & CSP):** Static HTTP responses must apply `_headers` security policies (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and same-origin `Content-Security-Policy` with `connect-src 'self'`).
- **REQ-3 (`file://` & Offline Fallback):** When `location.protocol === 'file:'` or when offline/unauthenticated, all cloud sync, adult auth, checkout, and remote bank loader network calls must be skipped or hidden without throwing errors or blocking local gameplay.

### COPPA-Compliant Auth & Zero-Kid-PII Linking

- **REQ-4 (Adult-Only Accounts):** Only adults (parents or teachers) may create accounts, sign in, manage billing, or generate linking codes via an HTTP-only adult-gated UI. Students must never enter email addresses, passwords, real names, or grant camera, microphone, or geolocation permissions.
- **REQ-5 (Opaque Student Linking):** Student devices must link to an adult account or classroom using only an adult-generated 6-character alphanumeric `classCode` (`[A-Z0-9]{6}`), an opaque `profileId` UUID, and a non-identifying local nickname (≤24 characters).
- **REQ-6 (Zero Ads, Trackers, or Kid Upsells):** Online and offline views must contain zero third-party trackers, zero advertisements, and zero kid-facing purchase prompts or upsell banners in student Hub or gameplay screens.
- **REQ-7 (Adult Data Control & Deletion):** Authenticated adults must be able to unlink student `profileId`s and permanently delete synced cloud profile data from server storage.

### Cloud Profile Sync (`shared/profile.js` `StorageAdapter`)

- **REQ-8 (HTTP `StorageAdapter` Integration):** On HTTP with an active cloud link, the client must register a same-origin `/api/*` adapter via `ArcadeProfile.setStorageAdapter({ pull, push, hasEntitlement })`; unlinked devices and `file://` sessions must remain on `ArcadeProfile.LocalOnlyAdapter`.
- **REQ-9 (Deterministic Conflict Merge):** `ArcadeProfile.syncProfile()` must pull the remote snapshot, merge it deterministically with the local profile via `ArcadeProfile.mergeProfiles(local, remote)` (preserving highest mastery, max stars/plays, unioned badges/unlocks/stickers/entitlements, timestamped `clearedMissed`, and `skillStats` history), persist locally, and push the merged result.
- **REQ-10 (Non-Blocking Background Push):** `ArcadeProfile.saveProfile()` / `recordSession()` must trigger `StorageAdapter.push()` asynchronously without blocking synchronous game loops; transient network failures must degrade gracefully to `localStorage` without data loss.

### Paid Access & Entitlement Gating

- **REQ-11 (Core Free Forever Guarantee):** All features in `CORE_FREE_FEATURES` (the 12 core games in `ALL_GAME_IDS`, Grades 3–5, local profiles, Daily Quests, Star Shop, Sticker Album, Smart Review, and Parent Report) must always return `true` from `ArcadeProfile.hasEntitlement()` regardless of auth or payment state.
- **REQ-12 (Adult-Only Payment & Webhook Fulfillment):** Paid tiers or add-ons must be purchased only through an adult-gated hosted checkout flow (e.g., Stripe Checkout / Payment Links) fulfilled via a same-origin webhook that verifies signatures (HMAC-SHA256) and updates server-side entitlements without storing raw card data or kid PII.
- **REQ-13 (Entitlement Enforcement):** `ArcadeProfile.hasEntitlement(featureKey)` must check synced `profile.entitlements` (including wildcard `'*'`) and `StorageAdapter.hasEntitlement()` to gate optional paid features (e.g., cloud sync seats or premium packs) while keeping all `CORE_FREE_FEATURES` unlocked.

### Optional Auth-Gated `ArcadeDB` Content API

- **REQ-14 (Remote Bank Loader Seam):** When authenticated and entitled on HTTP, `window.ArcadeDB.setBankLoader(fn)` may be configured to fetch optional/extended curriculum banks over same-origin `/api/*` when `ArcadeDB.ensureBank(bankName, options)` is called.
- **REQ-15 (Static Bank Priority & Fallback):** `ArcadeDB.ensureBank()` must resolve immediately with existing `window.ArcadeDB[bankName]` data loaded via static `db/*.js` `<script>` tags unless `options.force` is set, ensuring core Grade 3–5 play works identically offline and on `file://`.

## Non-Goals (Out of Scope)

- **`PERF-2` Features:** Teacher multi-student classroom dashboard, printable PDF/CSV report exports, emailed weekly digests, Parent PIN lock, Grade 6+ curriculum banks, and AI-generated live custom explanations.
- **Architecture Changes:** Migrating to a frontend framework, bundler, TypeScript, or third-party client auth/DB SDKs.
- **Student Accounts:** Student email/password registration, social login, or behavioral analytics/advertising.
- **Core Game Rewrites:** Modifying existing game loops for already-free core Grade 3–5 gameplay.

## Open Questions

None (resolved at Gate 1 approval):
- **Paid Feature Catalog:** `CORE_FREE_FEATURES` remain 100% free forever; paid `featureKey`s cover `cloud_sync`, `extended_oer_banks`, `multi_device_family`, plus future `PERF-2` keys (`teacher_dashboard`, `report_exports`, `grade6_plus`).
- **Adult Auth Method:** Passwordless email magic link / 6-digit OTP (zero passwords, zero kid PII) with a 30-day sliding `HttpOnly` cookie session.
- **Target Backend Stack & Repo Layout:** Cloudflare Pages + Pages Functions (`functions/api/*` in this repo) + D1 + KV + Stripe Checkout/Payment Links + HMAC-SHA256 webhook verification.
- **Cloud Retention & Deletion SLA:** 12-month inactivity auto-purge plus immediate synchronous self-service "Delete Cloud Data" action (immediate D1 hard-delete, ≤24h backup purge SLA).
