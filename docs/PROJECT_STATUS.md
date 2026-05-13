# TVS Cube — Project Status Report
**Date:** 2026-05-13  
**Branch:** MP-Enterprise-Dev  
**Prepared by:** Codebase Audit (Claude Code)

---

## Overall Assessment

The project is a full-stack 3D model marketplace (Next.js 14 + Supabase + Stripe) with community features, role-based access control, admin moderation, and creator tools. The architecture is solid, the documentation is excellent, and the core marketplace loop is nearly production-ready. Ancillary systems (analytics, payouts, admin workflows) need completion before a live launch.

**Rough production readiness by domain:**

| Domain | Readiness |
|--------|-----------|
| Core marketplace (browse, upload, buy) | 85–90% |
| Auth & RBAC | 95% |
| Community features | 85% |
| Payments & checkout | 65% |
| Creator analytics | 40% |
| Admin moderation | 60% |
| Testing coverage | 25% |

---

## What Is Done and Should Work Fine

### Authentication & User Management
- Email/password signup and login via Supabase Auth
- Session management in Next.js middleware (cookies, request-ID injection)
- OAuth callback handler in place
- Password reset / forgot-password flows (all three variants)
- Display name: unique, one-time-change policy enforced at DB level, optional at signup, settable via dropdown
- Server-side auth helpers (`lib/authServer.ts`, `lib/supabaseServer.ts`) consistent across API routes
- Startup env validation via `instrumentation.ts` — server refuses to start with missing secrets
- Feature-flag gating for dev/test routes (`ALLOW_DEV_TEST_ROUTES`, `ALLOW_ADMIN_MAINTENANCE`)

### Role-Based Access Control (RBAC)
- 7-tier role hierarchy: FOUNDER → SUPER_ADMIN → SUPER → ADMIN → MODERATOR → CREATOR → BUYER
- Full permission matrix in `lib/permissions.ts` (374 lines) covering moderation, user management, system admin, and role voting
- Role invitation and voting system (invite → vote → promote/demote) with dedicated API routes
- Row-Level Security (RLS) policies enforced at the database layer

### Marketplace Core
- Model listing page (`/marketplace`) with filters, search, tag browsing
- Product detail page with 3D viewer, comments, reviews
- Model upload: supports .glb, .gltf, .obj, .fbx, .zip up to 50 MB
- Thumbnail upload: .png/.jpg/.jpeg/.webp up to 5 MB
- Filename sanitization, MIME + extension validation
- Supabase Storage with organized paths (`creator_id/model_id/file_type/filename`)
- Signed URLs: 1-hour for viewer/thumbnails, 15-minute for downloads
- Open-redirect prevention: signed URL host validation in smoke tests
- Model status lifecycle: DRAFT → LIVE → ARCHIVED (publish/unpublish API routes)
- Download tracking (`model_downloads` table, `lib/downloadTracker.ts`)
- View tracking (`model_views` table)
- Favorites (heart toggle, persisted in `comment_likes` polymorphic table)

### Shopping & Orders
- Persistent shopping cart (`carts` / `cart_items` tables, API routes)
- Stripe checkout session creation with line items, customer email, metadata
- Order history (`/orders`) and order detail (`/orders/[id]`)
- `order_items` table with correct schema

### Community Features
- Discussion threads: create, edit, like, bookmark, comment
- Blog posts: full CRUD, like, bookmark
- Tutorials: creation, reading, progress tracking per user
- Community search (full-text across threads/blogs/tutorials)
- Leaderboard rankings
- Achievements table and API
- Content reporting (`community/reports` API)

### User & Social
- Public user profiles (`/users/[userId]`)
- Follow/unfollow users
- User blocking (`user_blocks` table, `/api/blocks`)
- Direct messaging: conversations + message threads (real-time-ready with Supabase subscriptions)
- Notification center: per-type notifications, mark-read, mark-all-read

### Admin & Moderation
- Moderation dashboard UI (`/admin/moderation`)
- Content flagging API (`/api/admin/moderation/flags`)
- Moderation queue and bulk operations API
- Community analytics page (`/admin/community-analytics`)
- Founder data management tools (`/founder/data-management`)

