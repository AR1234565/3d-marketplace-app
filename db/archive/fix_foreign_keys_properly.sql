-- ==============================================
-- PROPER FOREIGN KEY SETUP (HANDLES EXISTING CONSTRAINTS)
-- ==============================================

BEGIN;

-- ==============================================
-- 1. CHECK CURRENT STATE
-- ==============================================

-- Show current foreign key constraints
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_schema = 'public'
    AND tc.table_name IN ('model_comments', 'model_reviews', 'models', 'model_files', 'model_downloads')
ORDER BY tc.table_name, tc.constraint_name;

-- ==============================================
-- 2. SAFELY DROP EXISTING CONSTRAINTS
-- ==============================================

-- Drop constraints only if they exist (prevents errors)
DO $$
DECLARE
    constraint_exists boolean;
BEGIN
    -- Check and drop model_comments constraints
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_comments_user_id_fkey' 
        AND table_name = 'model_comments'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_comments DROP CONSTRAINT model_comments_user_id_fkey;
        RAISE NOTICE 'Dropped model_comments_user_id_fkey';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_comments_model_id_fkey' 
        AND table_name = 'model_comments'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_comments DROP CONSTRAINT model_comments_model_id_fkey;
        RAISE NOTICE 'Dropped model_comments_model_id_fkey';
    END IF;

    -- Check and drop model_reviews constraints
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_reviews_user_id_fkey' 
        AND table_name = 'model_reviews'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_reviews DROP CONSTRAINT model_reviews_user_id_fkey;
        RAISE NOTICE 'Dropped model_reviews_user_id_fkey';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_reviews_model_id_fkey' 
        AND table_name = 'model_reviews'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_reviews DROP CONSTRAINT model_reviews_model_id_fkey;
        RAISE NOTICE 'Dropped model_reviews_model_id_fkey';
    END IF;

    -- Check and drop model_files constraints
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_files_model_id_fkey' 
        AND table_name = 'model_files'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_files DROP CONSTRAINT model_files_model_id_fkey;
        RAISE NOTICE 'Dropped model_files_model_id_fkey';
    END IF;

    -- Check and drop models constraints
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'models_owner_id_fkey' 
        AND table_name = 'models'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.models DROP CONSTRAINT models_owner_id_fkey;
        RAISE NOTICE 'Dropped models_owner_id_fkey';
    END IF;

    -- Check and drop model_downloads constraints
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_downloads_model_id_fkey' 
        AND table_name = 'model_downloads'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_downloads DROP CONSTRAINT model_downloads_model_id_fkey;
        RAISE NOTICE 'Dropped model_downloads_model_id_fkey';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_downloads_user_id_fkey' 
        AND table_name = 'model_downloads'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF constraint_exists THEN
        ALTER TABLE public.model_downloads DROP CONSTRAINT model_downloads_user_id_fkey;
        RAISE NOTICE 'Dropped model_downloads_user_id_fkey';
    END IF;
END $$;

-- ==============================================
-- 3. CREATE PROPER FOREIGN KEY CONSTRAINTS
-- ==============================================

-- Models table: owner_id → auth.users(id)
ALTER TABLE public.models 
ADD CONSTRAINT models_owner_id_fkey 
FOREIGN KEY (owner_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Model files table: model_id → models(id)
ALTER TABLE public.model_files 
ADD CONSTRAINT model_files_model_id_fkey 
FOREIGN KEY (model_id) 
REFERENCES public.models(id) 
ON DELETE CASCADE;

-- Model comments table: model_id → models(id)
ALTER TABLE public.model_comments 
ADD CONSTRAINT model_comments_model_id_fkey 
FOREIGN KEY (model_id) 
REFERENCES public.models(id) 
ON DELETE CASCADE;

-- Model comments table: user_id → auth.users(id)
ALTER TABLE public.model_comments 
ADD CONSTRAINT model_comments_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Model reviews table: model_id → models(id)
ALTER TABLE public.model_reviews 
ADD CONSTRAINT model_reviews_model_id_fkey 
FOREIGN KEY (model_id) 
REFERENCES public.models(id) 
ON DELETE CASCADE;

-- Model reviews table: user_id → auth.users(id)
ALTER TABLE public.model_reviews 
ADD CONSTRAINT model_reviews_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Model downloads table: model_id → models(id)
ALTER TABLE public.model_downloads 
ADD CONSTRAINT model_downloads_model_id_fkey 
FOREIGN KEY (model_id) 
REFERENCES public.models(id) 
ON DELETE CASCADE;

-- Model downloads table: user_id → auth.users(id)
ALTER TABLE public.model_downloads 
ADD CONSTRAINT model_downloads_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;

-- ==============================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- ==============================================

-- Indexes for foreign key columns (improves join performance)
CREATE INDEX IF NOT EXISTS idx_models_owner_id ON public.models(owner_id);
CREATE INDEX IF NOT EXISTS idx_model_files_model_id ON public.model_files(model_id);
CREATE INDEX IF NOT EXISTS idx_model_comments_model_id ON public.model_comments(model_id);
CREATE INDEX IF NOT EXISTS idx_model_comments_user_id ON public.model_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_model_reviews_model_id ON public.model_reviews(model_id);
CREATE INDEX IF NOT EXISTS idx_model_reviews_user_id ON public.model_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_model_id ON public.model_downloads(model_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_user_id ON public.model_downloads(user_id);

-- ==============================================
-- 5. VERIFY CONSTRAINTS WERE CREATED
-- ==============================================

-- Show all foreign key constraints after creation
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name 
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
    AND tc.table_schema = 'public'
    AND tc.table_name IN ('model_comments', 'model_reviews', 'models', 'model_files', 'model_downloads')
ORDER BY tc.table_name, tc.constraint_name;

COMMIT;
