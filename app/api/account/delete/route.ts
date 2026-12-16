import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.account.delete");

export const runtime = "nodejs";

const DeleteAccountSchema = z.object({
  reason: z.string().max(1000).optional().nullable(),
  confirmed: z.literal(true),
});

export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const parsed = DeleteAccountSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Account deletion must be confirmed" }, { status: 400 });
    }
    const { reason } = parsed.data;

    // Find all models owned by this user
    const { data: models, error: modelsError } = await supabaseAdmin
      .from("models")
      .select("id, storage_path, preview_path")
      .eq("owner_id", user.id);

    if (modelsError) {
      return NextResponse.json({ error: "Failed to fetch user models" }, { status: 500 });
    }

    // Collect all file paths to delete
    const storagePaths = models
      .map(m => m.storage_path)
      .filter(Boolean);
    
    const previewPaths = models
      .map(m => m.preview_path)
      .filter(Boolean);

    // Delete files from storage (ignore missing files)
    const deletePromises = [];

    // Delete model files from models bucket
    if (storagePaths.length > 0) {
      deletePromises.push(
        supabaseAdmin.storage
          .from(process.env.SUPABASE_STORAGE_BUCKET || "models")
          .remove(storagePaths)
          .catch(err => log.debug("Some model files could not be deleted:", { detail: err }))
      );
    }

    // Delete preview files from previews bucket
    if (previewPaths.length > 0) {
      deletePromises.push(
        supabaseAdmin.storage
          .from("previews")
          .remove(previewPaths)
          .catch(err => log.debug("Some preview files could not be deleted:", { detail: err }))
      );
    }

    // Wait for all file deletions to complete
    await Promise.all(deletePromises);

    // Delete model rows
    if (models.length > 0) {
      const { error: deleteModelsError } = await supabaseAdmin
        .from("models")
        .delete()
        .eq("owner_id", user.id);

      if (deleteModelsError) {
        return NextResponse.json({ error: "Failed to delete model records" }, { status: 500 });
      }
    }

    // Delete profile row
    const { error: deleteProfileError } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", user.id);

    if (deleteProfileError) {
      return NextResponse.json({ error: "Failed to delete profile" }, { status: 500 });
    }

    // Delete auth user
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(user.id);

    if (deleteUserError) {
      return NextResponse.json({ error: "Failed to delete user account" }, { status: 500 });
    }

    return NextResponse.json({ 
      ok: true, 
      message: "Account and all associated data have been permanently deleted",
      deletedModels: models.length,
      deletedFiles: storagePaths.length + previewPaths.length
    });

  } catch (error: any) {
    log.error("Account deletion error:", { detail: error });
    return NextResponse.json({ 
      error: error.message || "Failed to delete account" 
    }, { status: 500 });
  }
}
