# Developer handbook

TVS Cube / 3D Marketplace — practical orientation for engineers working in this repo.

---

## What this product is

A **Next.js** web app where users browse **3D models**, creators **publish** and **sell** them, buyers **purchase** (Stripe) and **download** files, and a **community** area supports threads, blogs, tutorials, and related features. **Messaging** and **notifications** support conversations and alerts. **Admin** tools cover moderation, roles, and analytics.

---

## Architecture (high level)

| Layer | Role |
|-------|------|
| **`app/`** | App Router: pages, layouts, API route handlers under `app/api/`. |
| **`components/`** | Shared UI (Radix, Tailwind). |
| **`lib/`** | Business logic: auth helpers, Supabase clients, env validation, purchase state, logging, Stripe, permissions. |
| **Supabase** | PostgreSQL, Auth, Storage (models, avatars), RLS. |
| **`db/sql/`** | SQL artifacts and migration-style scripts (apply via your process; see `docs/MIGRATION_CHECKLIST.md`). |

**Env:** Validated accessors in `lib/env/` (`getPublicEnv`, `getServerEnv`). **Instrumentation** loads server env on Node boot.

**Release / ops:** `docs/RUNBOOKS.md`, `docs/RELEASE_CHECKLIST.md`, `docs/STABILIZATION_BASELINE.md`.

---

## Major areas (where to look)

| Area | Code / notes |
|------|----------------|
| **Marketplace** | `app/marketplace/`, `app/models/`, `app/api/models/`, cart/checkout. |
| **Auth** | Supabase Auth; `lib/authServer.ts`, `lib/supabaseServer.ts`, `components/auth-provider.tsx`, `middleware.ts`. |
| **Admin** | `app/api/admin/*` — operational routes (moderation, users, analytics) vs **maintenance** routes (schema, bootstrap) gated by `ALLOW_ADMIN_MAINTENANCE` in production (`lib/routeGuards.ts`). |
| **Community** | `app/community/`, `app/api/community/*`. |
| **Messaging** | `app/messages/`, `app/api/messages/`, `app/api/conversations/`, `lib/hooks/useRealtime.ts`. |
| **Orders / commerce** | `app/api/orders/`, `app/api/cart/`, `app/api/checkout/`, `app/api/webhooks/stripe/`, `lib/purchaseState.ts`, `lib/api/orderContract.ts`. |
| **Downloads** | `app/api/models/[id]/download/`, `app/api/download/[id]/`, `lib/storageSignedUrlHost.ts` (signed URL host must match project). |
| **Uploads** | `app/api/upload/`, model files storage. |

**Feature → route map:** [`docs/API_FEATURE_INDEX.md`](./API_FEATURE_INDEX.md).

---

## Run the project

1. **Prerequisites:** Node **20+**, npm, Supabase (local via Docker or hosted). See [`QUICK_START.md`](../QUICK_START.md) at repo root.
2. **Env:** Copy `.env.example` → `.env.local`. Details: [`docs/ENV.md`](./ENV.md).
3. **Dev server:** `npm run dev` → http://localhost:3000

Optional local DB: `docs/setup/LOCAL_SUPABASE_SETUP.md`, sync helpers under `docs/setup/`.

---

## Tests (main commands)

| Command | Purpose |
|---------|---------|
| `npm run type-check` | TypeScript |
| `npm run lint` | ESLint |
| `npm run test:smoke` | Vitest: purchase state + release smoke (`lib/smoke/`) |
| `npm run test:purchase` | Purchase-state tests only |

**Build** needs the same env placeholders as CI (see `docs/SMOKE.md` / `docs/RELEASE_CHECKLIST.md`).

---

## Release flow (short)

1. Local: `type-check` → `lint` → `test:smoke` → `build` (with env).  
2. CI mirrors this (`.github/workflows/ci.yml`).  
3. Deploy (this repo): server runs `deploy/deploy.sh` — see `docs/RELEASE_CHECKLIST.md`.

---

## Where to read first

1. **[`QUICK_START.md`](../QUICK_START.md)** — get running.  
2. **[`docs/ENV.md`](./ENV.md)** — variables and dangerous flags.  
3. **[`docs/API_FEATURE_INDEX.md`](./API_FEATURE_INDEX.md)** — features and endpoints.  
4. **[`docs/PURCHASE_STATE.md`](./PURCHASE_STATE.md)** — buyer “purchased” behavior.  
5. **[`docs/DEVELOPMENT.md`](./DEVELOPMENT.md)** — test routes, maintenance APIs, dev workflow.  
6. **[`docs/RUNBOOKS.md`](./RUNBOOKS.md)** — release, rollback, incidents.

Logging: [`docs/LOGGING.md`](./LOGGING.md). Smoke testing: [`docs/SMOKE.md`](./SMOKE.md).

---

## Stripe & realtime (setup)

- **Stripe:** `docs/STRIPE_SETUP_GUIDE.md`  
- **Realtime (messaging):** `docs/REALTIME_SETUP_INSTRUCTIONS.md`

---

## Historical docs

Older status docs and specs live under **`docs/archive/`** (see `docs/archive/README.md`). Use for context only, not as source of truth.
