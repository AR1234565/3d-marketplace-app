-- 3D Marketplace — public schema
--
-- GENERATED FILE — do not hand-edit. Regenerate with:
--   python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql
--
-- Source: the live Supabase project (ref abwoinsnezjckwwndwld), public schema only.
--
-- Purpose: the table definitions for models, model_files and 13 other core
-- tables were never committed, which made this project impossible to rebuild
-- from a fresh clone. See docs/INCIDENTS.md (INC-001).
--
-- Apply order matters: extensions -> enums -> tables -> constraints ->
-- indexes -> foreign keys -> functions -> triggers -> views -> RLS/policies.

-- Extensions
create extension if not exists "pg_graphql";
create extension if not exists "pg_stat_statements";
create extension if not exists "pgcrypto";
create extension if not exists "supabase_vault";
create extension if not exists "uuid-ossp";

-- Enums
create type public."model_file_type" as enum ('original', 'optimized', 'thumbnail', 'texture');

-- Tables (53)
create table if not exists public."achievements" (
  "id" uuid default gen_random_uuid() not null,
  "achievement_type" text not null,
  "name" text not null,
  "description" text,
  "icon_url" text,
  "points" integer default 0,
  "requirements" jsonb default '{}'::jsonb,
  "created_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."admin_logs" (
  "id" uuid default gen_random_uuid() not null,
  "action" text not null,
  "performed_by" uuid not null,
  "target_type" text,
  "target_id" uuid,
  "details" jsonb default '{}'::jsonb,
  "ip_address" inet,
  "user_agent" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."admin_roles" (
  "id" uuid default gen_random_uuid() not null,
  "name" text not null,
  "display_name" text not null,
  "description" text,
  "permissions" jsonb default '{}'::jsonb not null,
  "hierarchy_level" integer not null,
  "can_promote_to" text[] default '{}'::text[],
  "can_demote_from" text[] default '{}'::text[],
  "is_immutable" boolean default false,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."blog_bookmarks" (
  "id" uuid default gen_random_uuid() not null,
  "blog_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."blog_tags" (
  "blog_id" uuid not null,
  "tag" text not null
);

create table if not exists public."bulk_operations" (
  "id" uuid default gen_random_uuid() not null,
  "moderator_id" uuid not null,
  "operation" text not null,
  "total_items" integer not null,
  "success_count" integer default 0 not null,
  "failure_count" integer default 0 not null,
  "reason" text,
  "notes" text,
  "created_at" timestamp with time zone default now(),
  "item_ids" uuid[] not null,
  "results" jsonb default '[]'::jsonb
);

create table if not exists public."cart_items" (
  "id" uuid default gen_random_uuid() not null,
  "cart_id" uuid not null,
  "model_id" uuid not null,
  "quantity" integer default 1 not null,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."carts" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."comment_likes" (
  "comment_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now() not null,
  "model_id" uuid,
  "reaction_type" text default 'like'::text not null,
  "thread_id" uuid,
  "thread_comment_id" uuid,
  "blog_id" uuid,
  "tutorial_id" uuid
);

create table if not exists public."community_blogs" (
  "id" uuid default gen_random_uuid() not null,
  "author_id" uuid not null,
  "title" text not null,
  "content" text not null,
  "excerpt" text,
  "video_url" text,
  "video_duration" integer,
  "has_video" boolean default false,
  "status" text default 'draft'::text not null,
  "published_at" timestamp with time zone,
  "category" text,
  "thumbnail_url" text,
  "read_time_minutes" integer,
  "view_count" integer default 0,
  "like_count" integer default 0,
  "moderation_status" text default 'approved'::text,
  "moderated_by" uuid,
  "moderated_at" timestamp with time zone,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."community_threads" (
  "id" uuid default gen_random_uuid() not null,
  "author_id" uuid not null,
  "title" text not null,
  "content" text not null,
  "category" text not null,
  "status" text default 'open'::text not null,
  "is_pinned" boolean default false,
  "is_locked" boolean default false,
  "is_answered" boolean default false,
  "view_count" integer default 0,
  "reply_count" integer default 0,
  "like_count" integer default 0,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "last_activity_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb,
  "moderation_status" text default 'approved'::text,
  "moderated_by" uuid,
  "moderated_at" timestamp with time zone
);

create table if not exists public."content_flags" (
  "id" uuid default gen_random_uuid() not null,
  "content_id" uuid not null,
  "content_type" text not null,
  "flag_type" text not null,
  "severity" text default 'medium'::text not null,
  "description" text,
  "flagged_by" uuid,
  "created_at" timestamp with time zone default now(),
  "resolved_at" timestamp with time zone,
  "resolved_by" uuid,
  "resolution_notes" text,
  "status" text default 'open'::text not null
);

create table if not exists public."content_moderation" (
  "id" uuid default gen_random_uuid() not null,
  "content_type" text not null,
  "content_id" uuid not null,
  "status" text default 'pending'::text,
  "priority" text default 'normal'::text,
  "assigned_to" uuid,
  "assigned_at" timestamp with time zone,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "decision" text,
  "decision_reason" text,
  "notes" text,
  "created_by" uuid,
  "reviewed_at" timestamp with time zone
);

create table if not exists public."conversation_participants" (
  "id" uuid default gen_random_uuid() not null,
  "conversation_id" uuid not null,
  "user_id" uuid not null,
  "joined_at" timestamp with time zone default now(),
  "left_at" timestamp with time zone,
  "is_active" boolean default true,
  "last_read_at" timestamp with time zone,
  "notifications_enabled" boolean default true
);

create table if not exists public."conversations" (
  "id" uuid default gen_random_uuid() not null,
  "conversation_type" text default 'direct'::text not null,
  "user1_id" uuid,
  "user2_id" uuid,
  "subject" text,
  "is_read" boolean default false,
  "last_message_at" timestamp with time zone,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."email_preferences" (
  "user_id" uuid not null,
  "email_enabled" boolean default true not null,
  "email_moderation_decisions" boolean default true not null,
  "email_flag_updates" boolean default true not null,
  "email_role_changes" boolean default true not null,
  "email_bulk_operations" boolean default false not null,
  "email_marketing" boolean default false not null,
  "in_app_enabled" boolean default true not null,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."error_logs" (
  "id" uuid default gen_random_uuid() not null,
  "endpoint" text not null,
  "method" text not null,
  "error" text not null,
  "stack" text,
  "user_id" uuid,
  "created_at" timestamp with time zone default now() not null
);

create table if not exists public."leaderboards" (
  "id" uuid default gen_random_uuid() not null,
  "leaderboard_type" text not null,
  "user_id" uuid not null,
  "score" integer default 0 not null,
  "rank" integer,
  "period" text,
  "calculated_at" timestamp with time zone default now()
);

create table if not exists public."license_agreements" (
  "id" uuid default gen_random_uuid() not null,
  "order_item_id" uuid not null,
  "user_id" uuid not null,
  "model_id" uuid not null,
  "license_type" text not null,
  "license_terms" text,
  "usage_rights" jsonb default '{}'::jsonb,
  "created_at" timestamp with time zone default now(),
  "expires_at" timestamp with time zone,
  "is_active" boolean default true
);

create table if not exists public."message_reports" (
  "id" uuid default gen_random_uuid() not null,
  "reporter_id" uuid not null,
  "conversation_id" uuid,
  "message_id" uuid,
  "reported_user_id" uuid not null,
  "report_type" text not null,
  "description" text,
  "status" text default 'open'::text not null,
  "assigned_to" uuid,
  "priority" text default 'normal'::text not null,
  "created_at" timestamp with time zone default now(),
  "resolved_at" timestamp with time zone,
  "resolved_by" uuid,
  "resolution_notes" text,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."messages" (
  "id" uuid default gen_random_uuid() not null,
  "conversation_id" uuid not null,
  "sender_id" uuid not null,
  "content" text not null,
  "message_type" text default 'text'::text not null,
  "attachment_url" text,
  "attachment_type" text,
  "attachment_size" integer,
  "is_read" boolean default false,
  "read_at" timestamp with time zone,
  "reply_to_message_id" uuid,
  "created_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."model_comments" (
  "id" uuid default gen_random_uuid() not null,
  "model_id" uuid not null,
  "user_id" uuid not null,
  "parent_comment_id" uuid,
  "content" text not null,
  "is_pinned" boolean default false not null,
  "is_deleted" boolean default false not null,
  "likes_count" integer default 0 not null,
  "created_at" timestamp with time zone default now() not null,
  "updated_at" timestamp with time zone default now() not null,
  "rating" integer,
  "title" text,
  "is_verified_purchase" boolean default false,
  "helpful_votes" integer default 0
);

create table if not exists public."model_downloads" (
  "id" uuid default gen_random_uuid() not null,
  "model_id" uuid not null,
  "user_id" uuid,
  "download_type" text default 'full'::text not null,
  "file_type" text default 'original'::text not null,
  "ip_address" inet,
  "user_agent" text,
  "referrer" text,
  "downloaded_at" timestamp with time zone default now(),
  "access_reason" text
);

create table if not exists public."model_files" (
  "id" uuid default gen_random_uuid() not null,
  "model_id" uuid,
  "format" text,
  "size_mb" numeric,
  "created_at" timestamp with time zone default now(),
  "storage_path" text not null,
  "sha256" text,
  "mime" text,
  "size_bytes" bigint,
  "updated_at" timestamp with time zone default now(),
  "file_type" model_file_type not null
);

create table if not exists public."model_tags" (
  "model_id" uuid,
  "tag" text not null
);

create table if not exists public."model_views" (
  "id" uuid default gen_random_uuid() not null,
  "model_id" uuid not null,
  "user_id" uuid,
  "ip_address" inet,
  "user_agent" text,
  "viewed_at" timestamp with time zone default now() not null
);

create table if not exists public."models" (
  "id" uuid default gen_random_uuid() not null,
  "title" text not null,
  "description" text,
  "price_cents" integer default 0,
  "status" text default 'LIVE'::text not null,
  "created_at" timestamp with time zone default now(),
  "owner_id" uuid,
  "downloads" integer default 0 not null,
  "polygon_count" integer default 0 not null,
  "currency" text default 'USD'::text not null,
  "price" numeric generated always as (((price_cents)::numeric / 100.0)) stored,
  "average_rating" numeric(3,2) default 0 not null,
  "total_ratings" integer default 0 not null,
  "total_comments" integer default 0 not null,
  "view_count" integer default 0 not null,
  "last_updated" timestamp with time zone default now() not null,
  "favorite_count" integer default 0 not null,
  "category" text
);

create table if not exists public."moderation_decisions" (
  "id" uuid default gen_random_uuid() not null,
  "moderation_id" uuid not null,
  "moderator_id" uuid not null,
  "decision" text not null,
  "reason" text,
  "notes" text,
  "created_at" timestamp with time zone default now(),
  "decision_type" text
);

create table if not exists public."notifications" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "type" text not null,
  "title" text not null,
  "message" text not null,
  "link_url" text,
  "status" text default 'unread'::text not null,
  "created_at" timestamp with time zone default now(),
  "read_at" timestamp with time zone,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."order_items" (
  "id" uuid default gen_random_uuid() not null,
  "order_id" uuid not null,
  "model_id" uuid not null,
  "model_title" text not null,
  "price_cents" bigint not null,
  "quantity" integer default 1 not null,
  "subtotal_cents" bigint not null,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."orders" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "status" text default 'pending'::text not null,
  "total_amount_cents" bigint not null,
  "currency" text default 'USD'::text not null,
  "stripe_checkout_session_id" text,
  "stripe_payment_intent_id" text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "completed_at" timestamp with time zone,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."payments" (
  "id" uuid default gen_random_uuid() not null,
  "order_id" uuid not null,
  "user_id" uuid not null,
  "amount_cents" bigint not null,
  "currency" text default 'USD'::text not null,
  "stripe_payment_intent_id" text,
  "stripe_charge_id" text,
  "stripe_currency" text,
  "status" text default 'pending'::text not null,
  "payment_method" text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "succeeded_at" timestamp with time zone,
  "failed_at" timestamp with time zone,
  "failure_reason" text,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."payouts" (
  "id" uuid default gen_random_uuid() not null,
  "seller_account_id" uuid not null,
  "amount_cents" bigint not null,
  "currency" text default 'USD'::text not null,
  "stripe_payout_id" text,
  "status" text default 'pending'::text not null,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "completed_at" timestamp with time zone,
  "failed_at" timestamp with time zone,
  "failure_reason" text,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."performance_metrics" (
  "id" uuid default gen_random_uuid() not null,
  "endpoint" text not null,
  "method" text not null,
  "duration_ms" integer not null,
  "status_code" integer not null,
  "created_at" timestamp with time zone default now() not null
);

create table if not exists public."profiles" (
  "id" uuid not null,
  "email" text,
  "role" text default 'BUYER'::text not null,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "display_name" text not null,
  "company" text,
  "social_links" jsonb default '{}'::jsonb not null,
  "verification_status" text default 'unverified'::text not null,
  "total_models" integer default 0 not null,
  "total_sales" integer default 0 not null,
  "total_earnings" numeric(10,2) default 0 not null,
  "last_active" timestamp with time zone default now() not null,
  "avatar_url" text,
  "display_name_set_during_signup" boolean default false,
  "admin_role_id" uuid,
  "role_granted_by" uuid,
  "role_granted_at" timestamp with time zone,
  "is_active" boolean default true,
  "last_active_at" timestamp with time zone default now(),
  "first_name" text,
  "last_name" text,
  "user_type" text default 'user'::text,
  "bio" text,
  "website" text,
  "location" text
);

create table if not exists public."report_resolutions" (
  "id" uuid default gen_random_uuid() not null,
  "report_id" uuid not null,
  "moderator_id" uuid not null,
  "resolution" text not null,
  "action_taken" text,
  "notes" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."role_invitations" (
  "id" uuid default gen_random_uuid() not null,
  "email" text not null,
  "target_role" text not null,
  "invited_by" uuid not null,
  "status" text default 'pending'::text,
  "expires_at" timestamp with time zone default (now() + '7 days'::interval),
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."role_votes" (
  "id" uuid default gen_random_uuid() not null,
  "invitation_id" uuid not null,
  "voter_id" uuid not null,
  "vote" text not null,
  "reason" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."seller_accounts" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "stripe_account_id" text,
  "stripe_express_account_id" text,
  "stripe_account_status" text,
  "business_type" text,
  "business_name" text,
  "tax_id" text,
  "default_currency" text default 'USD'::text,
  "payout_schedule" text default 'manual'::text,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "verified_at" timestamp with time zone,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."thread_bookmarks" (
  "id" uuid default gen_random_uuid() not null,
  "thread_id" uuid not null,
  "user_id" uuid not null,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."thread_comments" (
  "id" uuid default gen_random_uuid() not null,
  "thread_id" uuid not null,
  "author_id" uuid not null,
  "content" text not null,
  "parent_comment_id" uuid,
  "is_answer" boolean default false,
  "is_pinned" boolean default false,
  "like_count" integer default 0,
  "helpful_count" integer default 0,
  "is_deleted" boolean default false,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb,
  "moderation_status" text default 'approved'::text,
  "moderated_by" uuid,
  "moderated_at" timestamp with time zone
);

create table if not exists public."thread_tags" (
  "thread_id" uuid not null,
  "tag" text not null
);

create table if not exists public."tournament_entries" (
  "id" uuid default gen_random_uuid() not null,
  "tournament_id" uuid not null,
  "user_id" uuid not null,
  "entry_model_id" uuid,
  "score" integer default 0,
  "rank" integer,
  "entered_at" timestamp with time zone default now()
);

create table if not exists public."tournaments" (
  "id" uuid default gen_random_uuid() not null,
  "created_by" uuid not null,
  "title" text not null,
  "description" text,
  "challenge_type" text,
  "start_date" timestamp with time zone not null,
  "end_date" timestamp with time zone not null,
  "status" text default 'upcoming'::text not null,
  "rewards" jsonb default '{}'::jsonb,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."transactions" (
  "id" uuid default gen_random_uuid() not null,
  "order_id" uuid,
  "seller_account_id" uuid,
  "buyer_id" uuid,
  "seller_id" uuid,
  "transaction_type" text not null,
  "amount_cents" bigint not null,
  "currency" text default 'USD'::text not null,
  "stripe_transaction_id" text,
  "status" text default 'pending'::text not null,
  "created_at" timestamp with time zone default now(),
  "completed_at" timestamp with time zone,
  "failed_at" timestamp with time zone,
  "description" text,
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."tutorial_completions" (
  "id" uuid default gen_random_uuid() not null,
  "tutorial_id" uuid not null,
  "user_id" uuid not null,
  "step_id" uuid not null,
  "video_watched_seconds" integer default 0,
  "is_complete" boolean default false,
  "completed_at" timestamp with time zone,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now()
);

create table if not exists public."tutorial_steps" (
  "id" uuid default gen_random_uuid() not null,
  "tutorial_id" uuid not null,
  "step_number" integer not null,
  "title" text not null,
  "content" text,
  "video_url" text,
  "video_duration" integer,
  "step_type" text not null,
  "transcript" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."tutorial_tags" (
  "tutorial_id" uuid not null,
  "tag" text not null
);

create table if not exists public."tutorials" (
  "id" uuid default gen_random_uuid() not null,
  "author_id" uuid not null,
  "title" text not null,
  "description" text,
  "tutorial_type" text not null,
  "difficulty" text,
  "thumbnail_url" text,
  "estimated_duration_minutes" integer,
  "view_count" integer default 0,
  "completion_count" integer default 0,
  "like_count" integer default 0,
  "status" text default 'draft'::text not null,
  "moderation_status" text default 'approved'::text,
  "moderated_by" uuid,
  "moderated_at" timestamp with time zone,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "metadata" jsonb default '{}'::jsonb
);

create table if not exists public."user_achievements" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "achievement_id" uuid not null,
  "earned_at" timestamp with time zone default now()
);

create table if not exists public."user_blocks" (
  "id" uuid default gen_random_uuid() not null,
  "blocker_id" uuid not null,
  "blocked_id" uuid not null,
  "reason" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."user_contacts" (
  "id" uuid default gen_random_uuid() not null,
  "user_id" uuid not null,
  "contact_id" uuid not null,
  "is_favorite" boolean default false,
  "notes" text,
  "created_at" timestamp with time zone default now()
);

create table if not exists public."user_reports" (
  "id" uuid default gen_random_uuid() not null,
  "reporter_id" uuid not null,
  "content_type" text not null,
  "content_id" uuid not null,
  "category" text not null,
  "description" text,
  "status" text default 'pending'::text,
  "priority" text default 'normal'::text,
  "assigned_to" uuid,
  "created_at" timestamp with time zone default now(),
  "updated_at" timestamp with time zone default now(),
  "thread_id" uuid,
  "thread_comment_id" uuid,
  "blog_id" uuid,
  "tutorial_id" uuid
);

-- Primary keys, unique and check constraints (140)
alter table public."achievements" add constraint "achievements_pkey" PRIMARY KEY (id);
alter table public."admin_logs" add constraint "admin_logs_pkey" PRIMARY KEY (id);
alter table public."admin_roles" add constraint "admin_roles_pkey" PRIMARY KEY (id);
alter table public."admin_roles" add constraint "admin_roles_name_key" UNIQUE (name);
alter table public."admin_roles" add constraint "admin_roles_hierarchy_level_check" CHECK (((hierarchy_level >= 0) AND (hierarchy_level <= 4)));
alter table public."admin_roles" add constraint "admin_roles_name_check" CHECK ((name = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text, 'CREATOR'::text, 'BUYER'::text])));
alter table public."blog_bookmarks" add constraint "blog_bookmarks_pkey" PRIMARY KEY (id);
alter table public."blog_bookmarks" add constraint "unique_blog_bookmark" UNIQUE (blog_id, user_id);
alter table public."blog_tags" add constraint "blog_tags_pkey" PRIMARY KEY (blog_id, tag);
alter table public."bulk_operations" add constraint "bulk_operations_pkey" PRIMARY KEY (id);
alter table public."bulk_operations" add constraint "bulk_operations_operation_check" CHECK ((operation = ANY (ARRAY['approve'::text, 'reject'::text, 'assign'::text, 'unassign'::text, 'archive'::text])));
alter table public."cart_items" add constraint "cart_items_pkey" PRIMARY KEY (id);
alter table public."cart_items" add constraint "unique_cart_model" UNIQUE (cart_id, model_id);
alter table public."cart_items" add constraint "cart_items_quantity_check" CHECK ((quantity > 0));
alter table public."carts" add constraint "carts_pkey" PRIMARY KEY (id);
alter table public."carts" add constraint "unique_user_cart" UNIQUE (user_id);
alter table public."comment_likes" add constraint "comment_likes_pkey" PRIMARY KEY (comment_id, user_id);
alter table public."comment_likes" add constraint "check_single_target" CHECK (((((((((comment_id IS NOT NULL))::integer + ((model_id IS NOT NULL))::integer) + ((thread_id IS NOT NULL))::integer) + ((thread_comment_id IS NOT NULL))::integer) + ((blog_id IS NOT NULL))::integer) + ((tutorial_id IS NOT NULL))::integer) = 1));
alter table public."comment_likes" add constraint "comment_likes_reaction_type_check" CHECK ((reaction_type = ANY (ARRAY['like'::text, 'helpful'::text, 'favorite'::text])));
alter table public."community_blogs" add constraint "community_blogs_pkey" PRIMARY KEY (id);
alter table public."community_blogs" add constraint "community_blogs_category_check" CHECK ((category = ANY (ARRAY['news'::text, 'tips'::text, 'reviews'::text, 'case_studies'::text, 'video_tutorials'::text])));
alter table public."community_blogs" add constraint "community_blogs_moderation_status_check" CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'flagged'::text])));
alter table public."community_blogs" add constraint "community_blogs_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])));
alter table public."community_threads" add constraint "community_threads_pkey" PRIMARY KEY (id);
alter table public."community_threads" add constraint "community_threads_category_check" CHECK ((category = ANY (ARRAY['q_and_a'::text, 'discussion'::text, 'showcase'::text, 'tutorial'::text, 'announcement'::text])));
alter table public."community_threads" add constraint "community_threads_moderation_status_check" CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'flagged'::text])));
alter table public."community_threads" add constraint "community_threads_status_check" CHECK ((status = ANY (ARRAY['open'::text, 'closed'::text, 'resolved'::text, 'archived'::text])));
alter table public."content_flags" add constraint "content_flags_pkey" PRIMARY KEY (id);
alter table public."content_flags" add constraint "content_flags_content_type_check" CHECK ((content_type = ANY (ARRAY['model'::text, 'comment'::text, 'profile'::text, 'tag'::text])));
alter table public."content_flags" add constraint "content_flags_flag_type_check" CHECK ((flag_type = ANY (ARRAY['inappropriate_content'::text, 'copyright_violation'::text, 'spam'::text, 'misleading_description'::text, 'low_quality'::text, 'harassment'::text, 'inappropriate_language'::text, 'fake_review'::text, 'inappropriate_avatar'::text, 'fake_profile'::text, 'inappropriate_tag'::text, 'spam_tag'::text, 'irrelevant_tag'::text, 'other'::text])));
alter table public."content_flags" add constraint "content_flags_severity_check" CHECK ((severity = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text])));
alter table public."content_flags" add constraint "content_flags_status_check" CHECK ((status = ANY (ARRAY['open'::text, 'in_review'::text, 'resolved'::text, 'dismissed'::text])));
alter table public."content_moderation" add constraint "content_moderation_pkey" PRIMARY KEY (id);
alter table public."content_moderation" add constraint "content_moderation_content_reference_check" CHECK ((content_id IS NOT NULL));
alter table public."content_moderation" add constraint "content_moderation_content_type_check" CHECK (((content_type IS NULL) OR (content_type = ANY (ARRAY['model'::text, 'thread'::text, 'thread_comment'::text, 'blog'::text, 'tutorial'::text]))));
alter table public."content_moderation" add constraint "content_moderation_priority_check" CHECK ((priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text, 'urgent'::text])));
alter table public."content_moderation" add constraint "content_moderation_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'under_review'::text, 'approved'::text, 'rejected'::text, 'changes_requested'::text, 'flagged'::text])));
alter table public."conversation_participants" add constraint "conversation_participants_pkey" PRIMARY KEY (id);
alter table public."conversation_participants" add constraint "unique_participant" UNIQUE (conversation_id, user_id);
alter table public."conversations" add constraint "conversations_pkey" PRIMARY KEY (id);
alter table public."conversations" add constraint "conversations_conversation_type_check" CHECK ((conversation_type = ANY (ARRAY['direct'::text, 'group'::text, 'support'::text])));
alter table public."conversations" add constraint "direct_conversation_check" CHECK ((((conversation_type = 'direct'::text) AND (user1_id IS NOT NULL) AND (user2_id IS NOT NULL)) OR (conversation_type = ANY (ARRAY['group'::text, 'support'::text]))));
alter table public."email_preferences" add constraint "email_preferences_pkey" PRIMARY KEY (user_id);
alter table public."error_logs" add constraint "error_logs_pkey" PRIMARY KEY (id);
alter table public."leaderboards" add constraint "leaderboards_pkey" PRIMARY KEY (id);
alter table public."leaderboards" add constraint "unique_leaderboard_entry" UNIQUE (leaderboard_type, user_id, period);
alter table public."leaderboards" add constraint "leaderboards_leaderboard_type_check" CHECK ((leaderboard_type = ANY (ARRAY['top_sellers'::text, 'top_earners'::text, 'most_tournaments_won'::text, 'tutorial_views'::text, 'most_liked'::text, 'top_contributors'::text, 'thread_contributors'::text, 'blog_authors'::text])));
alter table public."leaderboards" add constraint "leaderboards_period_check" CHECK ((period = ANY (ARRAY['weekly'::text, 'monthly'::text, 'all_time'::text])));
alter table public."license_agreements" add constraint "license_agreements_pkey" PRIMARY KEY (id);
alter table public."license_agreements" add constraint "license_agreements_license_type_check" CHECK ((license_type = ANY (ARRAY['personal'::text, 'commercial'::text, 'educational'::text, 'custom'::text])));
alter table public."message_reports" add constraint "message_reports_pkey" PRIMARY KEY (id);
alter table public."message_reports" add constraint "message_reports_priority_check" CHECK ((priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text, 'urgent'::text])));
alter table public."message_reports" add constraint "message_reports_report_type_check" CHECK ((report_type = ANY (ARRAY['spam'::text, 'harassment'::text, 'inappropriate_content'::text, 'threats'::text, 'impersonation'::text, 'other'::text])));
alter table public."message_reports" add constraint "message_reports_status_check" CHECK ((status = ANY (ARRAY['open'::text, 'investigating'::text, 'resolved'::text, 'dismissed'::text])));
alter table public."messages" add constraint "messages_pkey" PRIMARY KEY (id);
alter table public."messages" add constraint "message_content_check" CHECK ((((content IS NOT NULL) AND (length(TRIM(BOTH FROM content)) > 0)) OR (attachment_url IS NOT NULL)));
alter table public."messages" add constraint "messages_message_type_check" CHECK ((message_type = ANY (ARRAY['text'::text, 'image'::text, 'file'::text, 'system'::text])));
alter table public."model_comments" add constraint "model_comments_pkey" PRIMARY KEY (id);
alter table public."model_comments" add constraint "model_comments_rating_check" CHECK (((rating >= 1) AND (rating <= 5)));
alter table public."model_comments" add constraint "no_public_dummy_comments" CHECK (((content <> 'FAVORITE_PLACEHOLDER'::text) OR (is_deleted = true)));
alter table public."model_downloads" add constraint "model_downloads_pkey" PRIMARY KEY (id);
alter table public."model_downloads" add constraint "model_downloads_download_type_check" CHECK ((download_type = ANY (ARRAY['full'::text, 'preview'::text, 'thumbnail'::text])));
alter table public."model_downloads" add constraint "model_downloads_file_type_check" CHECK ((file_type = ANY (ARRAY['original'::text, 'optimized'::text, 'thumbnail'::text])));
alter table public."model_files" add constraint "model_files_pkey" PRIMARY KEY (id);
alter table public."model_tags" add constraint "model_tags_unique" UNIQUE (model_id, tag);
alter table public."model_views" add constraint "model_views_pkey" PRIMARY KEY (id);
alter table public."models" add constraint "models_pkey" PRIMARY KEY (id);
alter table public."models" add constraint "chk_models_downloads_nonneg" CHECK ((downloads >= 0));
alter table public."models" add constraint "chk_models_polygon_nonneg" CHECK ((polygon_count >= 0));
alter table public."models" add constraint "models_category_check" CHECK (((category IS NULL) OR (category = ANY (ARRAY['Characters'::text, 'Vehicles'::text, 'Environments'::text, 'Props'::text, 'UI Elements'::text, 'Architecture'::text]))));
alter table public."moderation_decisions" add constraint "moderation_decisions_pkey" PRIMARY KEY (id);
alter table public."moderation_decisions" add constraint "moderation_decisions_decision_check" CHECK ((decision = ANY (ARRAY['approve'::text, 'reject'::text, 'request_changes'::text, 'escalate'::text])));
alter table public."notifications" add constraint "notifications_pkey" PRIMARY KEY (id);
alter table public."notifications" add constraint "notifications_status_check" CHECK ((status = ANY (ARRAY['unread'::text, 'read'::text, 'archived'::text])));
alter table public."notifications" add constraint "notifications_type_check" CHECK ((type = ANY (ARRAY['moderation_decision'::text, 'flag_status'::text, 'role_change'::text, 'bulk_operation'::text, 'content_approved'::text, 'content_rejected'::text, 'flag_resolved'::text, 'content_flagged'::text, 'flag_confirmation'::text, 'order_placed'::text, 'order_completed'::text, 'order_failed'::text, 'payment_succeeded'::text, 'payment_failed'::text, 'cart_item_added'::text, 'license_granted'::text, 'download_available'::text, 'new_message'::text, 'conversation_started'::text, 'message_read'::text, 'mention'::text, 'thread_reply'::text, 'comment_reply'::text, 'thread_liked'::text, 'comment_liked'::text, 'blog_liked'::text, 'tutorial_liked'::text, 'thread_pinned'::text, 'thread_locked'::text, 'comment_deleted'::text, 'thread_deleted'::text, 'blog_published'::text, 'tutorial_published'::text, 'achievement_earned'::text, 'tournament_update'::text, 'content_approved_community'::text, 'content_rejected_community'::text])));
alter table public."order_items" add constraint "order_items_pkey" PRIMARY KEY (id);
alter table public."order_items" add constraint "order_items_quantity_check" CHECK ((quantity > 0));
alter table public."orders" add constraint "orders_pkey" PRIMARY KEY (id);
alter table public."orders" add constraint "orders_stripe_checkout_session_id_key" UNIQUE (stripe_checkout_session_id);
alter table public."orders" add constraint "orders_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'failed'::text, 'cancelled'::text, 'refunded'::text])));
alter table public."payments" add constraint "payments_pkey" PRIMARY KEY (id);
alter table public."payments" add constraint "payments_stripe_payment_intent_id_key" UNIQUE (stripe_payment_intent_id);
alter table public."payments" add constraint "payments_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'succeeded'::text, 'failed'::text, 'cancelled'::text, 'refunded'::text])));
alter table public."payouts" add constraint "payouts_pkey" PRIMARY KEY (id);
alter table public."payouts" add constraint "payouts_stripe_payout_id_key" UNIQUE (stripe_payout_id);
alter table public."payouts" add constraint "payouts_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'processing'::text, 'completed'::text, 'failed'::text, 'cancelled'::text])));
alter table public."performance_metrics" add constraint "performance_metrics_pkey" PRIMARY KEY (id);
alter table public."profiles" add constraint "profiles_pkey" PRIMARY KEY (id);
alter table public."profiles" add constraint "profiles_email_key" UNIQUE (email);
alter table public."profiles" add constraint "profiles_role_check" CHECK ((role = ANY (ARRAY['BUYER'::text, 'CREATOR'::text, 'SUPER'::text, 'FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text])));
alter table public."profiles" add constraint "profiles_verification_status_check" CHECK ((verification_status = ANY (ARRAY['unverified'::text, 'pending'::text, 'verified'::text])));
alter table public."report_resolutions" add constraint "report_resolutions_pkey" PRIMARY KEY (id);
alter table public."report_resolutions" add constraint "report_resolutions_resolution_check" CHECK ((resolution = ANY (ARRAY['action_taken'::text, 'no_violation'::text, 'dismissed'::text, 'escalated'::text])));
alter table public."role_invitations" add constraint "role_invitations_pkey" PRIMARY KEY (id);
alter table public."role_invitations" add constraint "role_invitations_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'expired'::text])));
alter table public."role_votes" add constraint "role_votes_pkey" PRIMARY KEY (id);
alter table public."role_votes" add constraint "role_votes_invitation_id_voter_id_key" UNIQUE (invitation_id, voter_id);
alter table public."role_votes" add constraint "role_votes_vote_check" CHECK ((vote = ANY (ARRAY['approve'::text, 'reject'::text])));
alter table public."seller_accounts" add constraint "seller_accounts_pkey" PRIMARY KEY (id);
alter table public."seller_accounts" add constraint "seller_accounts_stripe_account_id_key" UNIQUE (stripe_account_id);
alter table public."seller_accounts" add constraint "seller_accounts_user_id_key" UNIQUE (user_id);
alter table public."seller_accounts" add constraint "seller_accounts_payout_schedule_check" CHECK ((payout_schedule = ANY (ARRAY['manual'::text, 'daily'::text, 'weekly'::text, 'monthly'::text])));
alter table public."seller_accounts" add constraint "seller_accounts_stripe_account_status_check" CHECK ((stripe_account_status = ANY (ARRAY['pending'::text, 'active'::text, 'restricted'::text, 'rejected'::text])));
alter table public."thread_bookmarks" add constraint "thread_bookmarks_pkey" PRIMARY KEY (id);
alter table public."thread_bookmarks" add constraint "unique_thread_bookmark" UNIQUE (thread_id, user_id);
alter table public."thread_comments" add constraint "thread_comments_pkey" PRIMARY KEY (id);
alter table public."thread_comments" add constraint "thread_comments_moderation_status_check" CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'flagged'::text])));
alter table public."thread_tags" add constraint "thread_tags_pkey" PRIMARY KEY (thread_id, tag);
alter table public."tournament_entries" add constraint "tournament_entries_pkey" PRIMARY KEY (id);
alter table public."tournament_entries" add constraint "unique_tournament_entry" UNIQUE (tournament_id, user_id);
alter table public."tournaments" add constraint "tournaments_pkey" PRIMARY KEY (id);
alter table public."tournaments" add constraint "tournaments_status_check" CHECK ((status = ANY (ARRAY['upcoming'::text, 'active'::text, 'completed'::text, 'cancelled'::text])));
alter table public."transactions" add constraint "transactions_pkey" PRIMARY KEY (id);
alter table public."transactions" add constraint "transactions_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text, 'failed'::text, 'cancelled'::text])));
alter table public."transactions" add constraint "transactions_transaction_type_check" CHECK ((transaction_type = ANY (ARRAY['sale'::text, 'payout'::text, 'refund'::text, 'fee'::text, 'adjustment'::text])));
alter table public."tutorial_completions" add constraint "tutorial_completions_pkey" PRIMARY KEY (id);
alter table public."tutorial_completions" add constraint "unique_user_step_completion" UNIQUE (user_id, step_id);
alter table public."tutorial_steps" add constraint "tutorial_steps_pkey" PRIMARY KEY (id);
alter table public."tutorial_steps" add constraint "unique_tutorial_step" UNIQUE (tutorial_id, step_number);
alter table public."tutorial_steps" add constraint "tutorial_steps_step_type_check" CHECK ((step_type = ANY (ARRAY['text'::text, 'video'::text, 'hybrid'::text])));
alter table public."tutorial_tags" add constraint "tutorial_tags_pkey" PRIMARY KEY (tutorial_id, tag);
alter table public."tutorials" add constraint "tutorials_pkey" PRIMARY KEY (id);
alter table public."tutorials" add constraint "tutorials_difficulty_check" CHECK ((difficulty = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text])));
alter table public."tutorials" add constraint "tutorials_moderation_status_check" CHECK ((moderation_status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'flagged'::text])));
alter table public."tutorials" add constraint "tutorials_status_check" CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])));
alter table public."tutorials" add constraint "tutorials_tutorial_type_check" CHECK ((tutorial_type = ANY (ARRAY['text'::text, 'video'::text, 'hybrid'::text])));
alter table public."user_achievements" add constraint "user_achievements_pkey" PRIMARY KEY (id);
alter table public."user_achievements" add constraint "unique_user_achievement" UNIQUE (user_id, achievement_id);
alter table public."user_blocks" add constraint "user_blocks_pkey" PRIMARY KEY (id);
alter table public."user_blocks" add constraint "unique_block" UNIQUE (blocker_id, blocked_id);
alter table public."user_blocks" add constraint "no_self_block" CHECK ((blocker_id <> blocked_id));
alter table public."user_contacts" add constraint "user_contacts_pkey" PRIMARY KEY (id);
alter table public."user_contacts" add constraint "unique_user_contact" UNIQUE (user_id, contact_id);
alter table public."user_contacts" add constraint "no_self_contact" CHECK ((user_id <> contact_id));
alter table public."user_reports" add constraint "user_reports_pkey" PRIMARY KEY (id);
alter table public."user_reports" add constraint "check_content_identification" CHECK ((((content_type = 'thread'::text) AND (thread_id IS NOT NULL)) OR ((content_type = 'thread_comment'::text) AND (thread_comment_id IS NOT NULL)) OR ((content_type = 'blog'::text) AND (blog_id IS NOT NULL)) OR ((content_type = 'tutorial'::text) AND (tutorial_id IS NOT NULL)) OR ((content_type = ANY (ARRAY['user'::text, 'model'::text, 'model_comment'::text, 'message'::text])) AND (content_id IS NOT NULL)) OR (content_type IS NULL)));
alter table public."user_reports" add constraint "user_reports_category_check" CHECK ((category = ANY (ARRAY['spam'::text, 'inappropriate'::text, 'copyright'::text, 'harassment'::text, 'fake'::text, 'technical'::text])));
alter table public."user_reports" add constraint "user_reports_content_type_check" CHECK (((content_type IS NULL) OR (content_type = ANY (ARRAY['message'::text, 'thread'::text, 'thread_comment'::text, 'blog'::text, 'tutorial'::text, 'user'::text, 'model'::text, 'model_comment'::text]))));
alter table public."user_reports" add constraint "user_reports_priority_check" CHECK ((priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text, 'urgent'::text])));
alter table public."user_reports" add constraint "user_reports_status_check" CHECK ((status = ANY (ARRAY['pending'::text, 'in_review'::text, 'resolved'::text, 'dismissed'::text])));

