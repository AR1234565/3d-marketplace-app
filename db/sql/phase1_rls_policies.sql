-- RLS Policies for comment_likes table (Phase 1)
-- This ensures users can only manage their own reactions

-- Enable RLS on comment_likes table
ALTER TABLE public.comment_likes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "likes owner manage" ON public.comment_likes;
DROP POLICY IF EXISTS "Owner can read model_files" ON public.comment_likes;
DROP POLICY IF EXISTS "Owner can write model_files" ON public.comment_likes;
DROP POLICY IF EXISTS "Public can read LIVE model_files" ON public.comment_likes;

-- Create comprehensive RLS policy for comment_likes
-- Users can only insert, select, update, and delete their own reaction rows
CREATE POLICY "likes owner manage"
ON public.comment_likes
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow anonymous users to read reactions for public models (for displaying counts)
CREATE POLICY "Public can read reactions for live models"
ON public.comment_likes
FOR SELECT
TO anon, authenticated
USING (
  -- For comment reactions, check if the model is live
  (comment_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.model_comments mc
    JOIN public.models m ON m.id = mc.model_id
    WHERE mc.id = comment_likes.comment_id AND m.status = 'LIVE'
  ))
  OR
  -- For model favorites, check if the model is live
  (model_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.models m
    WHERE m.id = comment_likes.model_id AND m.status = 'LIVE'
  ))
);

-- Verify the policies are created
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies 
WHERE tablename = 'comment_likes'
ORDER BY policyname;

