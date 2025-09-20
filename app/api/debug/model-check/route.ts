import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

// Debug endpoint to check model and file status
export async function GET(req: NextRequest) {
  try {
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
        created_at,
        model_files(
          id,
          file_type,
          storage_path,
          format,
          size_mb
        )
      `)
      .eq("id", modelId)
      .single();

    if (modelError) {
      return NextResponse.json({ 
        error: "Model query failed",
        details: modelError
      }, { status: 500 });
    }

    if (!modelData) {
      return NextResponse.json({ 
        error: "Model not found",
        modelId: modelId
      }, { status: 404 });
    }

    // Check if model has files
    const hasFiles = modelData.model_files && modelData.model_files.length > 0;
    const hasOriginalFile = modelData.model_files?.some(f => f.file_type === 'original');

    return NextResponse.json({
      model: {
        id: modelData.id,
        title: modelData.title,
        status: modelData.status,
        owner_id: modelData.owner_id,
        created_at: modelData.created_at
      },
      files: {
        total: modelData.model_files?.length || 0,
        hasFiles,
        hasOriginalFile,
        files: modelData.model_files || []
      },
      download_eligibility: {
        isLive: modelData.status === 'LIVE',
        hasFiles,
        canDownload: modelData.status === 'LIVE' && hasFiles
      }
    });

  } catch (error: any) {
    console.error("Model check error:", error);
    return NextResponse.json({ 
      error: error.message || "Model check failed" 
    }, { status: 500 });
  }
}