-- Indexes not backing a constraint (191)
CREATE INDEX idx_achievements_type ON public.achievements USING btree (achievement_type);
CREATE INDEX idx_admin_logs_action ON public.admin_logs USING btree (action);
CREATE INDEX idx_admin_logs_action_date ON public.admin_logs USING btree (action, created_at);
CREATE INDEX idx_admin_logs_created_at ON public.admin_logs USING btree (created_at);
CREATE INDEX idx_admin_logs_performed_by ON public.admin_logs USING btree (performed_by);
CREATE INDEX idx_blog_bookmarks_blog_id ON public.blog_bookmarks USING btree (blog_id);
CREATE INDEX idx_blog_bookmarks_user_id ON public.blog_bookmarks USING btree (user_id);
CREATE INDEX idx_blog_tags_blog_id ON public.blog_tags USING btree (blog_id);
CREATE INDEX idx_blog_tags_tag ON public.blog_tags USING btree (tag);
CREATE INDEX idx_bulk_operations_created_at ON public.bulk_operations USING btree (created_at);
CREATE INDEX idx_bulk_operations_moderator_id ON public.bulk_operations USING btree (moderator_id);
CREATE INDEX idx_bulk_operations_operation ON public.bulk_operations USING btree (operation);
CREATE INDEX idx_cart_items_cart_id ON public.cart_items USING btree (cart_id);
CREATE INDEX idx_cart_items_model_id ON public.cart_items USING btree (model_id);
CREATE INDEX idx_carts_user_id ON public.carts USING btree (user_id);
CREATE INDEX idx_comment_likes_blog_id ON public.comment_likes USING btree (blog_id);
CREATE INDEX idx_comment_likes_comment_id ON public.comment_likes USING btree (comment_id);
CREATE INDEX idx_comment_likes_thread_comment_id ON public.comment_likes USING btree (thread_comment_id);
CREATE INDEX idx_comment_likes_thread_id ON public.comment_likes USING btree (thread_id);
CREATE INDEX idx_comment_likes_tutorial_id ON public.comment_likes USING btree (tutorial_id);
CREATE INDEX idx_comment_likes_user_id ON public.comment_likes USING btree (user_id);
CREATE INDEX idx_like_comment_any ON public.comment_likes USING btree (comment_id) WHERE (comment_id IS NOT NULL);
CREATE INDEX idx_like_model_fav ON public.comment_likes USING btree (model_id, reaction_type) WHERE ((model_id IS NOT NULL) AND (reaction_type = 'favorite'::text));
CREATE UNIQUE INDEX uq_like_user_comment_type ON public.comment_likes USING btree (user_id, comment_id, reaction_type) WHERE (comment_id IS NOT NULL);
CREATE UNIQUE INDEX uq_like_user_model_type ON public.comment_likes USING btree (user_id, model_id, reaction_type) WHERE (model_id IS NOT NULL);
CREATE INDEX idx_community_blogs_author_id ON public.community_blogs USING btree (author_id);
CREATE INDEX idx_community_blogs_category ON public.community_blogs USING btree (category);
CREATE INDEX idx_community_blogs_created_at ON public.community_blogs USING btree (created_at DESC);
CREATE INDEX idx_community_blogs_moderated_by ON public.community_blogs USING btree (moderated_by);
CREATE INDEX idx_community_blogs_moderation_status ON public.community_blogs USING btree (moderation_status);
CREATE INDEX idx_community_blogs_published_at ON public.community_blogs USING btree (published_at DESC);
CREATE INDEX idx_community_blogs_status ON public.community_blogs USING btree (status);
CREATE INDEX idx_community_threads_author_id ON public.community_threads USING btree (author_id);
CREATE INDEX idx_community_threads_category ON public.community_threads USING btree (category);
CREATE INDEX idx_community_threads_created_at ON public.community_threads USING btree (created_at DESC);
CREATE INDEX idx_community_threads_is_pinned ON public.community_threads USING btree (is_pinned) WHERE (is_pinned = true);
CREATE INDEX idx_community_threads_last_activity ON public.community_threads USING btree (last_activity_at DESC);
CREATE INDEX idx_community_threads_moderated_by ON public.community_threads USING btree (moderated_by);
CREATE INDEX idx_community_threads_moderation_status ON public.community_threads USING btree (moderation_status);
CREATE INDEX idx_community_threads_status ON public.community_threads USING btree (status);
CREATE INDEX idx_content_flags_content_id ON public.content_flags USING btree (content_id);
CREATE INDEX idx_content_flags_content_type ON public.content_flags USING btree (content_type);
CREATE INDEX idx_content_flags_created_at ON public.content_flags USING btree (created_at);
CREATE INDEX idx_content_flags_flagged_by ON public.content_flags USING btree (flagged_by);
CREATE INDEX idx_content_flags_severity ON public.content_flags USING btree (severity);
CREATE INDEX idx_content_flags_status ON public.content_flags USING btree (status);
CREATE INDEX idx_content_moderation_assigned_to ON public.content_moderation USING btree (assigned_to);
CREATE INDEX idx_content_moderation_content_id ON public.content_moderation USING btree (content_id);
CREATE INDEX idx_content_moderation_content_type ON public.content_moderation USING btree (content_type);
CREATE INDEX idx_content_moderation_content_type_id ON public.content_moderation USING btree (content_type, content_id);
CREATE INDEX idx_content_moderation_created_at ON public.content_moderation USING btree (created_at);
CREATE INDEX idx_content_moderation_priority ON public.content_moderation USING btree (priority);
CREATE INDEX idx_content_moderation_status ON public.content_moderation USING btree (status);
CREATE INDEX idx_content_moderation_status_priority ON public.content_moderation USING btree (status, priority);
CREATE INDEX idx_conversation_participants_conversation_id ON public.conversation_participants USING btree (conversation_id);
CREATE INDEX idx_conversation_participants_is_active ON public.conversation_participants USING btree (is_active);
CREATE INDEX idx_conversation_participants_user_id ON public.conversation_participants USING btree (user_id);
CREATE INDEX idx_conversations_last_message_at ON public.conversations USING btree (last_message_at DESC);
CREATE INDEX idx_conversations_user1_id ON public.conversations USING btree (user1_id);
CREATE INDEX idx_conversations_user2_id ON public.conversations USING btree (user2_id);
CREATE INDEX idx_email_preferences_user_id ON public.email_preferences USING btree (user_id);
CREATE INDEX idx_error_logs_created_at ON public.error_logs USING btree (created_at DESC);
CREATE INDEX idx_error_logs_endpoint ON public.error_logs USING btree (endpoint);
CREATE INDEX idx_leaderboards_score ON public.leaderboards USING btree (leaderboard_type, period, score DESC);
CREATE INDEX idx_leaderboards_type_period ON public.leaderboards USING btree (leaderboard_type, period);
CREATE INDEX idx_leaderboards_user_id ON public.leaderboards USING btree (user_id);
CREATE INDEX idx_license_agreements_model_id ON public.license_agreements USING btree (model_id);
CREATE INDEX idx_license_agreements_order_item_id ON public.license_agreements USING btree (order_item_id);
CREATE INDEX idx_license_agreements_user_id ON public.license_agreements USING btree (user_id);
CREATE INDEX idx_message_reports_conversation_id ON public.message_reports USING btree (conversation_id);
CREATE INDEX idx_message_reports_created_at ON public.message_reports USING btree (created_at);
CREATE INDEX idx_message_reports_message_id ON public.message_reports USING btree (message_id);
CREATE INDEX idx_message_reports_reported_user_id ON public.message_reports USING btree (reported_user_id);
CREATE INDEX idx_message_reports_reporter_id ON public.message_reports USING btree (reporter_id);
CREATE INDEX idx_message_reports_status ON public.message_reports USING btree (status);
CREATE INDEX idx_messages_conversation_id ON public.messages USING btree (conversation_id);
CREATE INDEX idx_messages_created_at ON public.messages USING btree (created_at DESC);
CREATE INDEX idx_messages_is_read ON public.messages USING btree (is_read);
CREATE INDEX idx_messages_reply_to ON public.messages USING btree (reply_to_message_id);
CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);
CREATE INDEX idx_model_comments_created ON public.model_comments USING btree (created_at DESC);
CREATE INDEX idx_model_comments_model_id ON public.model_comments USING btree (model_id);
CREATE INDEX idx_model_comments_parent_id ON public.model_comments USING btree (parent_comment_id);
CREATE INDEX idx_model_comments_user_id ON public.model_comments USING btree (user_id);
CREATE UNIQUE INDEX unique_user_model_review ON public.model_comments USING btree (user_id, model_id) WHERE (rating IS NOT NULL);
CREATE INDEX idx_model_downloads_downloaded_at ON public.model_downloads USING btree (downloaded_at DESC);
CREATE INDEX idx_model_downloads_model_id ON public.model_downloads USING btree (model_id);
CREATE INDEX idx_model_downloads_type ON public.model_downloads USING btree (download_type, file_type);
CREATE INDEX idx_model_downloads_user_id ON public.model_downloads USING btree (user_id);
CREATE INDEX idx_model_files_model_id ON public.model_files USING btree (model_id);
CREATE INDEX idx_model_files_model_id_type ON public.model_files USING btree (model_id, file_type);
CREATE INDEX idx_model_files_storage_path ON public.model_files USING btree (storage_path);
CREATE INDEX model_files_model_id_idx ON public.model_files USING btree (model_id);
CREATE UNIQUE INDEX uq_model_files_primary ON public.model_files USING btree (model_id, file_type) WHERE (file_type = ANY (ARRAY['original'::model_file_type, 'optimized'::model_file_type, 'thumbnail'::model_file_type]));
CREATE UNIQUE INDEX uq_model_files_texture ON public.model_files USING btree (model_id, file_type, storage_path) WHERE (file_type = 'texture'::model_file_type);
CREATE INDEX idx_model_tags_model_id ON public.model_tags USING btree (model_id);
CREATE INDEX idx_model_tags_tag ON public.model_tags USING btree (tag);
CREATE INDEX model_tags_idx ON public.model_tags USING btree (tag, model_id);
CREATE INDEX idx_model_views_model_id ON public.model_views USING btree (model_id, viewed_at DESC);
CREATE INDEX idx_models_category ON public.models USING btree (category);
CREATE INDEX idx_models_created_at ON public.models USING btree (created_at DESC, id DESC);
CREATE INDEX idx_models_downloads ON public.models USING btree (downloads DESC, id);
CREATE INDEX idx_models_owner ON public.models USING btree (owner_id);
CREATE INDEX idx_models_owner_created ON public.models USING btree (owner_id, created_at DESC);
CREATE INDEX idx_models_owner_id ON public.models USING btree (owner_id);
CREATE INDEX idx_models_polygon ON public.models USING btree (polygon_count, id);
CREATE INDEX idx_models_price ON public.models USING btree (price_cents, id);
CREATE INDEX idx_models_status ON public.models USING btree (status);
CREATE INDEX models_created_idx ON public.models USING btree (created_at);
CREATE INDEX models_downloads_idx ON public.models USING btree (downloads);
CREATE INDEX models_polygon_idx ON public.models USING btree (polygon_count);
CREATE INDEX idx_moderation_decisions_created_at ON public.moderation_decisions USING btree (created_at);
CREATE INDEX idx_moderation_decisions_decision_type ON public.moderation_decisions USING btree (decision_type);
CREATE INDEX idx_moderation_decisions_moderation_id ON public.moderation_decisions USING btree (moderation_id);
CREATE INDEX idx_moderation_decisions_moderator_id ON public.moderation_decisions USING btree (moderator_id);
CREATE INDEX idx_notifications_created_at ON public.notifications USING btree (created_at);
CREATE INDEX idx_notifications_status ON public.notifications USING btree (status);
CREATE INDEX idx_notifications_type ON public.notifications USING btree (type);
CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);
CREATE INDEX idx_notifications_user_status ON public.notifications USING btree (user_id, status);
CREATE INDEX idx_order_items_model_id ON public.order_items USING btree (model_id);
CREATE INDEX idx_order_items_order_id ON public.order_items USING btree (order_id);
CREATE INDEX idx_orders_created_at ON public.orders USING btree (created_at DESC);
CREATE INDEX idx_orders_status ON public.orders USING btree (status);
CREATE INDEX idx_orders_user_id ON public.orders USING btree (user_id);
CREATE INDEX idx_payments_order_id ON public.payments USING btree (order_id);
CREATE INDEX idx_payments_status ON public.payments USING btree (status);
CREATE INDEX idx_payments_stripe_payment_intent_id ON public.payments USING btree (stripe_payment_intent_id);
CREATE INDEX idx_payments_user_id ON public.payments USING btree (user_id);
CREATE INDEX idx_payouts_seller_account_id ON public.payouts USING btree (seller_account_id);
CREATE INDEX idx_payouts_status ON public.payouts USING btree (status);
CREATE INDEX idx_performance_metrics_created_at ON public.performance_metrics USING btree (created_at DESC);
CREATE INDEX idx_performance_metrics_endpoint ON public.performance_metrics USING btree (endpoint);
CREATE INDEX idx_profiles_active ON public.profiles USING btree (is_active);
CREATE INDEX idx_profiles_admin_role ON public.profiles USING btree (admin_role_id);
CREATE INDEX idx_profiles_is_active ON public.profiles USING btree (is_active);
CREATE INDEX idx_profiles_last_active ON public.profiles USING btree (last_active_at);
CREATE INDEX idx_profiles_role ON public.profiles USING btree (role);
CREATE INDEX idx_profiles_role_granted_by ON public.profiles USING btree (role_granted_by);
CREATE INDEX idx_profiles_user_type ON public.profiles USING btree (user_type);
CREATE UNIQUE INDEX unique_display_name ON public.profiles USING btree (display_name) WHERE (display_name IS NOT NULL);
CREATE INDEX idx_role_invitations_expires ON public.role_invitations USING btree (expires_at);
CREATE INDEX idx_role_invitations_status ON public.role_invitations USING btree (status);
CREATE INDEX idx_seller_accounts_stripe_account_id ON public.seller_accounts USING btree (stripe_account_id);
CREATE INDEX idx_seller_accounts_user_id ON public.seller_accounts USING btree (user_id);
CREATE INDEX idx_thread_bookmarks_thread_id ON public.thread_bookmarks USING btree (thread_id);
CREATE INDEX idx_thread_bookmarks_user_id ON public.thread_bookmarks USING btree (user_id);
CREATE INDEX idx_thread_comments_author_id ON public.thread_comments USING btree (author_id);
CREATE INDEX idx_thread_comments_created_at ON public.thread_comments USING btree (created_at DESC);
CREATE INDEX idx_thread_comments_is_answer ON public.thread_comments USING btree (is_answer) WHERE (is_answer = true);
CREATE INDEX idx_thread_comments_moderated_by ON public.thread_comments USING btree (moderated_by);
CREATE INDEX idx_thread_comments_moderation_status ON public.thread_comments USING btree (moderation_status);
CREATE INDEX idx_thread_comments_parent_id ON public.thread_comments USING btree (parent_comment_id);
CREATE INDEX idx_thread_comments_thread_id ON public.thread_comments USING btree (thread_id);
CREATE INDEX idx_thread_tags_tag ON public.thread_tags USING btree (tag);
CREATE INDEX idx_thread_tags_thread_id ON public.thread_tags USING btree (thread_id);
CREATE INDEX idx_tournament_entries_score ON public.tournament_entries USING btree (tournament_id, score DESC);
CREATE INDEX idx_tournament_entries_tournament_id ON public.tournament_entries USING btree (tournament_id);
CREATE INDEX idx_tournament_entries_user_id ON public.tournament_entries USING btree (user_id);
CREATE INDEX idx_tournaments_created_by ON public.tournaments USING btree (created_by);
CREATE INDEX idx_tournaments_dates ON public.tournaments USING btree (start_date, end_date);
CREATE INDEX idx_tournaments_status ON public.tournaments USING btree (status);
CREATE INDEX idx_transactions_buyer_id ON public.transactions USING btree (buyer_id);
CREATE INDEX idx_transactions_order_id ON public.transactions USING btree (order_id);
CREATE INDEX idx_transactions_seller_account_id ON public.transactions USING btree (seller_account_id);
CREATE INDEX idx_tutorial_completions_step_id ON public.tutorial_completions USING btree (step_id);
CREATE INDEX idx_tutorial_completions_tutorial_id ON public.tutorial_completions USING btree (tutorial_id);
CREATE INDEX idx_tutorial_completions_user_id ON public.tutorial_completions USING btree (user_id);
CREATE INDEX idx_tutorial_steps_step_number ON public.tutorial_steps USING btree (tutorial_id, step_number);
CREATE INDEX idx_tutorial_steps_tutorial_id ON public.tutorial_steps USING btree (tutorial_id);
CREATE INDEX idx_tutorial_tags_tag ON public.tutorial_tags USING btree (tag);
CREATE INDEX idx_tutorial_tags_tutorial_id ON public.tutorial_tags USING btree (tutorial_id);
CREATE INDEX idx_tutorials_author_id ON public.tutorials USING btree (author_id);
CREATE INDEX idx_tutorials_created_at ON public.tutorials USING btree (created_at DESC);
CREATE INDEX idx_tutorials_difficulty ON public.tutorials USING btree (difficulty);
CREATE INDEX idx_tutorials_moderated_by ON public.tutorials USING btree (moderated_by);
CREATE INDEX idx_tutorials_moderation_status ON public.tutorials USING btree (moderation_status);
CREATE INDEX idx_tutorials_status ON public.tutorials USING btree (status);
CREATE INDEX idx_tutorials_tutorial_type ON public.tutorials USING btree (tutorial_type);
CREATE INDEX idx_user_achievements_achievement_id ON public.user_achievements USING btree (achievement_id);
CREATE INDEX idx_user_achievements_user_id ON public.user_achievements USING btree (user_id);
CREATE INDEX idx_user_blocks_blocked_id ON public.user_blocks USING btree (blocked_id);
CREATE INDEX idx_user_blocks_blocker_id ON public.user_blocks USING btree (blocker_id);
CREATE INDEX idx_user_contacts_contact_id ON public.user_contacts USING btree (contact_id);
CREATE INDEX idx_user_contacts_is_favorite ON public.user_contacts USING btree (is_favorite);
CREATE INDEX idx_user_contacts_user_id ON public.user_contacts USING btree (user_id);
CREATE INDEX idx_user_reports_blog_id ON public.user_reports USING btree (blog_id);
CREATE INDEX idx_user_reports_status_priority ON public.user_reports USING btree (status, priority);
CREATE INDEX idx_user_reports_thread_comment_id ON public.user_reports USING btree (thread_comment_id);
CREATE INDEX idx_user_reports_thread_id ON public.user_reports USING btree (thread_id);
CREATE INDEX idx_user_reports_tutorial_id ON public.user_reports USING btree (tutorial_id);

