# Documentation

Start here for **onboarding and day-to-day development**. Operational runbooks are included.

> **Picking this up after a break, or inheriting it?** Read [`HANDOFF.md`](./HANDOFF.md) first — it covers where everything lives, how production is wired, the runbook for the failures we have actually seen, and what is deliberately missing.

---

## First-time setup

| Doc | Purpose |
|-----|---------|
| [`../QUICK_START.md`](../QUICK_START.md) | Install, env, run `npm run dev` |
| [`DEVELOPER_HANDBOOK.md`](./DEVELOPER_HANDBOOK.md) | Product overview, architecture, where to read next |
| [`ENV.md`](./ENV.md) | Required and optional env vars; **dangerous production flags** |
| [`setup/`](./setup/) | Local Supabase, DB sync helpers, optional Linux deploy notes |

---

## Development

| Doc | Purpose |
|-----|---------|
| [`DEVELOPMENT.md`](./DEVELOPMENT.md) | Test routes, maintenance APIs, dev commands |
| [`API_FEATURE_INDEX.md`](./API_FEATURE_INDEX.md) | Features → routes → endpoints (scannable) |
| [`PURCHASE_STATE.md`](./PURCHASE_STATE.md) | Buyer purchase detection vs `GET /api/orders` |
| [`LOGGING.md`](./LOGGING.md) | Structured logging (`lib/logger.ts`) |
| [`SMOKE.md`](./SMOKE.md) | `npm run test:smoke`, optional HTTP script |
| [`STRIPE_SETUP_GUIDE.md`](./STRIPE_SETUP_GUIDE.md) | Stripe (checkout / webhooks) |
| [`REALTIME_SETUP_INSTRUCTIONS.md`](./REALTIME_SETUP_INSTRUCTIONS.md) | Messaging realtime |

---

## Release & operations

| Doc | Purpose |
|-----|---------|
| [`RUNBOOKS.md`](./RUNBOOKS.md) | Index of ops docs |
| [`RELEASE_CHECKLIST.md`](./RELEASE_CHECKLIST.md) | Pre-release gates, deploy order, smoke |
| [`ROLLBACK_CHECKLIST.md`](./ROLLBACK_CHECKLIST.md) | Roll back bad deploys |
| [`MIGRATION_CHECKLIST.md`](./MIGRATION_CHECKLIST.md) | Schema / app migrations |
| [`INCIDENT_TRIAGE.md`](./INCIDENT_TRIAGE.md) | Common production issues |
| [`STABILIZATION_BASELINE.md`](./STABILIZATION_BASELINE.md) | Stabilization closure record |

---

## Archive

Historical status docs, old plans, and superseded specs: **[`archive/`](./archive/)** (see [`archive/README.md`](./archive/README.md)).

---

## Repo layout (quick)

| Path | Role |
|------|------|
| `app/` | Pages and `app/api/*` route handlers |
| `components/` | UI |
| `lib/` | Shared logic, env, clients |
| `db/sql/` | SQL artifacts |
| `deploy/deploy.sh` | Server deploy script (see runbooks) |

---

**Superseded:** The old monolithic `COMPLETE_TECHNICAL_DOCUMENTATION.md` is in **`archive/`**. Use **DEVELOPER_HANDBOOK** + **API_FEATURE_INDEX** + code instead.
