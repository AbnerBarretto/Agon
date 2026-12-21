---
name: pr-splitter
description: >-
  Split large changes into small, atomic, independently revertible GitHub Pull
  Requests (~150-400 changed lines each) so diffs stay easy to review and safe
  to roll back. Activate before committing or opening any PR, or whenever a
  diff exceeds ~400 lines.
---

# Atomic PR Splitter (`pr-splitter`)

Keep every Pull Request **small, single-purpose, and safely revertible** (`git revert <merge-commit>` without breaking unrelated features).

## Size Budget

| Metric | Target | Hard Ceiling |
|---|---|---|
| Changed lines (`insertions + deletions`) | **150–300** | **~400** |
| Files touched | **1–6** | **8** |
| Concerns per PR | **1** (e.g. only refactor, only feature, or only docs) | **1** |

*Exceptions*: auto-generated lockfiles (`package-lock.json`), pure file moves/renames, or static locale dictionaries — even then, isolate them in their **own** PR so logic diffs remain tiny.

## When to Split

Run `git diff main...HEAD --stat` (or `git diff --stat` before committing). If the total exceeds **~400 lines** or mixes concerns (e.g., refactor + new feature + docs + UI), split it into **atomic stacked PRs**:

1. **PR 1 — Foundation / Types / Pure Helpers**
   - Extract or add types, constants, and zero-I/O pure functions (e.g. `dateUtils.ts`, `streakEngine.ts`).
2. **PR 2 — Core Service / Logic + Unit Tests**
   - Wire the pure helpers into the service facade and include unit tests.
3. **PR 3 — UI Components / Wiring**
   - Update React components, styles, and UI integration tests.
4. **PR 4 — Translations / Docs / CI** (only when applicable)
   - Locale files, `docs/SYSTEM_DESIGN.md`, or GitHub Actions workflows.

## Safety Rules

- Every single PR in the stack **must independently pass**:
  - `npx.cmd oxlint` on changed files (0 errors)
  - `npm.cmd test` (`vitest run`)
  - `npm.cmd run build` (`tsc -b && vite build`)
- Never mix unrelated fixes in the same PR.
- Include a short **"Rollback"** note in each PR body explaining what reverting that PR safely undoes.
- Present the split plan (table with branch name, files, estimated line count, and dependency order) to the user before creating multiple PRs.
- Use `gh pr create --base <previous-branch-or-main>` for stacked PRs, and link the stack (`Part 1/3`, `Part 2/3`, `Part 3/3`) in the title or summary.

## Example Split Plan Format

| Order | Branch | Base | Scope | Est. Lines |
|---|---|---|---|---|
| 1/3 | `refactor/extract-streak-engine` | `main` | Pure `dateUtils.ts` + `streakEngine.ts` + tests | ~240 |
| 2/3 | `refactor/split-settings-views` | `main` | `settingsStyles.ts` + `SettingsSubViews.tsx` + `SettingsPage.tsx` | ~310 |
| 3/3 | `docs/system-design` | `main` | `docs/SYSTEM_DESIGN.md` with Mermaid diagrams | ~120 |
