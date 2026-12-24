---
name: spec-driven
description: >-
  Plan medium or large features using Kiro-style three-file specs
  (requirements.md, design.md, tasks.md) under specs/<feature-slug>/ with
  two-gate approval before implementation. Use for new games, cross-game
  systems, or architectural refactors; skip for small bugfixes or standalone
  content-bank additions.
---

# Spec-Driven Development

Structure medium and large features into three focused documents under `specs/<feature-slug>/` before writing code, so scope, architecture, and execution steps are agreed up front.

## When to Use

- **Use** for new games (e.g., Reading Comprehension, Logic & Number Patterns), cross-game systems (e.g., Mastery Ranks, Star Shop expansions), or multi-file architectural refactors.
- **Skip** for small bugfixes, copy tweaks, or standalone `db/*.js` content additions. Go straight to implementation for those.

## Relationship to Trackers

- **GitHub Issues (`#n`)** owns the backlog; root **`requirements.md` / `design.md`** own platform-level scope and architecture.
- Create per-feature specs under `specs/<feature-slug>/` for new games, cross-game systems, or refactors, and link the spec folder from its GitHub Issue.
- Completed specs remain in git as frozen historical snapshots (`Status: Done`). Do not spend effort maintaining them as living documentation after shipping.

## Directory Layout

```text
specs/<feature-slug>/
├── requirements.md   # WHAT & WHY: numbered REQ-N acceptance criteria + Non-Goals
├── design.md         # HOW: file map, architecture, state cleanup, parity checklist
└── tasks.md          # STEPS: ordered atomic implementation checklist
```

Templates live in `templates/` beside this `SKILL.md`.

## Two-Gate Workflow

### Gate 1: Requirements (`requirements.md`)
1. Pick a short kebab-case `<feature-slug>` and create `specs/<feature-slug>/requirements.md` from `templates/requirements.md`.
2. If requirements have open design questions, use `/grill-me` first to resolve them.
3. Write concise, testable numbered requirements (`REQ-1`, `REQ-2`, ...) and an explicit **Non-Goals** section. Avoid verbose boilerplate.
4. **Stop and ask the user to approve `requirements.md`** before drafting `design.md` or `tasks.md`.

### Gate 2: Design & Tasks (`design.md` + `tasks.md`)
1. Once `requirements.md` is approved, draft `specs/<feature-slug>/design.md` and `specs/<feature-slug>/tasks.md` together from their templates.
2. In `design.md`, map every file to create/modify, shared module hooks (`shared/audio.js`, `shared/profile.js`, `shared/ui.css`), state transitions and cleanup (`returnToMenu()`, timers, `stopSpeech()`), and fill out the optional **Arcade Parity Checklist** when applicable.
3. In `tasks.md`, break the work into small, ordered, checkable `[ ]` tasks that reference `REQ-N` IDs and end with verification (`node --check`, `scripts/validate-db.js`).
4. **Stop and ask the user for combined sign-off on `design.md` + `tasks.md`** before writing application code.

## Execution & Review Integration

- **With `dev-loop`**: Pass `specs/<feature-slug>/requirements.md` and `specs/<feature-slug>/design.md` as `<task-spec>`. Instruct the Implementer to execute `specs/<feature-slug>/tasks.md` in order and check off `[x]` each completed item.
- **With `code-reviewer`**: Provide `requirements.md` and `design.md` as `<task-spec>` so the reviewer audits every `REQ-N` and parity item directly against the diff.
- **On Ship**: Update the spec header to `Status: Done`, ensure all `specs/<feature-slug>/tasks.md` checkboxes are checked, log the release in `CHANGELOG.md`, and close the GitHub Issue.
