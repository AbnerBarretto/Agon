<div align="center">
  <img src="public/app-icon.png" alt="Agon Logo" width="84" height="84" />
  <h1>Agon</h1>
  <p>
    <strong>Offline-first strength training tracker built as a PWA &amp; native Android app (Capacitor).</strong>
  </p>

  <p>
    <a href="https://agon-kohl-theta.vercel.app"><strong>Live Demo</strong></a> ·
    <a href="docs/SYSTEM_DESIGN.md"><strong>System Design</strong></a> ·
    <a href="docs/ADR-001-architecture.md"><strong>Architecture (ADR-001)</strong></a> ·
    <a href="https://github.com/AbnerBarretto/Agon/releases"><strong>Releases</strong></a>
  </p>

  <p>
    <a href="https://github.com/AbnerBarretto/Agon/actions/workflows/ci.yml">
      <img src="https://github.com/AbnerBarretto/Agon/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI" />
    </a>
    <a href="https://github.com/AbnerBarretto/Agon/actions/workflows/security.yml">
      <img src="https://github.com/AbnerBarretto/Agon/actions/workflows/security.yml/badge.svg?branch=main" alt="Security & Secret Scanning" />
    </a>
    <a href="https://github.com/AbnerBarretto/Agon/actions/workflows/release.yml">
      <img src="https://github.com/AbnerBarretto/Agon/actions/workflows/release.yml/badge.svg?branch=main" alt="Release" />
    </a>
    <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/Tests-103%20passing-22c55e?logo=vitest&logoColor=white" alt="Vitest" />
    <img src="https://img.shields.io/badge/Coverage-90%25%2B-10b981?logo=vitest&logoColor=white" alt="Coverage" />
  </p>
</div>

---

## Overview

**Agon** is a workout logging and progressive-overload tracking application engineered for real gym conditions: fast one-handed input, zero dependency on reliable 4G/Wi-Fi, and seamless migration from existing trackers like **Hevy**.

Rather than a CRUD prototype, Agon is structured around explicit architectural boundaries, pure domain engines, automated CI/CD, and multi-tier offline persistence.

<p align="center">
  <img src="docs/screenshots/today-workout.png" alt="Today & Workout Split" width="245" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/muscle-map.png" alt="Interactive 2D Muscle Map" width="245" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/progress.png" alt="Volume Analytics & Workout History" width="245" />
</p>

---

## Key Engineering Highlights

- **Offline-First Multi-Tier Persistence:** Combines `localStorage`, `IndexedDB`, and an asynchronous `Supabase` sync queue (`src/infra/syncQueueRepo.ts`) so workouts are logged instantaneously offline and synced reliably when connectivity returns.
- **Feature-Based Layered Architecture ([ADR-001](docs/ADR-001-architecture.md)):** Enforces strict one-way dependencies (`UI → Hooks/ViewModels → Pure Domain Engines / Infra Repositories`), isolating business logic (streaks, tonnage analytics, CSV parsing) from React and storage I/O.
- **Rich Hevy CSV Import & Export:** Parses exported Hevy spreadsheets to reconstruct workout routines, set metadata (weight, reps, RPE, warm-up/failure tags), muscle group inference, and chronological streak recalculation — supporting direct file sharing via PWA Web Share Target and Android Intents.
- **Native-Grade Navigation Stack:** Implements a deterministic History API overlay stack (`src/utils/historyStack.ts`) using `pushState`/`popstate` so hardware back buttons and gestures dismiss modals, editors, and subviews cleanly without exiting the app.
- **Multilingual (`i18n`) with On-Demand Translation:** Full key-parity localization in **English (`en-US`)**, **Portuguese (`pt-BR`)**, and **Spanish (`es-ES`)**, plus optional exercise-name translation for imported routines.
- **Cross-Platform Delivery:** Single TypeScript codebase shipping to Web/PWA (Vercel), containerized self-hosting (Docker Compose), and Android (Capacitor 8 with haptics, local notifications, and native theme control).

---

## Architecture

Agon follows a **Feature-Based Layered Architecture** with MVVM-style ViewModel hooks and pure domain engines. Full trade-offs and data-flow diagrams are documented in [docs/ADR-001-architecture.md](docs/ADR-001-architecture.md) and [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md).

