# TVS Cube — a 3D asset marketplace platform

A full-stack marketplace for 3D assets: browse and search a catalogue, preview
models in the browser, sell them with Stripe, manage licences, and run a creator
community — built on Next.js 14, TypeScript, Supabase (Postgres + Auth +
Storage) and Stripe.

**Live demo:** <https://marketplace.techversoldevops.com> — seeded catalogue and
shared demo logins. Checkout is disabled there: Stripe does not operate in the
author's country, so the reference deployment was never given keys.
**Honest feature list:** [`FEATURES.md`](./FEATURES.md) — every row verified
against the running app, including what is deliberately missing.

```
49 pages · 107 API routes · 53 tables · 169 RLS policies · 35 functions · 29 triggers
17 tests · Apache-2.0 · schema rebuildable from this repo
```

---

## Read this first

This is a working platform that I chose **not** to launch as a marketplace, and
the repository is more useful because of that decision than it would be
otherwise. The code is real, the schema is real, and `FEATURES.md` says exactly
what does and does not work.

Two things shape everything below:

1. **It has been used in anger**, at low volume — a handful of real accounts and no sales.
   Along the way it surfaced bugs that only show up in production: a payment
   webhook that created no licence rows, a trigger that rejected every profile
   update, a database that paused and rendered as an "empty catalogue" for
   weeks. Those are written up in [`docs/INCIDENTS.md`](./docs/INCIDENTS.md).
