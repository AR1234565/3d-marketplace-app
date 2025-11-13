-- ==============================================
-- Phase 2: Content Moderation Pipeline - MINIMAL FIX
-- Database Schema - Only Add What's Missing
-- Created: January 15, 2025
-- Minimal Fix: January 15, 2025
-- ==============================================
-- This script ONLY adds missing columns and constraints
-- without trying to recreate existing tables
-- ==============================================

BEGIN;

-- ==============================================
-- 1. ADD MISSING COLUMNS TO EXISTING TABLES
-- ==============================================

-- Add missing columns to content_moderation table
DO $$
BEGIN
    -- Add status column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'status'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN status TEXT DEFAULT 'pending_review';
        RAISE NOTICE '➕ Added status column to content_moderation';
    END IF;

    -- Add priority column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'priority'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN priority TEXT DEFAULT 'medium';
        RAISE NOTICE '➕ Added priority column to content_moderation';
    END IF;

    -- Add assigned_to column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'assigned_to'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN assigned_to UUID;
        RAISE NOTICE '➕ Added assigned_to column to content_moderation';
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '➕ Added created_at column to content_moderation';
    END IF;

    -- Add updated_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '➕ Added updated_at column to content_moderation';
    END IF;

    -- Add decision column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'decision'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN decision TEXT;
        RAISE NOTICE '➕ Added decision column to content_moderation';
    END IF;

    -- Add decision_reason column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'decision_reason'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN decision_reason TEXT;
        RAISE NOTICE '➕ Added decision_reason column to content_moderation';
    END IF;

    -- Add notes column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'notes'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN notes TEXT;
        RAISE NOTICE '➕ Added notes column to content_moderation';
    END IF;

    -- Add created_by column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'created_by'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN created_by UUID;
        RAISE NOTICE '➕ Added created_by column to content_moderation';
    END IF;

    -- Add reviewed_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'content_moderation' AND column_name = 'reviewed_at'
    ) THEN
        ALTER TABLE public.content_moderation ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
        RAISE NOTICE '➕ Added reviewed_at column to content_moderation';
    END IF;
END $$;

-- Add missing columns to moderation_decisions table
DO $$
BEGIN
    -- Add decision_type column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'moderation_decisions' AND column_name = 'decision_type'
    ) THEN
        ALTER TABLE public.moderation_decisions ADD COLUMN decision_type TEXT;
        RAISE NOTICE '➕ Added decision_type column to moderation_decisions';
    END IF;

    -- Add reason column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'moderation_decisions' AND column_name = 'reason'
    ) THEN
        ALTER TABLE public.moderation_decisions ADD COLUMN reason TEXT;
        RAISE NOTICE '➕ Added reason column to moderation_decisions';
    END IF;

    -- Add notes column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'moderation_decisions' AND column_name = 'notes'
    ) THEN
        ALTER TABLE public.moderation_decisions ADD COLUMN notes TEXT;
        RAISE NOTICE '➕ Added notes column to moderation_decisions';
    END IF;

    -- Add created_at column if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'moderation_decisions' AND column_name = 'created_at'
    ) THEN
        ALTER TABLE public.moderation_decisions ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        RAISE NOTICE '➕ Added created_at column to moderation_decisions';
    END IF;
END $$;

-- ==============================================
-- 2. CREATE CONTENT_FLAGS TABLE (if not exists)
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
-- 3. ADD FOREIGN KEY CONSTRAINTS (if not exist)
-- ==============================================

-- Content Moderation foreign keys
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
        RAISE NOTICE '➕ Added assigned_to foreign key to content_moderation';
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
        RAISE NOTICE '➕ Added created_by foreign key to content_moderation';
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
-- 4. CREATE INDEXES FOR PERFORMANCE (if not exist)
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
-- 5. ENABLE ROW LEVEL SECURITY (if not enabled)
-- ==============================================
ALTER TABLE public.content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_flags ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- 6. CREATE RLS POLICIES (if not exist)
-- ==============================================

