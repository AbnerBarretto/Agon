# ADR-001: Feature-Based Layered Architecture with Pure Domain Engines

- **Status:** Accepted
- **Date:** 2026-12-20
- **Scope:** Frontend Web / PWA / Capacitor Android (`src/`)

## 1. Context

Agon started as a rapid prototype organized by technical file type (`components/`, `tabs/`, `services/`, `utils/`). As offline-first persistence (`localStorage` + `IndexedDB` + `Supabase` sync queue), Hevy CSV import, i18n, and History API overlays grew, business logic concentrated inside a single ~1,300-line service (`src/services/storage.ts`) and large view files (`SettingsPage.tsx`).

We needed a clear, maintainable architecture that:
- Keeps files small, easy to review, and safely revertible via atomic PRs.
- Isolates business rules (streak calculation, tonnage analytics, CSV parsing, muscle inference) for fast, deterministic unit tests.
- Decouples persistence (`localStorage`, `IndexedDB`, `Supabase`) from UI components without introducing unnecessary ceremony for a small team.

## 2. Decision

Adopt a **Feature-Based Layered Architecture** combined with **MVVM-style custom hooks** in the UI layer and **pure domain engines**.

### Dependency Rule (Strict One-Way Flow)

```mermaid
flowchart LR
  UI["UI (Components / Views)"] --> Hooks["Hooks (ViewModels)"]
  Hooks --> Domain["Domain (Pure TS: zero React/DOM/I/O)"]
  Hooks --> Infra["Infra (Repositories: localStorage, IndexedDB, Supabase, Capacitor)"]
  Infra --> Domain
```

1. **UI (`components/`, `tabs/`, `features/*/ui/`)**: renders state and emits user intents. Must not embed storage serialization or complex business calculations.
2. **Hooks / ViewModels (`features/*/hooks/`)**: coordinate screen state, subscriptions, and repository calls.
3. **Domain (`services/*Engine.ts`, `utils/workoutCsv.ts`, `features/*/domain/`)**: 100% pure TypeScript functions. **Never imports React, DOM globals, `localStorage`, `IndexedDB`, or Supabase.**
4. **Infra / Repositories (`infra/` / `services/storage.ts` facade)**: handles persistence, offline sync queues, cloud APIs, and native bridges.

### Target Directory Layout (Adopted Incrementally)

```text
src/
├── app/                  # App shell, routing, providers, History API stack
├── features/             # Domain-vertical feature slices
│   ├── workout/          # ActiveWorkoutView, WorkoutTab, hooks/
│   ├── routines/         # RoutinesTab, RoutineEditorPage, hooks/
│   ├── body/             # MuscleMapTab, analyticsEngine
│   ├── progress/         # ProgressTab, streakEngine
│   ├── settings/         # SettingsPage, SettingsSubViews, styles
│   └── import-export/    # workoutCsv, sharedImport
├── shared/               # Cross-feature UI primitives, i18n, types, dateUtils
└── infra/                # Storage repositories, IndexedDB, Supabase, nativeBridge
```

## 3. Alternatives Considered

- **Classic MVC:** Poor fit for reactive React + multi-tier offline storage; tends to collapse business rules and persistence into bloated controller/service god classes.
- **Full Clean / Hexagonal Architecture:** Strong separation of concerns, but full ceremonial layering (`entities`, `usecases`, `ports`, `adapters`, `presenters`) creates high boilerplate overhead for a solo/small-team React codebase. We adopt its highest-value principle (**pure domain + repository boundaries**) without the ceremony.

## 4. Incremental Migration Plan (Strangler Pattern)

No big-bang rewrites. Each step shipped as an independent, ~150–350 line PR passing `oxlint`, `vitest`, and `tsc -b && vite build`:

1. **Done (PR #27):** Extract pure domain engines (`dateUtils.ts`, `streakEngine.ts`, `analyticsEngine.ts`), split `SettingsPage` subviews, and publish `docs/SYSTEM_DESIGN.md`.
2. **Done (PRs #30–#34):** Decompose `storage.ts` (~1,398 → ~470 lines) into dedicated infrastructure repositories (`src/infra/syncQueueRepo.ts`, `routinesRepo.ts`, `sessionsRepo.ts`, `preferencesRepo.ts`, `authRepo.ts`) and `src/services/importExportService.ts` behind the `AgonStorageService` facade.
3. **Done (PR #35):** Introduce MVVM ViewModel hook layer (`src/hooks/useProgressViewModel.ts`), decoupling `ProgressTab.tsx` from direct `AgonStorageService` calls.
4. **Next optional polish:** Extract ViewModel hooks for `ActiveWorkoutView` / `RoutinesTab` and add Vite route-level `React.lazy` code-splitting.

## 5. Consequences

- **Positive:** Pure domain modules test in milliseconds; swapping Supabase or IndexedDB impacts only `infra/`; PR diffs stay small and easy to audit.
- **Trade-off:** During incremental migration, both legacy folders (`tabs/`, `services/`) and newer slices coexist while `AgonStorageService` acts as a compatibility facade.