```mermaid
flowchart LR
  UI["UI Layer\n(Components, Tabs, Pages)"] --> Hooks["ViewModel Hooks\n(State & Screen Orchestration)"]
  Hooks --> Domain["Pure Domain Engines\n(streakEngine, analyticsEngine,\ndateUtils, workoutCsv)"]
  Hooks --> Infra["Infra Repositories\n(localStorage, IndexedDB,\nSupabase, Sync Queue, Capacitor)"]
  Infra --> Domain
```

### Repository Layout

```text
Agon/
├── .github/workflows/     # CI, security scanning, Android build, automated SemVer releases
├── android/               # Capacitor Android native project
├── backend/               # Optional NestJS + PostgreSQL API for self-hosted stack
├── docs/                  # ADR-001, System Design, DB report, deploy & commit guides
├── public/                # PWA manifest, Service Worker, icons, static assets
├── src/
│   ├── components/        # Workout logger, routine editor, settings, modals, shared UI
│   ├── data/              # Exercise catalog and muscle metadata
│   ├── hooks/             # MVVM ViewModel hooks (e.g. useProgressViewModel)
│   ├── i18n/              # Translations (en-US, pt-BR, es-ES) & exercise translator
│   ├── infra/             # Dedicated repositories (routines, sessions, prefs, auth, syncQueue)
│   ├── pages/             # Landing page and top-level routes
│   ├── services/          # Pure domain engines & AgonStorageService compatibility facade
│   ├── tabs/              # Primary navigation tabs (Workout, Routines, Muscle Map, Progress)
│   ├── types/             # Shared TypeScript domain contracts
│   └── utils/             # Hevy CSV parser/exporter, History API stack, helpers
└── supabase/              # Database schema & cloud configuration
```

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, TypeScript 6, Vite 8 |
| **Mobile / Native** | Capacitor 8 (Android), PWA (Service Worker + Web Share Target) |
| **Persistence & Cloud** | IndexedDB, `localStorage`, Supabase (`@supabase/supabase-js`) |
| **Testing & Quality** | Vitest 5, Testing Library, `fake-indexeddb`, Oxlint |
| **CI/CD & Security** | GitHub Actions (CI, Secret/Dependency Audit, Android APK, SemVer Releases) |
| **Infrastructure** | Vercel (Web/PWA), Docker Compose + Nginx + PostgreSQL (Self-hosted) |

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm 10+

### Local Development

```bash
# 1. Clone the repository
git clone https://github.com/AbnerBarretto/Agon.git
cd Agon

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for local offline-only mode)
cp .env.example .env

# 4. Start the development server
npm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build production bundle |
| `npm test` | Run all Vitest unit & integration test suites (`27` files, `103` tests) |
| `npm run test:coverage` | Run tests with V8 coverage report |
| `npm run lint` | Run Oxlint static analysis |
| `npm run android:sync` | Build web assets and sync with Capacitor Android project |

For full-stack containerized deployment (PostgreSQL + NestJS + Nginx), see [docs/DEPLOY_GRATUITO.md](docs/DEPLOY_GRATUITO.md).

---

## Engineering Practices & CI/CD

- **Automated Verification (`ci.yml`):** Every pull request runs `oxlint`, `vitest run`, and `tsc -b && vite build`.
- **Security Scanning (`security.yml`):** Automated secret detection, sensitive file guard, and dependency vulnerability audit on every PR.
- **Automated Releases (`release.yml`):** Semantic Versioning releases generated automatically from Conventional Commits merged into `main`.
- **Atomic PR Workflow:** Small, focused pull requests following [Conventional Commits](docs/CONVENTIONAL_COMMITS.md).

---

## Documentation

- [ADR-001: Feature-Based Layered Architecture](docs/ADR-001-architecture.md)
- [System Design Overview](docs/SYSTEM_DESIGN.md)
- [Database Architecture Report](docs/database_architecture_report.md)
- [Conventional Commits Guide](docs/CONVENTIONAL_COMMITS.md)
- [Self-Hosted Docker & Free Deploy Guide](docs/DEPLOY_GRATUITO.md)