-- Content Moderation Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'content_moderation' 
        AND policyname = 'Moderators can view all content moderation'
    ) THEN
        CREATE POLICY "Moderators can view all content moderation" ON public.content_moderation
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.profiles 
                    WHERE public.profiles.id = auth.uid() 
                    AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
                )
            );
        RAISE NOTICE '➕ Added RLS policy: Moderators can view all content moderation';
    END IF;
END $$;

-- For models specifically (content_type = 'model')
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'content_moderation' 
        AND policyname = 'Users can view their own model moderation'
    ) THEN
        CREATE POLICY "Users can view their own model moderation" ON public.content_moderation
            FOR SELECT USING (
                content_type = 'model' AND
                EXISTS (
                    SELECT 1 FROM public.models 
                    WHERE public.models.id = public.content_moderation.content_id 
                    AND public.models.owner_id = auth.uid()
                )
            );
        RAISE NOTICE '➕ Added RLS policy: Users can view their own model moderation';
    END IF;
END $$;

-- Moderation Decisions Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'moderation_decisions' 
        AND policyname = 'Moderators can manage moderation decisions'
    ) THEN
        CREATE POLICY "Moderators can manage moderation decisions" ON public.moderation_decisions
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.profiles 
                    WHERE public.profiles.id = auth.uid() 
                    AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
                )
            );
        RAISE NOTICE '➕ Added RLS policy: Moderators can manage moderation decisions';
    END IF;
END $$;

-- Content Flags Policies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'content_flags' 
        AND policyname = 'Users can create content flags'
    ) THEN
        CREATE POLICY "Users can create content flags" ON public.content_flags
            FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
        RAISE NOTICE '➕ Added RLS policy: Users can create content flags';
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'content_flags' 
        AND policyname = 'Moderators can view all content flags'
    ) THEN
        CREATE POLICY "Moderators can view all content flags" ON public.content_flags
            FOR ALL USING (
                EXISTS (
                    SELECT 1 FROM public.profiles 
                    WHERE public.profiles.id = auth.uid() 
                    AND public.profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
                )
            );
        RAISE NOTICE '➕ Added RLS policy: Moderators can view all content flags';
    END IF;
END $$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'content_flags' 
        AND policyname = 'Users can view flags they created'
    ) THEN
        CREATE POLICY "Users can view flags they created" ON public.content_flags
            FOR SELECT USING (flagged_by = auth.uid());
        RAISE NOTICE '➕ Added RLS policy: Users can view flags they created';
    END IF;
END $$;

-- ==============================================
-- 7. CREATE TRIGGERS AND FUNCTIONS (if not exist)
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
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'trigger_content_moderation_updated_at'
    ) THEN
        CREATE TRIGGER trigger_content_moderation_updated_at
            BEFORE UPDATE ON public.content_moderation
            FOR EACH ROW
            EXECUTE FUNCTION public.update_moderation_updated_at();
        RAISE NOTICE '➕ Added trigger: trigger_content_moderation_updated_at';
    END IF;
END $$;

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
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger 
        WHERE tgname = 'on_model_status_update_for_moderation'
    ) THEN
        CREATE TRIGGER on_model_status_update_for_moderation
            AFTER UPDATE OF status ON public.models
            FOR EACH ROW EXECUTE FUNCTION public.handle_model_publish_for_moderation();
        RAISE NOTICE '➕ Added trigger: on_model_status_update_for_moderation';
    END IF;
END $$;

COMMIT;

-- ==============================================
-- SUCCESS MESSAGE
-- ==============================================
DO $$
BEGIN
    RAISE NOTICE '🎉 Phase 2 Content Moderation Pipeline configured successfully!';
    RAISE NOTICE '📊 Enhanced existing tables with missing columns';
    RAISE NOTICE '📊 Created content_flags table';
    RAISE NOTICE '🔒 RLS policies enabled for security';
    RAISE NOTICE '⚡ Performance indexes created';
    RAISE NOTICE '🔄 Triggers created for automatic moderation workflow';
    RAISE NOTICE '✅ All foreign key constraints created successfully';
    RAISE NOTICE '🚀 Ready to start Phase 2 development!';
END $$;
