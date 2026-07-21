# TVS Cube — Next Steps: Phase-Wise Breakdown & Release Checklist
**Date:** 2026-06-07  
**Branch:** MP-Enterprise-Dev  
**Based on:** Literal code audit of all key files  

---

## Important Note Before Reading

Two things that need human decision before this plan can be fully accurate:

1. **Database schema drift** — The repo contains SQL migration files but the actual Supabase instance may be ahead, behind, or diverged from what is in `db/`. Without MCP or direct Supabase access we cannot confirm which tables, columns, RLS policies, and functions actually exist in the live DB. **Ask me to connect to the database and I will check this before we lock in Phase 1 scope.**

2. **Stripe test mode status** — The `.env.example` shows Stripe keys are required but we do not know if the project is currently pointed at Stripe test mode or live keys. This matters for whether Phase 2 payment work can be tested safely.

---

## What the Code Actually Shows (Verified Findings)

These are not assumptions — these are literal reads of the implementation:

| Finding | File | Severity |
|---------|------|----------|
| Download route does NOT check if user purchased. It only checks `isOwner OR model.status === 'LIVE'`. Any logged-in user can download any live paid model for free. | `app/api/download/[id]/route.ts` lines 40–46 | CRITICAL |
| Stripe webhook creates orders non-atomically — if one insert fails mid-flow, partial order state is saved silently and the customer is left in a broken state | `app/api/webhooks/stripe/route.ts` lines 58–212 | CRITICAL |
| Upload routes store the file to Supabase Storage and return the path — but do NOT insert a row into `model_files` linking the file to the model. The client must call a separate route. If it doesn't, the file is orphaned. | `app/api/upload/route.ts`, `app/api/upload/thumbnail/route.ts` | CRITICAL |
| `is_verified_purchase` is hardcoded `false` with a TODO comment | `app/api/models/[id]/reviews/route.ts` line 147 | HIGH |
| Moderation decision buttons exist in the UI but are wired to TODO comments, not to `/api/admin/moderation/decisions` | `components/admin/ModerationDashboard.tsx` | HIGH |
| Analytics dashboard is confirmed mock data | `components/dashboard/BasicAnalytics.tsx` | HIGH |
| Community search uses `ILIKE` (string match), not PostgreSQL full-text search | `app/api/community/search/route.ts` lines 96–97 | MEDIUM |
| Messages and notifications have `limit` param but no pagination cursor or `hasMore` flag | `app/api/messages/`, `app/api/notifications/` | MEDIUM |
| `lib/cache.ts` exists and is fully implemented but is imported nowhere | `lib/cache.ts` | MEDIUM |
| In-memory metrics wipe on every restart | `lib/monitoring.ts` lines 27–31 | MEDIUM |
| No rate limiting anywhere except a single in-memory check in community search | All auth/upload/checkout routes | HIGH |
| No Zod validation on the majority of POST/PUT routes | Wide scope | HIGH |
| `ALLOW_ADMIN_MAINTENANCE` routes have no secondary auth check beyond the env flag | `app/api/admin/` maintenance routes | HIGH |
| Founder delete-data route is hard-delete with no soft delete or undo | `app/api/founder/delete-data/route.ts` | MEDIUM |
| No Stripe Connect implementation. `seller_accounts` table exists and is empty. | Entire codebase | HIGH (pre-money) |

---

## Phase Overview

```
Phase 0 — DB schema verification (before writing any code)
Phase 1 — Critical bugs (before any real users touch the app)
Phase 2 — Pre-money hardening (before real Stripe payments go live)
Phase 3 — Operations & admin completeness (before internal launch)
Phase 4 — Platform stability (before public launch)
Phase 5 — Post-launch features (first 60 days after launch)
```

---

## Phase 0 — Schema Verification
**Goal:** Confirm the live Supabase DB matches what is in the repo SQL files before any code is written.  
**Requires:** MCP database access or Supabase Studio.

### What to check:
- Do all tables referenced in API routes actually exist? (e.g., `seller_accounts`, `license_agreements`, `role_invitations`, `admin_logs`, `leaderboards`, `tournament_*`)
- Do all columns referenced in API code actually exist in the DB? (e.g., `models.owner_id`, `models.price_cents`, `model_comments.is_verified_purchase`, `model_comments.rating`)
- Are the RLS policies from `phase1_rls_policies.sql` applied?
- Are the functions `is_model_published()` and `increment_model_downloads()` deployed?
- Are the correct enum types created? (`model_file_type`, `model_status`)
- What indexes exist on the tables?

