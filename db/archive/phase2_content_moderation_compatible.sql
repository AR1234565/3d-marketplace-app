-- ==============================================
-- Phase 2: Content Moderation Pipeline - WORK WITH EXISTING SCHEMA
-- Database Schema - Compatible with Existing Polymorphic Design
-- Created: January 15, 2025
-- Fixed: January 15, 2025
-- ==============================================
-- This script works with your existing content_moderation table
-- that uses content_type and content_id (polymorphic design)
-- ==============================================

BEGIN;

-- ==============================================
-- 1. CHECK EXISTING SCHEMA
-- ==============================================
DO $$
DECLARE
    content_moderation_exists boolean;
    content_moderation_has_content_type boolean;
    content_moderation_has_content_id boolean;
    content_moderation_has_model_id boolean;
BEGIN
    -- Check if content_moderation table exists
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'content_moderation'
    ) INTO content_moderation_exists;
    
    IF content_moderation_exists THEN
        -- Check existing columns
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'content_type'
        ) INTO content_moderation_has_content_type;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'content_id'
        ) INTO content_moderation_has_content_id;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'model_id'
        ) INTO content_moderation_has_model_id;
        
        RAISE NOTICE '🔍 Existing content_moderation table analysis:';
        RAISE NOTICE '   Table exists: %', content_moderation_exists;
        RAISE NOTICE '   Has content_type: %', content_moderation_has_content_type;
        RAISE NOTICE '   Has content_id: %', content_moderation_has_content_id;
        RAISE NOTICE '   Has model_id: %', content_moderation_has_model_id;
        
        IF content_moderation_has_content_type AND content_moderation_has_content_id THEN
            RAISE NOTICE '✅ Using existing polymorphic schema (content_type + content_id)';
        ELSIF content_moderation_has_model_id THEN
            RAISE NOTICE '✅ Using existing model-specific schema (model_id)';
        ELSE
            RAISE NOTICE '⚠️ Unknown schema structure';
        END IF;
    ELSE
        RAISE NOTICE '📝 content_moderation table does not exist, will create new one';
    END IF;
END $$;

-- ==============================================
-- 2. WORK WITH EXISTING SCHEMA
-- ==============================================

-- Check if we need to add missing columns to existing table
DO $$
DECLARE
    table_exists boolean;
    has_status boolean;
    has_priority boolean;
    has_assigned_to boolean;
    has_created_at boolean;
    has_updated_at boolean;
    has_decision boolean;
    has_decision_reason boolean;
    has_notes boolean;
    has_created_by boolean;
    has_reviewed_at boolean;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_name = 'content_moderation'
    ) INTO table_exists;
    
    IF table_exists THEN
        -- Check which columns exist
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'status'
        ) INTO has_status;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'priority'
        ) INTO has_priority;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'assigned_to'
        ) INTO has_assigned_to;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'created_at'
        ) INTO has_created_at;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'updated_at'
        ) INTO has_updated_at;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'decision'
        ) INTO has_decision;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'decision_reason'
        ) INTO has_decision_reason;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'notes'
        ) INTO has_notes;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'created_by'
        ) INTO has_created_by;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'reviewed_at'
        ) INTO has_reviewed_at;
        
        -- Add missing columns
        IF NOT has_status THEN
            ALTER TABLE public.content_moderation ADD COLUMN status TEXT DEFAULT 'pending_review';
            RAISE NOTICE '➕ Added status column';
        END IF;
        
        IF NOT has_priority THEN
            ALTER TABLE public.content_moderation ADD COLUMN priority TEXT DEFAULT 'medium';
            RAISE NOTICE '➕ Added priority column';
        END IF;
        
        IF NOT has_assigned_to THEN
            ALTER TABLE public.content_moderation ADD COLUMN assigned_to UUID;
            RAISE NOTICE '➕ Added assigned_to column';
        END IF;
        
        IF NOT has_created_at THEN
            ALTER TABLE public.content_moderation ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
            RAISE NOTICE '➕ Added created_at column';
        END IF;
        
        IF NOT has_updated_at THEN
            ALTER TABLE public.content_moderation ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
            RAISE NOTICE '➕ Added updated_at column';
        END IF;
        
        IF NOT has_decision THEN
            ALTER TABLE public.content_moderation ADD COLUMN decision TEXT;
            RAISE NOTICE '➕ Added decision column';
        END IF;
        
        IF NOT has_decision_reason THEN
            ALTER TABLE public.content_moderation ADD COLUMN decision_reason TEXT;
            RAISE NOTICE '➕ Added decision_reason column';
        END IF;
        
        IF NOT has_notes THEN
            ALTER TABLE public.content_moderation ADD COLUMN notes TEXT;
            RAISE NOTICE '➕ Added notes column';
        END IF;
        
        IF NOT has_created_by THEN
            ALTER TABLE public.content_moderation ADD COLUMN created_by UUID;
            RAISE NOTICE '➕ Added created_by column';
        END IF;
        
        IF NOT has_reviewed_at THEN
            ALTER TABLE public.content_moderation ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
            RAISE NOTICE '➕ Added reviewed_at column';
        END IF;
        
        RAISE NOTICE '✅ Enhanced existing content_moderation table with missing columns';
    END IF;
