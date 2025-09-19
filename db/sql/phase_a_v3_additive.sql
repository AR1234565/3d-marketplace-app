BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'model_file_type') THEN
    CREATE TYPE public.model_file_type AS ENUM ('original','optimized','thumbnail','texture');
  END IF;
END $$;

ALTER TABLE public.model_files
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS sha256 text,
  ADD COLUMN IF NOT EXISTS mime text,
  ADD COLUMN IF NOT EXISTS size_bytes bigint,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

UPDATE public.model_files
SET storage_path = CASE
  WHEN file_url ~ '^https?://' THEN
    regexp_replace(file_url,
      '^https?://[^/]*/storage/v1/object/(?:public|sign)/models/', '')
  ELSE
    regexp_replace(file_url, '^models/', '')
END
WHERE storage_path IS NULL
  AND file_url IS NOT NULL
  AND file_url <> '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='model_files' AND column_name='file_type'
      AND udt_name <> 'model_file_type'
  ) THEN
    ALTER TABLE public.model_files ADD COLUMN file_type_tmp public.model_file_type;
    UPDATE public.model_files
    SET file_type_tmp = CASE lower(coalesce(file_type, 'original'))
      WHEN 'original'  THEN 'original'::public.model_file_type
      WHEN 'optimized' THEN 'optimized'::public.model_file_type
      WHEN 'thumbnail' THEN 'thumbnail'::public.model_file_type
      WHEN 'texture'   THEN 'texture'::public.model_file_type
      ELSE 'original'::public.model_file_type
    END
    WHERE file_type_tmp IS NULL;
    ALTER TABLE public.model_files DROP COLUMN file_type;
    ALTER TABLE public.model_files RENAME COLUMN file_type_tmp TO file_type;
  ELSIF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='model_files' AND column_name='file_type'
  ) THEN
    ALTER TABLE public.model_files ADD COLUMN file_type public.model_file_type DEFAULT 'original';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_model_files_model_id_type ON public.model_files (model_id, file_type);
CREATE INDEX IF NOT EXISTS idx_model_files_storage_path  ON public.model_files (storage_path);

ALTER TABLE public.models
  ADD COLUMN IF NOT EXISTS price_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS polygon_count integer NOT NULL DEFAULT 0;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname='chk_models_polygon_nonneg' AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models
      ADD CONSTRAINT chk_models_polygon_nonneg CHECK (polygon_count >= 0) NOT VALID;
    ALTER TABLE public.models VALIDATE CONSTRAINT chk_models_polygon_nonneg;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname='chk_models_downloads_nonneg' AND conrelid='public.models'::regclass
  ) THEN
    ALTER TABLE public.models
      ADD CONSTRAINT chk_models_downloads_nonneg CHECK (downloads >= 0) NOT VALID;
    ALTER TABLE public.models VALIDATE CONSTRAINT chk_models_downloads_nonneg;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.normalize_tag() RETURNS trigger AS $$
BEGIN NEW.tag := lower(trim(NEW.tag)); RETURN NEW; END; $$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='model_tags') THEN
    DROP TRIGGER IF EXISTS model_tags_normalize ON public.model_tags;
    CREATE TRIGGER model_tags_normalize BEFORE INSERT OR UPDATE ON public.model_tags
    FOR EACH ROW EXECUTE FUNCTION public.normalize_tag();

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname='model_tags_unique' AND conrelid='public.model_tags'::regclass
    ) THEN
      ALTER TABLE public.model_tags ADD CONSTRAINT model_tags_unique UNIQUE (model_id, tag);
    END IF;

    CREATE INDEX IF NOT EXISTS idx_model_tags_tag      ON public.model_tags(tag);
    CREATE INDEX IF NOT EXISTS idx_model_tags_model_id ON public.model_tags(model_id);
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='model_reviews') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname='model_reviews_rating_bounds' AND conrelid='public.model_reviews'::regclass
    ) THEN
      ALTER TABLE public.model_reviews ADD CONSTRAINT model_reviews_rating_bounds CHECK (rating BETWEEN 1 AND 5);
    END IF;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='model_files') THEN
    EXECUTE 'ALTER TABLE public.model_files ENABLE ROW LEVEL SECURITY';
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='model_files' AND policyname='Owner can read model_files') THEN
    EXECUTE 'DROP POLICY "Owner can read model_files" ON public.model_files';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='model_files' AND policyname='Owner can write model_files') THEN
    EXECUTE 'DROP POLICY "Owner can write model_files" ON public.model_files';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='model_files' AND policyname='Public can read LIVE model_files') THEN
    EXECUTE 'DROP POLICY "Public can read LIVE model_files" ON public.model_files';
  END IF;
END $$;

CREATE POLICY "Owner can read model_files"
ON public.model_files
FOR SELECT
TO authenticated
USING (EXISTS (SELECT 1 FROM public.models m WHERE m.id = model_files.model_id AND m.owner_id = auth.uid()));

CREATE POLICY "Owner can write model_files"
ON public.model_files
FOR ALL
TO authenticated
USING (EXISTS (SELECT 1 FROM public.models m WHERE m.id = model_files.model_id AND m.owner_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.models m WHERE m.id = model_files.model_id AND m.owner_id = auth.uid()));

CREATE POLICY "Public can read LIVE model_files"
ON public.model_files
FOR SELECT
TO anon, authenticated
USING (EXISTS (SELECT 1 FROM public.models m WHERE m.id = model_files.model_id AND m.status = 'LIVE'));

COMMIT;
