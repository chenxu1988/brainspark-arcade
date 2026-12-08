# Static Hosting & COPPA-Safe Cloud Options (FEN-29)

- **Ticket:** [FEN-29](https://linear.app/fengyan-studio/issue/FEN-29/audit-static-hosting-and-coppa-safe-cloud-options) (Map: [FEN-27](https://linear.app/fengyan-studio/issue/FEN-27/wayfinder-platform-expansion-roadmap))
- **Repo Constraints:** Zero-build vanilla HTML/CSS/JS (`PLAT-1`), `file://` + static HTTP compatible, `shared/profile.js` (`ArcadeProfile`) + `window.ArcadeDB` facade boundaries, zero kid PII (`ARCH-4`).

---

## 1. Executive Recommendation

| Layer | Recommended Choice | Why It Fits | Cost |
| :--- | :--- | :--- | :--- |
| **Static Hosting** | **Cloudflare Pages** | Unlimited free bandwidth, commercial-use allowed, same-origin `functions/api/*` without breaking `file://`. | **$0/mo** (Free & Paid) |
| **Cloud Sync & Auth** | **Cloudflare Pages Functions + D1 (+ KV)** | Zero inactivity pause, native `env.DB` / `env.KV` bindings, plain `fetch('/api/...')` in `shared/profile.js` (no SDK/bundler). | **$0/mo** free tier; **$5/mo** Workers Paid |
| **Payments** | **Stripe Checkout / Payment Links + Webhook** | Hosted adult-only checkout, $0/mo fixed fee, single `POST /api/stripe-webhook` in Pages Functions updates D1 entitlements. | **2.9% + $0.30** / txn |

---

## 2. Static Hosting: GitHub Pages vs. Cloudflare Pages

| Criterion | GitHub Pages | Cloudflare Pages |
| :--- | :--- | :--- |
| **Bandwidth / Egress** | **100 GB/month soft limit** (risks HTTP 429 rate-limiting) | **Unlimited free bandwidth & static requests** on Free & Paid plans |
| **Site / File Limits** | 1 GB repo/site limit; 10 builds/hr soft limit | 20,000 files/site (Free), 25 MiB max per file |
| **Commercial / Paid Tiers** | **Disallowed** (not permitted for e-commerce, SaaS, or commercial transactions) | **Allowed** on Free and Paid plans |
| **Backend / Webhook Path** | Static only; requires separate origin + CORS | **Pages Functions** (Workers) on same origin (`/api/*`) |
| **`file://` Compatibility** | Both serve static files identically | Both serve static files identically; `shared/profile.js` simply skips `/api/*` when `location.protocol === 'file:'` |

**Verdict:** Use **Cloudflare Pages** as the primary host from Phase 1 onward. GitHub Pages is viable only as a non-commercial Phase 1 mirror; it blocks Phase 3 monetization.

---

## 3. COPPA-Safe Zero-Kid-PII Architecture

Under the **FTC COPPA Rule (16 CFR Part 312)**:
- **Persistent identifiers** (cookies, device IDs, IP addresses) recognizing a child over time/services count as personal information requiring Verifiable Parental Consent (VPC), **unless** used strictly for **internal operations** (authentication, personalization, security; no behavioral ads or cross-site profiling) or under **school authorization** (direct notice to school, strictly educational use, school review/deletion rights).
- **Zero-Kid-PII Pattern for `shared/profile.js`:**
  1. **Adult-only accounts:** Parents or teachers own login, billing, and email. Kids never enter emails, passwords, or real names.
  2. **Kid access:** Parent/teacher generates a **class/family code** + kid picks a non-identifying nickname (matching `ArcadeProfile`'s 24-char profile name) or opaque random token.
  3. **Sync payload:** Reuse `ArcadeProfile.exportProfileJSON()` v1 schema (`stars`, `badges`, `unlocks`, `equipped`, `streak`, `sessions`, `games`, `gameData`, `mastery`, `missedLog`) over `fetch('/api/profile')` when online, falling back to `localStorage` offline/`file://`.

---

## 4. Cloud Sync & Database: Cloudflare Workers/D1/KV vs. Supabase

| Criterion | Cloudflare Pages Functions + D1 (+ KV) | Supabase (Free vs. Pro) |
| :--- | :--- | :--- |
| **Free Tier Quotas** | Workers: 100k req/day; D1: 5M reads/day, 100k writes/day, 5 GB; KV: 100k reads/day, 1k writes/day, 1 GB | 500 MB DB, 50k MAUs Auth, 5 GB egress, 500k Edge Functions/mo |
| **Inactivity Pausing** | **Never pauses** | **Free tier auto-pauses after 7 days of inactivity** |
| **First Paid Tier** | **$5/month** (Workers Paid: 10M req/mo + generous D1/KV) | **$25/month** (Pro required to disable pausing & get daily backups) |
| **Zero-Build Fit** | Same-origin `fetch('/api/...')`, zero client SDK, zero CORS | Idiomatic usage expects `@supabase/supabase-js` or cross-origin PostgREST + JWT; Auth assumes email/OAuth |
| **Backups** | D1 Time Travel (7-day retention on Free) | No automated backups on Free |

**Verdict:** **Cloudflare Pages Functions + D1 (+ KV)** wins on ops, cost ($0 -> $5/mo vs. $25/mo), availability (no 7-day pause), and zero-build `file://` ergonomics. Use **D1** for parent/school accounts, class codes, entitlements, and `ArcadeProfile` JSON snapshots; use **KV** for fast read-heavy class-code/entitlement caching.

---

## 5. Payments: Stripe Checkout / Payment Links

- **Pricing:** **2.9% + $0.30** per US card transaction; **$0/month** fixed fee (Checkout & Payment Links included).
- **Zero-Build Flow:**
  1. Parent/teacher signs in on an adult-gated `/parent` view (HTTP only, hidden on `file://`).
  2. Client opens a **Stripe Payment Link** (or redirects to a **Stripe Checkout** session created by `POST /api/checkout` with `client_reference_id` = parent/school ID).
  3. Stripe sends `checkout.session.completed`, `customer.subscription.updated`, and `invoice.paid` to `POST /api/stripe-webhook` (Pages Function verifying `Stripe-Signature` via Web Crypto HMAC-SHA256, zero npm deps).
  4. Webhook updates the entitlement row in D1; client unlocks paid Grade 4–5 / cloud features without ever touching card data or collecting kid PII.

---

## Primary Sources

- **GitHub Pages Limits & Commercial Policy:** [About GitHub Pages — Usage limits & prohibited uses](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)
- **Cloudflare Pages Limits & Pricing:** [Cloudflare Pages — Limits](https://developers.cloudflare.com/pages/platform/limits/) & [Workers Pricing](https://developers.cloudflare.com/workers/platform/pricing/)
- **Cloudflare Pages Functions Bindings, D1 & KV:** [Pages Functions Bindings](https://developers.cloudflare.com/pages/functions/bindings/), [D1 Limits](https://developers.cloudflare.com/d1/platform/limits/), [KV Limits](https://developers.cloudflare.com/kv/platform/limits/)
- **Supabase Pricing & Pausing:** [Supabase Pricing](https://supabase.com/pricing) & [Project Pausing](https://supabase.com/docs/guides/platform/migrating-and-upgrading-projects#pausing)
- **Stripe Checkout, Payment Links & Pricing:** [Stripe Pricing](https://stripe.com/pricing), [Stripe Payment Links](https://docs.stripe.com/payment-links), [Stripe Checkout Webhooks](https://docs.stripe.com/checkout/fulfillment)
- **FTC COPPA Rule:** [FTC Complying with COPPA (16 CFR Part 312)](https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions)