-- Foreign keys (105) — added after every table exists
alter table public."admin_logs" add constraint "admin_logs_performed_by_fkey" FOREIGN KEY (performed_by) REFERENCES profiles(id);
alter table public."blog_bookmarks" add constraint "blog_bookmarks_blog_id_fkey" FOREIGN KEY (blog_id) REFERENCES community_blogs(id) ON DELETE CASCADE;
alter table public."blog_bookmarks" add constraint "blog_bookmarks_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."blog_tags" add constraint "blog_tags_blog_id_fkey" FOREIGN KEY (blog_id) REFERENCES community_blogs(id) ON DELETE CASCADE;
alter table public."bulk_operations" add constraint "bulk_operations_moderator_id_fkey" FOREIGN KEY (moderator_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."cart_items" add constraint "cart_items_cart_id_fkey" FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE;
alter table public."cart_items" add constraint "cart_items_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."carts" add constraint "carts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_blog_id_fkey" FOREIGN KEY (blog_id) REFERENCES community_blogs(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_comment_id_fkey" FOREIGN KEY (comment_id) REFERENCES model_comments(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_thread_comment_id_fkey" FOREIGN KEY (thread_comment_id) REFERENCES thread_comments(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_thread_id_fkey" FOREIGN KEY (thread_id) REFERENCES community_threads(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_tutorial_id_fkey" FOREIGN KEY (tutorial_id) REFERENCES tutorials(id) ON DELETE CASCADE;
alter table public."comment_likes" add constraint "comment_likes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public."community_blogs" add constraint "community_blogs_author_id_fkey" FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."community_blogs" add constraint "community_blogs_moderated_by_fkey" FOREIGN KEY (moderated_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."community_threads" add constraint "community_threads_author_id_fkey" FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."community_threads" add constraint "community_threads_moderated_by_fkey" FOREIGN KEY (moderated_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."content_flags" add constraint "content_flags_flagged_by_fkey" FOREIGN KEY (flagged_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."content_flags" add constraint "content_flags_resolved_by_fkey" FOREIGN KEY (resolved_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."content_moderation" add constraint "content_moderation_assigned_to_fkey" FOREIGN KEY (assigned_to) REFERENCES profiles(id);
alter table public."content_moderation" add constraint "content_moderation_created_by_fkey" FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."conversation_participants" add constraint "conversation_participants_conversation_id_fkey" FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE;
alter table public."conversation_participants" add constraint "conversation_participants_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."conversations" add constraint "conversations_user1_id_fkey" FOREIGN KEY (user1_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."conversations" add constraint "conversations_user2_id_fkey" FOREIGN KEY (user2_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."email_preferences" add constraint "email_preferences_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."error_logs" add constraint "error_logs_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."leaderboards" add constraint "leaderboards_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."license_agreements" add constraint "license_agreements_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."license_agreements" add constraint "license_agreements_order_item_id_fkey" FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE;
alter table public."license_agreements" add constraint "license_agreements_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."message_reports" add constraint "message_reports_assigned_to_fkey" FOREIGN KEY (assigned_to) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."message_reports" add constraint "message_reports_conversation_id_fkey" FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE;
alter table public."message_reports" add constraint "message_reports_message_id_fkey" FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE SET NULL;
alter table public."message_reports" add constraint "message_reports_reported_user_id_fkey" FOREIGN KEY (reported_user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."message_reports" add constraint "message_reports_reporter_id_fkey" FOREIGN KEY (reporter_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."message_reports" add constraint "message_reports_resolved_by_fkey" FOREIGN KEY (resolved_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."messages" add constraint "messages_conversation_id_fkey" FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE;
alter table public."messages" add constraint "messages_reply_to_message_id_fkey" FOREIGN KEY (reply_to_message_id) REFERENCES messages(id) ON DELETE SET NULL;
alter table public."messages" add constraint "messages_sender_id_fkey" FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."model_comments" add constraint "model_comments_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."model_comments" add constraint "model_comments_parent_comment_id_fkey" FOREIGN KEY (parent_comment_id) REFERENCES model_comments(id) ON DELETE CASCADE;
alter table public."model_comments" add constraint "model_comments_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."model_downloads" add constraint "model_downloads_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."model_downloads" add constraint "model_downloads_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public."model_files" add constraint "model_files_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."model_tags" add constraint "model_tags_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."model_views" add constraint "model_views_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE;
alter table public."model_views" add constraint "model_views_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public."models" add constraint "models_owner_id_fkey" FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public."moderation_decisions" add constraint "moderation_decisions_moderation_id_fkey" FOREIGN KEY (moderation_id) REFERENCES content_moderation(id) ON DELETE CASCADE;
alter table public."moderation_decisions" add constraint "moderation_decisions_moderator_id_fkey" FOREIGN KEY (moderator_id) REFERENCES profiles(id);
alter table public."notifications" add constraint "notifications_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."order_items" add constraint "order_items_model_id_fkey" FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE RESTRICT;
alter table public."order_items" add constraint "order_items_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public."orders" add constraint "orders_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."payments" add constraint "payments_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE;
alter table public."payments" add constraint "payments_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."payouts" add constraint "payouts_seller_account_id_fkey" FOREIGN KEY (seller_account_id) REFERENCES seller_accounts(id) ON DELETE CASCADE;
alter table public."profiles" add constraint "profiles_admin_role_id_fkey" FOREIGN KEY (admin_role_id) REFERENCES admin_roles(id);
alter table public."profiles" add constraint "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public."profiles" add constraint "profiles_role_granted_by_fkey" FOREIGN KEY (role_granted_by) REFERENCES profiles(id);
alter table public."report_resolutions" add constraint "report_resolutions_moderator_id_fkey" FOREIGN KEY (moderator_id) REFERENCES profiles(id);
alter table public."report_resolutions" add constraint "report_resolutions_report_id_fkey" FOREIGN KEY (report_id) REFERENCES user_reports(id) ON DELETE CASCADE;
alter table public."role_invitations" add constraint "role_invitations_invited_by_fkey" FOREIGN KEY (invited_by) REFERENCES profiles(id);
alter table public."role_invitations" add constraint "role_invitations_target_role_fkey" FOREIGN KEY (target_role) REFERENCES admin_roles(name);
alter table public."role_votes" add constraint "role_votes_invitation_id_fkey" FOREIGN KEY (invitation_id) REFERENCES role_invitations(id) ON DELETE CASCADE;
alter table public."role_votes" add constraint "role_votes_voter_id_fkey" FOREIGN KEY (voter_id) REFERENCES profiles(id);
alter table public."seller_accounts" add constraint "seller_accounts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."thread_bookmarks" add constraint "thread_bookmarks_thread_id_fkey" FOREIGN KEY (thread_id) REFERENCES community_threads(id) ON DELETE CASCADE;
alter table public."thread_bookmarks" add constraint "thread_bookmarks_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."thread_comments" add constraint "thread_comments_author_id_fkey" FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."thread_comments" add constraint "thread_comments_moderated_by_fkey" FOREIGN KEY (moderated_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."thread_comments" add constraint "thread_comments_parent_comment_id_fkey" FOREIGN KEY (parent_comment_id) REFERENCES thread_comments(id) ON DELETE CASCADE;
alter table public."thread_comments" add constraint "thread_comments_thread_id_fkey" FOREIGN KEY (thread_id) REFERENCES community_threads(id) ON DELETE CASCADE;
alter table public."thread_tags" add constraint "thread_tags_thread_id_fkey" FOREIGN KEY (thread_id) REFERENCES community_threads(id) ON DELETE CASCADE;
alter table public."tournament_entries" add constraint "tournament_entries_entry_model_id_fkey" FOREIGN KEY (entry_model_id) REFERENCES models(id) ON DELETE SET NULL;
alter table public."tournament_entries" add constraint "tournament_entries_tournament_id_fkey" FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
alter table public."tournament_entries" add constraint "tournament_entries_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."tournaments" add constraint "tournaments_created_by_fkey" FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."transactions" add constraint "transactions_buyer_id_fkey" FOREIGN KEY (buyer_id) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."transactions" add constraint "transactions_order_id_fkey" FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
alter table public."transactions" add constraint "transactions_seller_account_id_fkey" FOREIGN KEY (seller_account_id) REFERENCES seller_accounts(id) ON DELETE SET NULL;
alter table public."transactions" add constraint "transactions_seller_id_fkey" FOREIGN KEY (seller_id) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."tutorial_completions" add constraint "tutorial_completions_step_id_fkey" FOREIGN KEY (step_id) REFERENCES tutorial_steps(id) ON DELETE CASCADE;
alter table public."tutorial_completions" add constraint "tutorial_completions_tutorial_id_fkey" FOREIGN KEY (tutorial_id) REFERENCES tutorials(id) ON DELETE CASCADE;
alter table public."tutorial_completions" add constraint "tutorial_completions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."tutorial_steps" add constraint "tutorial_steps_tutorial_id_fkey" FOREIGN KEY (tutorial_id) REFERENCES tutorials(id) ON DELETE CASCADE;
alter table public."tutorial_tags" add constraint "tutorial_tags_tutorial_id_fkey" FOREIGN KEY (tutorial_id) REFERENCES tutorials(id) ON DELETE CASCADE;
alter table public."tutorials" add constraint "tutorials_author_id_fkey" FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."tutorials" add constraint "tutorials_moderated_by_fkey" FOREIGN KEY (moderated_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public."user_achievements" add constraint "user_achievements_achievement_id_fkey" FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE;
alter table public."user_achievements" add constraint "user_achievements_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."user_blocks" add constraint "user_blocks_blocked_id_fkey" FOREIGN KEY (blocked_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."user_blocks" add constraint "user_blocks_blocker_id_fkey" FOREIGN KEY (blocker_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."user_contacts" add constraint "user_contacts_contact_id_fkey" FOREIGN KEY (contact_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."user_contacts" add constraint "user_contacts_user_id_fkey" FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public."user_reports" add constraint "user_reports_assigned_to_fkey" FOREIGN KEY (assigned_to) REFERENCES profiles(id);
alter table public."user_reports" add constraint "user_reports_blog_id_fkey" FOREIGN KEY (blog_id) REFERENCES community_blogs(id) ON DELETE CASCADE;
alter table public."user_reports" add constraint "user_reports_reporter_id_fkey" FOREIGN KEY (reporter_id) REFERENCES profiles(id);
alter table public."user_reports" add constraint "user_reports_thread_comment_id_fkey" FOREIGN KEY (thread_comment_id) REFERENCES thread_comments(id) ON DELETE CASCADE;
alter table public."user_reports" add constraint "user_reports_thread_id_fkey" FOREIGN KEY (thread_id) REFERENCES community_threads(id) ON DELETE CASCADE;
alter table public."user_reports" add constraint "user_reports_tutorial_id_fkey" FOREIGN KEY (tutorial_id) REFERENCES tutorials(id) ON DELETE CASCADE;

-- Functions (35)
CREATE OR REPLACE FUNCTION public.auto_add_admin_contacts()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
    admin_user profiles%ROWTYPE;
BEGIN
    -- Only run when role changes to admin level
    IF NEW.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN') AND OLD.role IS DISTINCT FROM NEW.role THEN
        -- Add all other admins as contacts for this user
        FOR admin_user IN SELECT * FROM profiles WHERE role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN') AND id != NEW.id LOOP
            INSERT INTO public.user_contacts (user_id, contact_id, is_favorite, notes)
            VALUES (NEW.id, admin_user.id, TRUE, 'Auto-added admin contact')
            ON CONFLICT (user_id, contact_id) DO NOTHING;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.complete_stripe_checkout(p_user_id uuid, p_cart_id uuid, p_session_id text, p_payment_intent_id text, p_customer_email text, p_items jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_order_id uuid;
  v_already_existed boolean := false;
  v_total_cents bigint;
  v_order_items jsonb;
begin
  -- Idempotent fast path: Stripe already delivered this session once.
  select id into v_order_id
  from public.orders
  where stripe_checkout_session_id = p_session_id;

  if v_order_id is not null then
    v_already_existed := true;
  else
    select coalesce(sum((item->>'price_cents')::bigint * (item->>'quantity')::int), 0)
      into v_total_cents
    from jsonb_array_elements(p_items) as item;

    insert into public.orders (
      user_id, status, total_amount_cents, currency,
      stripe_checkout_session_id, stripe_payment_intent_id,
      completed_at, metadata
    )
    values (
      p_user_id, 'completed', v_total_cents, 'USD',
      p_session_id, p_payment_intent_id,
      now(), jsonb_build_object('session_id', p_session_id, 'customer_email', p_customer_email)
    )
    on conflict (stripe_checkout_session_id) do nothing
    returning id into v_order_id;

    if v_order_id is null then
      -- Lost a race with a concurrent webhook delivery for the same session.
      select id into v_order_id
      from public.orders
      where stripe_checkout_session_id = p_session_id;
      v_already_existed := true;
    else
      insert into public.order_items (
        order_id, model_id, model_title, price_cents, quantity, subtotal_cents
      )
      select
        v_order_id,
        (item->>'model_id')::uuid,
        item->>'model_title',
        (item->>'price_cents')::bigint,
        (item->>'quantity')::int,
        (item->>'price_cents')::bigint * (item->>'quantity')::int
      from jsonb_array_elements(p_items) as item;

      insert into public.payments (
        order_id, user_id, amount_cents, currency,
        stripe_payment_intent_id, status, succeeded_at, payment_method, metadata
      )
      values (
        v_order_id, p_user_id, v_total_cents, 'USD',
        p_payment_intent_id, 'succeeded', now(), 'card',
        jsonb_build_object('session_id', p_session_id)
      );

      insert into public.license_agreements (order_item_id, user_id, model_id, license_type, is_active)
      select oi.id, p_user_id, oi.model_id, 'personal', true
      from public.order_items oi
      where oi.order_id = v_order_id;

      delete from public.cart_items where cart_id = p_cart_id;
    end if;
  end if;

  select jsonb_agg(jsonb_build_object('id', oi.id, 'model_id', oi.model_id, 'model_title', oi.model_title))
    into v_order_items
  from public.order_items oi
  where oi.order_id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'already_existed', v_already_existed,
    'order_items', coalesce(v_order_items, '[]'::jsonb)
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_unread_notification_count(target_user_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE user_id = target_user_id
        AND status = 'unread'
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_blog_create_for_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- When blog is created, create moderation entry for review (content is already live if status = 'published')
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'blog' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'blog',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_model_publish_for_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- Only create moderation record if status changed to LIVE
    IF NEW.status = 'LIVE' AND OLD.status != 'LIVE' THEN
        INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
        VALUES ('model', NEW.id, 'pending_review', 'high', NEW.owner_id);
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  insert into public.profiles (
    id, 
    email, 
    role,
    display_name,
    first_name,
    last_name,
    user_type
  )
  values (
    new.id, 
    new.email, 
    COALESCE(
      CASE 
        WHEN new.raw_user_meta_data->>'user_type' = 'creator' THEN 'CREATOR'
        WHEN new.raw_user_meta_data->>'user_type' = 'super_user' THEN 'SUPER'
        ELSE 'BUYER'
      END,
      'BUYER'
    ),
    -- Set display_name: use provided value, or first_name + last_name, or email prefix, or 'User'
    COALESCE(
      new.raw_user_meta_data->>'display_name',
      CASE 
        WHEN new.raw_user_meta_data->>'first_name' IS NOT NULL 
          THEN TRIM(COALESCE(new.raw_user_meta_data->>'first_name', '') || ' ' || COALESCE(new.raw_user_meta_data->>'last_name', ''))
        ELSE SPLIT_PART(new.email, '@', 1)
      END,
      'User'
    ),
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'last_name',
    COALESCE(new.raw_user_meta_data->>'user_type', 'user')
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.handle_thread_comment_for_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- When comment is created, create moderation entry for review (content is already live)
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'thread_comment' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'thread_comment',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_thread_create_for_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- When thread is created, create moderation entry for review (content is already live)
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'thread' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'thread',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.handle_tutorial_create_for_moderation()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    -- When tutorial is created, create moderation entry for review (content is already live if status = 'published')
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'tutorial' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'tutorial',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.increment_model_downloads(model_id_input uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  UPDATE public.models 
  SET downloads = COALESCE(downloads, 0) + 1,
      last_updated = NOW()
  WHERE id = model_id_input;
END;
$function$;

CREATE OR REPLACE FUNCTION public.is_model_published(model_id_input uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.models 
    WHERE id = model_id_input AND status = 'LIVE'
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.log_role_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Only log if role actually changed
  IF OLD.role != NEW.role THEN
    INSERT INTO admin_logs (
      action,
      performed_by,
      target_type,
      target_id,
      details
    ) VALUES (
      'role_changed',
      NEW.role_granted_by,
      'user',
      NEW.id,
      jsonb_build_object(
        'previous_role', OLD.role,
        'new_role', NEW.role,
        'changed_at', NOW()
      )
    );
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_conversation_unread()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    UPDATE public.conversations 
    SET is_read = FALSE 
    WHERE id = NEW.conversation_id;
    
    -- Update participant last_read_at for others
    UPDATE public.conversation_participants
    SET last_read_at = NOW()
    WHERE conversation_id = NEW.conversation_id 
    AND user_id = NEW.sender_id;
    
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.mark_notification_read(notification_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
BEGIN
    UPDATE public.notifications
    SET 
        status = 'read',
        read_at = NOW()
    WHERE id = notification_id
    AND user_id = auth.uid();
    
    RETURN FOUND;
END;
$function$;

CREATE OR REPLACE FUNCTION public.normalize_tag()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN NEW.tag := lower(trim(NEW.tag)); RETURN NEW; END; $function$;

CREATE OR REPLACE FUNCTION public.prevent_self_role_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Check if this is a self-promotion (user changing their own role)
  -- Only block if the user is trying to change their own role AND role_granted_by is NULL or same as their ID
  IF OLD.id = NEW.id AND (NEW.role_granted_by IS NULL OR NEW.role_granted_by = OLD.id) THEN
    -- Allow self-switching only between BUYER and CREATOR
    IF (OLD.role = 'BUYER' AND NEW.role = 'CREATOR') OR 
       (OLD.role = 'CREATOR' AND NEW.role = 'BUYER') THEN
      -- Allow BUYER ↔ CREATOR switching
      RETURN NEW;
    ELSE
      -- Block all other self-role changes
      RAISE EXCEPTION 'Self-promotion/demotion is not allowed. Only BUYER ↔ CREATOR switching is permitted.';
    END IF;
  END IF;
  
  -- For role changes by others (admin-promoted), ensure role_granted_by is set
  IF OLD.role != NEW.role AND NEW.role_granted_by IS NULL THEN
    RAISE EXCEPTION 'role_granted_by must be set when changing roles';
  END IF;
  
  -- If role_granted_by is set and different from the user being changed, allow it
  -- This covers admin-promoted role changes
  IF OLD.role != NEW.role AND NEW.role_granted_by IS NOT NULL AND NEW.role_granted_by != OLD.id THEN
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.recalc_model_ratings(p_model_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE public.models m
  SET
    total_ratings  = COALESCE((SELECT COUNT(*) FROM public.model_reviews r WHERE r.model_id = p_model_id), 0),
    average_rating = COALESCE(ROUND((SELECT AVG(r.rating)::numeric FROM public.model_reviews r WHERE r.model_id = p_model_id), 2), 0),
    last_updated   = now()
  WHERE m.id = p_model_id;
END $function$;

CREATE OR REPLACE FUNCTION public.tg_sync_favorite_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  if (tg_op = 'INSERT') then
    if new.reaction_type = 'favorite' and new.model_id is not null then
      update public.models set favorite_count = favorite_count + 1 where id = new.model_id;
    end if;
    return new;
  elsif (tg_op = 'DELETE') then
    if old.reaction_type = 'favorite' and old.model_id is not null then
      update public.models set favorite_count = greatest(favorite_count - 1, 0) where id = old.model_id;
    end if;
    return old;
  end if;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION public.trg_model_comments_after_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE v_model uuid;
BEGIN
  v_model := COALESCE(NEW.model_id, OLD.model_id);
  UPDATE public.models
  SET total_comments = COALESCE((SELECT COUNT(*) FROM public.model_comments c WHERE c.model_id = v_model AND c.is_deleted = false), 0),
      last_updated   = now()
  WHERE id = v_model;
  RETURN NULL;
END $function$;

CREATE OR REPLACE FUNCTION public.trg_model_reviews_after_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  PERFORM public.recalc_model_ratings( COALESCE(NEW.model_id, OLD.model_id) );
  RETURN NULL;
END $function$;

CREATE OR REPLACE FUNCTION public.trg_model_views_after_insert()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE public.models SET view_count = view_count + 1, last_updated = now()
  WHERE id = NEW.model_id;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.update_blog_like_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.blog_id IS NOT NULL THEN
        UPDATE public.community_blogs
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE blog_id = NEW.blog_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.blog_id IS NOT NULL THEN
        UPDATE public.community_blogs
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE blog_id = OLD.blog_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_blog_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_cart_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    UPDATE public.carts SET updated_at = NOW() WHERE id = NEW.cart_id;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_conversation_timestamp()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    UPDATE public.conversations 
    SET last_message_at = NOW(), updated_at = NOW() 
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_model_aggregates()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Update review count and average rating
  UPDATE public.models 
  SET 
    total_ratings = (
      SELECT COUNT(*) FROM public.model_reviews 
      WHERE model_id = COALESCE(NEW.model_id, OLD.model_id)
    ),
    average_rating = (
      SELECT COALESCE(AVG(rating), 0.00) FROM public.model_reviews 
      WHERE model_id = COALESCE(NEW.model_id, OLD.model_id)
    ),
    last_updated = NOW()
  WHERE id = COALESCE(NEW.model_id, OLD.model_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_model_download_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  -- Update the downloads count in models table
  UPDATE public.models
  SET 
    downloads = (
      SELECT COUNT(*) 
      FROM public.model_downloads 
      WHERE model_id = NEW.model_id 
      AND download_type = 'full'
    ),
    last_updated = NOW()
  WHERE id = NEW.model_id;
  
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_moderation_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_thread_comment_like_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.thread_comment_id IS NOT NULL THEN
        UPDATE public.thread_comments
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE thread_comment_id = NEW.thread_comment_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.thread_comment_id IS NOT NULL THEN
        UPDATE public.thread_comments
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE thread_comment_id = OLD.thread_comment_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_thread_comment_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_thread_like_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.thread_id IS NOT NULL THEN
        UPDATE public.community_threads
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE thread_id = NEW.thread_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.thread_id IS NOT NULL THEN
        UPDATE public.community_threads
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE thread_id = OLD.thread_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_thread_reply_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.community_threads
        SET reply_count = reply_count + 1,
            last_activity_at = NOW()
        WHERE id = NEW.thread_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.community_threads
        SET reply_count = GREATEST(0, reply_count - 1)
        WHERE id = OLD.thread_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_thread_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_tutorial_like_count()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.tutorial_id IS NOT NULL THEN
        UPDATE public.tutorials
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE tutorial_id = NEW.tutorial_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.tutorial_id IS NOT NULL THEN
        UPDATE public.tutorials
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE tutorial_id = OLD.tutorial_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_tutorial_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

-- Triggers (29)
CREATE TRIGGER blog_tags_normalize BEFORE INSERT OR UPDATE ON public.blog_tags FOR EACH ROW EXECUTE FUNCTION normalize_tag();
CREATE TRIGGER cart_items_updated_at AFTER INSERT OR UPDATE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION update_cart_updated_at();
CREATE TRIGGER tr_like_fav_counter AFTER INSERT OR DELETE ON public.comment_likes FOR EACH ROW EXECUTE FUNCTION tg_sync_favorite_count();
CREATE TRIGGER trg_comment_likes_blog_count AFTER INSERT OR DELETE ON public.comment_likes FOR EACH ROW EXECUTE FUNCTION update_blog_like_count();
CREATE TRIGGER trg_comment_likes_thread_comment_count AFTER INSERT OR DELETE ON public.comment_likes FOR EACH ROW EXECUTE FUNCTION update_thread_comment_like_count();
CREATE TRIGGER trg_comment_likes_thread_count AFTER INSERT OR DELETE ON public.comment_likes FOR EACH ROW EXECUTE FUNCTION update_thread_like_count();
CREATE TRIGGER trg_comment_likes_tutorial_count AFTER INSERT OR DELETE ON public.comment_likes FOR EACH ROW EXECUTE FUNCTION update_tutorial_like_count();
CREATE TRIGGER on_blog_create_for_moderation AFTER INSERT ON public.community_blogs FOR EACH ROW EXECUTE FUNCTION handle_blog_create_for_moderation();
CREATE TRIGGER trg_community_blogs_updated_at BEFORE UPDATE ON public.community_blogs FOR EACH ROW EXECUTE FUNCTION update_blog_updated_at();
CREATE TRIGGER on_thread_create_for_moderation AFTER INSERT ON public.community_threads FOR EACH ROW EXECUTE FUNCTION handle_thread_create_for_moderation();
CREATE TRIGGER trg_community_threads_updated_at BEFORE UPDATE ON public.community_threads FOR EACH ROW EXECUTE FUNCTION update_thread_updated_at();
CREATE TRIGGER trigger_content_moderation_updated_at BEFORE UPDATE ON public.content_moderation FOR EACH ROW EXECUTE FUNCTION update_moderation_updated_at();
CREATE TRIGGER messages_conversation_update AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION update_conversation_timestamp();
CREATE TRIGGER messages_mark_unread AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION mark_conversation_unread();
CREATE TRIGGER trg_model_comments_after_change AFTER INSERT OR DELETE OR UPDATE ON public.model_comments FOR EACH ROW EXECUTE FUNCTION trg_model_comments_after_change();
CREATE TRIGGER trg_update_model_download_count AFTER INSERT ON public.model_downloads FOR EACH ROW EXECUTE FUNCTION update_model_download_count();
CREATE TRIGGER model_tags_normalize BEFORE INSERT OR UPDATE ON public.model_tags FOR EACH ROW EXECUTE FUNCTION normalize_tag();
CREATE TRIGGER trg_model_views_after_insert AFTER INSERT ON public.model_views FOR EACH ROW EXECUTE FUNCTION trg_model_views_after_insert();
CREATE TRIGGER on_model_status_update_for_moderation AFTER UPDATE OF status ON public.models FOR EACH ROW EXECUTE FUNCTION handle_model_publish_for_moderation();
CREATE TRIGGER log_role_change_trigger AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION log_role_change();
CREATE TRIGGER prevent_self_role_change_trigger BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION prevent_self_role_change();
CREATE TRIGGER trigger_auto_add_admin_contacts AFTER UPDATE ON public.profiles FOR EACH ROW WHEN ((old.role IS DISTINCT FROM new.role)) EXECUTE FUNCTION auto_add_admin_contacts();
CREATE TRIGGER on_thread_comment_create_for_moderation AFTER INSERT ON public.thread_comments FOR EACH ROW EXECUTE FUNCTION handle_thread_comment_for_moderation();
CREATE TRIGGER trg_thread_comments_reply_count AFTER INSERT OR DELETE ON public.thread_comments FOR EACH ROW EXECUTE FUNCTION update_thread_reply_count();
CREATE TRIGGER trg_thread_comments_updated_at BEFORE UPDATE ON public.thread_comments FOR EACH ROW EXECUTE FUNCTION update_thread_comment_updated_at();
CREATE TRIGGER thread_tags_normalize BEFORE INSERT OR UPDATE ON public.thread_tags FOR EACH ROW EXECUTE FUNCTION normalize_tag();
CREATE TRIGGER tutorial_tags_normalize BEFORE INSERT OR UPDATE ON public.tutorial_tags FOR EACH ROW EXECUTE FUNCTION normalize_tag();
CREATE TRIGGER on_tutorial_create_for_moderation AFTER INSERT ON public.tutorials FOR EACH ROW EXECUTE FUNCTION handle_tutorial_create_for_moderation();
CREATE TRIGGER trg_tutorials_updated_at BEFORE UPDATE ON public.tutorials FOR EACH ROW EXECUTE FUNCTION update_tutorial_updated_at();

-- Views (2). Ownership/grants are applied by Supabase tooling.
create or replace view public."model_download_stats" as SELECT m.id AS model_id,
    m.title,
    m.owner_id,
    count(d.id) AS total_downloads,
    count(
        CASE
            WHEN d.download_type = 'full'::text THEN 1
            ELSE NULL::integer
        END) AS full_downloads,
    count(
        CASE
            WHEN d.download_type = 'preview'::text THEN 1
            ELSE NULL::integer
        END) AS preview_downloads,
    count(
        CASE
            WHEN d.user_id IS NOT NULL THEN 1
            ELSE NULL::integer
        END) AS authenticated_downloads,
    count(
        CASE
            WHEN d.user_id IS NULL THEN 1
            ELSE NULL::integer
        END) AS anonymous_downloads,
    max(d.downloaded_at) AS last_download_at,
    count(DISTINCT d.user_id) AS unique_downloaders
   FROM models m
     LEFT JOIN model_downloads d ON m.id = d.model_id
  GROUP BY m.id, m.title, m.owner_id;

create or replace view public."user_download_history" as SELECT d.user_id,
    d.model_id,
    m.title AS model_title,
    d.download_type,
    d.file_type,
    d.downloaded_at,
    p.display_name AS model_owner
   FROM model_downloads d
     JOIN models m ON d.model_id = m.id
     LEFT JOIN profiles p ON m.owner_id = p.id
  WHERE d.user_id IS NOT NULL
  ORDER BY d.downloaded_at DESC;

-- Row level security
alter table public."achievements" enable row level security;
alter table public."admin_logs" enable row level security;
alter table public."admin_roles" enable row level security;
alter table public."blog_bookmarks" enable row level security;
alter table public."blog_tags" enable row level security;
alter table public."bulk_operations" enable row level security;
alter table public."cart_items" enable row level security;
alter table public."carts" enable row level security;
alter table public."comment_likes" enable row level security;
alter table public."community_blogs" enable row level security;
alter table public."community_threads" enable row level security;
alter table public."content_flags" enable row level security;
alter table public."content_moderation" enable row level security;
alter table public."conversation_participants" enable row level security;
alter table public."conversations" enable row level security;
alter table public."email_preferences" enable row level security;
alter table public."error_logs" enable row level security;
alter table public."leaderboards" enable row level security;
alter table public."license_agreements" enable row level security;
alter table public."message_reports" enable row level security;
alter table public."messages" enable row level security;
alter table public."model_comments" enable row level security;
alter table public."model_downloads" enable row level security;
alter table public."model_files" enable row level security;
alter table public."model_tags" enable row level security;
alter table public."model_views" enable row level security;
alter table public."models" enable row level security;
alter table public."moderation_decisions" enable row level security;
alter table public."notifications" enable row level security;
alter table public."order_items" enable row level security;
alter table public."orders" enable row level security;
alter table public."payments" enable row level security;
alter table public."payouts" enable row level security;
alter table public."performance_metrics" enable row level security;
alter table public."profiles" enable row level security;
alter table public."report_resolutions" enable row level security;
alter table public."role_invitations" enable row level security;
alter table public."role_votes" enable row level security;
alter table public."seller_accounts" enable row level security;
alter table public."thread_bookmarks" enable row level security;
alter table public."thread_comments" enable row level security;
alter table public."thread_tags" enable row level security;
alter table public."tournament_entries" enable row level security;
alter table public."tournaments" enable row level security;
alter table public."transactions" enable row level security;
alter table public."tutorial_completions" enable row level security;
alter table public."tutorial_steps" enable row level security;
alter table public."tutorial_tags" enable row level security;
alter table public."tutorials" enable row level security;
alter table public."user_achievements" enable row level security;
alter table public."user_blocks" enable row level security;
alter table public."user_contacts" enable row level security;
alter table public."user_reports" enable row level security;

-- Policies (169)
create policy "Moderators can manage achievements" on public."achievements" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read achievements" on public."achievements" as PERMISSIVE for select to public using (true);
create policy "SUPER_ADMIN+ can view admin logs" on public."admin_logs" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['SUPER_ADMIN'::text, 'FOUNDER'::text]))))));
create policy "Anyone can read admin roles" on public."admin_roles" as PERMISSIVE for select to public using (true);
create policy "Users can create their own blog bookmarks" on public."blog_bookmarks" as PERMISSIVE for insert to "authenticated" with check ((user_id = auth.uid()));
create policy "Users can delete their own blog bookmarks" on public."blog_bookmarks" as PERMISSIVE for delete to public using ((user_id = auth.uid()));
create policy "Users can view their own blog bookmarks" on public."blog_bookmarks" as PERMISSIVE for select to public using ((user_id = auth.uid()));
create policy "Public can read blog tags" on public."blog_tags" as PERMISSIVE for select to public using (true);
create policy "Users can add tags to their blogs" on public."blog_tags" as PERMISSIVE for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM community_blogs
  WHERE ((community_blogs.id = blog_tags.blog_id) AND (community_blogs.author_id = auth.uid())))));
create policy "Users can delete tags from their blogs" on public."blog_tags" as PERMISSIVE for delete to public using ((EXISTS ( SELECT 1
   FROM community_blogs
  WHERE ((community_blogs.id = blog_tags.blog_id) AND (community_blogs.author_id = auth.uid())))));
create policy "Moderators can create bulk operations" on public."bulk_operations" as PERMISSIVE for insert to public with check (((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))) AND (auth.uid() = moderator_id)));
create policy "Moderators can view bulk operations" on public."bulk_operations" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Users can delete their own cart items" on public."cart_items" as PERMISSIVE for delete to public using ((EXISTS ( SELECT 1
   FROM carts
  WHERE ((carts.id = cart_items.cart_id) AND (carts.user_id = auth.uid())))));
create policy "Users can insert their own cart items" on public."cart_items" as PERMISSIVE for insert to public with check ((EXISTS ( SELECT 1
   FROM carts
  WHERE ((carts.id = cart_items.cart_id) AND (carts.user_id = auth.uid())))));
create policy "Users can update their own cart items" on public."cart_items" as PERMISSIVE for update to public using ((EXISTS ( SELECT 1
   FROM carts
  WHERE ((carts.id = cart_items.cart_id) AND (carts.user_id = auth.uid()))))) with check ((EXISTS ( SELECT 1
   FROM carts
  WHERE ((carts.id = cart_items.cart_id) AND (carts.user_id = auth.uid())))));
create policy "Users can view their own cart items" on public."cart_items" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM carts
  WHERE ((carts.id = cart_items.cart_id) AND (carts.user_id = auth.uid())))));