**Decision point:** If the DB is ahead of the repo files, we need to reverse-engineer what was applied and write it back into migration files. If behind, we apply missing migrations. Either way this gate must close before Phase 1.

---

## Phase 1 — Critical Bugs
**Goal:** Fix the bugs that would break users or allow abuse on day one.  
**Timeline estimate:** 3–5 days of focused engineering.  
**No new features in this phase.**

### 1.1 — Fix download access gating
**What:** The download route currently allows ANY user to download ANY live model without paying.  
**Where:** `app/api/download/[id]/route.ts`  
**What needs to happen:** Before generating a signed URL, check that the requesting user has a completed order containing this model. Owner bypass is fine. Free/public models (price = 0) are a separate case that needs a product decision.  
**Dependency:** Requires `order_items` and `orders` tables to exist and be populated correctly by the webhook (see 1.2).

### 1.2 — Make Stripe webhook atomic
**What:** The webhook creates an order, order_items, payment, license_agreements, and notifications in separate inserts. If any fails, the order is in a broken partial state with no recovery path.  
**Where:** `app/api/webhooks/stripe/route.ts`  
**What needs to happen:** Wrap all inserts in a Supabase RPC/transaction or use a PostgreSQL stored procedure so the whole batch succeeds or rolls back cleanly. Add error logging with the Stripe session ID for manual recovery.  
**Dependency:** Requires a stored procedure added to the DB schema.

### 1.3 — Fix upload → model_files DB link
**What:** Upload routes store files to Supabase Storage but do not insert a row into `model_files`. The client is expected to call a second endpoint but this handshake is not enforced.  
**Where:** `app/api/upload/route.ts`, `app/api/upload/thumbnail/route.ts`  
**What needs to happen:** Either (a) insert into `model_files` directly inside the upload route when a `model_id` is provided, or (b) enforce that the client must call a register endpoint and that unlinked files are cleaned up on a schedule. A product decision is needed on which approach fits your upload UX flow.

### 1.4 — Fix purchase verification on reviews
**What:** `is_verified_purchase` is hardcoded `false`.  
**Where:** `app/api/models/[id]/reviews/route.ts`  
**What needs to happen:** After the user submits a review, check `order_items` for a completed order containing that model_id for that user. Set the flag accordingly.  
**Dependency:** Requires 1.2 (webhook) to be reliable so orders are actually written.

### 1.5 — Harden admin maintenance routes
**What:** `ALLOW_ADMIN_MAINTENANCE` flag enables powerful schema repair routes with no auth check beyond the env flag. A misconfigured env (e.g., staging settings copied to prod) exposes these routes to anyone.  
**Where:** `app/api/admin/` maintenance routes  
**What needs to happen:** Each maintenance route must also verify the requesting user has FOUNDER role, independent of the flag. Two-factor: flag AND session.

### 1.6 — Remove/replace all debug console.log statements
**What:** Multiple admin and API route files contain `console.log("🔍 ...")` etc. These are not redacted and can leak request data to server logs.  
**What needs to happen:** Replace with calls to the existing structured logger (`lib/logger.ts`). Anything that should not appear in production should be guarded behind `if (process.env.NODE_ENV !== 'production')`.

### 1.7 — Confirm `/placeholder.svg` exists
**What:** Multiple components fall back to `/placeholder.svg` for missing avatars. If the file does not exist in `public/`, users see broken image icons.  
**What needs to happen:** Verify the file exists, add it if missing.

---

## Phase 2 — Pre-Money Hardening
**Goal:** The platform must be safe to accept real payments before this phase closes.  
**Timeline estimate:** 5–8 days.  
**Prerequisite:** Phase 1 complete, Stripe keys confirmed as test-mode.

### 2.1 — Rate limiting on auth, upload, checkout
**What:** No rate limiting exists on the most abuse-prone routes.  
**Routes that must be covered:** `/api/auth/signin`, `/api/auth/signup`, `/api/checkout`, `/api/upload`, `/api/upload/thumbnail`  
**What needs to happen:** Add edge middleware rate limiting. Upstash Ratelimit is the standard choice for Next.js/Vercel. Define limits (e.g., 5 signin attempts per IP per 15 minutes, 10 uploads per user per hour).  
**Note:** One in-memory rate limit already exists in community search — that pattern is not sufficient for production (resets on restart).

