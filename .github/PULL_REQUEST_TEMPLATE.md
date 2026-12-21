<!-- Descreva em 1 parágrafo objetivo o que este PR entrega e qual problema resolve. -->

<!-- Se for um Stacked PR, descomente a linha abaixo:
> **Nota de pilha (Stacked PR):** Este PR parte de `<branch-base>` (<contexto>). Fazer merge na ordem: `<ordem>`.
-->

## Alterações realizadas

- Adicionado/Atualizado `<arquivo>`:
  - ...
- Adicionados/Atualizados testes em `<arquivo.test.ts>`.

<!-- Fecha #ID | Relacionado a #ID -->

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

- `npm run lint` (`oxlint`):
- `npm run build` (`tsc -b && vite build`):
- `npm test` (`vitest run`):
