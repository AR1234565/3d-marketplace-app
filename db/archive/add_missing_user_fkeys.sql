-- ==============================================
-- ADD MISSING USER_ID FOREIGN KEYS
-- ==============================================

BEGIN;

-- Add missing user_id foreign keys
DO $$
DECLARE
    constraint_exists boolean;
BEGIN
    -- Check and add model_comments user_id constraint
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_comments_user_id_fkey' 
        AND table_name = 'model_comments'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF NOT constraint_exists THEN
        ALTER TABLE public.model_comments 
        ADD CONSTRAINT model_comments_user_id_fkey 
        FOREIGN KEY (user_id) 
        REFERENCES auth.users(id) 
        ON DELETE CASCADE;
        RAISE NOTICE 'Added model_comments_user_id_fkey';
    ELSE
        RAISE NOTICE 'model_comments_user_id_fkey already exists';
    END IF;

    -- Check and add model_reviews user_id constraint
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_reviews_user_id_fkey' 
        AND table_name = 'model_reviews'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF NOT constraint_exists THEN
        ALTER TABLE public.model_reviews 
        ADD CONSTRAINT model_reviews_user_id_fkey 
        FOREIGN KEY (user_id) 
        REFERENCES auth.users(id) 
        ON DELETE CASCADE;
        RAISE NOTICE 'Added model_reviews_user_id_fkey';
    ELSE
        RAISE NOTICE 'model_reviews_user_id_fkey already exists';
    END IF;

    -- Check and add model_downloads user_id constraint
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'model_downloads_user_id_fkey' 
        AND table_name = 'model_downloads'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF NOT constraint_exists THEN
        ALTER TABLE public.model_downloads 
        ADD CONSTRAINT model_downloads_user_id_fkey 
        FOREIGN KEY (user_id) 
        REFERENCES auth.users(id) 
        ON DELETE SET NULL;
        RAISE NOTICE 'Added model_downloads_user_id_fkey';
    ELSE
        RAISE NOTICE 'model_downloads_user_id_fkey already exists';
    END IF;

    -- Check and add models owner_id constraint
    SELECT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'models_owner_id_fkey' 
        AND table_name = 'models'
        AND table_schema = 'public'
    ) INTO constraint_exists;
    
    IF NOT constraint_exists THEN
        ALTER TABLE public.models 
        ADD CONSTRAINT models_owner_id_fkey 
        FOREIGN KEY (owner_id) 
        REFERENCES auth.users(id) 
        ON DELETE CASCADE;
        RAISE NOTICE 'Added models_owner_id_fkey';
    ELSE
        RAISE NOTICE 'models_owner_id_fkey already exists';
    END IF;
END $$;

-- Verify all constraints now exist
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
