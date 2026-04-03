import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import { createRequestLogger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.admin.fix-publish-trigger");
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // SECURITY: Require SUPER or ADMIN role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER" && role !== "ADMIN") {
      return NextResponse.json({ 
        error: "Insufficient permissions. SUPER or ADMIN role required." 
      }, { status: 403 });
    }

    log.info("publish_trigger_fix_start");
    
    // Execute the SQL fix directly
    // First, drop and recreate the trigger function with proper error handling
    const fixSQL = `
      -- Drop the existing trigger function
      DROP FUNCTION IF EXISTS public.handle_model_publish_for_moderation() CASCADE;

      -- Recreate the function with proper error handling
      CREATE OR REPLACE FUNCTION public.handle_model_publish_for_moderation()
      RETURNS TRIGGER AS $$
      BEGIN
          -- Only create moderation record if status changed to LIVE
          IF NEW.status = 'LIVE' AND (OLD.status IS NULL OR OLD.status != 'LIVE') THEN
              -- Try to insert moderation record, but don't fail if constraint fails
              BEGIN
                  -- Check if moderation record already exists (handle both schemas)
                  IF EXISTS (
                      SELECT 1 FROM information_schema.columns 
                      WHERE table_schema = 'public' 
                      AND table_name = 'content_moderation' 
                      AND column_name = 'content_type'
                  ) THEN
                      -- Table uses content_type/content_id schema
                      IF NOT EXISTS (
                          SELECT 1 FROM public.content_moderation 
                          WHERE content_type = 'model' AND content_id = NEW.id
                      ) THEN
                          -- Try with 'pending_review' first
                          BEGIN
                              INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
                              VALUES ('model', NEW.id, 'pending_review', 'high', NEW.owner_id);
                          EXCEPTION WHEN OTHERS THEN
                              -- If that fails, try 'pending'
                              BEGIN
                                  INSERT INTO public.content_moderation (content_type, content_id, status, priority, created_by)
                                  VALUES ('model', NEW.id, 'pending', 'high', NEW.owner_id);
                              EXCEPTION WHEN OTHERS THEN
                                  -- If both fail, just log and continue
                                  RAISE WARNING 'Failed to create moderation record: %', SQLERRM;
                              END;
                          END;
                      END IF;
                  ELSIF EXISTS (
                      SELECT 1 FROM information_schema.columns 
                      WHERE table_schema = 'public' 
                      AND table_name = 'content_moderation' 
                      AND column_name = 'model_id'
                  ) THEN
                      -- Table uses model_id schema
                      IF NOT EXISTS (
                          SELECT 1 FROM public.content_moderation 
                          WHERE model_id = NEW.id
                      ) THEN
                          -- Try with 'pending_review' first
                          BEGIN
                              INSERT INTO public.content_moderation (model_id, status, priority, created_by)
                              VALUES (NEW.id, 'pending_review', 'high', NEW.owner_id);
                          EXCEPTION WHEN OTHERS THEN
                              -- If that fails, try 'pending'
                              BEGIN
                                  INSERT INTO public.content_moderation (model_id, status, priority, created_by)
                                  VALUES (NEW.id, 'pending', 'high', NEW.owner_id);
                              EXCEPTION WHEN OTHERS THEN
                                  -- If both fail, just log and continue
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
    `;

    // Try to execute using RPC if available
    try {
      const { data, error } = await supabaseAdmin.rpc('exec_sql', { 
        sql: fixSQL 
      });
      
      if (error) {
        log.error("exec_sql_failed", { err: error.message });
        return NextResponse.json({ 
          error: 'Failed to execute SQL fix',
          details: error.message,
          instruction: 'Please run the SQL script manually in Supabase SQL Editor. The script is located at: db/sql/fix_publish_trigger.sql'
        }, { status: 400 });
      }
      
      return NextResponse.json({ 
        success: true,
        message: 'Publish trigger fixed successfully!'
      });
      
    } catch (rpcError: unknown) {
      log.error("exec_sql_unavailable", {
        err: rpcError instanceof Error ? rpcError.message : "unknown",
      });
      return NextResponse.json({ 
        error: 'Cannot execute SQL automatically',
        details: 'The exec_sql RPC function is not available in your database.',
        instruction: 'Please run the SQL script manually in Supabase SQL Editor. The script is located at: db/sql/fix_publish_trigger.sql',
        sqlScript: fixSQL
      }, { status: 400 });
    }
    
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to fix publish trigger";
    log.error("publish_trigger_fix_failed", { err: message });
    return NextResponse.json({ 
      error: message || "Failed to fix publish trigger",
      instruction: 'Please run the SQL script manually in Supabase SQL Editor. The script is located at: db/sql/fix_publish_trigger.sql'
    }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

