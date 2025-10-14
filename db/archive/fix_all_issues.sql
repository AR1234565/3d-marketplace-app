-- ==============================================
-- COMPREHENSIVE FIX FOR ALL CURRENT ISSUES
-- ==============================================

BEGIN;

-- ==============================================
-- 1. CHECK AND FIX FOREIGN KEY CONSTRAINTS
-- ==============================================

-- Check if constraints exist and are working
DO $$
BEGIN
  -- Check model_comments constraint
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'model_comments_user_id_fkey' 
    AND table_name = 'model_comments'
  ) THEN
    ALTER TABLE public.model_comments 
    ADD CONSTRAINT model_comments_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  -- Check model_reviews constraint
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'model_reviews_user_id_fkey' 
    AND table_name = 'model_reviews'
  ) THEN
    ALTER TABLE public.model_reviews 
    ADD CONSTRAINT model_reviews_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- ==============================================
-- 2. ENSURE MODEL_DOWNLOADS TABLE EXISTS
-- ==============================================

CREATE TABLE IF NOT EXISTS public.model_downloads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  download_type TEXT NOT NULL DEFAULT 'full' CHECK (download_type IN ('full', 'preview', 'thumbnail')),
  file_type TEXT NOT NULL DEFAULT 'original' CHECK (file_type IN ('original', 'optimized', 'thumbnail')),
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  access_reason TEXT,
  file_size_mb NUMERIC,
  file_format TEXT,
  downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==============================================
-- 3. CREATE INDEXES FOR PERFORMANCE
-- ==============================================

CREATE INDEX IF NOT EXISTS idx_model_downloads_model_id ON public.model_downloads(model_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_user_id ON public.model_downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_downloaded_at ON public.model_downloads(downloaded_at DESC);

-- ==============================================
-- 4. ENABLE RLS ON MODEL_DOWNLOADS
-- ==============================================

ALTER TABLE public.model_downloads ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "model_downloads_select_public_models" ON public.model_downloads;
DROP POLICY IF EXISTS "model_downloads_select_own_history" ON public.model_downloads;
DROP POLICY IF EXISTS "model_downloads_insert_authenticated" ON public.model_downloads;

-- Create new policies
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

CREATE POLICY "model_downloads_select_own_history"
ON public.model_downloads
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "model_downloads_insert_authenticated"
ON public.model_downloads
FOR INSERT
TO authenticated
WITH CHECK (true);

-- ==============================================
-- 5. VERIFY MODEL FILES EXIST
-- ==============================================

-- Check if models have files
SELECT 
  m.id,
  m.title,
  m.status,
  COUNT(mf.id) as file_count
FROM public.models m
LEFT JOIN public.model_files mf ON m.id = mf.model_id
GROUP BY m.id, m.title, m.status
ORDER BY m.created_at DESC
LIMIT 10;

COMMIT;
