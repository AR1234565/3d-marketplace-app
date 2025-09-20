-- ==============================================
-- MERGE REVIEWS INTO COMMENTS - FINAL SCHEMA FIX
-- ==============================================
-- This migration merges model_reviews functionality into model_comments
-- and fixes all database schema issues for the 3D marketplace app
-- 
-- Date: 2024-12-19
-- Purpose: Consolidate reviews and comments into single table
--          Set models to LIVE by default
--          Fix all foreign key and RLS policy issues
-- ==============================================

BEGIN;

-- ==============================================
-- 1. ADD REVIEW-SPECIFIC COLUMNS TO MODEL_COMMENTS
-- ==============================================
-- These columns will be NULL for regular comments, populated for reviews
-- Reviews: rating (1-5) + content + title + is_verified_purchase
-- Comments: content only (no rating, no title, no verification)

ALTER TABLE public.model_comments
ADD COLUMN IF NOT EXISTS rating INTEGER CHECK (rating >= 1 AND rating <= 5),
ADD COLUMN IF NOT EXISTS title TEXT,
ADD COLUMN IF NOT EXISTS is_verified_purchase BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS helpful_votes INTEGER DEFAULT 0;

-- ==============================================
-- 2. DROP MODEL_REVIEWS TABLE
-- ==============================================
-- Since both tables are empty and we're merging functionality into model_comments

DROP TABLE IF EXISTS public.model_reviews;

-- ==============================================
-- 3. ENSURE MODELS TABLE HAS REQUIRED COLUMNS
-- ==============================================
-- Add status and owner_id columns for live-by-default functionality

ALTER TABLE public.models
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'LIVE' CHECK (status IN ('DRAFT', 'LIVE')),
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE;

-- ==============================================
-- 4. SET EXISTING MODELS TO LIVE BY DEFAULT
-- ==============================================
-- Update any models with NULL or DRAFT status to LIVE

UPDATE public.models 
SET status = 'LIVE' 
WHERE status IS NULL OR status = 'DRAFT';

-- ==============================================
-- 5. CREATE MODEL PUBLISHING FUNCTION
-- ==============================================
-- Function to check if a model is published (status = 'LIVE')

CREATE OR REPLACE FUNCTION public.is_model_published(model_id_input UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.models 
    WHERE id = model_id_input AND status = 'LIVE'
  );
END;
$$;

-- ==============================================
-- 6. CREATE MODEL DOWNLOAD TRACKING FUNCTION
-- ==============================================
-- Function to increment download count for a model

DROP FUNCTION IF EXISTS public.increment_model_downloads(UUID);
CREATE OR REPLACE FUNCTION public.increment_model_downloads(model_id_input UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.models 
  SET downloads = COALESCE(downloads, 0) + 1,
      last_updated = NOW()
  WHERE id = model_id_input;
END;
$$;

-- ==============================================
-- 7. SET UP ROW LEVEL SECURITY POLICIES
-- ==============================================
-- Clean, non-conflicting RLS policies for model_comments

ALTER TABLE public.model_comments ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Anyone can read comments" ON public.model_comments;
DROP POLICY IF EXISTS "Authenticated users can read comments" ON public.model_comments;
DROP POLICY IF EXISTS "Users can insert their own comments" ON public.model_comments;
DROP POLICY IF EXISTS "Users can update their own comments" ON public.model_comments;
DROP POLICY IF EXISTS "Users can delete their own comments" ON public.model_comments;

-- Create clean, non-conflicting policies
CREATE POLICY "Public can read live model comments"
ON public.model_comments FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.models 
    WHERE models.id = model_comments.model_id 
    AND models.status = 'LIVE'
  )
);

CREATE POLICY "Authenticated users can insert comments"
ON public.model_comments FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments"
ON public.model_comments FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
ON public.model_comments FOR DELETE
USING (auth.uid() = user_id);

COMMIT;

-- ==============================================
-- VERIFICATION QUERIES
-- ==============================================
-- Run these queries after the migration to verify success:

-- 1. Check model_comments table structure
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns 
-- WHERE table_schema = 'public' AND table_name = 'model_comments'
-- ORDER BY ordinal_position;

-- 2. Verify model_reviews table is gone
-- SELECT EXISTS (
--   SELECT 1 FROM information_schema.tables 
--   WHERE table_schema = 'public' AND table_name = 'model_reviews'
-- );

-- 3. Check models table has required columns
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns 
-- WHERE table_schema = 'public' AND table_name = 'models'
-- AND column_name IN ('status', 'owner_id', 'downloads', 'last_updated')
-- ORDER BY ordinal_position;

-- 4. Verify all models are now LIVE
-- SELECT id, title, status, owner_id 
-- FROM public.models 
-- ORDER BY created_at DESC;
