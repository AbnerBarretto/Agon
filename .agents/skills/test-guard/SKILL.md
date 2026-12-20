---
name: test-guard
description: >-
  Verify that every new business rule, calculation, timer, parser, or UI flow has
  unit/integration tests and run Vitest, oxlint, and TypeScript build before
  marking a task done. Activate before finishing features or bug fixes.
---

# Test Guard (`test-guard`)

Ensure every change in Agon is backed by real automated tests and passes all quality gates.

## Workflow

1. Identify all changed files (`git status -s` / `git diff --name-only`).
2. Check if every new or modified business rule has corresponding tests in `*.test.ts` / `*.test.tsx`:
   - **Calculations & data**: load/volume/streak metrics, CSV/Hevy import-export, storage/IndexedDB sync.
   - **Navigation & modals**: History API `pushState` + `popstate` layers, Android back button handling.
   - **Timers & workout state**: rest timer, active workout discard guard, set actions.
   - **UI flows**: React Testing Library assertions for user-visible behavior (not implementation details).
3. Run the verification suite:
   - `npm test` (`vitest run`)
   - `npm run lint` (`oxlint` — 0 errors)
   - `npm run build` (`tsc -b && vite build`)

## Rules

- Never mark a task complete if tests are missing for new business logic or if any check fails.
- Report exact test/file counts observed from tool output.
