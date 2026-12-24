# Handoff — TVS Cube (3D asset marketplace platform)

**Last updated:** 2026-12-24 · **Branch:** `main`

*(Run `git log --oneline | wc -l` for the commit count rather than trusting a number written here — this document is a snapshot, and an exact count in a header is stale the moment it is committed.)*

This document is the state of the project at hand-off. It assumes you know
Next.js and Supabase but nothing about this repo. Read
[`../README.md`](../README.md) for what the product is and
[`../FEATURES.md`](../FEATURES.md) for what actually works; this file is about
**where things live, how they are wired, and what to do when they break.**

---

## 1. Where everything lives

| What | Where |
|---|---|
| Source | `github.com/AR1234565/3d-marketplace-app` — public, Apache-2.0 |
| Live demo | `https://marketplace.techversoldevops.com` |
| Case study page | `https://syedanwarfahim.com/work/marketplace` |
| App on the server | `/opt/3d-marketplace-app` (git clone, branch `main`) |
| Production env | `/opt/3d-marketplace-app/.env.production` — **not** in git, mode 600 |
| Database | a cloud Supabase project (URL in `.env.production`); schema in [`../db/migrations/000_base_schema.sql`](../db/migrations/000_base_schema.sql) |
| Storage buckets | `models` (private), `avatars` (private, 5 MB, jpeg/png/webp), `previews` (public) |
| Schema generator | [`../scripts/dump-schema.py`](../scripts/dump-schema.py) — read-only, Management API |
| Seed + demo users | [`../scripts/seed-demo.py`](../scripts/seed-demo.py), [`../scripts/create-demo-users.py`](../scripts/create-demo-users.py) |
| Keepalive | [`../deploy/cron/supabase-keepalive.sh`](../deploy/cron/supabase-keepalive.sh) |
| Incident log | [`INCIDENTS.md`](./INCIDENTS.md) |

Scale, if you need to quote it: 49 pages, 108 API routes, 53 tables, 169 RLS
policies, 35 functions, 29 triggers, 263 indexes, 244 constraints, 2 views,
17 tests.

---

## 2. How production is actually wired

Verified by inspection and by probing from outside, not assumed:

```
Browser
  └─ Cloudflare (DNS + TLS)
       └─ cloudflared tunnel ──► http://127.0.0.1:8000
            └─ systemd: marketplace-next.service
                 User=techversol   PORT=8000   Restart=always
                 StartLimitBurst=5 / 300s
                 WorkingDirectory=/opt/3d-marketplace-app
                 `npm run start`
                      └─ Supabase (cloud) — Postgres + Auth + Storage
```

**nginx is not in this path.** `deploy/nginx/marketplace.techversoldevops.com.conf`
exists for alternative ingress and is labelled as such. The tunnel targets the
app port directly — which is why `PORT=8000` in `.env.production` **must stay
8000**. This was established empirically: a probe server on `:8000` appeared at
the public hostname.

The host also serves unrelated sites (mail, other portfolios) via pm2 and
several cloudflared tunnels. **Do not restart `cloudflared-tunnel*` blindly** —
you will take other people's sites down with you.

---

## 3. What was done in the hand-off engagement

All on `main`, oldest first. `5633ee2` predates it and is context: it hardened
checkout into an atomic RPC and fixed download authorisation.

| Commit | What it did |
|---|---|
| `058aad6` | Repo hygiene: committed the 55-file working tree (including `lib/email.ts`, **which had never been committed** and made every build fail), removed ops scripts holding a live project ref, renamed the package, merged to `main` |
| `b19348a` | Deferred server-env validation to first use and made env errors state the fix instead of printing a webpack stack |
| `066cccf` | `GET /api/models` returns `503` on a database error instead of `200 {data: []}`, which had made a paused database look like an empty catalogue |
| `c56dc00` | **`db/migrations/000_base_schema.sql`** — the real schema, generated and validated. 15 core tables had no DDL anywhere in the repo |
| `d9c3234` | Made search, filters and sort work (`lib/modelFilters.ts`), added `models.category` |
| `17d055f` | Hardened the `avatars` bucket; repointed founder tools from a non-existent `model_favorites` table to `comment_likes` |
| `9594dff` | Removed the remaining fake surfaces: contact form had no handler, social sign-in faked success, `/auth/forgot-password` faked a reset; widened upload formats to match the UI; gated the debug `/models` page |
| `f86aa6f` | Replaced the third-party viewer iframe (which leaked signed storage URLs) with in-app `@google/model-viewer` |
| `8c9a55f` | Seeded a real catalogue: 20 models with generated GLB geometry, thumbnails, tags, reviews, threads |
| `a91a116` | One-click demo logins, demo banner, keepalive, and a fix for a trigger that **rejected every profile update** |
| `75578fe` | Corrected the deploy config: port, `StartLimitBurst`, `User=techversol` |
| `4a5d0a3` | Public-release prep: LICENSE, NOTICE, SECURITY, CONTRIBUTING, FEATURES, README rewrite; scrubbed the project ref from scripts |
| `8132d95` | Replaced market statistics with comparative wording — a number you can't defend is worse than none |
| `e61e4b8` | Recorded why Stripe is absent: it does not operate in the author's country |

