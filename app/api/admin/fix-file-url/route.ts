import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import { createRequestLogger } from "@/lib/logger";

export async function POST(req: Request) {
  const log = createRequestLogger(req, "api.admin.fix-file-url");
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    log.info("file_url_fix_start");
    
    const { error: addColumnError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        ALTER TABLE public.model_files 
        ADD COLUMN IF NOT EXISTS file_url TEXT;
      `
    });
    
    if (addColumnError) {
      log.error("add_file_url_column_failed", { err: addColumnError.message });
    }
    
    // Update existing records to populate file_url from storage_path
    const { error: updateError } = await supabaseAdmin.rpc('exec_sql', {
      sql: `
        UPDATE public.model_files 
        SET file_url = storage_path 
        WHERE file_url IS NULL AND storage_path IS NOT NULL;
      `
    });
    
    if (updateError) {
      log.error("update_file_url_values_failed", { err: updateError.message });
    }
    
    return NextResponse.json({ 
      message: "File URL column fix completed",
      addedColumn: !addColumnError,
      updatedRecords: !updateError
    });
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "fix_failed";
    log.error("file_url_fix_failed", { err: message });
    return NextResponse.json({ 
      error: message 
    }, { status: 500 });
  }
}
