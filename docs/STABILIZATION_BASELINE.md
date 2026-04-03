# Stabilization baseline (closure)

This document records the **stabilization track** completion for this repository. For ongoing operations, see `docs/RUNBOOKS.md`.

## What shipped in stabilization

- **Env:** Central validation (`lib/env/`), fail-fast server load (`instrumentation.ts`), documented dangerous flags (`docs/ENV.md`, `.env.example`).
- **Routes:** Test/maintenance exposure guards (`middleware`, `lib/routeGuards.ts`, `lib/env/flags.ts`).
- **Commerce correctness:** Purchase-state contract (`lib/purchaseState.ts`, `docs/PURCHASE_STATE.md`), order API mapping (`lib/api/orderContract.ts`).
- **Downloads:** Shared signed-URL host guard (`lib/storageSignedUrlHost.ts`) on download routes.
- **Logging:** Structured logger (`lib/logger.ts`, `docs/LOGGING.md`), noisy client/server logs reduced.
- **Testing:** Vitest smoke (`npm run test:smoke`), `vitest.config.ts`, `scripts/smoke-http.sh`, `docs/SMOKE.md`.
- **Release hygiene:** CI/deploy scripts, `deploy/deploy.sh` optional `DEPLOY_REQUIRE_ENV_FILE`, runbooks (`docs/RELEASE_CHECKLIST.md`, rollback, migration, incident triage).
- **CI alignment (closure):** `npm run test:smoke` runs in `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` before build.

## Gates (run locally before merge/release)

```bash
npm run type-check
npm run lint
npm run test:smoke
# build with placeholders or real .env — match CI:
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder \
SUPABASE_SERVICE_ROLE_KEY=placeholder \
STRIPE_SECRET_KEY=placeholder \
STRIPE_WEBHOOK_SECRET=placeholder \
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=placeholder \
npm run build
```

## Intentionally deferred (not stabilization scope)

- Full security hardening, rate limits, audit trails, IP allowlists.
- Browser E2E / Playwright suite; live integration tests against Supabase in CI.
- Marketplace expansion, configurator, AI features.
- Central log aggregation, on-call process, synthetic uptime (beyond `scripts/smoke-http.sh`).
- Supabase/Stripe DR playbooks beyond docs pointers.

## Known risks for later phases

- Operational admin routes rely on **role checks** only (not `ALLOW_ADMIN_MAINTENANCE`); review under threat model.
- Stripe/checkout and webhooks not covered by Vitest smoke.
- Legacy GET download path now shares host validation; full download E2E still manual.
- `scripts/smoke-http.sh` depends on a running server and healthy DB.

## Baseline readiness

Treat **`main` (or the branch where this work is merged)** as the **stabilization baseline** once the gates above pass on CI and locally.

## Suggested next branch / prompt (after stabilization)

- **`feature/security-hardening`** or **`chore/observability`:** rate limits, structured log shipping, audit logging for admin actions, Stripe webhook monitoring.
- **`test/e2e-smoke`:** minimal Playwright against staging (login + browse + one purchase path) when ready.
- **`feature/marketplace-*`:** product work only after the above are prioritized.

---

*Closure pass: CI updated to include `test:smoke`; see git history for exact commit.*
