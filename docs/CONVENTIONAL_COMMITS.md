# Guia de Conventional Commits - Agon

Este documento estabelece o padrão de mensagens de commit para o repositório **Agon**, seguindo a convenção global [Conventional Commits v1.0.0](https://www.conventionalcommits.org/).

---

## 1. Estrutura Padrão

Cada mensagem de commit deve seguir o formato:

```text
<tipo>(<escopo opcional>): <descrição no imperativo e em minúsculas>

[corpo opcional explicando o porquê da mudança]

[rodapé opcional para referências de issues ou BREAKING CHANGE]
```

Exemplo:
```text
feat(pwa): add service worker and install prompt for mobile
fix(timer): prevent rest timer from resetting on screen blur
docs(architecture): document supabase database schemas
```

---

## 2. Tipos de Commits Permitidos

| Tipo | Finalidade |
| :--- | :--- |
| **`feat`** | Adiciona uma nova funcionalidade ao sistema (ex: nova tela, novo widget). |
| **`fix`** | Corrige um bug ou comportamento incorreto. |
| **`style`** | Alterações visuais, estilização, CSS ou formatação que não alteram a lógica. |
| **`refactor`**| Refatoração de código sem adicionar funcionalidade nem corrigir bugs. |
| **`perf`** | Otimização de desempenho ou tempo de carregamento. |
| **`docs`** | Documentação técnica, README, arquivos Markdown e instruções. |
| **`chore`** | Tarefas de manutenção, atualização de dependências, configs de build. |
| **`build`** | Alterações no sistema de build (Vite, TypeScript, scripts npm). |
| **`ci`** | Alterações em pipelines de CI/CD ou automações. |
| **`test`** | Adição ou correção de testes automatizados. |

---

## 3. Escopos Sugeridos para o Agon

- `pwa`: Recursos de Progressive Web App, manifest, service worker.
- `responsive`: Layout desktop, adaptações móveis e viewports.
- `workout`: Sessão ativa, cronômetro de descanso, cálculo de volume.
- `routines`: Editor de rotinas, dias de treino e templates.
- `anatomy`: Mapa 2D de músculos, silhueta SVG e distribuição de cargas.
- `progress`: Gráficos, métricas semanais, histórico e pesagem.
- `auth`: Autenticação Supabase, perfil local e controle de acesso.
- `db`: Schemas SQL, tabelas Supabase e migrations.
- `storage`: Cache local, migração de dados e persistência.

---

## 4. Boas Práticas

1. **Mensagem Clara e Concisa**: Máximo de 72 caracteres no título.
2. **Imperativo Presente**: Use `add`, `fix`, `implement`, `update` (ou em português `adiciona`, `corrige`, `implementa`).
3. **Sem Ponto Final**: O título não termina com ponto.
4. **Commits Atômicos**: Cada commit deve conter apenas alterações relacionadas a um único objetivo ou escopo.
5. **Breaking Changes**: Use `!` após o tipo/escopo ou `BREAKING CHANGE:` no rodapé para mudanças com quebra de compatibilidade.
