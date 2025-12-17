-- Fix content_moderation table to support multiple content types
-- This migration updates the content_moderation table to support threads, blogs, tutorials, etc.

-- Step 1: Add new columns for flexible content type support
ALTER TABLE public.content_moderation
    ADD COLUMN IF NOT EXISTS content_type TEXT,
    ADD COLUMN IF NOT EXISTS content_id UUID;

-- Step 2: Migrate existing data (model_id -> content_id with content_type = 'model')
-- Only if model_id column exists
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'content_moderation' 
        AND column_name = 'model_id'
    ) THEN
        UPDATE public.content_moderation
        SET content_type = 'model',
            content_id = model_id
        WHERE content_type IS NULL AND model_id IS NOT NULL;
        
        -- Step 3: Make model_id nullable for backward compatibility
        ALTER TABLE public.content_moderation
            ALTER COLUMN model_id DROP NOT NULL;
    END IF;
END $$;

-- Step 4: Add check constraint for content_type
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_content_type_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_content_type_check;
    END IF;
END $$;

ALTER TABLE public.content_moderation
    ADD CONSTRAINT content_moderation_content_type_check CHECK (
        content_type IS NULL OR content_type IN (
            'model', 'thread', 'thread_comment', 'blog', 'tutorial'
        )
    );

-- Step 5: Add constraint to ensure content_id is set (or model_id if it exists)
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_content_reference_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_content_reference_check;
    END IF;
END $$;

-- Add constraint based on whether model_id exists
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'content_moderation' 
        AND column_name = 'model_id'
    ) THEN
        -- If model_id exists, allow either model_id or content_id
        ALTER TABLE public.content_moderation
            ADD CONSTRAINT content_moderation_content_reference_check CHECK (
                (model_id IS NOT NULL) OR (content_id IS NOT NULL)
            );
    ELSE
        -- If model_id doesn't exist, only require content_id
        ALTER TABLE public.content_moderation
            ADD CONSTRAINT content_moderation_content_reference_check CHECK (
                content_id IS NOT NULL
            );
    END IF;
END $$;

-- Step 6: Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_type ON public.content_moderation(content_type);
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_id ON public.content_moderation(content_id);
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_type_id ON public.content_moderation(content_type, content_id);

-- Step 7: Update status values to match the new workflow
-- The old status values were: 'pending', 'under_review', 'approved', 'rejected', 'changes_requested'
-- The new status values should be: 'pending', 'approved', 'rejected', 'flagged'
-- We'll keep the old values for backward compatibility but update the constraint
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_status_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_status_check;
    END IF;
END $$;

ALTER TABLE public.content_moderation
    ADD CONSTRAINT content_moderation_status_check CHECK (
        status IN ('pending', 'under_review', 'approved', 'rejected', 'changes_requested', 'flagged')
    );