create policy "Users can delete their own cart" on public."carts" as PERMISSIVE for delete to public using ((auth.uid() = user_id));
create policy "Users can insert their own cart" on public."carts" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Users can update their own cart" on public."carts" as PERMISSIVE for update to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "Users can view their own cart" on public."carts" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "Public can read blog likes" on public."comment_likes" as PERMISSIVE for select to public using ((blog_id IS NOT NULL));
create policy "Public can read thread likes" on public."comment_likes" as PERMISSIVE for select to public using (((thread_id IS NOT NULL) OR (thread_comment_id IS NOT NULL)));
create policy "Public can read tutorial likes" on public."comment_likes" as PERMISSIVE for select to public using ((tutorial_id IS NOT NULL));
create policy "Users can like blogs" on public."comment_likes" as PERMISSIVE for insert to "authenticated" with check (((user_id = auth.uid()) AND (blog_id IS NOT NULL)));
create policy "Users can like threads" on public."comment_likes" as PERMISSIVE for insert to "authenticated" with check (((user_id = auth.uid()) AND ((thread_id IS NOT NULL) OR (thread_comment_id IS NOT NULL))));
create policy "Users can like tutorials" on public."comment_likes" as PERMISSIVE for insert to "authenticated" with check (((user_id = auth.uid()) AND (tutorial_id IS NOT NULL)));
create policy "Users can unlike blogs" on public."comment_likes" as PERMISSIVE for delete to public using (((user_id = auth.uid()) AND (blog_id IS NOT NULL)));
create policy "Users can unlike threads" on public."comment_likes" as PERMISSIVE for delete to public using (((user_id = auth.uid()) AND ((thread_id IS NOT NULL) OR (thread_comment_id IS NOT NULL))));
create policy "Users can unlike tutorials" on public."comment_likes" as PERMISSIVE for delete to public using (((user_id = auth.uid()) AND (tutorial_id IS NOT NULL)));
create policy "delete like" on public."comment_likes" as PERMISSIVE for delete to "authenticated" using ((user_id = auth.uid()));
create policy "insert like" on public."comment_likes" as PERMISSIVE for insert to "authenticated" with check ((user_id = auth.uid()));
create policy "likes owner manage" on public."comment_likes" as PERMISSIVE for all to "authenticated" using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "read likes" on public."comment_likes" as PERMISSIVE for select to "anon", "authenticated" using (true);
create policy "Authenticated users can create blogs" on public."community_blogs" as PERMISSIVE for insert to "authenticated" with check ((author_id = auth.uid()));
create policy "Moderators can manage all blogs" on public."community_blogs" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read published blogs" on public."community_blogs" as PERMISSIVE for select to public using ((((status = 'published'::text) AND (moderation_status <> 'rejected'::text)) OR (author_id = auth.uid())));
create policy "Users can delete their own blogs" on public."community_blogs" as PERMISSIVE for delete to public using ((author_id = auth.uid()));
create policy "Users can update their own blogs" on public."community_blogs" as PERMISSIVE for update to public using ((author_id = auth.uid())) with check ((author_id = auth.uid()));
create policy "Authenticated users can create threads" on public."community_threads" as PERMISSIVE for insert to "authenticated" with check ((author_id = auth.uid()));
create policy "Moderators can manage all threads" on public."community_threads" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read open threads" on public."community_threads" as PERMISSIVE for select to public using (((status = 'open'::text) OR (author_id = auth.uid())));
create policy "Public can read threads (flag-based moderation)" on public."community_threads" as PERMISSIVE for select to public using (((moderation_status <> 'rejected'::text) OR (author_id = auth.uid())));
create policy "Users can delete their own threads" on public."community_threads" as PERMISSIVE for delete to public using ((author_id = auth.uid()));
create policy "Users can update their own threads" on public."community_threads" as PERMISSIVE for update to public using ((author_id = auth.uid())) with check ((author_id = auth.uid()));
create policy "Moderators can delete flags" on public."content_flags" as PERMISSIVE for delete to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Moderators can update flags" on public."content_flags" as PERMISSIVE for update to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Moderators can view all flags" on public."content_flags" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Users can create content flags" on public."content_flags" as PERMISSIVE for insert to public with check ((auth.uid() = flagged_by));
create policy "Users can view their own flags" on public."content_flags" as PERMISSIVE for select to public using ((auth.uid() = flagged_by));
create policy "MODERATOR+ can view moderation queue" on public."content_moderation" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['MODERATOR'::text, 'ADMIN'::text, 'SUPER_ADMIN'::text, 'FOUNDER'::text]))))));
create policy "Moderators can view all content moderation" on public."content_moderation" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Users can view their own model moderation" on public."content_moderation" as PERMISSIVE for select to public using (((content_type = 'model'::text) AND (EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = content_moderation.content_id) AND (models.owner_id = auth.uid()))))));
create policy "Users can add participants to their conversations" on public."conversation_participants" as PERMISSIVE for insert to public with check ((EXISTS ( SELECT 1
   FROM conversations
  WHERE ((conversations.id = conversation_participants.conversation_id) AND ((conversations.user1_id = auth.uid()) OR (conversations.user2_id = auth.uid()))))));
