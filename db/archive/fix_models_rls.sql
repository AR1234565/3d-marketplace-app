-- Fix RLS policies for models table
BEGIN;

-- Enable RLS on models table if not already enabled
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Owner can read models" ON public.models;
DROP POLICY IF EXISTS "Owner can write models" ON public.models;
DROP POLICY IF EXISTS "Public can read LIVE models" ON public.models;

-- Create RLS policies for models table
CREATE POLICY "Owner can read models"
ON public.models
FOR SELECT
TO authenticated
USING (owner_id = auth.uid());

CREATE POLICY "Owner can write models"
ON public.models
FOR ALL
TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Public can read LIVE models"
ON public.models
FOR SELECT
TO anon, authenticated
USING (status = 'LIVE');

COMMIT;