### 2.2 — Zod input validation on all POST/PUT routes
**What:** Most API routes accept raw JSON with no schema validation. Malformed payloads can cause unhandled exceptions or unexpected DB writes.  
**Scope:** Every route that accepts a body. Priority order: checkout → upload → auth → community → admin.  
**What needs to happen:** Add a Zod schema at the top of each route handler. If `safeParse` fails, return 400 with the validation errors. No DB calls before validation passes.

### 2.3 — Stripe Connect: seller onboarding
**What:** Creators cannot receive money. This is required before the marketplace can be used commercially.  
**What needs to happen:**
- Stripe Connect onboarding flow (redirect to Stripe Express onboarding URL)
- Store `stripe_account_id` in `seller_accounts` table
- Verify onboarding completion (charges_enabled, payouts_enabled flags from Stripe)
- Creator dashboard shows payout status and Stripe dashboard link

### 2.4 — Stripe Connect: transfer on payment
**What:** When a buyer pays, funds must be split between platform commission and seller payout.  
**What needs to happen:**
- Define commission rate (product decision — e.g., 20% platform, 80% creator)
- In webhook `checkout.session.completed` handler, after order creation, initiate a Stripe Transfer to the creator's connected account
- Store transfer ID in `payments` table for audit
- Handle transfer failures (retry queue or notification to admin)

