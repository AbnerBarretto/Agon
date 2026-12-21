---
name: gh-pr
description: >-
  Create clean, recruiter-ready GitHub Pull Requests using the GitHub CLI (gh)
  from the current branch commits and diff, strictly enforcing the repository's
  mandatory Portuguese PR template (summary, stacked PR note, changes, change
  type checklist, how to test, and validation status). Always previews title
  and body (or uses --draft) before publishing unless explicitly told to publish
  directly.
---

# GitHub PR Creator (`gh-pr`)

Create clear, well-structured Pull Requests on GitHub using `gh pr create` following Conventional Commits and the mandatory Agon PR template (`.github/PULL_REQUEST_TEMPLATE.md`).

## Workflow

1. **Check branch, diff, and size against `main`:**
   - `git branch --show-current` (never open from `main`).
   - `git log main..HEAD --oneline` and `git diff main...HEAD --stat`.
   - **Size check**: if the diff exceeds **~400 lines** or mixes concerns, stop and follow the **`pr-splitter`** skill (`.agents/skills/pr-splitter/SKILL.md`) to split into small, atomic, revertible PRs.
2. **Verify checks and secret safety:**
   - Run `npm run lint`, `npm run build`, and `npm test` (recording exact observed results: warnings/errors, build time, test file count, and total passing tests).
   - Confirm `.env` and sensitive files are not staged (`git check-ignore -v .env`).
3. **Draft the PR (MANDATORY FORMAT):**
   - **Title**: Conventional Commits format (`<type>(<scope>): <concise imperative summary>`).
   - **Body**: MUST follow the exact structure below in Portuguese, using `--body-file` (never inline PowerShell strings with backticks):

```markdown
<Parágrafo objetivo resumindo o que este PR entrega e qual problema resolve (incluir link da issue quando aplicável).>

> **Nota de pilha (Stacked PR):** *(incluir apenas se este PR depender de outro PR/branch)* Este PR parte de `<branch-base>` (<contexto>). Fazer merge na ordem: `<PR 1> -> <PR 2> -> <PR 3>`.

## Alterações realizadas

- Atualizado/Adicionado `<arquivo>`:
  - <comportamento ou mudança específica>
- Adicionados/Atualizados testes em `<arquivo.test.ts>`.

*(Opcional, quando houver issue)* Fecha #<id> | Relacionado a #<id>

## Tipo de mudança

- [ ] `new-milestone` — mudança incompatível ou nova versão principal (X.0.0)
- [ ] `new-feature` — nova funcionalidade ou melhoria sem quebra de compatibilidade (0.X.0)
- [ ] `bug-fix` — correção de comportamento incorreto (0.0.X)
- [ ] `others` — refatoração, ajuste de configuração, documentação, etc. (0.0.X)

## Como testar

Na raiz do projeto, execute:

```bash
npm run lint
npm run build
npm test
```

## Status de validação

- `npm run lint` (`oxlint`): <resultado real observado>.
- `npm run build` (`tsc -b && vite build`): <resultado real observado, ex.: aprovado (✓ built in 842ms)>.
- `npm test` (`vitest run`): <X arquivos de teste aprovados, Y/Y testes aprovados>.
```

4. **Strict Rules:**
   - Always check (`[x]`) **at least one** checkbox under `## Tipo de mudança` matching the PR's SemVer impact (`release.yml`).
   - Never fabricate validation results: always report the **exact** numbers observed in the current run (or explicitly state `não aplicável — alteração apenas de documentação/configuração` if code was not touched).
   - Omit the `Nota de pilha (Stacked PR)` blockquote when the PR targets `main` directly with no prerequisite PRs.
5. **Safety Check:** Show the proposed title and description to the user (or create with `--draft` when requested) before publishing, unless the user explicitly asked to publish directly.
6. **Publish:** Push with `git push -u origin <branch>` and run:
   `gh pr create --base <base-branch> --head <branch> --title "..." --body-file <path-to-body.md>`.
