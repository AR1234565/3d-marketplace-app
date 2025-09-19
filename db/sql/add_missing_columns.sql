-- Add missing columns to existing tables
-- This is a simplified version that just adds the essential columns

-- Add missing columns to models table
ALTER TABLE public.models 
ADD COLUMN IF NOT EXISTS average_rating NUMERIC(2, 1) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS total_ratings INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_comments INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Add missing columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS display_name TEXT,
ADD COLUMN IF NOT EXISTS company TEXT,
ADD COLUMN IF NOT EXISTS social_links JSONB,
ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified')),
ADD COLUMN IF NOT EXISTS total_models INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_sales INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_earnings NUMERIC(10, 2) DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Create model_reviews table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.model_reviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT,
  comment TEXT,
  is_verified_purchase BOOLEAN DEFAULT FALSE,
  helpful_votes INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (model_id, user_id)
);

-- Enable RLS for model_reviews
ALTER TABLE public.model_reviews ENABLE ROW LEVEL SECURITY;

-- Create policies for model_reviews
CREATE POLICY IF NOT EXISTS "Authenticated users can read model reviews" ON public.model_reviews FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Authenticated users can create their own model reviews" ON public.model_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can update their own model reviews" ON public.model_reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can delete their own model reviews" ON public.model_reviews FOR DELETE USING (auth.uid() = user_id);

-- Create model_comments table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.model_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  parent_comment_id UUID REFERENCES public.model_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_pinned BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for model_comments
ALTER TABLE public.model_comments ENABLE ROW LEVEL SECURITY;

-- Create policies for model_comments
CREATE POLICY IF NOT EXISTS "Authenticated users can read model comments" ON public.model_comments FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Authenticated users can create their own model comments" ON public.model_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can update their own model comments" ON public.model_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can delete their own model comments" ON public.model_comments FOR DELETE USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.models m WHERE m.id = model_comments.model_id AND m.owner_id = auth.uid()));

-- Create comment_likes table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.comment_likes (
  comment_id UUID REFERENCES public.model_comments(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (comment_id, user_id)
);

-- Enable RLS for comment_likes
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

-- Create policies for comment_likes
CREATE POLICY IF NOT EXISTS "Authenticated users can read comment likes" ON public.comment_likes FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Authenticated users can like comments" ON public.comment_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "Users can unlike comments" ON public.comment_likes FOR DELETE USING (auth.uid() = user_id);

-- Create model_views table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.model_views (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  model_id UUID REFERENCES public.models(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_address INET,
  user_agent TEXT,
  viewed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS for model_views
ALTER TABLE public.model_views ENABLE ROW LEVEL SECURITY;

-- Create policies for model_views
CREATE POLICY IF NOT EXISTS "Authenticated users can read model views" ON public.model_views FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "Authenticated users can insert model views" ON public.model_views FOR INSERT WITH CHECK (true);
CREATE POLICY IF NOT EXISTS "Anonymous users can insert model views" ON public.model_views FOR INSERT WITH CHECK (auth.uid() IS NULL);
