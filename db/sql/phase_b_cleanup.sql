BEGIN;

-- remove drift from models
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='poly_count') THEN
    ALTER TABLE public.models DROP COLUMN poly_count;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='storage_path') THEN
    ALTER TABLE public.models DROP COLUMN storage_path;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='preview_url') THEN
    ALTER TABLE public.models DROP COLUMN preview_url;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='preview_path') THEN
    ALTER TABLE public.models DROP COLUMN preview_path;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='file_ext') THEN
    ALTER TABLE public.models DROP COLUMN file_ext;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='models' AND column_name='price') THEN
    ALTER TABLE public.models DROP COLUMN price;
  END IF;
END $$;

-- re-add read-only computed price
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='models' AND column_name='price'
  ) THEN
    ALTER TABLE public.models ADD COLUMN price numeric GENERATED ALWAYS AS (price_cents / 100.0) STORED;
  END IF;
END $$;

-- drop legacy file_url now that storage_path is canonical
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='model_files' AND column_name='file_url') THEN
    ALTER TABLE public.model_files DROP COLUMN file_url;
  END IF;
END $$;

-- make new cols NOT NULL (only when ready)
DO $$
BEGIN
  PERFORM 1 FROM information_schema.columns
   WHERE table_schema='public' AND table_name='model_files' AND column_name='storage_path' AND is_nullable='YES';
  IF FOUND THEN
    ALTER TABLE public.model_files ALTER COLUMN storage_path SET NOT NULL;
  END IF;

  PERFORM 1 FROM information_schema.columns
   WHERE table_schema='public' AND table_name='model_files' AND column_name='file_type' AND is_nullable='YES';
  IF FOUND THEN
    ALTER TABLE public.model_files ALTER COLUMN file_type SET NOT NULL;
  END IF;
END $$;

-- uniqueness to prevent duplicates
CREATE UNIQUE INDEX IF NOT EXISTS uq_model_files_primary
  ON public.model_files (model_id, file_type)
  WHERE file_type IN ('original','optimized','thumbnail');

CREATE UNIQUE INDEX IF NOT EXISTS uq_model_files_texture
  ON public.model_files (model_id, file_type, storage_path)
  WHERE file_type = 'texture';

-- useful listing indexes
CREATE INDEX IF NOT EXISTS idx_models_created_at     ON public.models (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_models_owner_created  ON public.models (owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_models_price          ON public.models (price_cents, id);
CREATE INDEX IF NOT EXISTS idx_models_polygon        ON public.models (polygon_count, id);
CREATE INDEX IF NOT EXISTS idx_models_downloads      ON public.models (downloads DESC, id);

COMMIT;