create policy "Users can view participants in their conversations" on public."conversation_participants" as PERMISSIVE for select to public using (((auth.uid() = user_id) OR (EXISTS ( SELECT 1
   FROM conversations
  WHERE ((conversations.id = conversation_participants.conversation_id) AND ((conversations.user1_id = auth.uid()) OR (conversations.user2_id = auth.uid())))))));
create policy "Users can create conversations" on public."conversations" as PERMISSIVE for insert to public with check (((auth.uid() = user1_id) OR (auth.uid() = user2_id)));
create policy "Users can update their own conversations" on public."conversations" as PERMISSIVE for update to public using (((auth.uid() = user1_id) OR (auth.uid() = user2_id) OR (EXISTS ( SELECT 1
   FROM conversation_participants
  WHERE ((conversation_participants.conversation_id = conversations.id) AND (conversation_participants.user_id = auth.uid()) AND (conversation_participants.is_active = true))))));
create policy "Users can view their own conversations" on public."conversations" as PERMISSIVE for select to public using (((auth.uid() = user1_id) OR (auth.uid() = user2_id) OR (EXISTS ( SELECT 1
   FROM conversation_participants
  WHERE ((conversation_participants.conversation_id = conversations.id) AND (conversation_participants.user_id = auth.uid()) AND (conversation_participants.is_active = true))))));
