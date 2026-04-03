# Migration checklist (schema & app changes)

Use when changing **Supabase schema**, **SQL**, **RPCs**, or **app code** that depends on new columns/tables. This repo keeps SQL under `db/` (e.g. `db/sql/`) and may use maintenance routes like `POST /api/admin/apply-schema` (gated in production—see `docs/ENV.md`).

---

## Before you change production data

- [ ] Change is reviewed and tested on **local Supabase** (`supabase start` / `supabase status`) or a **staging** project.
- [ ] New app code is **backward-compatible** or deployed **after** schema is live (or in the same maintenance window with clear ordering).
- [ ] Backup: note your Supabase project backup / point-in-time recovery process before destructive changes.

---

## Schema / SQL changes

1. [ ] Add or update SQL files in `db/sql/` (or your documented location) with idempotent patterns where possible (`IF NOT EXISTS`, etc.).
2. [ ] Run the same SQL against staging; confirm PostgREST/Supabase reflects new columns.
3. [ ] If you use `exec_sql` RPC: confirm it exists in the target environment and permissions are correct.
4. [ ] **Production maintenance routes:** `apply-schema`, `setup-database`, etc. require `ALLOW_ADMIN_MAINTENANCE=true` when `NODE_ENV=production` **plus** appropriate admin/SUPER role. Prefer running SQL in **Supabase SQL Editor** for production when possible—less exposure than enabling the flag.
5. [ ] After apply: smoke critical paths—orders, `order_items`, downloads, profiles.

---

## App-only changes (no DB migration)

- [ ] `npm run type-check` && `npm run lint` && `npm run test:smoke` && `npm run build` (with env).
- [ ] If only server env changed: rebuild and restart so `NEXT_PUBLIC_*` and server secrets stay aligned (`docs/RELEASE_CHECKLIST.md`).

---

## Order of operations (recommended)

1. Deploy **backwards-compatible** migrations (new nullable columns, new tables).
2. Deploy **app** that reads/writes new fields.
3. Deploy **follow-up** migrations that enforce NOT NULL / drop old columns (if any).

---

## Purchase state & orders contract

- [ ] Order list/detail shape stays consistent with `lib/api/orderContract.ts` and `lib/purchaseState.ts`.
- [ ] After changes touching `orders` / `order_items`: re-read `docs/PURCHASE_STATE.md` and run `npm run test:smoke`.

---

## Downloads & storage

- [ ] Storage bucket/paths unchanged **or** `signPath` / download routes updated together.
- [ ] Signed URL host check: `lib/storageSignedUrlHost.ts` — production URLs must match the Supabase project URL (`NEXT_PUBLIC_SUPABASE_URL`).

---

## Rollback

If a migration causes production failure: restore DB from backup if needed, then revert app per `docs/ROLLBACK_CHECKLIST.md`. Do not rely on git alone if schema has diverged.

---

## Related

- `docs/RELEASE_CHECKLIST.md`  
- `docs/PURCHASE_STATE.md`  
- `docs/ENV.md` — maintenance flags  
