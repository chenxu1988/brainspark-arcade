# Workspace Rules — LAUSD Grade 3+ Arcade

- **On-Demand Spec Reads (Token-Efficient):**
  - Skip spec reads for pure Q&A or trivial 1-line tweaks, and never re-read a spec already loaded in the current session.
  - Read `requirements.md` and `design.md` when planning features, touching `shared/` or `index.html`, or changing game lifecycle, scoring, or curriculum structure.
  - Follow `.agents/skills/spec-driven/SKILL.md` (`specs/<slug>/`) only for items marked `*use spec-driven*`, new games, cross-game systems, or refactors; skip for bugfixes and standalone `db/*.js` additions.
- **Audit & Backlog Discipline:** After any audit, review, or improvement suggestion, proactively ask whether to file findings as GitHub Issues (and update `requirements.md` / `design.md` if architecture changes) before starting implementation.
- **Wayfinder Handoff:** Never close a `wayfinder:map` without confirming an open `feature` build Issue exists in GitHub Issues (`status:backlog`, linked to the map).
- **Issue Tracking:** GitHub Issues + Projects (`#n`) is the single source of truth for bugs, audit findings, features, and tasks (no issue cap). Use `#n` as the canonical ID for new work and group multi-part work with sub-issues or task lists. Use `Fixes #n` in the final commit for an issue so GitHub auto-closes it on push/merge to `master` (use `(#n)` only for partial commits). Keep `specs/<slug>/tasks.md` as the local step-by-step checklist for spec-driven features, linked from `#n`. Shipped work goes to `CHANGELOG.md`. Legacy `FEN-n` / `AUDIT-n` / `FARM-n` IDs stay in history only.
- **Branch & Worktree Hygiene:** Keep `specs/<slug>/tasks.md` edits on that feature's branch. After merging into `master`, remove finished subagent worktrees (`git worktree remove` + `git worktree prune`), delete merged `feat/*` and `subagent-*` branches (`git branch -d`), and verify `git status --short` is empty.
- **Core Boundaries:** Zero-build vanilla HTML/CSS/JS (`file://` safe), IIFE-wrapped `games/<slug>/`, persistent state only via `shared/profile.js`, Grade 3/4/5 isolated in `db/*.js` (`window.ArcadeDB`), and clean timer/`stopSpeech()` teardown on pause, restart, and `returnToMenu()`.
- **Asset Quota Discipline:** Before spending image-generation quota, check public CC0/commercial-safe assets (e.g., OpenGameArt, Kenney, Openclipart) first; use CC0 stand-ins to build and test mechanics, and batch final cohesive art into sprite sheets when needed.
- **Verify:** Run `node scripts/check-all.js` after any JS, HTML, or `db/*.js` edit.
