-- ==============================================
-- CRITICAL SECURITY FIX: Enable RLS on All Tables
-- ==============================================

BEGIN;

-- ==============================================
-- 1. ENABLE RLS ON ALL CRITICAL TABLES
-- ==============================================

-- Enable RLS on model_downloads
ALTER TABLE public.model_downloads ENABLE ROW LEVEL SECURITY;

-- Enable RLS on model_tags (if it exists)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='model_tags') THEN
    ALTER TABLE public.model_tags ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- 2. DROP EXISTING POLICIES (CLEAN SLATE)
-- ==============================================

-- Drop existing policies on model_downloads
DROP POLICY IF EXISTS "Users can view download stats for public models" ON public.model_downloads;
DROP POLICY IF EXISTS "Users can view their own download history" ON public.model_downloads;
DROP POLICY IF EXISTS "System can insert download records" ON public.model_downloads;

-- Drop existing policies on model_tags
DROP POLICY IF EXISTS "Users can view model tags" ON public.model_tags;
DROP POLICY IF EXISTS "Users can create model tags" ON public.model_tags;
DROP POLICY IF EXISTS "Users can update model tags" ON public.model_tags;
DROP POLICY IF EXISTS "Users can delete model tags" ON public.model_tags;

-- Drop existing policies on profiles
DROP POLICY IF EXISTS "Users can view public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can create their own profile" ON public.profiles;

-- ==============================================
-- 3. CREATE SECURE RLS POLICIES FOR MODEL_DOWNLOADS
-- ==============================================

-- Policy 1: Users can view download stats for LIVE models only
CREATE POLICY "model_downloads_select_public_models"
ON public.model_downloads
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.models 
    WHERE models.id = model_downloads.model_id 
    AND models.status = 'LIVE'
  )
);

-- Policy 2: Users can view their own download history
CREATE POLICY "model_downloads_select_own_history"
ON public.model_downloads
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Policy 3: Only authenticated users can insert download records
CREATE POLICY "model_downloads_insert_authenticated"
ON public.model_downloads
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Policy 4: No updates allowed (downloads are immutable)
-- Policy 5: No deletes allowed (downloads are immutable)

-- ==============================================
-- 4. CREATE SECURE RLS POLICIES FOR MODEL_TAGS
-- ==============================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='model_tags') THEN
    
    -- Policy 1: Anyone can view tags for LIVE models
    CREATE POLICY "model_tags_select_public_models"
    ON public.model_tags
    FOR SELECT
    TO anon, authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.models 
        WHERE models.id = model_tags.model_id 
        AND models.status = 'LIVE'
      )
    );

    -- Policy 2: Model owners can manage tags for their models
    CREATE POLICY "model_tags_insert_owner"
    ON public.model_tags
    FOR INSERT
    TO authenticated
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.models 
        WHERE models.id = model_tags.model_id 
        AND models.owner_id = auth.uid()
      )
    );

    -- Policy 3: Model owners can update tags for their models
    CREATE POLICY "model_tags_update_owner"
    ON public.model_tags
    FOR UPDATE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.models 
        WHERE models.id = model_tags.model_id 
        AND models.owner_id = auth.uid()
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.models 
        WHERE models.id = model_tags.model_id 
        AND models.owner_id = auth.uid()
      )
    );

    -- Policy 4: Model owners can delete tags for their models
    CREATE POLICY "model_tags_delete_owner"
    ON public.model_tags
    FOR DELETE
    TO authenticated
    USING (
      EXISTS (
        SELECT 1 FROM public.models 
        WHERE models.id = model_tags.model_id 
        AND models.owner_id = auth.uid()
      )
    );

  END IF;
END $$;

-- ==============================================
-- 5. CREATE SECURE RLS POLICIES FOR PROFILES
-- ==============================================

-- Policy 1: Anyone can view public profile information
CREATE POLICY "profiles_select_public"
ON public.profiles
FOR SELECT
TO anon, authenticated
USING (true);

-- Policy 2: Users can create their own profile
CREATE POLICY "profiles_insert_own"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- Policy 3: Users can update their own profile
CREATE POLICY "profiles_update_own"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Policy 4: Users can delete their own profile
CREATE POLICY "profiles_delete_own"
ON public.profiles
FOR DELETE
TO authenticated
USING (auth.uid() = id);

-- ==============================================
-- 6. VERIFY RLS IS ENABLED
-- ==============================================

-- Check RLS status
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('model_downloads', 'model_tags', 'profiles')
ORDER BY tablename;

COMMIT;