create policy "Users can insert their own email preferences" on public."email_preferences" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Users can update their own email preferences" on public."email_preferences" as PERMISSIVE for update to public using ((auth.uid() = user_id));
create policy "Users can view their own email preferences" on public."email_preferences" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "Public can read leaderboards" on public."leaderboards" as PERMISSIVE for select to public using (true);
create policy "Users can view their own licenses" on public."license_agreements" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "Moderators can manage message reports" on public."message_reports" as PERMISSIVE for update to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Moderators can view all message reports" on public."message_reports" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Users can submit reports" on public."message_reports" as PERMISSIVE for insert to public with check ((auth.uid() = reporter_id));
create policy "Users can view their own reports" on public."message_reports" as PERMISSIVE for select to public using (((auth.uid() = reporter_id) OR (auth.uid() = assigned_to)));
create policy "Users can delete their own messages" on public."messages" as PERMISSIVE for delete to public using ((auth.uid() = sender_id));
create policy "Users can send messages" on public."messages" as PERMISSIVE for insert to public with check ((auth.uid() = sender_id));
create policy "Users can update their own messages" on public."messages" as PERMISSIVE for update to public using ((auth.uid() = sender_id)) with check ((auth.uid() = sender_id));
create policy "Users can view messages in their conversations" on public."messages" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM conversations
  WHERE ((conversations.id = messages.conversation_id) AND ((conversations.user1_id = auth.uid()) OR (conversations.user2_id = auth.uid()) OR (EXISTS ( SELECT 1
           FROM conversation_participants
          WHERE ((conversation_participants.conversation_id = conversations.id) AND (conversation_participants.user_id = auth.uid()) AND (conversation_participants.is_active = true)))))))));
