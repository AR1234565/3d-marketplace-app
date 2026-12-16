import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { hasCompletedPurchase } from "@/lib/orderEntitlement";
import { SIGNED_URL_TTL, STORAGE_PATHS } from "@/lib/file-types";
import { getPublicEnv } from "@/lib/env/publicEnv";
import { createRequestLogger } from "@/lib/logger";
import { signedStorageUrlMatchesProject } from "@/lib/storageSignedUrlHost";
import { trackError } from "@/lib/monitoring";
import { sendOpsAlert } from "@/lib/email";

export const dynamic = "force-dynamic";
const ENDPOINT = "/api/download/[id]";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const log = createRequestLogger(req, "api.download");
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
    const isLive = modelData.status === 'LIVE';
    const isFree = (modelData.price_cents ?? 0) === 0;

    if (!isOwner && !isLive) {
      return NextResponse.json({ error: "Download not available" }, { status: 403 });
    }

    if (!isOwner && isLive && !isFree) {
      const userRole = user ? await getUserRole(user.id) : null;
      const isSuperUser = userRole === "SUPER";
      const purchased = user ? await hasCompletedPurchase(user.id, params.id) : false;

      if (!isSuperUser && !purchased) {
        return NextResponse.json(
          { error: "Purchase required", code: "PURCHASE_REQUIRED" },
          { status: 403 }
        );
      }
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
      log.warn("increment_download_count_failed", { err: rpcError.message });
      // Continue with download even if count update fails
    }

    // Generate signed URL for the file
    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from(STORAGE_PATHS.BUCKET)
      .createSignedUrl(targetFile.storage_path, SIGNED_URL_TTL.DOWNLOAD_TTL);

    if (signedUrlError || !signedUrlData) {
      log.error("signed_url_generation_failed", { err: signedUrlError?.message, modelId: params.id });
      trackError(ENDPOINT, "GET", signedUrlError?.message || "createSignedUrl returned no data", user?.id);
      await sendOpsAlert("Download signed URL generation failed", {
        modelId: params.id,
        userId: user?.id,
        error: signedUrlError?.message,
      });
      return NextResponse.json({
        error: "Failed to generate download link"
      }, { status: 500 });
    }

    // Validate redirect target is our Supabase storage domain (no open redirect)
    const publicUrl = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL;
    if (!signedStorageUrlMatchesProject(signedUrlData.signedUrl, publicUrl)) {
      return NextResponse.json({ 
        error: "Invalid redirect target" 
      }, { status: 400 });
    }

    // Redirect to the signed URL
    return NextResponse.redirect(signedUrlData.signedUrl);

  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to process download";
    log.error("download_failed", { err: message });
    trackError(ENDPOINT, "GET", message);
    await sendOpsAlert("Download route threw an unhandled exception", {
      modelId: params.id,
      error: message,
    });
    return NextResponse.json({
      error: message
    }, { status: 500 });
  }
}
