-- ==============================================
-- Phase 4: Messaging Enhancements
-- Contacts, Favorites, Blocks, and Reporting System
-- Created: January 16, 2025
-- ==============================================
-- This script adds contacts, favorites, blocking, and message reporting
-- to the messaging system for better user management and safety
-- ==============================================

BEGIN;

-- ==============================================
-- 1. USER CONTACTS TABLE
-- ==============================================
-- Stores user's contact list
CREATE TABLE IF NOT EXISTS public.user_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    contact_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    is_favorite BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_contact UNIQUE (user_id, contact_id),
    CONSTRAINT no_self_contact CHECK (user_id != contact_id)
);

-- ==============================================
-- 2. USER BLOCKS TABLE
-- ==============================================
-- Stores blocked users
CREATE TABLE IF NOT EXISTS public.user_blocks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_block UNIQUE (blocker_id, blocked_id),
    CONSTRAINT no_self_block CHECK (blocker_id != blocked_id)
);

-- ==============================================
-- 3. MESSAGE REPORTS TABLE
-- ==============================================
-- Stores reports on messages/conversations
-- Integrated with existing reporting system
CREATE TABLE IF NOT EXISTS public.message_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE,
    message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
    reported_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    
    report_type TEXT NOT NULL CHECK (report_type IN (
        'spam',
        'harassment',
        'inappropriate_content',
        'threats',
        'impersonation',
        'other'
    )),
    
    description TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed')),
    
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    
    metadata JSONB DEFAULT '{}'
);

-- ==============================================
-- 4. INDEXES FOR PERFORMANCE
-- ==============================================

-- Contacts
CREATE INDEX IF NOT EXISTS idx_user_contacts_user_id ON public.user_contacts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_contacts_contact_id ON public.user_contacts(contact_id);
CREATE INDEX IF NOT EXISTS idx_user_contacts_is_favorite ON public.user_contacts(is_favorite);

-- Blocks
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id ON public.user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON public.user_blocks(blocked_id);

-- Message Reports
CREATE INDEX IF NOT EXISTS idx_message_reports_reporter_id ON public.message_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_reported_user_id ON public.message_reports(reported_user_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_conversation_id ON public.message_reports(conversation_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_message_id ON public.message_reports(message_id);
CREATE INDEX IF NOT EXISTS idx_message_reports_status ON public.message_reports(status);
CREATE INDEX IF NOT EXISTS idx_message_reports_created_at ON public.message_reports(created_at);

-- ==============================================
-- 5. RLS POLICIES
-- ==============================================

-- USER CONTACTS
ALTER TABLE public.user_contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own contacts"
    ON public.user_contacts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own contacts"
    ON public.user_contacts FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- USER BLOCKS
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own blocks"
    ON public.user_blocks FOR SELECT
    USING (auth.uid() = blocker_id);

CREATE POLICY "Users can manage their own blocks"
    ON public.user_blocks FOR ALL
    USING (auth.uid() = blocker_id)
    WITH CHECK (auth.uid() = blocker_id);

-- MESSAGE REPORTS
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can submit reports"
    ON public.message_reports FOR INSERT
    WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view their own reports"
    ON public.message_reports FOR SELECT
    USING (auth.uid() = reporter_id OR auth.uid() = assigned_to);

CREATE POLICY "Moderators can view all message reports"
    ON public.message_reports FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

CREATE POLICY "Moderators can manage message reports"
    ON public.message_reports FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- ==============================================
-- 6. TRIGGERS FOR ADMIN AUTOMATIC CONTACTS
-- ==============================================

-- Function to auto-add admin contacts when user becomes admin
CREATE OR REPLACE FUNCTION auto_add_admin_contacts()
RETURNS TRIGGER AS $$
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
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_auto_add_admin_contacts
AFTER UPDATE ON public.profiles
FOR EACH ROW
WHEN (OLD.role IS DISTINCT FROM NEW.role)
EXECUTE FUNCTION auto_add_admin_contacts();

COMMIT;

-- ==============================================
-- SUMMARY
-- ==============================================
-- Tables Created: 3
--   - user_contacts (with favorites)
--   - user_blocks (blocking system)
--   - message_reports (integrated reporting)
--
-- Indexes Created: 10
-- RLS Policies Created: 8
-- Triggers Created: 1 (auto-add admin contacts)
--
-- Features Added:
--   ✅ Contact management
--   ✅ Favorites system
--   ✅ User blocking
--   ✅ Message reporting (integrated with moderation)
--   ✅ Auto-contact admins
--   ✅ Priority-based report system
--
-- Ready for: Contact management UI, blocking UI, report buttons
-- ==============================================

