# Release checklist

Use before tagging, merging to `main`, or triggering production deploy. This repo uses **Node 20+**, **npm**, **Next.js 14**, and (when deployed) **`deploy/deploy.sh`** on Ubuntu with **systemd** (`marketplace-next.service`).

---

## 1. Local / CI gates (must pass)

Run in order; all should exit **0**.

| Step | Command | Pass condition |
|------|---------|----------------|
| Types | `npm run type-check` | No TypeScript errors |
| Lint | `npm run lint` | No ESLint errors |
| Smoke | `npm run test:smoke` | Vitest: all tests green (purchase + `lib/smoke`) |
| Build | `npm run build` | Requires real or placeholder env—see below |

**Build locally** needs at least non-empty values for what `lib/env` validates (same idea as CI):

```bash
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321 \
NEXT_PUBLIC_SUPABASE_ANON_KEY=placeholder \
SUPABASE_SERVICE_ROLE_KEY=placeholder \
npm run build
```

CI (`.github/workflows/ci.yml`) runs: `npm ci` → `type-check` → `lint` → `test:smoke` → `build` with placeholders plus Stripe placeholders. The deploy workflow (`.github/workflows/deploy.yml`) runs the same checks before SSH deploy.

---

## 2. Environment validation expectations

- **Required at runtime:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (see `docs/ENV.md`, `lib/env/`).
- **Production server:** `.env.production` is loaded by `deploy/deploy.sh` **before** `npm run build` so `NEXT_PUBLIC_*` are baked into the client bundle correctly.
- **Instrumentation:** On Node start, `instrumentation.ts` calls `ensureServerEnvLoaded()`—a bad server env should fail fast at process boot, not mid-request.

---

## 3. Dangerous production flags (verify OFF unless intentional)

On the **production** host, in `.env.production` (or equivalent), confirm:

| Variable | Safe default for prod | If set to `true` |
|----------|----------------------|------------------|
| `ALLOW_DEV_TEST_ROUTES` | **unset** or not `true` | Exposes `/test-*` and `/api/test-*` |
| `ALLOW_ADMIN_MAINTENANCE` | **unset** or not `true` | Enables maintenance/bootstrap `/api/admin/*` routes that use `guardAdminMaintenanceOrNull()` |

`NODE_ENV=production` is expected for production builds.

---

## 4. Deployment order (this repository)

1. **Git:** Merge to `main` after checks pass (PR should show CI green).
2. **GitHub Actions:** `.github/workflows/deploy.yml` runs **build** job (typecheck, lint, build), then **deploy** job SSHs to the server and runs `./deploy/deploy.sh` in `DEPLOY_PATH` (secret).
3. **On server** (`deploy/deploy.sh`):
   - `git fetch` / checkout `BRANCH` (default `main`) / `git pull --ff-only`
   - `npm ci`
   - Source `.env.production` if present (or fail if `DEPLOY_REQUIRE_ENV_FILE=1`)
   - `npm run build`
   - `sudo systemctl restart marketplace-next.service`

Do not skip `npm run build` on the server if you care about correct `NEXT_PUBLIC_*` embedding.

---

## 5. Staging verification (before prod, if you have staging)

- Same checklist as §1 on staging branch/env.
- Confirm staging `.env` has **staging** Supabase URLs/keys, not production secrets.
- Explicitly verify dangerous flags: either off, or on **only** if you mean to test test routes / maintenance APIs there.

---

## 6. Post-deploy smoke

1. **Automated (any machine with repo):** `npm run test:smoke` (validates contracts; does not hit prod).
2. **Against running app** (staging or prod): optional HTTP script (requires server up + DB reachable for API):

   ```bash
   SMOKE_BASE_URL=https://your-host ./scripts/smoke-http.sh
   ```

3. **Manual spot checks** (logged-in user on staging/prod as appropriate):
   - Browse marketplace / product page loads.
   - Completed order shows expected line items; product page “purchased” behavior matches `docs/PURCHASE_STATE.md`.
   - Download from a purchased entitlement (if applicable).

See `docs/SMOKE.md` for limits of what Vitest covers.

---

## 7. Quick “do not release” if

- CI red on `main` or release branch.
- `ALLOW_DEV_TEST_ROUTES` or `ALLOW_ADMIN_MAINTENANCE` accidentally enabled on production without a documented reason.
- `.env.production` missing required vars or wrong Supabase project for that environment.

---

## Related docs

- `docs/ENV.md` — full env classification  
- `docs/ROLLBACK_CHECKLIST.md` — if deploy goes wrong  
- `docs/MIGRATION_CHECKLIST.md` — schema/app changes  
- `docs/INCIDENT_TRIAGE.md` — first-response triage  
