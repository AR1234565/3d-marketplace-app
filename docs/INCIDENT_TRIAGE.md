# Incident triage (stabilization era)

Short guide for **first response** when something breaks in staging or production. This is not full SRE policy—just practical steps tied to this repo.

---

## 1. Classify the symptom

| Symptom | Likely area |
|--------|-------------|
| **500 on many routes** / app won’t start | Env (`getPublicEnv` / `getServerEnv`), `instrumentation.ts` failure, missing `.env.production` |
| **Build fails in CI** | TypeScript, lint, or env placeholders in workflow (see `.github/workflows/ci.yml`) |
| **“Purchased” wrong / missing on product page** | `GET /api/orders` JSON shape, `order_items`, completed status—see `docs/PURCHASE_STATE.md`, `npm run test:smoke` |
| **Download fails / “Invalid redirect target”** | Signed URL host mismatch: `NEXT_PUBLIC_SUPABASE_URL` must match project used for storage; see `lib/storageSignedUrlHost.ts` |
| **Test or maintenance APIs exposed** | `ALLOW_DEV_TEST_ROUTES`, `ALLOW_ADMIN_MAINTENANCE`—see `docs/ENV.md`, `middleware.ts`, `lib/routeGuards.ts` |
| **Payments / checkout** | Stripe keys, webhook secret, Stripe dashboard; not covered by Vitest smoke |
| **Auth: everyone logged out** | Supabase URL/keys wrong, cookie domain, or clock skew (rare) |

---

## 2. Env misconfiguration

**Check:**

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` point to the **intended** project.
- `SUPABASE_SERVICE_ROLE_KEY` is for the **same** project (server-only).
- After changing `NEXT_PUBLIC_*`: **rebuild** (`npm run build`) and restart—values are inlined at build time.

**Logs:** Server logs (`journalctl -u marketplace-next.service`) may show `[env]` errors from validation.

**Doc:** `docs/ENV.md`

---

## 3. Broken build

- Local: run `npm run type-check`, `npm run lint`, `npm run build` with same env pattern as CI.
- CI: inspect `.github/workflows/ci.yml` job output; fix TS/lint or add missing env for build step.

---

## 4. Broken purchase-state

1. Run `npm run test:smoke` (includes `purchaseState` + contract mapping).
2. Inspect API: `GET /api/orders` returns `{ orders: [...] }` with `status` and `order_items[].model_id` for completed orders.
3. Compare with `docs/PURCHASE_STATE.md` and `lib/purchaseState.ts`.

---

## 5. Broken downloads

1. **403 / not available:** access rules on model (LIVE vs owner); not a signed-URL issue.
2. **400 “Invalid redirect target”:** signed URL hostname ≠ `NEXT_PUBLIC_SUPABASE_URL` host—fix project URL or storage config.
3. **500 on storage:** service role, bucket name, or path.

**Code:** `app/api/download/[id]/route.ts`, `app/api/models/[id]/download/route.ts`, `lib/storageSignedUrlHost.ts`.

---

## 6. Maintenance route exposure

- If `/api/admin/*` maintenance endpoints should **not** be reachable in prod: ensure `ALLOW_ADMIN_MAINTENANCE` is **not** `true` in production env.
- Test routes `/test-*`: ensure `ALLOW_DEV_TEST_ROUTES` is not set in prod unless intended.

**Code:** `lib/env/flags.ts`, `guardAdminMaintenanceOrNull` in maintenance routes.

---

## 7. Signed URL host mismatch

**Symptom:** `Invalid redirect target` after storage returns a URL.

**Cause:** Storage signed URL is for a different host than `NEXT_PUBLIC_SUPABASE_URL` (wrong project, typo, or env from another environment).

**Fix:** Align `NEXT_PUBLIC_SUPABASE_URL` with the Supabase project that owns the storage bucket; rebuild and redeploy.

---

## 8. Escalation / rollback

- **Rollback app:** `docs/ROLLBACK_CHECKLIST.md`
- **Schema mistakes:** `docs/MIGRATION_CHECKLIST.md` + database restore if needed

---

## Still missing for “production-grade” ops

These are **not** in this repo’s runbooks yet—track separately:

- **On-call / severity** definitions and escalation contacts  
- **Synthetic monitoring** / uptime checks outside `scripts/smoke-http.sh`  
- **Database backup/restore** playbooks for Supabase  
- **Stripe** reconciliation and webhook replay procedures  
- **Rate limiting / abuse** and security incident response  
- **Log aggregation** (structured logs exist in `lib/logger.ts`; aggregation tooling is separate)  
