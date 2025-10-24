-- ==============================================
-- Phase 2: Content Moderation Pipeline - FIXED VERSION
-- Database Schema - Zero Risk Implementation
-- Created: January 15, 2025
-- Fixed: January 15, 2025
-- ==============================================
-- This script creates the content moderation system tables
-- with explicit column references and enhanced error handling
-- ==============================================

BEGIN;

-- ==============================================
-- 1. CONTENT MODERATION TABLE
-- ==============================================
-- Tracks moderation status for each model
CREATE TABLE IF NOT EXISTS public.content_moderation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review', 'in_review', 'approved', 'rejected', 'changes_requested')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    assigned_to UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    decision TEXT CHECK (decision IN ('approve', 'reject', 'request_changes')),
    decision_reason TEXT,
    notes TEXT,
    created_by UUID,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================
-- 2. MODERATION DECISIONS TABLE
-- ==============================================
-- Tracks all moderation decisions for audit trail
CREATE TABLE IF NOT EXISTS public.moderation_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderation_id UUID NOT NULL,
    moderator_id UUID NOT NULL,
    decision_type TEXT NOT NULL CHECK (decision_type IN ('approve', 'reject', 'request_changes', 'assign', 'unassign')),
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================
-- 3. CONTENT FLAGS TABLE
-- ==============================================
-- Tracks user-reported content issues
CREATE TABLE IF NOT EXISTS public.content_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL,
    flag_type TEXT NOT NULL CHECK (flag_type IN ('inappropriate_content', 'copyright_violation', 'spam', 'low_quality', 'misleading', 'other')),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
    flagged_by UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'resolved', 'dismissed'))
);

-- ==============================================
-- 4. ADD FOREIGN KEY CONSTRAINTS
-- ==============================================
-- Add foreign key constraints after table creation to avoid dependency issues

