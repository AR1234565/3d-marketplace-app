# Environment variables

Operational checklists: [`docs/RUNBOOKS.md`](./RUNBOOKS.md), [`docs/RELEASE_CHECKLIST.md`](./RELEASE_CHECKLIST.md).

Central validation lives in `lib/env/` (`getPublicEnv`, `getServerEnv`, `ensureServerEnvLoaded`). Prefer these over raw `process.env` for Supabase URL/keys.

## Classification

| Category | Variables | Behavior |
|----------|-----------|----------|
| **Required at runtime (public)** | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Parsed by `getPublicEnv()`. Missing/empty → throw on first access. |
| **Required at runtime (server secrets)** | `SUPABASE_SERVICE_ROLE_KEY` | Parsed by `getServerEnv()` (includes public vars). Used by `lib/supabaseAdmin.ts` and any code that needs the service role. |
| **Optional (Stripe)** | `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` | Read ad hoc in `lib/stripe.ts` / checkout; empty strings allowed where the code already handles absence. |
| **Optional (storage override)** | `SUPABASE_STORAGE_BUCKET` | Defaults in code (e.g. `"models"`) if unset. |
| **Development / CI placeholders** | Same as required vars | CI and local builds use non-empty placeholders so `next build` can load server modules. Replace with real values in deployed environments. |
| **Production-dangerous (server-only)** | `ALLOW_DEV_TEST_ROUTES`, `ALLOW_ADMIN_MAINTENANCE` | See below. Never rely on client-side secrecy; these are checked only on the server (`lib/env/flags.ts`, middleware, route guards). |

## Production-dangerous flags

- **`ALLOW_DEV_TEST_ROUTES=true`** — When `NODE_ENV=production`, exposes `/test-*` and `/api/test-*`. Omit or leave unset in production unless you intentionally run QA on that host.
- **`ALLOW_ADMIN_MAINTENANCE=true`** — When `NODE_ENV=production`, allows **maintenance/bootstrap** `/api/admin/*` routes that call `guardAdminMaintenanceOrNull()` (schema fixes, bootstrap SUPER, backfills, etc.). Operational admin routes that only use role checks (analytics, moderation queue, user listing) are **not** gated by this flag.

## Startup validation

- **`instrumentation.ts`** (Node runtime only) calls `ensureServerEnvLoaded()` so misconfigured servers fail fast when the process starts.
- Build steps should set placeholder env vars (see `.github/workflows/ci.yml`) so compilation succeeds.

## Internal / admin surfaces (high-level review)

| Area | Notes |
|------|--------|
| Maintenance APIs (`apply-schema`, `setup-database`, `bootstrap-super`, `check-profiles`, `fix-*`, `backfill-*`) | Gated by `guardAdminMaintenanceOrNull()` + role checks. |
| Operational admin (`/api/admin/analytics`, `users`, `set-role`, `moderation/*`, `community-analytics`) | **Unchanged**: protected by authentication + role/permission checks only; not maintenance-flagged by design. |
| Test routes | Middleware returns 404 for `/test-*` and `/api/test-*` when `ALLOW_DEV_TEST_ROUTES` is not set in production. |

Further hardening (rate limits, audit logs, IP allowlists) belongs in a dedicated security phase.
