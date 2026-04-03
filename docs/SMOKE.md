# Smoke testing

## Automated (no server, fast)

Runs Vitest against contracts and release-critical logic:

```bash
npm run test:smoke
```

`vitest.config.ts` sets placeholder `NEXT_PUBLIC_*` / `SUPABASE_SERVICE_ROLE_KEY` values so modules that validate env (e.g. `lib/supabaseAdmin`) load during tests—same idea as CI build env.

This includes:

- `lib/purchaseState.test.ts` — purchase detection / `GET /api/orders` list parsing
- `lib/smoke/release-smoke.test.ts` — route exposure flags, maintenance guard, purchase-state sanity, `toOrderContract` mapping, storage signed-URL host guard (download open-redirect)

Optional verbose purchase tests only:

```bash
npm run test:purchase
```

## Optional HTTP checks (running app)

Requires a **running** Next server (`npm run dev` or `npm run start`) and a working env/DB if routes touch the database:

```bash
chmod +x scripts/smoke-http.sh
SMOKE_BASE_URL=http://127.0.0.1:3000 ./scripts/smoke-http.sh
```

Expectations are documented in the script; failures often mean the server is down, env is missing, or the DB is unreachable—not necessarily a bad deploy if you only ran unit smoke.

## Not covered by this suite

- Full browser E2E (checkout, Stripe redirects, real auth cookies)
- Live `GET /api/orders/[id]` or download routes against Supabase (integration tests)
- Real-time / WebSocket behavior

Add targeted integration or E2E in a later phase when tooling is chosen.
