-- Enterprise-Level Features Database Schema
-- This script adds ratings, comments, and enhanced user features

BEGIN;

-- ==============================================
-- 1. ENHANCE MODELS TABLE FOR RATINGS
-- ==============================================

-- Add rating aggregation fields to models table
ALTER TABLE public.models
  ADD COLUMN IF NOT EXISTS average_rating DECIMAL(3,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS total_ratings INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_comments INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add constraints for rating fields
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_models_rating_bounds' 
    AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models 
    ADD CONSTRAINT chk_models_rating_bounds 
    CHECK (average_rating >= 0.00 AND average_rating <= 5.00);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_models_total_ratings_nonneg' 
    AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models 
    ADD CONSTRAINT chk_models_total_ratings_nonneg 
    CHECK (total_ratings >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_models_total_comments_nonneg' 
    AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models 
    ADD CONSTRAINT chk_models_total_comments_nonneg 
    CHECK (total_comments >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_models_view_count_nonneg' 
    AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models 
    ADD CONSTRAINT chk_models_view_count_nonneg 
    CHECK (view_count >= 0);
  END IF;
END $$;

-- ==============================================
-- 2. CREATE MODEL REVIEWS TABLE (Complete)
-- ==============================================

CREATE TABLE IF NOT EXISTS public.model_reviews (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  comment TEXT,
  is_verified_purchase BOOLEAN DEFAULT FALSE,
  helpful_votes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one review per user per model
  UNIQUE(model_id, user_id)
);

-- Enable RLS
ALTER TABLE public.model_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for model_reviews
CREATE POLICY "Users can view all reviews"
ON public.model_reviews
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Users can create their own reviews"
ON public.model_reviews
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reviews"
ON public.model_reviews
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own reviews"
ON public.model_reviews
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_model_reviews_model_id ON public.model_reviews(model_id);
CREATE INDEX IF NOT EXISTS idx_model_reviews_user_id ON public.model_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_model_reviews_rating ON public.model_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_model_reviews_created_at ON public.model_reviews(created_at DESC);

-- ==============================================
-- 3. CREATE MODEL COMMENTS TABLE
-- ==============================================

CREATE TABLE IF NOT EXISTS public.model_comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES public.model_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (length(content) >= 1 AND length(content) <= 2000),
  is_pinned BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.model_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for model_comments
CREATE POLICY "Users can view all comments"
ON public.model_comments
FOR SELECT
TO anon, authenticated
USING (NOT is_deleted);

CREATE POLICY "Users can create comments"
ON public.model_comments
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own comments"
ON public.model_comments
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
ON public.model_comments
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_model_comments_model_id ON public.model_comments(model_id);
CREATE INDEX IF NOT EXISTS idx_model_comments_user_id ON public.model_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_model_comments_parent_id ON public.model_comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_model_comments_created_at ON public.model_comments(created_at DESC);

-- ==============================================
-- 4. CREATE COMMENT LIKES TABLE
-- ==============================================

CREATE TABLE IF NOT EXISTS public.comment_likes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  comment_id UUID NOT NULL REFERENCES public.model_comments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Ensure one like per user per comment
  UNIQUE(comment_id, user_id)
);

-- Enable RLS
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

-- RLS Policies for comment_likes
CREATE POLICY "Users can view all likes"
ON public.comment_likes
FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Users can create their own likes"
ON public.comment_likes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own likes"
ON public.comment_likes
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_comment_likes_comment_id ON public.comment_likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_user_id ON public.comment_likes(user_id);

-- ==============================================
-- 5. CREATE MODEL VIEWS TRACKING TABLE
-- ==============================================

CREATE TABLE IF NOT EXISTS public.model_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous views
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.model_views ENABLE ROW LEVEL SECURITY;

-- RLS Policies for model_views
CREATE POLICY "Anyone can create view records"
ON public.model_views
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

CREATE POLICY "Users can view their own view records"
ON public.model_views
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_model_views_model_id ON public.model_views(model_id);
CREATE INDEX IF NOT EXISTS idx_model_views_user_id ON public.model_views(user_id);
CREATE INDEX IF NOT EXISTS idx_model_views_created_at ON public.model_views(created_at DESC);

-- ==============================================
-- 6. FUNCTIONS FOR AUTOMATIC AGGREGATION
-- ==============================================

-- Function to update model rating aggregation
CREATE OR REPLACE FUNCTION public.update_model_rating_aggregation()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the model's rating statistics
  UPDATE public.models 
  SET 
    average_rating = (
      SELECT COALESCE(AVG(rating), 0.00) 
      FROM public.model_reviews 
      WHERE model_id = COALESCE(NEW.model_id, OLD.model_id)
    ),
    total_ratings = (
      SELECT COUNT(*) 
      FROM public.model_reviews 
      WHERE model_id = COALESCE(NEW.model_id, OLD.model_id)
    ),
    last_updated = NOW()
  WHERE id = COALESCE(NEW.model_id, OLD.model_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update model comment count
CREATE OR REPLACE FUNCTION public.update_model_comment_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the model's comment count
  UPDATE public.models 
  SET 
    total_comments = (
      SELECT COUNT(*) 
      FROM public.model_comments 
      WHERE model_id = COALESCE(NEW.model_id, OLD.model_id)
      AND NOT is_deleted
    ),
    last_updated = NOW()
  WHERE id = COALESCE(NEW.model_id, OLD.model_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update comment likes count
CREATE OR REPLACE FUNCTION public.update_comment_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the comment's likes count
  UPDATE public.model_comments 
  SET 
    likes_count = (
      SELECT COUNT(*) 
      FROM public.comment_likes 
      WHERE comment_id = COALESCE(NEW.comment_id, OLD.comment_id)
    ),
    updated_at = NOW()
  WHERE id = COALESCE(NEW.comment_id, OLD.comment_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to track model views
CREATE OR REPLACE FUNCTION public.track_model_view()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the model's view count
  UPDATE public.models 
  SET 
    view_count = view_count + 1,
    last_updated = NOW()
  WHERE id = NEW.model_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================
-- 7. CREATE TRIGGERS
-- ==============================================

-- Triggers for rating aggregation
DROP TRIGGER IF EXISTS trigger_update_model_rating_aggregation ON public.model_reviews;
CREATE TRIGGER trigger_update_model_rating_aggregation
  AFTER INSERT OR UPDATE OR DELETE ON public.model_reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_model_rating_aggregation();

-- Triggers for comment count
DROP TRIGGER IF EXISTS trigger_update_model_comment_count ON public.model_comments;
CREATE TRIGGER trigger_update_model_comment_count
  AFTER INSERT OR UPDATE OR DELETE ON public.model_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_model_comment_count();

-- Triggers for comment likes count
DROP TRIGGER IF EXISTS trigger_update_comment_likes_count ON public.comment_likes;
CREATE TRIGGER trigger_update_comment_likes_count
  AFTER INSERT OR DELETE ON public.comment_likes
  FOR EACH ROW EXECUTE FUNCTION public.update_comment_likes_count();

-- Triggers for view tracking
DROP TRIGGER IF EXISTS trigger_track_model_view ON public.model_views;
CREATE TRIGGER trigger_track_model_view
  AFTER INSERT ON public.model_views
  FOR EACH ROW EXECUTE FUNCTION public.track_model_view();

-- ==============================================
-- 8. ENHANCE PROFILES TABLE FOR AVATAR UPLOADS
-- ==============================================

-- Add additional profile fields for enterprise features
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS company TEXT,
  ADD COLUMN IF NOT EXISTS social_links JSONB DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  ADD COLUMN IF NOT EXISTS total_models INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_sales INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_earnings DECIMAL(10,2) DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_profiles_total_models_nonneg' 
    AND conrelid='public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles 
    ADD CONSTRAINT chk_profiles_total_models_nonneg 
    CHECK (total_models >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_profiles_total_sales_nonneg' 
    AND conrelid='public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles 
    ADD CONSTRAINT chk_profiles_total_sales_nonneg 
    CHECK (total_sales >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname='chk_profiles_total_earnings_nonneg' 
    AND conrelid='public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles 
    ADD CONSTRAINT chk_profiles_total_earnings_nonneg 
    CHECK (total_earnings >= 0.00);
  END IF;
END $$;

-- ==============================================
-- 9. CREATE INDEXES FOR PERFORMANCE
-- ==============================================

-- Additional indexes for models table
CREATE INDEX IF NOT EXISTS idx_models_average_rating ON public.models(average_rating DESC);
CREATE INDEX IF NOT EXISTS idx_models_total_ratings ON public.models(total_ratings DESC);
CREATE INDEX IF NOT EXISTS idx_models_view_count ON public.models(view_count DESC);
CREATE INDEX IF NOT EXISTS idx_models_last_updated ON public.models(last_updated DESC);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_models_status_rating ON public.models(status, average_rating DESC);
CREATE INDEX IF NOT EXISTS idx_models_status_downloads ON public.models(status, downloads DESC);
CREATE INDEX IF NOT EXISTS idx_models_status_views ON public.models(status, view_count DESC);

COMMIT;