2. **The market case failed.** A general "sell 3D models" marketplace in 2026
   competes with properties that have vastly larger catalogues, better terms for
   creators, and an
   AI flood that has collapsed the price of commodity assets. The reasoning is in
   [Why this isn't a business](#why-this-isnt-a-business).

---

## What's in the box

| Area | Highlights |
|---|---|
| **Marketplace** | Filter by category, tag, format, price and polycount; search; six sort orders; product pages with an in-browser 3D viewer |
| **Creator tools** | 8 upload formats, thumbnails, draft→live publishing, real analytics (views, downloads, favourites, reviews, revenue) |
| **Commerce** | Cart, Stripe Checkout, order completion via a single idempotent Postgres function |
| **Community** | Threads, blogs, tutorials with progress, tournaments, leaderboards, DMs, notifications |
| **Governance** | 7-tier RBAC with a permission matrix, invite→vote→promote role changes, moderation queue with a full flag lifecycle |
| **Platform** | RLS on every table, Zod-validated routes, structured logging with request IDs, in-process rate limiting, CI |

Full breakdown with ✅/🟡/⛔ per feature: **[`FEATURES.md`](./FEATURES.md)**.

---

## Architecture

```
Browser
  │  Next.js App Router (React 18, TypeScript, Tailwind, Radix/shadcn)
  ▼
Next.js server  ── route handlers in app/api/**  (107 endpoints)
  │                 • Zod validation on every body
  │                 • lib/logger.ts — structured JSON + request IDs
  │                 • lib/rateLimit.ts — per-IP / per-user windows
  ├─ Supabase Auth      (email+password, magic link, sessions via @supabase/ssr)
  ├─ Supabase Postgres  (53 tables, 169 RLS policies, 35 functions, 29 triggers)
  ├─ Supabase Storage   (private buckets — models, avatars, previews; signed URLs)
  └─ Stripe             (Checkout; webhook → complete_stripe_checkout() RPC)
```

What actually runs today:

```
Cloudflare (DNS + TLS + tunnel)
  └─ cloudflared → http://127.0.0.1:8000
       └─ systemd: marketplace-next.service  (`next start`, PORT=8000)
            └─ /opt/3d-marketplace-app
```

`deploy/` also has Docker, systemd and nginx templates for self-hosting. In the
current production path **nginx is bypassed** — the tunnel targets the app port
directly, and the nginx config says so, so nobody debugs the wrong layer.

---

## Quick start

Prerequisite: Node 20+, plus a Supabase project (the free tier is enough).

```bash
git clone <repo> && cd 3d-marketplace-app
npm install
cp .env.example .env.local        # fill in NEXT_PUBLIC_SUPABASE_URL + anon key
```

**Create the database.** In the Supabase SQL editor, run these in order:

1. `db/migrations/000_base_schema.sql` — the complete schema: 53 tables, every
   policy, function and trigger
2. `db/sql/phase5_fix_avatars_bucket.sql` — creates the `avatars` storage bucket.
   Storage configuration is not part of a SQL dump, and avatar upload 500s
   without it.

Optional, if you want a catalogue that isn't empty:

```bash
python3 scripts/seed-demo.py            # 20 generated models, files, tags, reviews
python3 scripts/create-demo-users.py    # demo buyer + creator logins
```

Then `npm run dev` and open <http://localhost:3000>.

| Command | Purpose |
|---|---|
| `npm run dev` | development server |
| `npm run build` / `npm start` | production build / serve |
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | ESLint — warnings tolerated, errors fail CI |
| `npm run test:smoke` | unit + smoke tests (17) |
| `python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql` | regenerate the schema from a live database |

`NEXT_PUBLIC_*` values are baked in at **build** time: changing them needs a
rebuild, not just a restart.

---

## The database

`db/migrations/000_base_schema.sql` is generated from a live database and
**verified** by applying it, inside a transaction, to a scratch schema and
rolling back:

```
53 tables · 169 RLS policies · 35 functions · 29 triggers
263 indexes · 244 constraints · 2 views
```

It exists because the opposite was true. The table definitions for `models`,
`model_files` and 13 other core tables were never committed, so the project
could not build its own database — written up as INC-001 in
[`docs/INCIDENTS.md`](./docs/INCIDENTS.md).

The 30 files in `db/sql/` are historical, hand-run migrations. Read
[`db/sql/README.md`](./db/sql/README.md) before running any of them: they do not
reproduce the current schema in filename order.

---

## Deploying

`deploy/` contains a Dockerfile, a systemd unit, an nginx vhost and `deploy.sh`.
The shape that is actually running:

1. Clone to `/opt/3d-marketplace-app`
2. `.env.production` with `PORT`, the Supabase keys and `NEXT_PUBLIC_DEMO_MODE`
3. `npm ci && npm run build`
4. `systemctl enable --now marketplace-next.service`
5. Cloudflare tunnel → `http://127.0.0.1:8000`

Two things learned the hard way, both now encoded in the committed unit file:
`PORT` must match whatever the tunnel targets, and the unit needs a
`StartLimitBurst` — it once accumulated **thousands of restarts in one night** while
every visitor received a 502.

Run `deploy/cron/supabase-keepalive.sh` daily. Free-tier Supabase projects pause
after roughly a week of inactivity, and a paused project renders as an empty
catalogue rather than an error.

---

## Engineering notes worth reading

A handful of decisions here are not the obvious ones, and each exists because
the obvious version broke.

**Checkout is one Postgres function, not a handler.** `complete_stripe_checkout()`
writes the order, order items, payment, licence agreements and clears the cart in
a single transaction, keyed on the Stripe session id with a unique constraint. A
webhook handler doing five sequential inserts silently produced partial orders
and, in the original version, **no licence rows at all** — customers paid and
received nothing.

**Download authorisation checks entitlement, not just authentication.** The first
version let any signed-in user download any LIVE model, paid or not. It now
requires ownership, a completed purchase, or a free model.

**Routes fail loudly.** `GET /api/models` used to catch every database error and
return `200 { data: [], total: 0 }`. That made a paused database indistinguishable
from an empty catalogue for weeks. It returns `503` now.

**Filters resolve ids before querying.** Filtering by format through the embedded
`model_files` join looks natural and quietly breaks every card's thumbnail — the
join returns only the matching files, so there is no thumbnail left to sign.
`lib/modelFilters.ts` resolves tag/format filters to a model-id set first.

**The 3D viewer is in-app.** It used to be an iframe pointed at a third-party
viewer, with the buyer's short-lived signed storage URL in the query string. It is
now `@google/model-viewer`, dynamically imported, with no third party involved.

---

## Why this isn't a business

The code works. The market is why this is a portfolio project rather than a
company — and the reasoning doesn't hinge on a precise figure, because every
relevant trend points the same way.

**Commodity 3D assets have lost their price.** Generative tools now produce a
plausible single mesh from a text prompt or an image, several of them free and
runnable on your own hardware. Marketplace operators have reported that
AI-generated uploads are now a large share of submissions while accounting for a
negligible sliver of revenue — buyers simply aren't paying for them. Anything
that can be prompted into existence isn't inventory, it's noise.

**Quality is the differentiator, and that's the hard part.** Buyers rank asset
quality above price, and engine-ready, properly licensed, human-made work still
sells. That's good news for artists and bad news for a new platform: the value
sits in curation and verification, which is a labour business, not a software
one.

**The incumbents are bigger and cheaper.** The established marketplaces carry
vastly larger catalogues and take a smaller cut than this project's model allowed for,
and 2026 consolidated the field further — a long-running storefront closed
outright, and a well-known asset library changed hands. A new entrant's only
lever is take rate, and undercutting the incumbents on rate leaves nothing to
run the platform on.

**The arithmetic never worked.** Funding even a modest full-time income from a
platform commission requires order-of-magnitude more traffic than a new
marketplace has, plus a roster of creators each earning enough to stay. That is
a distribution-and-supply company competing from zero inventory — not a software
problem that better code solves.

So: keep the code, drop the positioning. The realistic value is a portfolio
artefact, a template for a vertical or single-store deployment, and a demo for
client work — which is why this repo is public and the licence is permissive.

---

## Demo accounts

Intentional and public — they exist so a visitor can look around without signing
up. Created by `scripts/create-demo-users.py`, and only present where you run it.

| Role | Email | Password |
|---|---|---|
| Buyer | `demo.buyer@tvs-cube.dev` | `DemoBuyer123!` |
| Creator (owns 6 seeded models) | `demo.creator@tvs-cube.dev` | `DemoCreator123!` |

---

## Testing

17 tests: 6 unit tests for purchase/entitlement logic, 11 smoke tests covering
route gating, signed-URL host validation and the order contract. CI runs
type-check, lint, those tests, and a production build.

**Not covered: the payment path end to end.** There is no integration test that
drives Stripe test mode through webhook → order → licence → download. That is the
single largest gap in this repository and it is listed in
[`FEATURES.md`](./FEATURES.md) rather than hidden.

---

## Licence

Apache-2.0 — see [`LICENSE`](./LICENSE) and [`NOTICE`](./NOTICE). The names "TVS
Cube" and "Techversol" are trademarks and are not licensed; fork the code freely,
rename the product.

Contributions are welcome under the terms in
[`CONTRIBUTING.md`](./CONTRIBUTING.md). Security reports: see
[`SECURITY.md`](./SECURITY.md).

No third-party 3D assets are redistributed here — the demo models are generated
by `scripts/seed-demo.py`, so there is no asset licence to audit.


