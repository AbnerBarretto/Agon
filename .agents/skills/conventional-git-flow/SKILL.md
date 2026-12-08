---
name: conventional-git-flow
description: Mandatory Git branching, secret-safety, verification, and Conventional Commits workflow for the Agon repository. Use whenever creating branches, staging files, making commits, or preparing changes for review and pull requests.
---

# Conventional Git Flow

Follow this mandatory Git workflow for every change in this repository.

## 1. Protect Secrets and Environment Files

Never commit `.env`, `.env.local`, `.env.*.local`, API keys, tokens, or any other secret files.

- Verify `.env` is ignored before staging or committing:
  ```bash
  git check-ignore -v .env
  ```
- Inspect staged changes with `git status` and `git diff --cached` before every commit to confirm no secrets or untracked local artifacts are staged.
- Only commit `.env.example` with non-sensitive placeholder values when introducing new environment variables.

## 2. Branch Off `main`

Never commit directly to `main`. Always start from an up-to-date `main` branch and create a dedicated feature/task branch using Conventional Commits prefixes and a concise kebab-case slug:

| Prefix | Purpose | Example |
| --- | --- | --- |
| `feat/<slug>` | New feature or user-facing capability | `feat/workout-rest-timer` |
| `fix/<slug>` | Bug fix | `fix/muscle-map-overflow` |
| `refactor/<slug>` | Code restructuring without behavior change | `refactor/supabase-client` |
| `chore/<slug>` | Tooling, CI, dependencies, config | `chore/github-actions-ci` |
| `docs/<slug>` | Documentation and agent skills | `docs/conventional-git-flow` |

```bash
git checkout main
git checkout -b <type>/<slug>
```

## 3. Run Mandatory Checks Before Committing

Both the linter (`oxlint`) and the production TypeScript + Vite build (`tsc -b && vite build`) must pass with zero errors before creating any commit:

```bash
npm run lint
npm run build
```

Do not skip or bypass failing checks. Fix any lint, type, or build errors before staging your changes.

## 4. Create Scoped Conventional Commits

Group related changes into clean, atomic commits using the Conventional Commits format:

```text
<type>(<scope>): <concise imperative summary>
```

- **Types**: `feat`, `fix`, `refactor`, `chore`, `docs`, `ci`, `style`, `perf`, `test`.
- **Scope**: Short area of the codebase (e.g., `ui`, `auth`, `workout`, `supabase`, `ci`, `skills`, `deps`).
- **Summary**: Lowercase, imperative mood, no trailing period (e.g., `feat(workout): add supersets tracking`, `fix(auth): handle expired session refresh`, `chore(ci): add lint and build workflow`).
- Keep unrelated changes in separate commits (for example, keep a `chore(ci)` or `docs(skills)` commit separate from a `feat(...)` commit).

## 5. Leave Pushing and PR Creation to the User

Do **not** run `git push` or create a pull request automatically unless the user explicitly asks you to.

Instead, after committing locally, hand off to the user with:
1. The exact push command:
   ```bash
   git push -u origin <branch-name>
   ```
2. A suggested PR title following Conventional Commits format (e.g., `feat(workout): add supersets tracking`).
3. A brief PR description summarizing the changes made and the verification commands run (`npm run lint`, `npm run build`).
