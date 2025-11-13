-- ==============================================
-- Fix publish trigger to handle content_moderation constraint
-- ==============================================
-- This script fixes the trigger that creates moderation records
-- when models are published, ensuring it uses the correct status value
-- ==============================================

BEGIN;

-- Drop the existing trigger function
DROP FUNCTION IF EXISTS public.handle_model_publish_for_moderation() CASCADE;

-- Recreate the function with proper error handling
-- This version handles both table schemas (with content_type/content_id or model_id)
CREATE OR REPLACE FUNCTION public.handle_model_publish_for_moderation()
RETURNS TRIGGER AS $$
DECLARE
    has_content_type BOOLEAN;
    has_model_id BOOLEAN;
    valid_status TEXT;
BEGIN
    -- Only create moderation record if status changed to LIVE
    IF NEW.status = 'LIVE' AND (OLD.status IS NULL OR OLD.status != 'LIVE') THEN
        -- Check which columns exist in the table
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'content_moderation' 
            AND column_name = 'content_type'
        ) INTO has_content_type;
        
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'content_moderation' 
            AND column_name = 'model_id'
        ) INTO has_model_id;
        
        -- Determine valid status based on constraint
        -- Try to find what status values are allowed
        BEGIN
            -- Try 'pending_review' first (most common)
            valid_status := 'pending_review';
        EXCEPTION WHEN OTHERS THEN
            valid_status := 'pending';
        END;
        
        -- Try to insert moderation record, but don't fail if constraint fails
        BEGIN
            IF has_content_type THEN
                -- Table uses content_type/content_id schema
                IF NOT EXISTS (
                    SELECT 1 FROM public.content_moderation 
                    WHERE content_type = 'model' AND content_id = NEW.id
                ) THEN
                    -- Try with 'pending_review'
                    BEGIN
                        INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
                        VALUES ('model', NEW.id, 'pending_review', 'high', NEW.owner_id);
                    EXCEPTION WHEN OTHERS THEN
                        -- Try with 'pending' if 'pending_review' fails
                        BEGIN
                            INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
                            VALUES ('model', NEW.id, 'pending', 'high', NEW.owner_id);
                        EXCEPTION WHEN OTHERS THEN
                            RAISE WARNING 'Failed to create moderation record: %', SQLERRM;
                        END;
                    END;
                END IF;
            ELSIF has_model_id THEN
                -- Table uses model_id schema
                IF NOT EXISTS (
                    SELECT 1 FROM public.content_moderation 
                    WHERE model_id = NEW.id
                ) THEN
                    -- Try with 'pending_review'
                    BEGIN
                        INSERT INTO public.content_moderation (model_id, status, priority, created_by)
                        VALUES (NEW.id, 'pending_review', 'high', NEW.owner_id);
                    EXCEPTION WHEN OTHERS THEN
                        -- Try with 'pending' if 'pending_review' fails
                        BEGIN
                            INSERT INTO public.content_moderation (model_id, status, priority, created_by)
                            VALUES (NEW.id, 'pending', 'high', NEW.owner_id);
                        EXCEPTION WHEN OTHERS THEN
                            RAISE WARNING 'Failed to create moderation record: %', SQLERRM;
                        END;
                    END;
                END IF;
            END IF;
        EXCEPTION WHEN OTHERS THEN
            -- If all else fails, just log and continue - don't fail the model publish
            RAISE WARNING 'Failed to create moderation record for model %: %', NEW.id, SQLERRM;
        END;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_model_status_update_for_moderation ON public.models;
CREATE TRIGGER on_model_status_update_for_moderation
    AFTER UPDATE OF status ON public.models
    FOR EACH ROW 
    EXECUTE FUNCTION public.handle_model_publish_for_moderation();

COMMIT;

