---
name: agon-architecture
description: >-
  Enforce Agon's Feature-Based Layered Architecture (ADR-001): UI -> Hooks ->
  Pure Domain / Infra Repositories. Activate whenever creating new modules,
  refactoring services, or designing new features in src/.
---

# Agon Architecture Guard (`agon-architecture`)

Follow [docs/ADR-001-architecture.md](../../../docs/ADR-001-architecture.md) on every new feature and refactor.

## Dependency Rules

1. **UI Components / Views** (`src/components/`, `src/tabs/`, `src/pages/`, `src/features/*/ui/`):
   - Render props/state and trigger callbacks or hooks.
   - Keep files focused (< ~350 lines); split subviews and style constants into sibling files (as done in `src/components/settings/`).
   - Never call `localStorage`, `IndexedDB`, or `fetch`/Supabase directly from JSX components.
2. **Hooks / ViewModels** (`use*.ts`):
   - Hold screen state, history layers (`useHistoryLayer`), and orchestrate calls to domain/infra modules.
3. **Pure Domain Engines** (`*Engine.ts`, `dateUtils.ts`, `workoutCsv.ts`):
   - **Zero React, zero DOM, zero `localStorage`/`IndexedDB`/network imports.**
   - Deterministic input -> output functions with unit tests in `*.test.ts`.
4. **Infra / Storage Repositories** (`src/services/storage.ts`, `indexedDb.ts`, `supabaseClient.ts`, `nativeBridge.ts`):
   - Own persistence, offline sync queue, and cloud/native I/O.
   - Do not add new unrelated business logic directly to `AgonStorageService` — extract a pure helper or dedicated repository module and delegate to it from the facade.

## Before Opening a PR

- Check that no pure domain file imports React or browser storage APIs.
- Keep PRs atomic (~150–400 changed lines) per `pr-splitter`.
