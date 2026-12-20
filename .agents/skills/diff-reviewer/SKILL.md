---
name: diff-reviewer
description: >-
  Review git diff before committing to catch out-of-scope file edits, duplicated
  code, unused imports, and unnecessary complexity. Activate when reviewing
  changes, auditing a branch diff, or before creating a commit/PR.
---

# Diff Reviewer (`diff-reviewer`)

Inspect the current working tree and staged changes in the Agon repository before committing or opening a PR.

## Workflow

1. Run `git status -s` and `git diff --stat` (plus `git diff --cached --stat` if staged).
2. Inspect `git diff` across modified files and check:
   - **Scope creep**: Were any files edited outside what the user asked for?
   - **Duplication**: Is any new helper/logic duplicated across files or already present in `src/services/storage.ts`, `src/utils/`, or `src/components/`?
   - **Dead code & unused imports**: Any unused imports, variables, or leftover debug logs?
   - **Unnecessary complexity**: Can any nested `if/else` or verbose helper be simplified without changing behavior?
   - **Secret safety**: Confirm `.env`, keystores, or API keys are not staged or hardcoded.

## Output Format

Keep the response short, direct, and actionable — answer in two crisp sections:
1. **O que está fora do escopo?** (files/hunks to revert or split into a separate commit)
2. **O que dá para simplificar?** (concrete, minimal improvements — never propose giant unrelated refactors)
