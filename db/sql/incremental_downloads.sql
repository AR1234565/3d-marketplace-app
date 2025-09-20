-- ==============================================
-- INCREMENTAL MODEL DOWNLOADS TRACKING
-- ==============================================

BEGIN;

-- ==============================================
-- MODEL DOWNLOADS TRACKING TABLE
-- ==============================================

CREATE TABLE IF NOT EXISTS public.model_downloads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- NULL for anonymous downloads
  download_type TEXT NOT NULL DEFAULT 'full' CHECK (download_type IN ('full', 'preview', 'thumbnail')),
  file_type TEXT NOT NULL DEFAULT 'original' CHECK (file_type IN ('original', 'optimized', 'thumbnail')),
  ip_address INET,
  user_agent TEXT,
  referrer TEXT,
  downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes separately (correct PostgreSQL syntax)
CREATE INDEX IF NOT EXISTS idx_model_downloads_model_id ON public.model_downloads(model_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_user_id ON public.model_downloads(user_id);
CREATE INDEX IF NOT EXISTS idx_model_downloads_downloaded_at ON public.model_downloads(downloaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_model_downloads_type ON public.model_downloads(download_type, file_type);

-- Enable RLS
ALTER TABLE public.model_downloads ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view download stats for public models"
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

CREATE POLICY "Users can view their own download history"
ON public.model_downloads
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "System can insert download records"
ON public.model_downloads
FOR INSERT
TO authenticated
WITH CHECK (true); -- Allow all authenticated users to track downloads

-- ==============================================
-- AUTOMATIC DOWNLOAD COUNTING TRIGGER
-- ==============================================

CREATE OR REPLACE FUNCTION public.update_model_download_count()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the downloads count in models table
  UPDATE public.models
  SET 
    downloads = (
      SELECT COUNT(*) 
      FROM public.model_downloads 
      WHERE model_id = NEW.model_id 
      AND download_type = 'full'
    ),
    last_updated = NOW()
  WHERE id = NEW.model_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update download counts
CREATE TRIGGER trg_update_model_download_count
  AFTER INSERT ON public.model_downloads
  FOR EACH ROW EXECUTE FUNCTION public.update_model_download_count();

-- ==============================================
-- DOWNLOAD ANALYTICS VIEWS
-- ==============================================

-- View for model download statistics
CREATE OR REPLACE VIEW public.model_download_stats AS
SELECT 
  m.id as model_id,
  m.title,
  m.owner_id,
  COUNT(d.id) as total_downloads,
  COUNT(CASE WHEN d.download_type = 'full' THEN 1 END) as full_downloads,
  COUNT(CASE WHEN d.download_type = 'preview' THEN 1 END) as preview_downloads,
  COUNT(CASE WHEN d.user_id IS NOT NULL THEN 1 END) as authenticated_downloads,
  COUNT(CASE WHEN d.user_id IS NULL THEN 1 END) as anonymous_downloads,
  MAX(d.downloaded_at) as last_download_at,
  COUNT(DISTINCT d.user_id) as unique_downloaders
FROM public.models m
LEFT JOIN public.model_downloads d ON m.id = d.model_id
GROUP BY m.id, m.title, m.owner_id;

-- View for user download history
CREATE OR REPLACE VIEW public.user_download_history AS
SELECT 
  d.user_id,
  d.model_id,
  m.title as model_title,
  d.download_type,
  d.file_type,
  d.downloaded_at,
  p.display_name as model_owner
FROM public.model_downloads d
JOIN public.models m ON d.model_id = m.id
LEFT JOIN public.profiles p ON m.owner_id = p.id
WHERE d.user_id IS NOT NULL
ORDER BY d.downloaded_at DESC;

COMMIT;
