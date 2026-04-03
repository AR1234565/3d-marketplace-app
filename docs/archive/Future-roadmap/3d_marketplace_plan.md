
# 3D Marketplace Phase-Wise Development Plan (For Cursor Execution)

**Generated:** 2025-10-28 15:23

This document provides a detailed, phased roadmap for Cursor to understand and execute next development steps for the 3D Marketplace project. Each phase includes objectives, implementation priorities, SQL migrations, API routes, and best-practice notes aligned with enterprise-level standards.

---

## 🧩 Phase 1 — Critical Foundations (Urgent Fixes & MVP E-Commerce)

### 🎯 Objective
Establish working commerce and checkout flow, enforce security standards, and add essential observability.

### 🔹 Subphase 1.1 — Cart & Checkout (MVP)
**Goal:** Implement user carts, checkout sessions, and orders tracking.

**Tasks for Cursor:**
1. Create new Supabase tables:
   - `carts`, `cart_items`, `orders`, `order_items`, `payments`
   - Apply RLS policies to restrict access to owners only.
2. Build new API routes:
   - `/api/cart` → CRUD operations for cart items.
   - `/api/checkout` → Initialize Stripe Checkout Session.
   - `/api/orders` → View previous purchases.
   - `/api/webhooks/stripe` → Handle Stripe payment updates.
3. Update UI components for Cart & Orders tabs in dashboard.
4. Restrict model downloads to only paid or free models.
5. Add price fields to `models` table if missing (price_cents, is_free).

### 🔹 Subphase 1.2 — Security & Stability
**Goal:** Protect endpoints, improve reliability, and track user actions.

**Tasks for Cursor:**
1. Integrate rate limiting with `@upstash/ratelimit` or Redis.
2. Add anti-virus scanning for uploads.
3. Create an `audit_logs` table and log moderation + admin events.
4. Setup Sentry for error logging and PostHog for user analytics.
5. Verify `.gitignore` excludes `.next/` and sensitive folders.

### 🔹 Subphase 1.3 — Search MVP
**Goal:** Enable performant search and discovery of models.

**Tasks for Cursor:**
1. Integrate **Meilisearch** or **Algolia**.
2. Create `/api/search` endpoint with keyword, tags, sort, and pagination.
3. Update UI search bar to connect with backend.
4. Index `models` data automatically on model create/update/delete.

---

## ⚙️ Phase 2 — Messaging, Notifications, and Realtime

### 🎯 Objective
Establish social & collaboration features with Supabase Realtime integration.

### 🔹 Subphase 2.1 — Messaging
**Tasks for Cursor:**
1. Create tables: `conversations`, `conversation_participants`, `messages`.
2. Create APIs:
   - `/api/messages` → list messages
   - `/api/messages/[conversationId]` → conversation detail
   - `/api/messages/send` → send message
3. Integrate Supabase Realtime for live message updates.

### 🔹 Subphase 2.2 — Enhanced Notifications
**Tasks for Cursor:**
1. Extend notification system to support message alerts and order confirmations.
2. Add `/api/notifications/settings` to toggle notification types per user.

---

## 💰 Phase 3 — Creator Payouts & Licensing

### 🎯 Objective
Enable revenue generation for creators and handle licensing.

### 🔹 Subphase 3.1 — Stripe Connect Integration
**Tasks for Cursor:**
1. Setup Stripe Express onboarding for creators.
2. Add tables: `seller_accounts`, `payouts`, `transactions`.
3. Update order webhook to create payout entries.

### 🔹 Subphase 3.2 — Licensing System
**Tasks for Cursor:**
1. Add table `licenses` with fields: type, terms, url, model_id.
2. Create `/api/models/[id]/license` route.
3. Attach license info to model detail pages.
4. Add watermark or preview protection for free users.

---

## 🚀 Phase 4 — Background Jobs & Search Intelligence

### 🎯 Objective
Automate heavy-lift tasks, improve performance, and enhance recommendations.

### 🔹 Subphase 4.1 — Background Workers
**Tasks for Cursor:**
1. Integrate **Inngest** or **QStash** for async jobs.
2. Automate:
   - Thumbnail generation
   - Virus scanning
   - Search indexing
   - Email notifications

### 🔹 Subphase 4.2 — Intelligent Search & Recommendations
**Tasks for Cursor:**
1. Enhance Meilisearch schema to include trending tags, views, favorites.
2. Add `/api/analytics/trending` endpoint.
3. Build “Trending” and “For You” tabs on homepage.

---

## 🧠 Phase 5 — Enterprise & Compliance Layer

### 🎯 Objective
Prepare project for enterprise deployments, compliance, and long-term scaling.

**Tasks for Cursor:**
1. Implement feature flags (Unleash/LaunchDarkly).
2. Add GDPR/CCPA endpoints for data export & delete.
3. Create scheduled DB backups and storage lifecycle policies.
4. Introduce multi-tenant support for studios/organizations.
5. Add CI tests for migrations and RLS integrity.
6. Add unit & integration tests via Playwright or Vitest.
7. Perform final audit: roles, RLS, triggers, and Supabase storage rules.

---

## 🔧 Supporting Files to Create

- `/db/sql/create_commerce_schema.sql`
- `/db/sql/rls_policies_commerce.sql`
- `/db/sql/create_messages_schema.sql`
- `/app/api/cart/route.ts`
- `/app/api/checkout/route.ts`
- `/app/api/orders/route.ts`
- `/app/api/messages/route.ts`
- `/app/api/messages/[conversationId]/route.ts`
- `/app/api/licenses/route.ts`
- `/lib/stripe.ts`
- `/lib/meilisearch.ts`
- `/utils/ratelimit.ts`
- `/components/ui/cart`, `/components/ui/orders`, `/components/ui/messages`

---

## 🧭 Phase Priorities Summary

| Phase | Focus | Priority | Duration | Dependencies |
|-------|--------|-----------|-----------|---------------|
| 1 | Checkout + Security + Search | 🔥 Critical | 2–3 weeks | Supabase & Stripe |
| 2 | Messaging + Notifications | ⚙️ High | 2–3 weeks | Supabase Realtime |
| 3 | Creator Payouts + Licensing | 💰 High | 3 weeks | Stripe Connect |
| 4 | Background Jobs + Search AI | 🚀 Medium | 3 weeks | Meilisearch, Inngest |
| 5 | Enterprise & Compliance | 🧠 Long-term | Ongoing | All prior phases |

---

## ✅ Final Notes for Cursor
- Always verify migrations with `verify_phaseX_setup.sql` after each phase.
- Follow code style of existing API handlers.
- Use consistent error responses: `NextResponse.json({{ error: '...', status: 400 }})`.
- Update `/doc/CHANGELOG.md` after every major push.
- Ensure `.env.example` is synced with any new secrets (Stripe, Meilisearch, Sentry).

---
