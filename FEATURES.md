# What actually works

This file is the contract between this repository and whoever reads it. Every
row was verified against the running application, not inferred from the code.

**✅ works** · **🟡 partial / configured off** · **⛔ not built**

Last verified: 2026-12-23, against the live demo and a database built from
`db/migrations/000_base_schema.sql`.

---

## Marketplace

| Feature | State | Notes |
|---|---|---|
| Browse catalogue, paginated | ✅ | |
| Search across title + description | ✅ | `?q=` — sanitised, because PostgREST's `or()` treats commas/parens as delimiters |
| Filter by category | ✅ | 6 fixed values on `models.category`, with a CHECK constraint |
| Filter by format | ✅ | via `model_files`; multi-select, AND-combined with other filters |
| Filter by price range | ✅ | cents |
| Filter by polygon count | ✅ | |
| Filter by tag | ✅ | via `model_tags` |
| Sort: popular / newest / oldest / price ↑↓ / rating | ✅ | unknown values fall back to popular |
| Product detail page | ✅ | |
| **In-app 3D preview** | ✅ | `@google/model-viewer`, `.glb`/`.gltf` only |
| Non-glTF formats (.obj/.fbx/.stl/.blend/.3ds) | 🟡 | accepted and downloadable, shown by thumbnail — no in-browser preview |
| Favourites (heart) | ✅ | stored as `comment_likes` rows with `reaction_type='favorite'` |
| Reviews with star rating | ✅ | one row per review in `model_comments` |
| "Verified purchase" badge | ✅ | checked against completed orders |
| Comments | ✅ | |
| Report / flag content | ✅ | |

## Accounts

| Feature | State | Notes |
|---|---|---|
| Email + password signup / signin | ✅ | |
| Password reset | ✅ | `resetPasswordForEmail` + `updateUser` |
| Magic-link signin | ✅ | |
| Email verification | ⛔ | signup sets `email_confirm: true` — deliberate for a demo, wrong for production |
| Social sign-in | ⛔ | buttons are disabled with an explanation; needs OAuth providers configured |
| Display name, bio, website | ✅ | |
| Avatar upload | ✅ | bucket is private, 5 MB, jpeg/png/webp |
| Account deletion | 🟡 | works, but reads storage paths from the wrong table, so it can orphan files |
| 7-tier RBAC (FOUNDER → BUYER) | ✅ | permissions in `lib/permissions.ts`, enforced at DB via RLS too |

## Creator tools

| Feature | State | Notes |
|---|---|---|
| Upload a model | ✅ | 8 formats, 50 MB cap (in-app, not resumable) |
| Thumbnail upload | ✅ | |
| Draft → live publishing | ✅ | |
| Edit / delete own models | ✅ | |
| Creator analytics | ✅ | real aggregation: views, downloads, favourites, reviews, revenue |
| Earnings | 🟡 | computed from orders; **no payout mechanism exists** |

## Commerce

| Feature | State | Notes |
|---|---|---|
| Cart | ✅ | |
| Stripe checkout session | 🟡 | code complete; the demo has no Stripe keys, so it cannot complete a purchase. Stripe does not operate in the author's country, which is why the reference deployment was never able to configure it |
| Order completion | ✅ | one Postgres function: order + items + payment + licence + cart clear, idempotent on `stripe_checkout_session_id` |
| Order history & detail | ✅ | |
| Receipt email | 🟡 | implemented with Resend; no provider key configured on the demo |
| Licences | 🟡 | schema supports personal/commercial/educational/custom; **checkout always grants `personal`** |
| Download entitlement | ✅ | requires ownership, a completed purchase, or a free LIVE model |
| **Creator payouts (Stripe Connect)** | ⛔ | `seller_accounts` and `payouts` tables exist and are unused |
| Multi-currency / tax | ⛔ | currency hardcoded to USD; no Stripe Tax |

## Community

| Feature | State |
|---|---|
| Threads, replies, tags, bookmarks | ✅ |
| Blogs | ✅ |
| Tutorials with per-user progress | ✅ |
| Tournaments / events | ✅ |
| Leaderboards | ✅ |
| Direct messages (+ blocks, contacts, reports) | ✅ |
| Achievements | 🟡 table + API, no UI |

## Admin & moderation

| Feature | State | Notes |
|---|---|---|
| Moderation queue + flag workflow (open → in_review → resolved/dismissed) | ✅ | |
| Community analytics | ✅ | |
| Founder data tools (stats / list / delete) | ✅ | deletion is immediate and hard — no soft delete or hold period |
| Role invite → vote → promote | ✅ | |
| `/api/admin/bootstrap-super` | ✅ | requires `BOOTSTRAP_SUPER_TOKEN`, fails closed |

## Platform

| Concern | State | Notes |
|---|---|---|
| Database schema in the repo | ✅ | `db/migrations/000_base_schema.sql`, verified by applying it to a scratch schema |
| Row-level security | ✅ | 169 policies across 53 tables |
| Request validation | ✅ | Zod on routes that take a body |
| Structured logging + request IDs | ✅ | |
| Rate limiting | 🟡 | in-process `Map`; resets on restart, no cross-instance coordination |
| Monitoring / error tracking | 🟡 | in-memory aggregates + optional ops email; no Sentry, no alerting on webhook failure |
| Tests | 🟡 | 17 (6 unit + 11 smoke). **No integration or end-to-end tests**, including the payment path |
| CI | ✅ | type-check, lint, tests, production build |
| Deploy workflow | ⛔ | disabled — needs `SSH_HOST`/`SSH_USER`/`SSH_PRIVATE_KEY`/`DEPLOY_PATH` secrets |
| Docker / systemd / nginx | ✅ | note: in the current production setup the Cloudflare tunnel maps directly to `:8000`, so nginx is not in the request path |

---

## Deliberately not built

These are scope decisions, not oversights.

- **Stripe Connect payouts.** A marketplace that pays creators needs Connect
  onboarding, KYC, transfer-on-capture, refund clawback and tax handling. More
  importantly, the market case for a general 3D asset marketplace was assessed
  and rejected — see the decision section in the README.
- **2 GB resumable uploads.** The 50 MB cap excludes most AAA-scale assets.
  Fixing it properly needs chunked uploads direct to storage.
- **Postgres full-text search.** `ILIKE` is adequate at 20 rows and won't be at
  20,000. Migrating needs a generated `tsvector` column and a GIN index.
- **Email verification.** Auto-confirmed so the demo can't get stuck on an inbox
  nobody owns.
- **Multi-tenancy / white-label.** Would be the first requirement of a
  commercial edition, not of a demo.

## Known rough edges

- The unit on the production host still runs as `root`; the fixed version in
  `deploy/systemd/` hasn't been installed there yet.
- `docs/archive/` contains a year of internal status snapshots. They are
  history, not documentation.
- 30 legacy migrations live in `db/sql/`; read the README there before running
  any of them.