-- Content Moderation foreign keys
DO $$
BEGIN
    -- Check if foreign key constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_moderation_model_id_fkey' 
        AND table_name = 'content_moderation'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_moderation 
        ADD CONSTRAINT content_moderation_model_id_fkey 
        FOREIGN KEY (model_id) REFERENCES public.models(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_moderation_assigned_to_fkey' 
        AND table_name = 'content_moderation'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_moderation 
        ADD CONSTRAINT content_moderation_assigned_to_fkey 
        FOREIGN KEY (assigned_to) REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_moderation_created_by_fkey' 
        AND table_name = 'content_moderation'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_moderation 
        ADD CONSTRAINT content_moderation_created_by_fkey 
        FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Moderation Decisions foreign keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'moderation_decisions_moderation_id_fkey' 
        AND table_name = 'moderation_decisions'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.moderation_decisions 
        ADD CONSTRAINT moderation_decisions_moderation_id_fkey 
        FOREIGN KEY (moderation_id) REFERENCES public.content_moderation(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'moderation_decisions_moderator_id_fkey' 
        AND table_name = 'moderation_decisions'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.moderation_decisions 
        ADD CONSTRAINT moderation_decisions_moderator_id_fkey 
        FOREIGN KEY (moderator_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Content Flags foreign keys
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_flags_model_id_fkey' 
        AND table_name = 'content_flags'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_flags 
        ADD CONSTRAINT content_flags_model_id_fkey 
        FOREIGN KEY (model_id) REFERENCES public.models(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_flags_flagged_by_fkey' 
        AND table_name = 'content_flags'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_flags 
        ADD CONSTRAINT content_flags_flagged_by_fkey 
        FOREIGN KEY (flagged_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
    END IF;
END $$;

-- ==============================================
-- 5. CREATE INDEXES FOR PERFORMANCE
-- ==============================================
CREATE INDEX IF NOT EXISTS idx_content_moderation_model_id ON public.content_moderation(model_id);
CREATE INDEX IF NOT EXISTS idx_content_moderation_status ON public.content_moderation(status);
CREATE INDEX IF NOT EXISTS idx_content_moderation_assigned_to ON public.content_moderation(assigned_to);
CREATE INDEX IF NOT EXISTS idx_content_moderation_created_at ON public.content_moderation(created_at);
CREATE INDEX IF NOT EXISTS idx_content_moderation_priority ON public.content_moderation(priority);

CREATE INDEX IF NOT EXISTS idx_moderation_decisions_moderation_id ON public.moderation_decisions(moderation_id);
CREATE INDEX IF NOT EXISTS idx_moderation_decisions_moderator_id ON public.moderation_decisions(moderator_id);
CREATE INDEX IF NOT EXISTS idx_moderation_decisions_created_at ON public.moderation_decisions(created_at);
CREATE INDEX IF NOT EXISTS idx_moderation_decisions_decision_type ON public.moderation_decisions(decision_type);

CREATE INDEX IF NOT EXISTS idx_content_flags_model_id ON public.content_flags(model_id);
CREATE INDEX IF NOT EXISTS idx_content_flags_status ON public.content_flags(status);
CREATE INDEX IF NOT EXISTS idx_content_flags_flagged_by ON public.content_flags(flagged_by);
CREATE INDEX IF NOT EXISTS idx_content_flags_created_at ON public.content_flags(created_at);
CREATE INDEX IF NOT EXISTS idx_content_flags_flag_type ON public.content_flags(flag_type);

-- ==============================================
-- 6. ENABLE ROW LEVEL SECURITY
-- ==============================================
ALTER TABLE public.content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_flags ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- 7. CREATE RLS POLICIES
-- ==============================================

-- Content Moderation Policies
DROP POLICY IF EXISTS "Moderators can view all content moderation" ON public.content_moderation;
CREATE POLICY "Moderators can view all content moderation" ON public.content_moderation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE public.profiles.id = auth.uid() 
            AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

DROP POLICY IF EXISTS "Users can view their own model moderation" ON public.content_moderation;
CREATE POLICY "Users can view their own model moderation" ON public.content_moderation
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.models 
            WHERE public.models.id = public.content_moderation.model_id 
            AND public.models.owner_id = auth.uid()
        )
    );

-- Moderation Decisions Policies
DROP POLICY IF EXISTS "Moderators can manage moderation decisions" ON public.moderation_decisions;
CREATE POLICY "Moderators can manage moderation decisions" ON public.moderation_decisions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE public.profiles.id = auth.uid() 
            AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Content Flags Policies
DROP POLICY IF EXISTS "Users can create content flags" ON public.content_flags;
CREATE POLICY "Users can create content flags" ON public.content_flags
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Moderators can view all content flags" ON public.content_flags;
CREATE POLICY "Moderators can view all content flags" ON public.content_flags
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE public.profiles.id = auth.uid() 
            AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

DROP POLICY IF EXISTS "Users can view flags they created" ON public.content_flags;
CREATE POLICY "Users can view flags they created" ON public.content_flags
    FOR SELECT USING (flagged_by = auth.uid());

-- ==============================================
-- 8. CREATE TRIGGERS AND FUNCTIONS
-- ==============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_moderation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for content_moderation updated_at
DROP TRIGGER IF EXISTS trigger_content_moderation_updated_at ON public.content_moderation;
CREATE TRIGGER trigger_content_moderation_updated_at
    BEFORE UPDATE ON public.content_moderation
    FOR EACH ROW
    EXECUTE FUNCTION public.update_moderation_updated_at();

-- Function to automatically create moderation record when model is published
CREATE OR REPLACE FUNCTION public.handle_model_publish_for_moderation()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create moderation record if status changed to LIVE
    IF NEW.status = 'LIVE' AND OLD.status != 'LIVE' THEN
        INSERT INTO public.content_moderation (model_id, status, priority, created_by)
        VALUES (NEW.id, 'pending_review', 'high', NEW.owner_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create moderation record
DROP TRIGGER IF EXISTS on_model_status_update_for_moderation ON public.models;
CREATE TRIGGER on_model_status_update_for_moderation
    AFTER UPDATE OF status ON public.models
    FOR EACH ROW EXECUTE FUNCTION public.handle_model_publish_for_moderation();

-- ==============================================
-- 9. ADD COMMENTS FOR DOCUMENTATION
-- ==============================================
COMMENT ON TABLE public.content_moderation IS 'Tracks moderation status for each model';
COMMENT ON TABLE public.moderation_decisions IS 'Audit trail for all moderation decisions';
COMMENT ON TABLE public.content_flags IS 'User-reported content issues';

COMMENT ON COLUMN public.content_moderation.status IS 'Current moderation status: pending_review, in_review, approved, rejected, changes_requested';
COMMENT ON COLUMN public.content_moderation.priority IS 'Priority level: low, medium, high, urgent';
COMMENT ON COLUMN public.content_moderation.assigned_to IS 'Moderator assigned to review this content';
COMMENT ON COLUMN public.moderation_decisions.decision_type IS 'Type of decision: approve, reject, request_changes, assign, unassign';
COMMENT ON COLUMN public.content_flags.flag_type IS 'Type of flag: inappropriate_content, copyright_violation, spam, low_quality, misleading, other';

COMMIT;

-- ==============================================
-- SUCCESS MESSAGE
-- ==============================================
DO $$
BEGIN
    RAISE NOTICE '✅ Phase 2 Content Moderation Pipeline tables created successfully!';
    RAISE NOTICE '📊 Tables created: content_moderation, moderation_decisions, content_flags';
    RAISE NOTICE '🔒 RLS policies enabled for security';
    RAISE NOTICE '⚡ Performance indexes created';
    RAISE NOTICE '🔄 Triggers created for automatic moderation workflow';
END $$;