---

## 4. The bugs worth knowing about

Each of these was live, and each is the kind of thing to look for first if
something behaves oddly.

| Symptom | Cause | Fix |
|---|---|---|
| `next start` exits immediately; systemd restarts forever (thousands of times); 502 to every visitor | `lib/email.ts` was imported by checkout and the webhook but **never committed**, so `next build` could never succeed and no `.next/BUILD_ID` was written | Committed the file (`058aad6`) |
| Every page renders an empty catalogue — for weeks | The Supabase project had paused; `GET /api/models` caught the error and returned `200 {data: []}`, indistinguishable from "no models" | Return `503` (`066cccf`); add a daily keepalive |
| Build fails with `Can't resolve '@/components/ui/button'` (and every other `@/…` import) | `npm ci` run with `NODE_ENV=production`, so devDependencies — including `typescript` — were omitted, and Next could not read `tsconfig.json` paths | Run `npm ci --include=dev`, or install **before** sourcing `.env.production` (which is what `deploy.sh` correctly does) |
| Changing your display name, bio or avatar returns 500 | `prevent_self_role_change()` began `IF OLD.id = NEW.id AND …`, always true on an update, so it raised for **any** profile update that wasn't a BUYER↔CREATOR swap | Return early unless the role changed (`a91a116`) |
| Filtering by format blanked every card's thumbnail | Filtering through the embedded `model_files` join returns only the matching files, so there was no thumbnail left to sign | Resolve tag/format filters to a model-id set first (`lib/modelFilters.ts`) |
| 502 with the app demonstrably running | `PORT=8000` in env but the tunnel targets `:8000` while nginx config said `:3000`; the deploy had never been green | Set `PORT=8000` to match the tunnel (`75578fe`) |

---

## 5. Configured vs not

| Thing | State |
|---|---|
| Supabase (cloud) — DB, Auth, Storage | ✅ configured |
| Row-level security | ✅ 169 policies |
| systemd hardening (`User=`, restart limits) | ✅ installed on the host |
| Keepalive cron | ✅ `17 6 * * *`, logs to `~/supabase-keepalive.log` |
| CI (type-check, lint, tests, build) | ✅ runs on every push |
| GitHub Actions deploy job | ⛔ **disabled** — needs `SSH_HOST`, `SSH_USER`, `SSH_PRIVATE_KEY`, `DEPLOY_PATH`. Deploys are manual |
| Stripe | ⛔ not configured, and cannot be by the author — Stripe does not operate in their country. Checkout stops at the cart |
| Email (Resend) | ⛔ no key, so `/api/contact` returns `503` and receipts don't send |
| Sentry / alerting | ⛔ errors are logged, but nothing pages you |

---

## 6. Runbook

**The site returns 502**

```bash
systemctl status marketplace-next.service --no-pager | head -5
journalctl -u marketplace-next.service -n 40 --no-pager
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8000/
```

- `Could not find a production build` → `.next/BUILD_ID` missing; rebuild (§7).
- `[env] Missing or invalid …` → `.env.production` is incomplete.
- Service fine and `:8000` returns 200, but the public URL doesn't → the tunnel,
  not the app. Check `systemctl status cloudflared-tunnel*` **carefully** (other
  sites share this host).

**Restart it** — no sudo needed, the unit runs as `techversol`:

```bash
systemctl restart marketplace-next.service
```

**Deploy new code**

```bash
cd /opt/3d-marketplace-app
git pull --ff-only origin main
npm ci --include=dev          # NOT with NODE_ENV=production in the environment
set -a; . ./.env.production; set +a
npm run build
systemctl restart marketplace-next.service
```

`deploy/deploy.sh` does all of this — it loads `.env.production` **after**
`npm ci`, which is why it works. Rebuild is required whenever a `NEXT_PUBLIC_*`
value changes; they are baked in at build time.

**The catalogue looks empty**

First check whether the database is reachable, not whether anyone published
anything:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://<app-host>/api/models?scope=live
```

`503` means the database, not the catalogue. Open the Supabase dashboard: a
free-tier project pauses after ~a week idle and must be restored by hand. Then
re-run `deploy/cron/supabase-keepalive.sh`.

---

## 7. Reproducing from scratch

```bash
git clone https://github.com/AR1234565/3d-marketplace-app
cd 3d-marketplace-app
npm install
cp .env.example .env.local          # Supabase URL + anon key
```

Database — run these in the Supabase SQL editor, in this order:

1. `db/migrations/000_base_schema.sql` — the whole schema
2. `db/sql/phase5_fix_avatars_bucket.sql` — **required**; storage config is not
   part of a SQL dump, and avatar upload 500s without it

Optional, for a non-empty catalogue:

```bash
python3 scripts/seed-demo.py            # 20 models + files + tags + reviews
python3 scripts/create-demo-users.py    # demo logins, creator gets 6 models
```

`npm run dev` → `http://localhost:3000`.

