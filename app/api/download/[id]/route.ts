import { NextRequest, NextResponse } from "next/server";
import { supabaseClient } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { SIGNED_URL_TTL, STORAGE_PATHS } from "@/lib/file-types";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    const url = new URL(req.url);
    const fileId = url.searchParams.get("fileId");
    
    // Get the model with files
    const { data: modelData, error: modelError } = await supabaseAdmin
      .from("models")
      .select(`
        *,
        model_files(
          id,
          file_type,
          storage_path,
          format
        )
      `)
      .eq("id", params.id)
      .single();

    if (modelError || !modelData) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Check if user can download this model
    const isOwner = user && user.id === modelData.owner_id;
    const isPublic = modelData.status === 'LIVE';

    if (!isPublic && !isOwner) {
      return NextResponse.json({ error: "Download not available" }, { status: 403 });
    }

    // Determine which file to download
    let targetFile;
    if (fileId) {
      // Specific file requested
      targetFile = modelData.model_files?.find((f: any) => f.id === fileId);
      if (!targetFile) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
    } else {
      // Default to original file
      targetFile = modelData.model_files?.find((f: any) => f.file_type === 'original');
      if (!targetFile) {
        return NextResponse.json({ error: "No original file found" }, { status: 404 });
      }
    }

    // Call RPC to increment download count
    const { error: rpcError } = await supabaseAdmin.rpc('increment_model_downloads', {
      model_id: params.id
    });

    if (rpcError) {
      console.error("Failed to increment download count:", rpcError);
      // Continue with download even if count update fails
    }

    // Generate signed URL for the file
    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from(STORAGE_PATHS.BUCKET)
      .createSignedUrl(targetFile.storage_path, SIGNED_URL_TTL.DOWNLOAD_TTL);

    if (signedUrlError || !signedUrlData) {
      return NextResponse.json({ 
        error: "Failed to generate download link" 
      }, { status: 500 });
    }

    // Validate redirect target is our Supabase storage domain (no open redirect)
    const redirectUrl = new URL(signedUrlData.signedUrl);
    const expectedDomain = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname;
    
    if (redirectUrl.hostname !== expectedDomain) {
      return NextResponse.json({ 
        error: "Invalid redirect target" 
      }, { status: 400 });
    }

    // Redirect to the signed URL
    return NextResponse.redirect(signedUrlData.signedUrl);

  } catch (error: any) {
    console.error("Download error:", error);
    return NextResponse.json({ 
      error: error.message || "Failed to process download" 
    }, { status: 500 });
  }
}
