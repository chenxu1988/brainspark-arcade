# Workspace Rules — LAUSD Grade 3+ Arcade

- **On-Demand Spec Reads (Token-Efficient):**
  - Skip spec reads for pure Q&A or trivial 1-line tweaks, and never re-read a spec already loaded in the current session.
  - Read `tasks.md` when picking, scoping, or finishing work (and keep task statuses updated; move shipped work to `CHANGELOG.md` on release).
  - Read `requirements.md` and `design.md` when planning features, touching `shared/` or `index.html`, or changing game lifecycle, scoring, or curriculum structure.
  - Follow `.agents/skills/spec-driven/SKILL.md` (`specs/<slug>/`) only for items marked `*use spec-driven*`, new games, cross-game systems, or refactors; skip for bugfixes and standalone `db/*.js` additions.
- **Audit & Backlog Discipline:** After any audit, review, or improvement suggestion, proactively ask whether to log findings into `TASKS.md` (with an appropriate release version rather than overloading the current milestone), `requirements.md`, and `design.md` before starting implementation.
- **Wayfinder Handoff:** Never close a `wayfinder:map` without confirming an open `Feature` build ticket exists in Linear (create one in `Backlog` linked to the map if missing) and updating `TASKS.md` so unbuilt features stay visible on the **Feature Build Board**.
- **Branch & Worktree Hygiene:** Edit `tasks.md` and `specs/<slug>/tasks.md` only on the coordinator/integration branch (never across parallel subagent worktrees). After merging into `master`, remove finished subagent worktrees (`git worktree remove` + `git worktree prune`), delete merged `feat/*` and `subagent-*` branches (`git branch -d`), and verify `git status --short` is empty.
- **Core Boundaries:** Zero-build vanilla HTML/CSS/JS (`file://` safe), IIFE-wrapped `games/<slug>/`, persistent state only via `shared/profile.js`, Grade 3/4/5 isolated in `db/*.js` (`window.ArcadeDB`), and clean timer/`stopSpeech()` teardown on pause, restart, and `returnToMenu()`.
- **Verify:** Run `node scripts/check-all.js` after any JS, HTML, or `db/*.js` edit.