The seed script is idempotent-by-marker: every row carries `[demo-seed]` in a
text column, and `python3 scripts/seed-demo.py --reset` removes exactly what it
created, including storage objects. It does not touch pre-existing rows. It is
slow — one Management-API round-trip per insert, a few minutes for 20 models.

**Regenerating the schema** after any DDL:

```bash
python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql
```

It needs `SUPABASE_ACCESS_TOKEN` (or `.mcp.json`) and derives the project ref
from `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`, or takes
`SUPABASE_PROJECT_REF`. Validate the output by applying it inside a transaction
to a scratch schema before committing it — that is how the committed version was
checked.

**Deploying to a fresh host**

1. Clone to `/opt/3d-marketplace-app`
2. Create `.env.production` with `PORT`, the Supabase keys, `NEXT_PUBLIC_APP_URL`
   and (for a demo) `NEXT_PUBLIC_DEMO_MODE=true`
3. `npm ci --include=dev && set -a && . ./.env.production && set +a && npm run build`
4. `sudo cp deploy/systemd/marketplace-next.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now marketplace-next.service`
5. Point a Cloudflare tunnel at `http://127.0.0.1:$PORT` — **the port in the
   tunnel and in `PORT` must match**
6. Add the keepalive to crontab

---

## 8. Decisions worth not re-litigating

- **Apache-2.0, not a non-commercial licence.** A licence only stops people who
  read licences; the intended buyer of a template does not. Permissive licensing
  buys credibility, and the trademark notice keeps the name.
- **The repo is public and the product is not launched.** The market case failed
  — see the README section, written without figures on purpose. Anyone can
  disagree with the reasoning; nobody can attack a statistic.
- **No market numbers anywhere in the docs.** Verifiable counts (tables, routes,
  tests) stay numeric because a reader can check them. Everything else is
  comparative.
- **`db/sql/` is frozen history.** 30 hand-run files that cannot reproduce the
  current schema. `db/migrations/000_base_schema.sql` is the truth.
- **Submit the *decision*, not the launch.** The case study page and the README
  both frame this as "built, audited, fixed, deliberately not launched".
- **No Stripe.** Structural, not an oversight: Stripe does not operate in the
  author's country, so checkout was never configurable.

---

## 9. Known gaps, stated plainly

| Gap | Impact |
|---|---|
| No payment integration test | The highest-risk path in the app is the least tested. `FEATURES.md` says so |
| 17 tests / 108 routes | Mostly contract-level smoke tests |
| Rate limiting is in-process | Resets on restart, no cross-instance coordination |
| Monitoring is in-memory + optional email | Nothing pages you; a webhook failure is silent |
| Uploads capped at 50 MB, buffered in memory | Excludes most AAA-scale assets; no resumable uploads |
| Search is `ILIKE` | Fine at tens of rows, wrong at tens of thousands |
| Email verification disabled at signup | Deliberate for a demo, wrong for production |
| Checkout always grants the `personal` licence | The schema supports four licence types; only one is sold |
| No Stripe Connect | Creators cannot be paid — the reason this isn't a marketplace business |
| `account/delete` reads storage paths from the wrong table | Can orphan files on self-deletion |
| Service had been running as `root` | Fixed in the repo and on the host; check any new host |

---

## 10. Security notes

- **No credentials are in git.** `.env*` and `.mcp.json` are gitignored; only
  `.env.example` is tracked. This was verified against the full history, not just
  `HEAD`.
- **The demo accounts are intentionally public** (`demo.buyer@`, `demo.creator@`
  — passwords in the README). They only exist where the script was run.
  Never run `create-demo-users.py` against a database with real users.
- **Rotate the Supabase personal access token** if `.mcp.json` has ever been
  shared, copied or synced. It grants access to every project in the account.
- The app runs as a non-root user and its restart is bounded. If you re-deploy on
  a new host, install the committed unit rather than writing a fresh one.

---

## 11. If you pick this up next

In rough order of value:

1. **An integration test for the payment path** — Stripe test mode → webhook →
   order → licence → download. Best possible ROI on this repo.
2. **Sentry (or equivalent)** — the current monitoring cannot tell you a webhook
   failed.
3. **A vertical or single-store profile** — strip the marketplace framing to a
   store that keeps its own Stripe; that is the version with a business case.
4. **Licence tiers as purchasable SKUs** — the schema is already there; the
   checkout hardcodes `personal`.
5. **Chunked uploads to storage** — removes the 50 MB ceiling and the memory
   buffer.

None of these are needed for the repo to be a complete, honest artefact. It is
one now.