create policy "Anyone can view comments on public models" on public."model_comments" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_comments.model_id) AND (models.status = 'LIVE'::text)))));
create policy "Authenticated users can create comments" on public."model_comments" as PERMISSIVE for insert to "authenticated" with check ((auth.uid() = user_id));
create policy "Authenticated users can insert comments" on public."model_comments" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Public can read live model comments" on public."model_comments" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_comments.model_id) AND (models.status = 'LIVE'::text)))));
create policy "Users can delete their own comments" on public."model_comments" as PERMISSIVE for delete to public using ((auth.uid() = user_id));
create policy "Users can update their own comments" on public."model_comments" as PERMISSIVE for update to public using ((auth.uid() = user_id));
create policy "delete own or owner" on public."model_comments" as PERMISSIVE for delete to "authenticated" using (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_comments.model_id) AND (m.owner_id = auth.uid()))))));
create policy "insert own comment" on public."model_comments" as PERMISSIVE for insert to "authenticated" with check (((user_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_comments.model_id) AND (m.status = 'LIVE'::text))))));
create policy "read comments" on public."model_comments" as PERMISSIVE for select to "anon", "authenticated" using ((EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_comments.model_id) AND ((m.status = 'LIVE'::text) OR (m.owner_id = auth.uid()))))));
create policy "update own or owner" on public."model_comments" as PERMISSIVE for update to "authenticated" using (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_comments.model_id) AND (m.owner_id = auth.uid())))))) with check (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_comments.model_id) AND (m.owner_id = auth.uid()))))));
create policy "Anyone can view download stats for public models" on public."model_downloads" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_downloads.model_id) AND (models.status = 'LIVE'::text)))));
create policy "System can insert download records" on public."model_downloads" as PERMISSIVE for insert to "authenticated" with check (true);
create policy "model_downloads_insert_authenticated" on public."model_downloads" as PERMISSIVE for insert to "authenticated" with check (true);
create policy "model_downloads_select_own_history" on public."model_downloads" as PERMISSIVE for select to "authenticated" using ((auth.uid() = user_id));
create policy "model_downloads_select_public_models" on public."model_downloads" as PERMISSIVE for select to "anon", "authenticated" using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_downloads.model_id) AND (models.status = 'LIVE'::text)))));
create policy "Owner can read model_files" on public."model_files" as PERMISSIVE for select to "authenticated" using ((EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_files.model_id) AND (m.owner_id = auth.uid())))));
create policy "Owner can write model_files" on public."model_files" as PERMISSIVE for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_files.model_id) AND (m.owner_id = auth.uid()))))) with check ((EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_files.model_id) AND (m.owner_id = auth.uid())))));
create policy "Public can read LIVE model_files" on public."model_files" as PERMISSIVE for select to "anon", "authenticated" using ((EXISTS ( SELECT 1
   FROM models m
  WHERE ((m.id = model_files.model_id) AND (m.status = 'LIVE'::text)))));
