import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const dynamic = "force-dynamic";

// Debug endpoint to check model status and download availability
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    const url = new URL(req.url);
    const modelId = url.searchParams.get("modelId");

    if (!modelId) {
      return NextResponse.json({ error: "Model ID required" }, { status: 400 });
    }

    // Get model details
    const { data: modelData, error: modelError } = await supabaseAdmin
      .from("models")
      .select(`
        id,
        title,
        status,
        owner_id,
        model_files(
          id,
          file_type,
          storage_path
        )
      `)
      .eq("id", modelId)
      .single();

    if (modelError || !modelData) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Check download availability logic
    const isOwner = user && user.id === modelData.owner_id;
    const isPublicModel = modelData.status === 'LIVE';
    const hasFiles = modelData.model_files && modelData.model_files.length > 0;
    const canDownload = isOwner || (isPublicModel && hasFiles);

    return NextResponse.json({
      model: {
        id: modelData.id,
        title: modelData.title,
        status: modelData.status,
        owner_id: modelData.owner_id,
        files_count: modelData.model_files?.length || 0
      },
      user: user ? {
        id: user.id,
        role: user.role
      } : null,
      download_logic: {
        isOwner,
        isPublicModel,
        hasFiles,
        canDownload
      },
      debug_info: {
        "Model Status": modelData.status,
        "Is LIVE": isPublicModel,
        "Has Files": hasFiles,
        "Is Owner": isOwner,
        "Can Download": canDownload
      }
    });

  } catch (error: any) {
    console.error("Debug error:", error);
    return NextResponse.json({ 
      error: error.message || "Debug failed" 
    }, { status: 500 });
  }
}
