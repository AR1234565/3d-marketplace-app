import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // Check authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check role (SUPER only)
    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Super admin access required" }, { status: 403 });
    }

    // Find models without model_files (only check for models that exist)
    const { data: modelsWithoutFiles, error: modelsError } = await supabaseAdmin
      .from("models")
      .select(`
        id,
        title,
        model_files(id)
      `)
      .is("model_files.id", null);

    if (modelsError) {
      return NextResponse.json({ error: modelsError.message }, { status: 400 });
    }

    let filesInserted = 0;
    let tagsInserted = 0;
    let errors: string[] = [];

    // Only process models that actually exist and have no model_files
    const modelsToProcess = (modelsWithoutFiles || []).filter(model => !model.model_files || model.model_files.length === 0);

    for (const model of modelsToProcess) {
      try {
        // Since we can't read legacy columns, create minimal placeholder entries
        // This is a safety net for models that somehow got created without proper file tracking
        
        // Create a placeholder original file entry (best effort)
        const { error: fileError } = await supabaseAdmin
          .from("model_files")
          .insert({
            model_id: model.id,
            file_type: "original",
            file_url: `placeholder/${model.id}/original/unknown.bin`, // Placeholder path
            format: "UNKNOWN",
            size_mb: 0
          });

        if (fileError) {
          errors.push(`Failed to insert placeholder file for model ${model.id}: ${fileError.message}`);
        } else {
          filesInserted++;
        }

      } catch (err: any) {
        errors.push(`Error processing model ${model.id}: ${err.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        models_processed: modelsToProcess.length,
        files_inserted: filesInserted,
        tags_inserted: tagsInserted,
        errors: errors.length,
        error_details: errors
      }
    });

  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Backfill failed" }, { status: 500 });
  }
}
