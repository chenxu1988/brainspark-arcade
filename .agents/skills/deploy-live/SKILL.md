---
name: deploy-live
description: >-
  Deploy BrainSpark Arcade to Cloudflare Pages via Wrangler. Use when the user
  asks to deploy, publish, or push updates to the live site or a preview URL.
---

# Deploy Live (Cloudflare Pages)

Batch-deploy the verified workspace to Cloudflare Pages (`brainspark-arcade`) using Wrangler.

## Steps

1. **Verify workspace.** Run `node scripts/check-all.js` (must exit 0) and check `git status -sb`.
   - Confirm deployment target with the user if unclear: production (`--branch master` → `https://brainspark-arcade.pages.dev`) or a preview URL (current branch name).
   - Confirm `.assetsignore` excludes `.env`, `.env.*`, `.dev.vars`, `private-banks`, `workers`, `migrations`, and `scripts`.

2. **Check Cloudflare auth.** Run `npx --yes wrangler whoami` (unsandboxed).
   - If unauthenticated, run `npx --yes wrangler login` and wait for browser OAuth completion before continuing.

3. **Apply D1 changes (only when needed).**
   - If `migrations/*.sql` changed since the last deploy or the user asks for migrations:
     `npx --yes wrangler d1 migrations apply brainspark-arcade-db --remote`
   - If `private-banks/` changed or the user asks to re-seed Grade 6+ banks:
     generate SQL to a scratch file with `node scripts/seed-paid-banks.js --out <scratch>/seed-g6.sql` (sandboxed), then execute with `npx --yes wrangler d1 execute brainspark-arcade-db --remote --file <scratch>/seed-g6.sql` (unsandboxed).

4. **Deploy to Cloudflare Pages.** Run (unsandboxed):
   `npx --yes wrangler pages deploy . --project-name brainspark-arcade --branch <target-branch>`
   - Append `--commit-dirty=true` only when the user intends to deploy uncommitted local edits.

5. **Confirm completion.** Report the live production or preview URL printed by Wrangler and note whether any D1 migrations were applied.