### Infrastructure & DevOps
- Multi-stage Docker build (Node 20 Alpine, production-optimised)
- Linux server deployment docs and `deploy/deploy.sh`
- Nginx reverse proxy config
- Systemd service support
- Local Supabase management scripts (`supabase:start/stop/status`)
- `.env.example` documents every variable
- Security headers configured in `next.config.mjs` (nosniff, referrer-policy, permissions-policy)

### Logging & Monitoring
- Structured JSON logger (`lib/logger.ts`): levels, timestamps, scopes, request-ID propagation, sensitive-data redaction
- In-memory performance metrics: slow-query detection (>1s), error log aggregation, response-time averages
- Request ID on every request via middleware

### Documentation
- `QUICK_START.md` — setup guide
- `DEVELOPER_HANDBOOK.md` — architecture overview
- `API_FEATURE_INDEX.md` — all 100+ routes indexed by domain
- `PURCHASE_STATE.md` — buyer entitlement logic
- `STRIPE_SETUP_GUIDE.md` — payment integration steps
- `REALTIME_SETUP_INSTRUCTIONS.md` — messaging/notifications
- `RELEASE_CHECKLIST.md`, `ROLLBACK_CHECKLIST.md`, `MIGRATION_CHECKLIST.md`
- `INCIDENT_TRIAGE.md`, `RUNBOOKS.md`, `SMOKE.md`
- `STABILIZATION_BASELINE.md` — closure record

### Testing (what exists)
- Vitest configured (`vitest.config.ts`)
- `lib/purchaseState.test.ts` — 5 unit tests for buyer entitlement logic (owner vs buyer edge cases covered)
- `lib/smoke/release-smoke.test.ts` — 8 smoke-test suites covering route flags, signed-URL host validation, order contract mapping

---

## Feature Completeness at a Glance

| Feature | Status | Notes |
|---------|--------|-------|
| Signup / Login / Logout | Done | Email + password, session cookie |
| Password reset flows | Done | Forgot, reset, callback |
| Display names | Done | Unique, one-time change |
| 3D model browse & search | Done | Filters, tags, pagination |
| Model upload | Done | 5 formats, validation, signed storage |
| Model detail + viewer | Done | Comments, reactions, signed viewer URL |
| Shopping cart | Done | Persistent, add/remove |
| Stripe checkout session | Done | Line items, customer email |
| Order history & detail | Done | Order + line-item records |
| Model download (signed URL) | Done | 15-min expiry, download tracking |
| Favorites | Done | Toggle, persisted |
| Community threads | Done | CRUD, like, bookmark, comment |
| Community blogs | Done | CRUD, like, bookmark |
| Community tutorials | Done | CRUD, progress tracking |
| Community search | Done | Full-text |
| Direct messaging | Done | Conversations + messages, realtime-ready |
| Notifications | Done | Per-type, mark-read |
| User profiles & follows | Done | Public profiles, follow/unfollow |
| User blocking | Done | Block/unblock |
| RBAC + permission matrix | Done | 7 roles, full matrix |
| Role invitation & voting | Done | Full workflow |
| Content flagging (UI + API) | Done | Reports table + queue API |
| Structured logging | Done | JSON, request IDs, redaction |
| Docker build | Done | Multi-stage, production |
| Linux deployment | Done | Scripts, systemd, nginx |
| Env validation on startup | Done | Fail-fast via instrumentation |
| Smoke tests | Done | Critical contract paths |
| Stripe webhook handler | Partial | Handler exists, confirmation flow incomplete |
| Creator analytics | Partial | Dashboard UI exists, data is mock |
| Admin moderation decisions | Partial | API ready, UI flow incomplete |
| Seller payouts | Not started | Table exists, no Stripe Connect |
| Purchase verification | Not done | Hard-coded `false` in reviews |
| Email notifications | Not started | Preferences table exists, no mail service |
| Achievements UI | Not started | Table + API exist, no UI |
| Integration / E2E tests | Not done | Only smoke + unit tests |
