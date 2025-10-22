-- ALTERNATIVE FIX: Update API routes to work with current schema
-- This file documents the changes needed if we don't want to modify the database

-- Current profiles table has these columns:
-- id, email, role, created_at, updated_at, display_name, company, social_links, 
-- verification_status, total_models, total_sales, total_earnings, last_active,
-- avatar_url, display_name_set_during_signup, admin_role_id, role_granted_by, 
-- role_granted_at, is_active, last_active_at

-- API Routes that need to be updated:
-- 1. app/api/me/route.ts - Remove first_name, last_name from select
-- 2. app/api/admin/users/route.ts - Remove first_name, last_name from select  
-- 3. app/api/admin/roles/pending/route.ts - Update foreign key joins
-- 4. app/api/admin/roles/promote/route.ts - Remove first_name, last_name from select
-- 5. app/api/admin/roles/demote/route.ts - Remove first_name, last_name from select

-- Components that expect first_name/last_name:
-- 1. components/model-comments.tsx
-- 2. components/model-reviews.tsx
-- 3. Any other components that display user names

-- The fix would involve:
-- 1. Using display_name instead of first_name + last_name
-- 2. Updating TypeScript types to match actual schema
-- 3. Updating all API responses to use display_name
-- 4. Updating all components to use display_name for user names

