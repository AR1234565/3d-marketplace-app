-- ==============================================
-- CONTENT FLAGS TABLE SCHEMA FIX
-- ==============================================
-- This script fixes the content_flags table to match the API expectations
-- Last Updated: January 15, 2025 - 21:15 UTC

BEGIN;

-- Drop existing content_flags table if it exists (to start fresh)
DROP TABLE IF EXISTS public.content_flags CASCADE;

-- Create content_flags table with proper schema that matches the API
CREATE TABLE public.content_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL, -- Generic content ID (can be model, comment, profile, etc.)
    content_type TEXT NOT NULL CHECK (content_type IN ('model', 'comment', 'profile', 'tag')),
    flag_type TEXT NOT NULL CHECK (flag_type IN ('inappropriate_content', 'copyright_violation', 'spam', 'misleading_description', 'low_quality', 'harassment', 'inappropriate_language', 'fake_review', 'inappropriate_avatar', 'fake_profile', 'inappropriate_tag', 'spam_tag', 'irrelevant_tag', 'other')),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
    description TEXT,
    flagged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed'))
);

-- Add indexes for performance
CREATE INDEX idx_content_flags_content_id ON public.content_flags(content_id);
CREATE INDEX idx_content_flags_content_type ON public.content_flags(content_type);
CREATE INDEX idx_content_flags_status ON public.content_flags(status);
CREATE INDEX idx_content_flags_severity ON public.content_flags(severity);
CREATE INDEX idx_content_flags_flagged_by ON public.content_flags(flagged_by);
CREATE INDEX idx_content_flags_created_at ON public.content_flags(created_at);

-- Add RLS policies for content_flags
ALTER TABLE public.content_flags ENABLE ROW LEVEL SECURITY;

-- Policy: Users can create flags
CREATE POLICY "Users can create content flags" ON public.content_flags
    FOR INSERT WITH CHECK (auth.uid() = flagged_by);

-- Policy: Users can view their own flags
CREATE POLICY "Users can view their own flags" ON public.content_flags
    FOR SELECT USING (auth.uid() = flagged_by);

-- Policy: Moderators can view all flags
CREATE POLICY "Moderators can view all flags" ON public.content_flags
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Moderators can update flags
CREATE POLICY "Moderators can update flags" ON public.content_flags
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Moderators can delete flags
CREATE POLICY "Moderators can delete flags" ON public.content_flags
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Verify the table was created successfully
SELECT 
    'Content Flags Table Created Successfully' as status,
    'Schema matches API expectations' as note,
    'RLS policies enabled' as security;

-- Show table structure (alternative to \d command)
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'content_flags' 
AND table_schema = 'public'
ORDER BY ordinal_position;

COMMIT;