create policy "model_tags_delete_owner" on public."model_tags" as PERMISSIVE for delete to "authenticated" using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_tags.model_id) AND (models.owner_id = auth.uid())))));
create policy "model_tags_insert_owner" on public."model_tags" as PERMISSIVE for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_tags.model_id) AND (models.owner_id = auth.uid())))));
create policy "model_tags_select_public_models" on public."model_tags" as PERMISSIVE for select to "anon", "authenticated" using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_tags.model_id) AND (models.status = 'LIVE'::text)))));
create policy "model_tags_update_owner" on public."model_tags" as PERMISSIVE for update to "authenticated" using ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_tags.model_id) AND (models.owner_id = auth.uid()))))) with check ((EXISTS ( SELECT 1
   FROM models
  WHERE ((models.id = model_tags.model_id) AND (models.owner_id = auth.uid())))));
create policy "insert views anon" on public."model_views" as PERMISSIVE for insert to "anon" with check ((auth.uid() IS NULL));
create policy "insert views authed" on public."model_views" as PERMISSIVE for insert to "authenticated" with check (true);
create policy "read views" on public."model_views" as PERMISSIVE for select to "authenticated" using (true);
create policy "Authenticated can insert models" on public."models" as PERMISSIVE for insert to "authenticated" with check ((owner_id = auth.uid()));
create policy "Owner can read models" on public."models" as PERMISSIVE for select to "authenticated" using ((owner_id = auth.uid()));
create policy "Owner can update models" on public."models" as PERMISSIVE for update to "authenticated" using ((owner_id = auth.uid())) with check ((owner_id = auth.uid()));
create policy "Public can read LIVE models" on public."models" as PERMISSIVE for select to "anon", "authenticated" using ((status = 'LIVE'::text));
create policy "owner read own" on public."models" as PERMISSIVE for select to public using ((auth.uid() = owner_id));
create policy "owner update own" on public."models" as PERMISSIVE for update to public using ((auth.uid() = owner_id)) with check ((auth.uid() = owner_id));
create policy "public read LIVE" on public."models" as PERMISSIVE for select to public using ((status = 'LIVE'::text));
create policy "Moderators can manage moderation decisions" on public."moderation_decisions" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Moderators can create notifications" on public."notifications" as PERMISSIVE for insert to public with check (((auth.uid() = user_id) OR (EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text])))))));
create policy "Users can delete their own notifications" on public."notifications" as PERMISSIVE for delete to public using ((auth.uid() = user_id));
create policy "Users can update their own notifications" on public."notifications" as PERMISSIVE for update to public using ((auth.uid() = user_id));
create policy "Users can view their own notifications" on public."notifications" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "System can create order items" on public."order_items" as PERMISSIVE for insert to public with check ((EXISTS ( SELECT 1
   FROM orders
  WHERE ((orders.id = order_items.order_id) AND (orders.user_id = auth.uid())))));
create policy "Users can view items from their orders" on public."order_items" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM orders
  WHERE ((orders.id = order_items.order_id) AND (orders.user_id = auth.uid())))));
create policy "System can create orders for users" on public."orders" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Users can update their own pending orders" on public."orders" as PERMISSIVE for update to public using (((auth.uid() = user_id) AND (status = 'pending'::text)));
create policy "Users can view their own orders" on public."orders" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "System can create payments for users" on public."payments" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Users can update their own pending payments" on public."payments" as PERMISSIVE for update to public using (((auth.uid() = user_id) AND (status = 'pending'::text)));
create policy "Users can view their own payments" on public."payments" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "Users can view payouts from their seller account" on public."payouts" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM seller_accounts
  WHERE ((seller_accounts.id = payouts.seller_account_id) AND (seller_accounts.user_id = auth.uid())))));
create policy "profiles_delete_own" on public."profiles" as PERMISSIVE for delete to "authenticated" using ((auth.uid() = id));
create policy "profiles_insert_own" on public."profiles" as PERMISSIVE for insert to "authenticated" with check ((auth.uid() = id));
create policy "profiles_select_public" on public."profiles" as PERMISSIVE for select to "anon", "authenticated" using (true);
create policy "profiles_update_own" on public."profiles" as PERMISSIVE for update to "authenticated" using ((auth.uid() = id)) with check ((auth.uid() = id));
create policy "SUPER_ADMIN+ can view all invitations" on public."role_invitations" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['SUPER_ADMIN'::text, 'FOUNDER'::text]))))));
create policy "Users can view invitations they created" on public."role_invitations" as PERMISSIVE for select to public using ((invited_by = auth.uid()));
create policy "SUPER_ADMIN+ can view all votes" on public."role_votes" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['SUPER_ADMIN'::text, 'FOUNDER'::text]))))));
create policy "Voters can view their own votes" on public."role_votes" as PERMISSIVE for select to public using ((voter_id = auth.uid()));
create policy "Users can create their own seller account" on public."seller_accounts" as PERMISSIVE for insert to public with check ((auth.uid() = user_id));
create policy "Users can update their own seller account" on public."seller_accounts" as PERMISSIVE for update to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "Users can view their own seller account" on public."seller_accounts" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "Users can create their own bookmarks" on public."thread_bookmarks" as PERMISSIVE for insert to "authenticated" with check ((user_id = auth.uid()));
create policy "Users can delete their own bookmarks" on public."thread_bookmarks" as PERMISSIVE for delete to public using ((user_id = auth.uid()));
create policy "Users can view their own bookmarks" on public."thread_bookmarks" as PERMISSIVE for select to public using ((user_id = auth.uid()));
create policy "Authenticated users can create thread comments" on public."thread_comments" as PERMISSIVE for insert to "authenticated" with check (((author_id = auth.uid()) AND (EXISTS ( SELECT 1
   FROM community_threads
  WHERE ((community_threads.id = thread_comments.thread_id) AND (community_threads.is_locked = false))))));
create policy "Moderators can manage all thread comments" on public."thread_comments" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read thread comments (flag-based moderation)" on public."thread_comments" as PERMISSIVE for select to public using ((((moderation_status <> 'rejected'::text) AND (is_deleted = false)) OR (author_id = auth.uid())));
create policy "Users can delete their own thread comments" on public."thread_comments" as PERMISSIVE for delete to public using ((author_id = auth.uid()));
create policy "Users can update their own thread comments" on public."thread_comments" as PERMISSIVE for update to public using ((author_id = auth.uid())) with check ((author_id = auth.uid()));
create policy "Moderators can manage all thread tags" on public."thread_tags" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read thread tags" on public."thread_tags" as PERMISSIVE for select to public using (true);
create policy "Users can add tags to their threads" on public."thread_tags" as PERMISSIVE for insert to "authenticated" with check ((EXISTS ( SELECT 1
   FROM community_threads
  WHERE ((community_threads.id = thread_tags.thread_id) AND (community_threads.author_id = auth.uid())))));
create policy "Users can delete tags from their threads" on public."thread_tags" as PERMISSIVE for delete to public using ((EXISTS ( SELECT 1
   FROM community_threads
  WHERE ((community_threads.id = thread_tags.thread_id) AND (community_threads.author_id = auth.uid())))));
create policy "Public can read tournament entries" on public."tournament_entries" as PERMISSIVE for select to public using (true);
create policy "Users can create their own entries" on public."tournament_entries" as PERMISSIVE for insert to "authenticated" with check ((user_id = auth.uid()));
create policy "Moderators can create tournaments" on public."tournaments" as PERMISSIVE for insert to "authenticated" with check (((created_by = auth.uid()) AND (EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text])))))));
create policy "Moderators can manage tournaments" on public."tournaments" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read tournaments" on public."tournaments" as PERMISSIVE for select to public using (true);
create policy "Users can view their own transactions" on public."transactions" as PERMISSIVE for select to public using (((auth.uid() = buyer_id) OR (auth.uid() = seller_id)));
create policy "Users can create their own completions" on public."tutorial_completions" as PERMISSIVE for insert to "authenticated" with check ((user_id = auth.uid()));
create policy "Users can update their own completions" on public."tutorial_completions" as PERMISSIVE for update to public using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "Users can view their own completions" on public."tutorial_completions" as PERMISSIVE for select to public using ((user_id = auth.uid()));
create policy "Public can read tutorial steps" on public."tutorial_steps" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM tutorials
  WHERE ((tutorials.id = tutorial_steps.tutorial_id) AND ((tutorials.status = 'published'::text) OR (tutorials.author_id = auth.uid()))))));
create policy "Users can manage steps for their tutorials" on public."tutorial_steps" as PERMISSIVE for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM tutorials
  WHERE ((tutorials.id = tutorial_steps.tutorial_id) AND (tutorials.author_id = auth.uid())))));
create policy "Public can read tutorial tags" on public."tutorial_tags" as PERMISSIVE for select to public using (true);
create policy "Users can manage tags for their tutorials" on public."tutorial_tags" as PERMISSIVE for all to "authenticated" using ((EXISTS ( SELECT 1
   FROM tutorials
  WHERE ((tutorials.id = tutorial_tags.tutorial_id) AND (tutorials.author_id = auth.uid())))));
create policy "Authenticated users can create tutorials" on public."tutorials" as PERMISSIVE for insert to "authenticated" with check ((author_id = auth.uid()));
create policy "Moderators can manage all tutorials" on public."tutorials" as PERMISSIVE for all to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))));
create policy "Public can read published tutorials" on public."tutorials" as PERMISSIVE for select to public using ((((status = 'published'::text) AND (moderation_status <> 'rejected'::text)) OR (author_id = auth.uid())));
create policy "Users can delete their own tutorials" on public."tutorials" as PERMISSIVE for delete to public using ((author_id = auth.uid()));
create policy "Users can update their own tutorials" on public."tutorials" as PERMISSIVE for update to public using ((author_id = auth.uid())) with check ((author_id = auth.uid()));
create policy "Users can view their own achievements" on public."user_achievements" as PERMISSIVE for select to public using (((user_id = auth.uid()) OR true));
create policy "Users can manage their own blocks" on public."user_blocks" as PERMISSIVE for all to public using ((auth.uid() = blocker_id)) with check ((auth.uid() = blocker_id));
create policy "Users can view their own blocks" on public."user_blocks" as PERMISSIVE for select to public using ((auth.uid() = blocker_id));
create policy "Users can manage their own contacts" on public."user_contacts" as PERMISSIVE for all to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "Users can view their own contacts" on public."user_contacts" as PERMISSIVE for select to public using ((auth.uid() = user_id));
create policy "MODERATOR+ can view all reports" on public."user_reports" as PERMISSIVE for select to public using ((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['MODERATOR'::text, 'ADMIN'::text, 'SUPER_ADMIN'::text, 'FOUNDER'::text]))))));
create policy "Moderators can view all community reports" on public."user_reports" as PERMISSIVE for select to public using (((EXISTS ( SELECT 1
   FROM profiles
  WHERE ((profiles.id = auth.uid()) AND (profiles.role = ANY (ARRAY['FOUNDER'::text, 'SUPER_ADMIN'::text, 'ADMIN'::text, 'MODERATOR'::text]))))) AND (content_type = ANY (ARRAY['thread'::text, 'thread_comment'::text]))));
create policy "Users can report blogs" on public."user_reports" as PERMISSIVE for insert to "authenticated" with check (((reporter_id = auth.uid()) AND (content_type = 'blog'::text)));
create policy "Users can report community content" on public."user_reports" as PERMISSIVE for insert to "authenticated" with check (((reporter_id = auth.uid()) AND (content_type = ANY (ARRAY['thread'::text, 'thread_comment'::text]))));
create policy "Users can report tutorials" on public."user_reports" as PERMISSIVE for insert to "authenticated" with check (((reporter_id = auth.uid()) AND (content_type = 'tutorial'::text)));
create policy "Users can view their own community reports" on public."user_reports" as PERMISSIVE for select to public using (((reporter_id = auth.uid()) OR (content_type = ANY (ARRAY['thread'::text, 'thread_comment'::text]))));
create policy "Users can view their own reports" on public."user_reports" as PERMISSIVE for select to public using ((reporter_id = auth.uid()));

