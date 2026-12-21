---
name: gh-pr
description: >-
  Create clean, recruiter-ready GitHub Pull Requests using the GitHub CLI (gh)
  from the current branch commits and diff. Always previews title and body (or
  uses --draft) before publishing unless explicitly told to publish directly.
---

# GitHub PR Creator (`gh-pr`)

Create clear, well-structured Pull Requests on GitHub using `gh pr create` following Conventional Commits.

## Workflow

1. Check branch and commit history against `main`:
   - `git branch --show-current` (never open from `main`).
   - `git log main..HEAD --oneline` and `git diff main...HEAD --stat`.
   - **Size check**: if the diff exceeds **~400 lines** or mixes concerns, stop and follow the **`pr-splitter`** skill (`.agents/skills/pr-splitter/SKILL.md`) to split into small, atomic, revertible PRs.
2. Verify checks (`npm run lint`, `npm test`, `npm run build`) and secret safety (`git check-ignore -v .env`).
3. Draft the PR:
   - **Title**: Conventional Commits format (`<type>(<scope>): <concise imperative summary>`).
   - **Body**:
     - `### Resumo das alterações` (bulleted by area, concise, high signal).
     - `### Verificação` (exact commands run and observed results).
4. **Safety Check**: Show the proposed title and description to the user (or create with `--draft` when requested) before publishing, unless the user explicitly asked to publish directly.
5. Push with `git push -u origin <branch>` and run `gh pr create --base main --head <branch> --title "..." --body-file ...`.