### 2.5 — End-to-end Stripe test with Stripe CLI
**What:** The webhook flow must be verified with Stripe CLI event forwarding before going live.  
**What needs to happen:**
- `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
- Trigger `checkout.session.completed` event
- Verify: order created, order_items created, download access granted, notification sent, seller transfer initiated
- Document the verified test in `docs/STRIPE_TEST_RESULTS.md`

### 2.6 — Free vs paid model logic
**What:** There is no explicit handling for models with `price_cents = 0`. The download gate (after Phase 1 fix) will block free models from being downloaded unless this case is explicitly handled.  
**Product decision needed:** Should free models require login? Should they track downloads but not require purchase? Define the rule and implement it in the download gate.

---

## Phase 3 — Operations & Admin Completeness
**Goal:** The team can operate, moderate, and monitor the platform without manual DB queries.  
**Timeline estimate:** 5–7 days.  
**Prerequisite:** Phase 1 complete.

### 3.1 — Wire moderation decision UI
**What:** The moderation dashboard shows flagged content but action buttons are not connected to the decision API.  
**Where:** `components/admin/ModerationDashboard.tsx`  
**What needs to happen:** Connect "Approve", "Reject", "Request Changes" buttons to `POST /api/admin/moderation/decisions`. Display confirmation feedback. Update queue count after decision.

### 3.2 — Connect creator analytics to real data
**What:** `BasicAnalytics.tsx` displays mock numbers.  
**What needs to happen:** Wire the component to `/api/models/[id]/analytics`. Define what metrics are shown: views, downloads, revenue, review count, rating average. The `model_views` and `model_downloads` tables exist and are being written to — they just need to be read.

### 3.3 — Persistent monitoring
**What:** Performance metrics and error logs reset on every restart.  
**Where:** `lib/monitoring.ts`  
**What needs to happen:** Decide on a persistence strategy. Options: (a) write metrics to a Supabase table on a flush interval, (b) integrate an external service (Axiom, Datadog, Logtail). The structured logger (`lib/logger.ts`) is already in place — this is about where logs go, not how they're formatted.

### 3.4 — Email notification service
**What:** No transactional emails are sent for any marketplace event. The `email_preferences` table exists.  
**Events that need emails (minimum set):**
  - Order confirmation (buyer receives receipt)
  - Download ready (buyer can access files)
  - New review on your model (creator)
  - Role change (promotion / demotion)
  - Moderation decision on your model (creator)
**What needs to happen:** Integrate a transactional email provider (Resend is the current standard for Next.js). Wire the trigger points in the webhook handler and relevant API routes.

### 3.5 — Founder delete-data: add soft delete
**What:** The founder data management route does hard deletes with cascades. There is no undo.  
**Where:** `app/api/founder/delete-data/route.ts`  
**What needs to happen:** Add a `deleted_at` column and soft-delete pattern, or at minimum require a confirmation token and add a 24-hour hold before permanent deletion.

---

## Phase 4 — Platform Stability
**Goal:** The platform can handle real traffic and can be tested before each deploy.  
**Timeline estimate:** 7–10 days (can run in parallel with Phase 3).  
**Prerequisite:** Phase 1 complete.

### 4.1 — Integration tests: auth flow
**What:** No integration tests exist for signup, login, session expiry, or token refresh.  
**What needs to be covered:** Signup happy path, duplicate email rejection, display name uniqueness, login success, login with wrong password, session cookie set correctly.

### 4.2 — Integration tests: checkout + download
**What:** This is the most important business flow and has zero test coverage.  
**What needs to be covered:** Add to cart → checkout session created → webhook fires → order written → download route returns signed URL → download tracking incremented.

### 4.3 — Integration tests: RBAC enforcement
**What:** Role-based access must be verified to actually block low-privilege users from high-privilege routes.  
**What needs to be covered:** BUYER cannot call moderation routes, CREATOR cannot call admin routes, MODERATOR cannot call role management routes, unauthenticated user cannot call any protected route.

### 4.4 — PostgreSQL full-text search indexes
**What:** Community search uses `ILIKE` which will be slow at scale.  
**Where:** `db/` migration files  
**What needs to happen:** Add a migration that creates `tsvector` columns and `GIN` indexes on `community_threads`, `community_blogs`, `tutorials`. Update the search route to use `to_tsquery` / `websearch_to_tsquery`.

### 4.5 — Pagination: messages and notifications
**What:** Both routes fetch records with a `limit` but no cursor/offset and no `hasMore` flag in the response.  
**What needs to happen:** Add `page` or `cursor` param, return `{ data, hasMore, total }` in the response shape.

### 4.6 — Apply caching layer to list routes
**What:** `lib/cache.ts` is fully built but imported nowhere.  
**What needs to happen:** Apply to: marketplace listing, community threads list, leaderboard, model detail (public read). Define cache TTLs and invalidation triggers (e.g., invalidate model cache on publish/unpublish).

---

## Phase 5 — Post-Launch Features
**Goal:** Feature completion for a full marketplace experience.  
**Timeline estimate:** Ongoing, sprint-by-sprint after launch.  
**Prerequisite:** Phases 1–3 complete, platform live.

### 5.1 — Refund handling
**What:** No webhook branch handles `charge.refunded` or `payment_intent.canceled`.  
**What needs to happen:** Webhook handler must: update order status to `refunded`, revoke download access, reverse seller transfer (if applicable), notify buyer and creator.

### 5.2 — Invoice/receipt generation
**What:** Buyers have no downloadable receipt.  
**What needs to happen:** Generate a PDF receipt (or use Stripe's hosted receipt URL already embedded in the session) and surface it on the order detail page.

### 5.3 — License agreement UX
**What:** `license_agreements` table and FK are in the schema and get written by the webhook (hardcoded `'personal'`), but creators cannot set a license on their model and buyers cannot read it before purchasing.  
**What needs to happen:** Add license type selector to model upload/edit. Display license on product page. Add "I agree to the license terms" checkbox to checkout flow.

### 5.4 — Achievements UI
**What:** `achievements` table, `user_achievements` table, and `GET /api/community/achievements` all exist. No UI.  
**What needs to happen:** Add achievement badges to user profiles and a dedicated achievements page.

### 5.5 — Email digests and community notifications
**What:** Beyond transactional emails (Phase 3.4), community activity digests (weekly top threads, new tutorials, leaderboard updates) are a retention feature.

### 5.6 — Search improvements
**What:** After Phase 4.4 adds full-text indexes, consider adding: faceted filtering (price range, format type, polygon count), relevance ranking, typo tolerance.

---

## Release Checklist

This is the gate list for each phase. Nothing moves to the next phase until all checkboxes are cleared.

---

### Gate: Phase 0 Complete
- [ ] Database schema verified against repo SQL files (requires DB access)
- [ ] All tables referenced in API routes confirmed to exist
- [ ] All columns referenced in API code confirmed to exist with correct types
- [ ] RLS policies confirmed active
- [ ] DB functions (`is_model_published`, `increment_model_downloads`) confirmed deployed
- [ ] Enum types (`model_file_type`, `model_status`) confirmed
- [ ] Any drift documented and migration files updated to match reality
- [ ] Stripe mode (test vs live) confirmed and documented

---

### Gate: Phase 1 Complete (Safe for Internal Users)
- [ ] Download route checks purchase before generating signed URL (1.1)
- [ ] Stripe webhook confirmed atomic — tested with partial failure scenario (1.2)
- [ ] Upload routes insert into `model_files` table (1.3)
- [ ] `is_verified_purchase` cross-references `order_items` (1.4)
- [ ] Admin maintenance routes require FOUNDER session + env flag (1.5)
- [ ] All `console.log` debug statements replaced with structured logger (1.6)
- [ ] `/placeholder.svg` confirmed present in `public/` (1.7)
- [ ] `npm run type-check` passes with zero errors
- [ ] `npm run lint` passes with zero warnings
- [ ] `npm run test:smoke` passes
- [ ] `npm run build` succeeds (no TypeScript build errors)
- [ ] All existing smoke tests still pass after changes

---

### Gate: Phase 2 Complete (Safe for Real Payments)
- [ ] Rate limiting active on: signin, signup, checkout, upload (2.1)
- [ ] Zod validation on all POST/PUT routes — confirmed via code review (2.2)
- [ ] Stripe Connect onboarding flow implemented (2.3)
- [ ] `seller_accounts.stripe_account_id` populated for at least one test creator account
- [ ] Transfer on payment implemented with commission split defined (2.4)
- [ ] End-to-end Stripe CLI test completed and documented (2.5)
  - [ ] `checkout.session.completed` → order created
  - [ ] `checkout.session.completed` → order_items created
  - [ ] `checkout.session.completed` → download access granted (signed URL works)
  - [ ] `checkout.session.completed` → notification sent to buyer
  - [ ] `checkout.session.completed` → seller transfer initiated
- [ ] Free vs paid model download logic defined and implemented (2.6)
- [ ] Stripe webhook secret rotated and set in production env
- [ ] All Phase 1 gates still passing

---

### Gate: Phase 3 Complete (Safe for Internal Launch)
- [ ] Moderation dashboard: approve/reject/request-changes buttons call the decision API (3.1)
- [ ] Moderation dashboard: queue count updates after decision
- [ ] Creator analytics: views, downloads, revenue, review count showing real data (3.2)
- [ ] Monitoring: metrics and error logs persist across restarts (3.3)
- [ ] Email: order confirmation sent to buyer (3.4)
- [ ] Email: download ready notification sent to buyer (3.4)
- [ ] Email: moderation decision notification sent to creator (3.4)
- [ ] Founder delete-data: soft delete or confirmation hold implemented (3.5)
- [ ] `ALLOW_DEV_TEST_ROUTES` confirmed `false` (or unset) in production env
- [ ] `ALLOW_ADMIN_MAINTENANCE` confirmed `false` (or unset) in production env
- [ ] No placeholder or mock data visible to any non-admin user
- [ ] All Phase 1 + 2 gates still passing

---

### Gate: Phase 4 Complete (Safe for Public Launch)
- [ ] Auth integration tests: signup, login, session, error cases (4.1)
- [ ] Checkout + download integration test (end-to-end) (4.2)
- [ ] RBAC enforcement tests: at least 5 role/route boundary checks (4.3)
- [ ] Full-text search migration applied to DB (4.4)
- [ ] Messages pagination: `page`/`cursor` param, `hasMore` in response (4.5)
- [ ] Notifications pagination: same (4.5)
- [ ] Cache applied to marketplace listing, community threads, leaderboard (4.6)
- [ ] Load test or manual stress check on checkout and upload routes
- [ ] Security headers verified (CSP, nosniff, referrer-policy) in production
- [ ] Supabase RLS policies audited (confirm no row-level bypass exists)
- [ ] All env vars confirmed set in production (no defaults relied upon)
- [ ] Docker build tested end-to-end on a clean machine
- [ ] Rollback procedure tested (`docs/ROLLBACK_CHECKLIST.md`)
- [ ] All Phase 1 + 2 + 3 gates still passing

---

### Ongoing After Launch (Phase 5 Tracking)
- [ ] Refund webhook branch implemented (5.1)
- [ ] Order detail page shows receipt or Stripe-hosted invoice link (5.2)
- [ ] License type selectable on model upload (5.3)
- [ ] License displayed on product page (5.3)
- [ ] License agreement required at checkout (5.3)
- [ ] Achievements UI on user profiles (5.4)
- [ ] Transactional email coverage expanded to: new review, role change (3.4 follow-up)

---

## What I Need From You to Complete Phase 0

To check the actual live database state against the repo I need one of the following:

1. **MCP database access** — if you can provide the Supabase connection string or enable MCP tools, I can run the schema diff queries directly.
2. **Supabase Studio export** — from Supabase Studio → Database → Schema, export the current schema and share it here. I'll diff it against the SQL files.
3. **`supabase db diff`** — if the local Supabase CLI is configured, run `supabase db diff` and paste the output. That shows exactly what is in the remote DB vs the local schema.

Without one of these, Phase 0 remains open and Phase 1 estimates may be wrong if tables or columns assumed by the fix work don't exist.
