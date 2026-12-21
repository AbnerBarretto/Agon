# Agon — System Design & Architecture

This document describes the core engineering decisions, module boundaries, offline-first sync architecture, navigation model, and complexity trade-offs in **Agon** (React + TypeScript + Vite + Capacitor Android + Supabase).

> **Architecture Decision Record:** See [ADR-001: Feature-Based Layered Architecture](./ADR-001-architecture.md) for the formal architecture choice, dependency rules, and incremental migration plan.

## 1. High-Level Architecture

```mermaid
flowchart TB
  subgraph UI["Presentation Layer (React 19)"]
    App["App.tsx (Shell & Routing)"]
    Tabs["WorkoutTab / RoutinesTab / MuscleMapTab / ProgressTab"]
    Settings["SettingsPage (Orchestrator)"]
    SubViews["settings/SettingsSubViews.tsx"]
  end

  subgraph Domain["Pure Domain Engines (Zero I/O)"]
    DateUtils["services/dateUtils.ts"]
    Streak["services/streakEngine.ts"]
    Analytics["services/analyticsEngine.ts"]
    CSV["utils/workoutCsv.ts"]
    I18n["i18n/ (pt-BR, en-US, es-ES)"]
  end

  subgraph State["Application Services, Hooks & Infra Repositories"]
    Hooks["hooks/useProgressViewModel.ts (MVVM)"]
    ImportSvc["services/importExportService.ts"]
    Storage["services/storage.ts (Thin Facade + Boot Hydration)"]
    Repos["infra/ (syncQueue, routines, sessions, preferences, auth)"]
    History["utils/historyStack.ts (LIFO Layer Stack)"]
  end

  subgraph Infra["Storage & Cloud"]
    LS["localStorage (fast synchronous reads)"]
    IDB["IndexedDB (durable offline store)"]
    Cloud["Supabase (PostgreSQL + RLS)"]
    SW["Service Worker (PWA shell + Share Target)"]
  end

  App --> Tabs
  App --> History
  Tabs --> Storage
  Settings --> SubViews
  Settings --> I18n
  Storage --> DateUtils
  Storage --> Streak
  Storage --> Analytics
  Storage --> CSV
  Storage --> LS
  Storage --> IDB
  Storage --> Cloud
  SW --> App
```

## 2. Offline-First Persistence & Sync Queue

Gyms frequently have poor or zero cellular signal. Agon treats the **device as the primary write target** and syncs asynchronously to the cloud.

```mermaid
sequenceDiagram
  actor User
  participant UI as ActiveWorkoutView
  participant Facade as AgonStorageService
  participant Local as localStorage + IndexedDB
  participant Queue as Pending Sync Queue
  participant API as Supabase (RLS)

  User->>UI: Finish workout
  UI->>Facade: saveWorkoutSession(session)
  Facade->>Local: Persist immediately (0ms perceived latency)
  Facade->>API: pushWorkoutSession(session)
  alt Online & 200 OK
    API-->>Facade: Synced
  else Offline / Network failure
    API-->>Facade: Error
    Facade->>Queue: enqueuePendingSync(op) (deduped by key)
  end
  Note over UI,Queue: Browser 'online' event triggers flushPendingSyncQueue()
  Queue->>API: Replay queued operations idempotently
```

### Trade-offs
- **Why dual `localStorage` + `IndexedDB`?** `localStorage` allows synchronous initial renders without loading spinners, while `IndexedDB` avoids the ~5 MB quota limit for long workout histories and survives browser eviction better.
- **Conflict resolution (current limitation):** last-write-wins per record key. A production multi-device version would add `updated_at` vector clocks or server-side timestamp merging.

## 3. Navigation & Hardware Back Stack (`History API`)

Instead of relying on ad-hoc modal booleans that break Android's Back button or PWA swipe-back, Agon uses a centralized LIFO overlay stack (`useHistoryLayer`) layered on `window.history.pushState` / `popstate`:

- Route/tab changes push URLs (`/`, `/app`, `/app/rotinas`, `/app/corpo`, `/app/evolucao`).
- Nested dialogs, subpages (`Settings -> Account Hub -> Security & Privacy`), and dropdowns register a `useHistoryLayer(isOpen, onClose, label)`.
- Pressing **Back** pops **only the topmost layer**, preserving unsaved state underneath and keeping browser history consistent.

## 4. CSV Import Pipeline (Hevy & Agon)

1. **Parse & Preserve Metadata (`utils/workoutCsv.ts`):** supports `,` / `;` delimiters, quoted cells, UTF-8 BOM, English & Spanish month names, `lbs -> kg` conversion, `set_type` (`warmup`, `normal`, `failure`, `dropset`), `rpe`, `exercise_notes`, `superset_id`, `distance_km`, and `duration_seconds`.
2. **Cross-Language Exercise Resolution:** matches names across PT-BR, EN-US, and ES-ES aliases; unknown exercises receive inferred muscle groups via `inferMuscleGroups()` so the 2D anatomical map stays accurate.
3. **Routine Reconstruction (`buildRoutineFromSessions`):** selects the most recent session per unique workout title to generate/update `RoutineDay[]` with target sets, reps, and weights.
4. **Idempotent Persistence:**
   - Sessions deduplicate via a `Set` signature (`dayName__date__totalVolumeKg`) in **O(n)** time.
   - Custom exercises deduplicate by ID and lowercase name.
   - Streaks recalculate chronologically via `computeStreakFromSessions` in **O(n log n)** time.
5. **On-Demand Translation:** saved histories remain untouched when switching app languages unless the user explicitly clicks **Translate exercises** in Settings, allowing bilingual learning or native naming by choice.

## 5. Complexity Summary

| Operation | Module | Time | Space |
|---|---|---|---|
| Deduplicate imported CSV sessions | `storage.ts` (`Set` signature) | O(n + m) | O(n) |
| Recalculate ISO-week streak | `streakEngine.ts` | O(n log n) | O(n) |
| Volume trend aggregation (7d / 4w / 4m) | `analyticsEngine.ts` | O(n) | O(1) buckets |
| 2D muscle heatmap fatigue score | `analyticsEngine.ts` | O(s · e · t) | O(1) (16 groups) |
| i18n key lookup | `i18n/index.tsx` | O(d) (depth ≤ 4) | O(1) |

## 6. Modularization Roadmap & Hardening

- **Completed in this refactor:** extracted `dateUtils.ts`, `streakEngine.ts`, and `analyticsEngine.ts` as pure functions; split `SettingsPage.tsx` into `settings/settingsStyles.ts` and `settings/SettingsSubViews.tsx`.
- **Next engineering milestones:**
  1. Migrate local offline auth credentials to proper server-backed Supabase Auth or Web Crypto hashing (`PBKDF2`).
  2. Add Vite route/tab code-splitting (`React.lazy`) to trim the initial JS bundle.
  3. Add Playwright E2E smoke tests covering workout logging, offline reload, and Hevy CSV import.
  4. Finish Android `.aab` signing and Google Play Console closed-testing track.
