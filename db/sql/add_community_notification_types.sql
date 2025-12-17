-- ==============================================
-- Add Community Notification Types
-- Extends notification system for community features
-- ==============================================

BEGIN;

-- Update notifications table to include community types
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check 
    CHECK (type IN (
        -- Existing types
        'moderation_decision',
        'flag_status', 
        'role_change', 
        'bulk_operation',
        'content_approved',
        'content_rejected',
        'flag_resolved',
        'content_flagged',
        'flag_confirmation',
        -- Commerce types
        'order_placed',
        'order_completed',
        'order_failed',
        'payment_succeeded',
        'payment_failed',
        'cart_item_added',
        'license_granted',
        'download_available',
        -- Messaging types
        'new_message',
        'conversation_started',
        'message_read',
        'mention',
        -- Community types
        'thread_reply',
        'comment_reply',
        'thread_liked',
        'comment_liked',
        'blog_liked',
        'tutorial_liked',
        'thread_pinned',
        'thread_locked',
        'comment_deleted',
        'thread_deleted',
        'blog_published',
        'tutorial_published',
        'achievement_earned',
        'tournament_update',
        'content_approved_community',
        'content_rejected_community'
    ));

COMMIT;

-- ==============================================
-- Summary
-- ==============================================
-- Added 15 new notification types for community features:
-- - Thread/comment interactions: thread_reply, comment_reply, thread_liked, comment_liked
-- - Blog/tutorial interactions: blog_liked, tutorial_liked
-- - Moderation actions: thread_pinned, thread_locked, comment_deleted, thread_deleted
-- - Publishing: blog_published, tutorial_published
-- - Achievements: achievement_earned
-- - Tournaments: tournament_update
-- - Content moderation: content_approved_community, content_rejected_community
--
-- Total notification types supported: 34
-- ==============================================

