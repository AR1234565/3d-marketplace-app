-- ==============================================
-- Add Commerce & Messaging Notification Types
-- Extends notification system for cart, orders, and messaging
-- ==============================================

BEGIN;

-- Update notifications table to include new types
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
        'mention'
    ));

COMMIT;

-- ==============================================
-- Summary
-- ==============================================
-- Added 11 new notification types:
-- Commerce: 7 types (order_placed, order_completed, order_failed, payment_succeeded, payment_failed, cart_item_added, license_granted, download_available)
-- Messaging: 4 types (new_message, conversation_started, message_read, mention)
--
-- Total notification types supported: 19
-- ==============================================

