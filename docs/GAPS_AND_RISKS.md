# TVS Cube — Gaps, Risks & Issues
**Date:** 2026-05-13  
**Branch:** MP-Enterprise-Dev  
**Prepared by:** Codebase Audit (Claude Code)

---

## How to Read This Document

Gaps are grouped by severity: **Critical** (blocks launch or causes data/money loss), **High** (degrades trust or correctness), **Medium** (notable but won't break core flows), **Low** (polish / future work).

---

## Critical

### 1. Stripe Webhook → Order Confirmation Flow Is Incomplete
**File:** `app/api/webhooks/stripe/route.ts`  
**Risk:** A buyer pays, Stripe fires `checkout.session.completed`, but the handler may not reliably update order status, grant download access, or record payment. Customer pays, gets nothing, support ticket.  
**What needs to happen:** The webhook handler must atomically: mark the order `PAID`, link `order_items` to the relevant models, and make downloads accessible. This needs an end-to-end test with Stripe CLI's `stripe trigger checkout.session.completed`.

---

### 2. Purchase Verification Is Hard-Coded `false` on All Reviews
**File:** `app/api/models/[id]/reviews/route.ts`  
**Code:** `is_verified_purchase: false // TODO: Implement purchase verification`  
**Risk:** Any user can post a "verified purchase" review on any model without buying it. This breaks buyer trust in ratings.  
**Fix:** Cross-reference `order_items` for the reviewing user and model before setting the flag.

---

### 3. No Rate Limiting on Any API Route
**Risk:** The entire API surface — auth endpoints, upload, checkout, messaging — is open to abuse. A brute-force attack on `/api/auth/signin`, a flood of upload requests, or a comment-spam bot has no server-side resistance.  
**Fix:** Add middleware rate limiting (e.g., `upstash/ratelimit` or Vercel's edge middleware) at minimum on auth, upload, and checkout routes. Supabase also supports rate limiting on the auth side.

---

### 4. No Input Validation (Zod) on the Majority of API Routes
**Risk:** Many API routes accept arbitrary JSON bodies without schema validation. Malformed payloads can cause unhandled exceptions, unexpected database writes, or type coercion bugs.  
**Scope:** Spot-checked routes like `/api/community/threads`, `/api/messages`, `/api/orders` lack a Zod parse step at the top.  
**Fix:** Each `POST`/`PUT` route should `schema.safeParse(await req.json())` and return 400 on failure before touching the database.

---

## High

### 5. Seller Payouts / Stripe Connect — Entirely Missing
**Risk:** When a buyer pays, the seller receives nothing. The `seller_accounts` table exists and is ready, but there is no Stripe Connect onboarding flow, no connected account ID stored, no transfer-on-capture logic, and no commission calculation.  
**Impact:** The platform cannot be used by real creators to earn money.  
**Estimate:** 2–3 days of work (Connect onboarding, transfer webhooks, payout dashboard).

---

### 6. Creator Analytics Dashboard Uses Hard-Coded Mock Data
**File:** `components/dashboard/BasicAnalytics.tsx` (noted with explicit comment to "connect to real endpoints")  
**Risk:** Creators see fabricated numbers. This is misleading and will surface immediately in real use.  
**Fix:** Wire the component to `/api/models/[id]/analytics` and `/api/admin/analytics` for aggregates.

---

### 7. Admin Moderation Decision Workflow Has UI TODOs
**File:** `components/admin/ModerationDashboard.tsx`  
**TODOs:**
- `// TODO: Open flag review modal or navigate to model`
- `// TODO: Mark flag as 'investigating' and open detailed view`  
**Risk:** Moderators can see flagged content but cannot act on it from the UI. The API for decisions exists (`/api/admin/moderation/decisions`) but the UI does not call it.  
**Fix:** Wire the action buttons to the decision API; implement the review modal.

---

### 8. In-Memory Monitoring — Data Lost on Every Restart
**File:** `lib/monitoring.ts`  
**Risk:** Performance metrics (slow queries, error rates, response times) are stored only in process memory. A deploy, crash, or scale-out event wipes all history. You have no visibility into what happened before a restart.  
**Fix:** Persist critical metrics to Supabase or export to an external service (Datadog, Grafana, Axiom) before launch.

---

### 9. Nearly Zero API or Integration Test Coverage
**Risk:** With 100+ API endpoints, the only test coverage is 8 smoke tests and 5 unit tests. Changes to shared utilities, database schema, or auth flows could silently break routes that are never exercised by tests.  
**Priority test targets:**
- Auth signup/login/session flow
- Checkout session creation + webhook confirmation
- Model upload + signed URL generation
- Download access after purchase
- RBAC — test that low-privilege roles cannot hit high-privilege endpoints

---

### 10. `ALLOW_ADMIN_MAINTENANCE` Env Flag Enables Dangerous Schema Repair APIs
**File:** `lib/env/flags.ts`, `app/api/admin/` maintenance routes  
**Risk:** If this flag is accidentally left enabled in production (e.g., copied from a staging `.env`), it exposes schema repair and data-purge APIs to anyone who can reach the server. There is no secondary auth check in those routes beyond the flag.  
**Fix:** These routes should require FOUNDER-level session authentication in addition to the flag, so a misconfigured flag alone is insufficient.

---

### 11. No Email Notification Service Wired Up
**Risk:** The `email_preferences` table and opt-in/out schema exist, but no transactional email service (Resend, Sendgrid, Postmark) is integrated. Users never receive purchase confirmations, download receipts, password-reset emails (beyond Supabase's default), or community activity digests.  
**Impact:** Supabase's default auth emails exist, but all marketplace-specific triggers are silent.

---

## Medium

### 12. Achievements System — Table + API Exist, No UI
**Tables:** `achievements`  
**API:** `GET /api/community/achievements`  
**Risk:** Not a launch blocker, but if achievements are part of the user-facing feature set they need UI before any marketing around them.

---

### 13. Debug Logging (Emoji Console Statements) in Production Code
**Scope:** Several admin and API route files contain `console.log("🔍 ...")`, `console.log("✅ ...")` etc.  
**Risk:** These are not redacted, not structured, and may leak sensitive request data to server logs (e.g., Vercel logs, Supabase function logs). They should be replaced with the project's structured logger (`lib/logger.ts`).

---

### 14. `/placeholder.svg` Referenced as Avatar Fallback — May Not Exist
**Risk:** Multiple components fall back to `/placeholder.svg` for missing avatars. If this file is absent from `public/`, users see broken image icons throughout the app. Needs verification and either adding the file or using an inline fallback.

---

### 15. Dev/Test Routes Do Not Require Authentication
**Files:** `/test-authedfetch`, `/test-cookies`, `/test-phase1`, `/test-phase3`, `/blocks`  
**Risk:** Even with `ALLOW_DEV_TEST_ROUTES=true`, these pages are open to any visitor. They may expose internal state or test utilities without requiring a logged-in session. Add a server-side auth check (redirect to `/auth` if not logged in) as a baseline even in dev mode.

---

### 16. Community Moderation Decision Workflow — Reports Table Populated, But No Resolution Loop
**Risk:** Users can submit content reports via `/api/community/reports`. Those reports land in `content_flags`. But the full moderator → review → decision → notification loop is not implemented end-to-end. Reports pile up with no resolution mechanism visible to staff.

---

### 17. Caching Layer Underused
**File:** `lib/cache.ts` exists but is not imported in most API routes.  
**Risk:** High-traffic routes (marketplace listing, community threads, leaderboards) hit Supabase on every request. Under load this will be slow and expensive. The cache abstraction is built — it just needs to be applied.

---

### 18. Full-Text Search Has No Index Tuning
**Risk:** The community search endpoint queries across threads, blogs, and tutorials. Without `GIN` or `tsvector` indexes on the relevant columns, this will degrade significantly as content grows. Needs a migration to add proper PostgreSQL full-text indexes.

---

## Low

### 19. No Refund Handling
**Risk:** No API route or webhook branch handles Stripe `charge.refunded` or `payment_intent.canceled`. If a refund is issued in Stripe Dashboard, the order record in the database remains `PAID`, the buyer retains download access, and the creator's payout (when implemented) is never reversed.

---

### 20. No Invoice Generation
**Risk:** Buyers have no way to download a purchase receipt or invoice. This is a common expectation in marketplace purchases and becomes a compliance requirement in some regions.

---

### 21. License Agreements Table Exists — Unused
**Table:** `license_agreements`  
**Risk:** Creators may want per-model license terms. The schema is ready but there is no UI for creators to attach a license, no display on the product page, and no acceptance-on-purchase gate.

---

### 22. No Pagination on Messaging or Notifications
**Risk:** As a user's message history or notification count grows, API responses for `/api/messages`, `/api/notifications` will fetch all records at once. Needs cursor-based or offset pagination.

---

### 23. Some Generic API Error Messages
**Risk:** Responses like `{ error: "Failed to create user profile" }` give no actionable detail. While frontend-facing errors should be generic for security, server-side logs should include the full error context (they often don't in the current routes, relying on `console.error` instead of the structured logger).

---

## Launch Checklist (Derived from Gaps)

### Must-Fix Before Any Real Users

- [ ] Stripe webhook: complete `checkout.session.completed` → order confirmation + download unlock
- [ ] Purchase verification: cross-reference `order_items` before setting `is_verified_purchase`
- [ ] Rate limiting: at minimum on `/api/auth/signin`, `/api/auth/signup`, `/api/checkout`, `/api/upload`
- [ ] Zod validation on all `POST`/`PUT` API routes
- [ ] `ALLOW_ADMIN_MAINTENANCE` routes: add FOUNDER-level auth check in addition to the env flag
- [ ] Creator analytics: remove mock data, wire to real endpoints
- [ ] Replace all `console.log` debug statements with structured logger calls
- [ ] Confirm `/placeholder.svg` exists in `public/`

### Must-Fix Before Accepting Money From Creators

- [ ] Stripe Connect onboarding for sellers
- [ ] Transfer / payout on order confirmation
- [ ] Commission calculation logic

### Should Fix Before Public Launch

- [ ] Admin moderation UI: wire decision modal to API
- [ ] Email notifications (transactional mail service)
- [ ] Persistent monitoring (metrics + error export)
- [ ] Integration tests for auth, checkout, upload, download, RBAC
- [ ] Full-text search GIN indexes migration
- [ ] Community moderation resolution loop

### Nice to Have (Post-Launch)

- [ ] Achievements UI
- [ ] Refund handling webhook branch
- [ ] Invoice/receipt generation
- [ ] License agreement UX
- [ ] Pagination on messages and notifications
- [ ] Apply caching layer to high-traffic list routes
