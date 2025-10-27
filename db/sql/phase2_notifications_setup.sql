-- ==============================================
-- Phase 2: Notifications & Email Preferences Setup
-- Database Schema for Notifications and Bulk Operations Support
-- Created: January 15, 2025 - 22:45 UTC
-- ==============================================
-- This script adds notification system and email preferences
-- Following reactive moderation approach and AI behavioral training guidelines
-- ==============================================

BEGIN;

-- ==============================================
-- 1. NOTIFICATIONS TABLE
-- ==============================================
-- Stores all in-app notifications for users
-- Supports moderation decisions, flag updates, role changes, and bulk operations

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN (
        'moderation_decision',
        'flag_status', 
        'role_change', 
        'bulk_operation',
        'content_approved',
        'content_rejected',
        'flag_resolved'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    link_url TEXT, -- URL to relevant content (e.g., /marketplace/product/abc123)
    status TEXT NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata for storing additional context
    -- Examples:
    -- {"modelId": "123", "decision": "approve", "moderatorId": "456"}
    -- {"flagId": "789", "resolution": "dismissed"}
    metadata JSONB DEFAULT '{}'
);

-- Indexes for performance (following enterprise patterns)
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user_status ON public.notifications(user_id, status);

-- RLS Policies for notifications
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policy: Users can only view their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
    FOR SELECT USING (auth.uid() = user_id);

-- Policy: Users can update their own notifications (mark as read, archive)
CREATE POLICY "Users can update their own notifications" ON public.notifications
    FOR UPDATE USING (auth.uid() = user_id);

-- Policy: System can create notifications for any user
-- (Used by moderators creating notifications for other users)
CREATE POLICY "Moderators can create notifications" ON public.notifications
    FOR INSERT WITH CHECK (
        -- Users can create their own notifications
        auth.uid() = user_id
        OR
        -- Moderators can create notifications for others
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications" ON public.notifications
    FOR DELETE USING (auth.uid() = user_id);

-- ==============================================
-- 2. EMAIL PREFERENCES TABLE
-- ==============================================
-- Stores user email notification preferences
-- Allows users to control what emails they receive

CREATE TABLE IF NOT EXISTS public.email_preferences (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    
    -- General email settings
    email_enabled BOOLEAN NOT NULL DEFAULT true,
    
    -- Specific notification types (all default to true)
    email_moderation_decisions BOOLEAN NOT NULL DEFAULT true,
    email_flag_updates BOOLEAN NOT NULL DEFAULT true,
    email_role_changes BOOLEAN NOT NULL DEFAULT true,
    email_bulk_operations BOOLEAN NOT NULL DEFAULT false, -- Default false (only for moderators)
    email_marketing BOOLEAN NOT NULL DEFAULT false, -- Default false
    
    -- In-app notification settings (always enabled, but here for future flexibility)
    in_app_enabled BOOLEAN NOT NULL DEFAULT true,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for quick lookups
CREATE INDEX IF NOT EXISTS idx_email_preferences_user_id ON public.email_preferences(user_id);

-- RLS Policies for email preferences
ALTER TABLE public.email_preferences ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own preferences
CREATE POLICY "Users can view their own email preferences" ON public.email_preferences
    FOR SELECT USING (auth.uid() = user_id);

-- Policy: Users can update their own preferences
CREATE POLICY "Users can update their own email preferences" ON public.email_preferences
    FOR UPDATE USING (auth.uid() = user_id);

-- Policy: Users can insert their own preferences
CREATE POLICY "Users can insert their own email preferences" ON public.email_preferences
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ==============================================
-- 3. BULK OPERATIONS TRACKING TABLE
-- ==============================================
-- Tracks bulk moderation operations for admin monitoring
-- Helps moderators see history of bulk actions

CREATE TABLE IF NOT EXISTS public.bulk_operations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderator_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    operation TEXT NOT NULL CHECK (operation IN ('approve', 'reject', 'assign', 'unassign', 'archive')),
    total_items INTEGER NOT NULL,
    success_count INTEGER NOT NULL DEFAULT 0,
    failure_count INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Store which items were processed (for auditing)
    item_ids UUID[] NOT NULL,
    
    -- Store results of operation
    results JSONB DEFAULT '[]' -- Array of {itemId, success, error}
);

-- Indexes for monitoring and reporting
CREATE INDEX IF NOT EXISTS idx_bulk_operations_moderator_id ON public.bulk_operations(moderator_id);
CREATE INDEX IF NOT EXISTS idx_bulk_operations_operation ON public.bulk_operations(operation);
CREATE INDEX IF NOT EXISTS idx_bulk_operations_created_at ON public.bulk_operations(created_at);

-- RLS Policies for bulk operations tracking
ALTER TABLE public.bulk_operations ENABLE ROW LEVEL SECURITY;

-- Policy: Moderators can view all bulk operations
CREATE POLICY "Moderators can view bulk operations" ON public.bulk_operations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Moderators can create bulk operation records
CREATE POLICY "Moderators can create bulk operations" ON public.bulk_operations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
        AND auth.uid() = moderator_id
    );

-- ==============================================
-- 4. HELPER FUNCTION: Get Unread Notification Count
-- ==============================================
-- Efficient function to get unread count for a user
-- Used in the notification bell icon badge

CREATE OR REPLACE FUNCTION public.get_unread_notification_count(target_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN (
        SELECT COUNT(*)::INTEGER
        FROM public.notifications
        WHERE user_id = target_user_id
        AND status = 'unread'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================
-- 5. HELPER FUNCTION: Mark Notification as Read
-- ==============================================
-- Efficient function to mark a notification as read

CREATE OR REPLACE FUNCTION public.mark_notification_read(notification_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE public.notifications
    SET 
        status = 'read',
        read_at = NOW()
    WHERE id = notification_id
    AND user_id = auth.uid();
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================
-- 6. INITIALIZE EMAIL PREFERENCES FOR EXISTING USERS
-- ==============================================
-- Set default preferences for all existing users

INSERT INTO public.email_preferences (user_id)
SELECT id
FROM public.profiles
WHERE id NOT IN (SELECT user_id FROM public.email_preferences)
ON CONFLICT (user_id) DO NOTHING;

-- ==============================================
-- 7. VERIFICATION QUERIES
-- ==============================================
-- Verify all tables were created successfully

SELECT 
    'Notifications Table Created' as status,
    COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_name = 'notifications' AND table_schema = 'public';

SELECT 
    'Email Preferences Table Created' as status,
    COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_name = 'email_preferences' AND table_schema = 'public';

SELECT 
    'Bulk Operations Table Created' as status,
    COUNT(*) as row_count
FROM information_schema.tables 
WHERE table_name = 'bulk_operations' AND table_schema = 'public';

-- Show table structures
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name IN ('notifications', 'email_preferences', 'bulk_operations')
AND table_schema = 'public'
ORDER BY table_name, ordinal_position;

COMMIT;

-- ==============================================
-- SUCCESS MESSAGE
-- ==============================================

SELECT 
    '✅ Phase 2 Database Setup Complete!' as status,
    'Notifications table created' as step_1,
    'Email preferences table created' as step_2,
    'Bulk operations tracking table created' as step_3,
    'Helper functions created' as step_4,
    'RLS policies enabled' as security,
    'Ready to implement notification and bulk operation features' as next_step;

