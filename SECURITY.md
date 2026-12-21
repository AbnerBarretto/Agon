# Security Policy

## Supported Versions

Security updates are applied to the latest release on the `main` branch.

| Version | Supported |
| --- | --- |
| `main` (latest) | :white_check_mark: |
| Older releases | :x: |

## Security Architecture & Controls

Agon implements defense-in-depth protections for user training data:

- **Database Isolation (RLS):** All Supabase tables (`profiles`, `routines`, `workout_sessions`, `bodyweight_logs`, `custom_exercises`) enforce strict PostgreSQL Row Level Security scoped to `auth.uid()`. Account deletion executes via a `SECURITY DEFINER` RPC restricted to authenticated users.
- **Credential Protection:** Cloud authentication is handled by Supabase Auth (`bcrypt`). Offline local fallback credentials are never stored in plaintext — they are salted and hashed with Web Crypto API (`SHA-256`).
- **Transport & Browser Hardening:** Production deployments enforce HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Import / Export Safety:** Spreadsheet exports neutralize CSV Formula Injection payloads (`=`, `+`, `-`, `@`), and JSON/CSV imports enforce a 5 MB payload ceiling with structural validation.
- **Automated CI Scanning:** Every pull request is scanned with Gitleaks, a sensitive-file guard, production bundle leak checks, and `npm audit` via `.github/workflows/security.yml`.

## Reporting a Vulnerability

If you discover a security vulnerability in Agon, **please do not open a public GitHub issue**.

Instead, report it privately via **GitHub Security Advisories** (`Security` tab → `Report a vulnerability`) with:
1. A clear description of the issue and potential impact.
2. Steps to reproduce or a proof of concept.
3. Any suggested remediation (optional).

We aim to acknowledge reports within **72 hours** and address confirmed vulnerabilities promptly.
