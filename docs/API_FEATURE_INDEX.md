# API & feature index

Concise map of **domains → UI routes → API** and notable contracts. Auth: most user APIs expect a **session** (cookies or `Authorization: Bearer` where implemented). **SUPER** / **ADMIN** / role names below refer to `profiles.role` and `lib/permissions.ts` patterns.

---

## Marketplace & models

| Feature | App routes | API (selection) | Notes |
|---------|------------|-----------------|--------|
| Browse / list | `/models`, `/marketplace` | `GET /api/models?scope=live` | Public listing; `scope=mine` needs auth |
| Product detail | `/marketplace/product/[id]` | `GET /api/models/[id]` | Favorites, purchase check uses `GET /api/orders` + `lib/purchaseState` |
| Favorites | — | `GET/POST /api/models/[id]/favorite`, `GET /api/favorites` | Auth |
| Views | — | `POST /api/models/[id]/view` | Analytics |
| Reviews / comments | On product page | `GET/POST /api/models/[id]/reviews`, `.../comments` | Auth for create |
| Creator edit | Dashboard / modals | `GET/PATCH /api/models/[id]/edit`, publish/unpublish | Owner + roles |
| Files | — | `GET/POST /api/models/[id]/files` | Upload paths |
| Analytics (model) | Creator views | `GET /api/models/[id]/analytics` | Owner / privileged |

---

## Cart, checkout, orders (commerce)

| Feature | App routes | API | Notes |
|---------|------------|-----|--------|
| Cart | `/checkout`, sidebar | `GET/POST /api/cart`, `PATCH/DELETE /api/cart/[itemId]` | Auth |
| Checkout | `/checkout` | `POST /api/checkout` | Stripe session; needs Stripe env |
| Orders list | `/orders` | `GET /api/orders` | **Contract:** `{ orders: OrderContract[] }` — see `lib/api/orderContract.ts`, `docs/PURCHASE_STATE.md` |
| Order detail | `/orders/[id]` | `GET /api/orders/[id]` | Items + signed `download_url` when applicable |
| Webhooks | — | `POST /api/webhooks/stripe` | Server secret; completes orders |

**Purchase-state (UI):** “Purchased as buyer” = completed order line for `model_id`, user ≠ owner — `lib/purchaseState.ts`.

---

## Downloads

| Feature | App routes | API | Notes |
|---------|------------|-----|--------|
| Tracked download | Product / dashboard | `POST /api/models/[id]/download` | JSON with `download_url`; **host guard:** `lib/storageSignedUrlHost.ts` |
| Legacy redirect | — | `GET /api/download/[id]`, `GET /api/models/[id]/download` | Same host check for redirects |

---

## Auth & profile

| Feature | App routes | API | Notes |
|---------|------------|-----|--------|
| Session / me | — | `GET /api/me` | Current user + profile |
| Profile avatar / display name | Settings | `POST /api/profile/avatar`, `/api/profile/display-name` | Auth |
| Account delete | Settings | `POST /api/account/delete` | Auth |
| Auth helpers | Sign in/up pages | `POST /api/auth/signin`, `signup`, `signout` | |

---

## Admin (operational)

| Feature | App routes | API | Notes |
|---------|------------|-----|--------|
| Users / roles | `/admin/*` | `GET /api/admin/users`, `POST /api/admin/set-role`, `.../roles/*` | Elevated roles |
| Moderation queue | Admin UI | `GET /api/admin/moderation/*`, `flags`, `decisions`, `bulk` | Moderators / admins |
| Analytics | Admin | `GET /api/admin/analytics`, `community-analytics` | SUPER / ADMIN+ |
| Founder tools | — | `GET /api/founder/data-list`, etc. | Restricted |

**Not** gated by `ALLOW_ADMIN_MAINTENANCE` — rely on **auth + role** (see `docs/ENV.md`).

---

## Admin maintenance (dangerous / bootstrap)

| Feature | API (examples) | Notes |
|---------|------------------|--------|
| Schema / DB fixes | `POST /api/admin/apply-schema`, `setup-database`, `check-profiles`, `fix-*`, `bootstrap-super`, `backfill-legacy` | **Production:** requires `ALLOW_ADMIN_MAINTENANCE=true` **and** role checks (`guardAdminMaintenanceOrNull`) |

---

## Community

| Feature | App routes | API (pattern) | Notes |
|---------|------------|---------------|--------|
| Threads | `/community/thread/[id]`, lists | `/api/community/threads`, `.../[id]`, views, comments, likes, bookmarks | Mixed auth |
| Blogs / tutorials / tournaments | Under `/community/` | `/api/community/blogs/*`, `tutorials/*`, `tournaments/*` | |
| Search / leaderboards | — | `/api/community/search`, `leaderboards/*` | |
| Reports | — | `POST /api/community/reports` | Auth |

---

## Messaging & notifications

| Feature | App routes | API | Notes |
|---------|------------|-----|--------|
| Conversations / messages | `/messages/*` | `/api/conversations`, `/api/messages/*`, `/api/contacts/*` | Auth |
| Notifications | Nav / center | `GET /api/notifications`, mark read | Auth |
| Realtime | Client hooks | — | `docs/REALTIME_SETUP_INSTRUCTIONS.md` |

---

## Users & social

| Feature | API | Notes |
|---------|-----|--------|
| Public profile | `GET /api/users`, `/api/users/[userId]/community` | |
| Follow / block | `/api/users/[userId]/follow`, `/api/blocks/*` | Auth |
| Comments (global) | `/api/comments/[id]/like` | |

---

## Test & debug (non-production)

| Routes | Notes |
|--------|--------|
| `/test-*`, `/api/test-*` | **404 in production** unless `ALLOW_DEV_TEST_ROUTES=true` (`middleware`, `lib/env/flags.ts`) |

---

## Related contracts (read these)

| Topic | Doc / code |
|-------|------------|
| Orders list/detail shape | `lib/api/orderContract.ts` |
| Buyer purchased | `docs/PURCHASE_STATE.md`, `lib/purchaseState.ts` |
| Env & dangerous flags | `docs/ENV.md` |
| Maintenance vs operational admin | `docs/ENV.md`, `lib/routeGuards.ts` |

---

*Generated for navigation; not exhaustive of every handler. Prefer `app/api/**/route.ts` for truth.*