END $$;

-- ==============================================
-- 3. CREATE MODERATION DECISIONS TABLE (if not exists)
-- ==============================================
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
-- 4. CREATE CONTENT FLAGS TABLE (if not exists)
-- ==============================================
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
-- 5. ADD FOREIGN KEY CONSTRAINTS (if not exist)
-- ==============================================

-- Content Moderation foreign keys (for assigned_to and created_by)
DO $$
BEGIN
    -- Check if assigned_to foreign key exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_moderation_assigned_to_fkey' 
        AND table_name = 'content_moderation'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_moderation 
        ADD CONSTRAINT content_moderation_assigned_to_fkey 
        FOREIGN KEY (assigned_to) REFERENCES public.profiles(id) ON DELETE SET NULL;
        RAISE NOTICE '➕ Added assigned_to foreign key';
    END IF;

    -- Check if created_by foreign key exists
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'content_moderation_created_by_fkey' 
        AND table_name = 'content_moderation'
        AND table_schema = 'public'
    ) THEN
        ALTER TABLE public.content_moderation 
        ADD CONSTRAINT content_moderation_created_by_fkey 
        FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;
        RAISE NOTICE '➕ Added created_by foreign key';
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
        RAISE NOTICE '➕ Added moderation_decisions moderation_id foreign key';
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
        RAISE NOTICE '➕ Added moderation_decisions moderator_id foreign key';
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
        RAISE NOTICE '➕ Added content_flags model_id foreign key';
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
        RAISE NOTICE '➕ Added content_flags flagged_by foreign key';
    END IF;
END $$;

-- ==============================================
-- 6. CREATE INDEXES FOR PERFORMANCE
-- ==============================================
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_type ON public.content_moderation(content_type);
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_id ON public.content_moderation(content_id);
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
-- 7. ENABLE ROW LEVEL SECURITY
-- ==============================================
ALTER TABLE public.content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_flags ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- 8. CREATE RLS POLICIES
-- ==============================================

-- Content Moderation Policies (for polymorphic design)
DROP POLICY IF EXISTS "Moderators can view all content moderation" ON public.content_moderation;
CREATE POLICY "Moderators can view all content moderation" ON public.content_moderation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE public.profiles.id = auth.uid() 
            AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- For models specifically (content_type = 'model')
DROP POLICY IF EXISTS "Users can view their own model moderation" ON public.content_moderation;
CREATE POLICY "Users can view their own model moderation" ON public.content_moderation
    FOR SELECT USING (
        content_type = 'model' AND
        EXISTS (
            SELECT 1 FROM public.models 
            WHERE public.models.id = public.content_moderation.content_id 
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
-- 9. CREATE TRIGGERS AND FUNCTIONS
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
        INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
        VALUES ('model', NEW.id, 'pending_review', 'high', NEW.owner_id);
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
-- 10. ADD COMMENTS FOR DOCUMENTATION
-- ==============================================
COMMENT ON TABLE public.content_moderation IS 'Tracks moderation status for content (polymorphic: content_type + content_id)';
COMMENT ON TABLE public.moderation_decisions IS 'Audit trail for all moderation decisions';
COMMENT ON TABLE public.content_flags IS 'User-reported content issues';

COMMENT ON COLUMN public.content_moderation.content_type IS 'Type of content being moderated: model, comment, etc.';
COMMENT ON COLUMN public.content_moderation.content_id IS 'ID of the content being moderated';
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
    RAISE NOTICE '🎉 Phase 2 Content Moderation Pipeline configured successfully!';
    RAISE NOTICE '📊 Enhanced existing content_moderation table with missing columns';
    RAISE NOTICE '📊 Created: moderation_decisions, content_flags tables';
    RAISE NOTICE '🔒 RLS policies enabled for security';
    RAISE NOTICE '⚡ Performance indexes created';
    RAISE NOTICE '🔄 Triggers created for automatic moderation workflow';
    RAISE NOTICE '✅ All foreign key constraints created successfully';
    RAISE NOTICE '🚀 Ready to start Phase 2 development with polymorphic design!';
END $$;
