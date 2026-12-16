import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { hasCompletedPurchase } from "@/lib/orderEntitlement";
import { getPublicEnv } from "@/lib/env/publicEnv";
import { createRequestLogger } from "@/lib/logger";
import { signedStorageUrlMatchesProject } from "@/lib/storageSignedUrlHost";
import { trackError } from "@/lib/monitoring";
import { sendOpsAlert } from "@/lib/email";

export const dynamic = "force-dynamic";
const ENDPOINT = "/api/models/[id]/download";

// Enterprise download tracking with comprehensive analytics
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const log = createRequestLogger(req, "api.models.download");
  try {
    const user = await getUserFromRequest(req);
    const url = new URL(req.url);
    const fileId = url.searchParams.get("fileId");
    const downloadType = url.searchParams.get("type") || "full"; // full, preview, thumbnail
    const fileType = url.searchParams.get("fileType") || "original"; // original, optimized, thumbnail
    
    // Extract client information for analytics
    const userAgent = req.headers.get("user-agent") || "";
    const referrer = req.headers.get("referer") || "";
    const ipAddress = req.headers.get("x-forwarded-for") || 
                     req.headers.get("x-real-ip") || 
                     "127.0.0.1";

    // Validate download type
    if (!["full", "preview", "thumbnail"].includes(downloadType)) {
      return NextResponse.json({ error: "Invalid download type" }, { status: 400 });
    }

    // Validate file type
    if (!["original", "optimized", "thumbnail"].includes(fileType)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 });
    }

    // Get model with files and owner information
    const { data: modelData, error: modelError } = await supabaseAdmin
      .from("models")
      .select(`
        *,
        model_files(
          id,
          file_type,
          storage_path,
          format,
          size_mb
        )
      `)
      .eq("id", params.id)
      .single();

    if (modelError) {
      log.error("model_fetch_failed", { err: modelError.message });
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    if (!modelData) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    // Enterprise access control
    const isOwner = user && user.id === modelData.owner_id;
    const isPublic = modelData.status === 'LIVE';
    const isFree = (modelData.price_cents ?? 0) === 0;
    const userRole = user ? await getUserRole(user.id) : null;
    const isSuperUser = userRole === "SUPER";
    const isPreviewOnly = downloadType === "preview" || fileType === "thumbnail";

    // Determine access permissions
    let hasAccess = false;
    let accessReason = "";

    if (isOwner) {
      hasAccess = true;
      accessReason = "owner";
    } else if (isSuperUser) {
      hasAccess = true;
      accessReason = "super_user";
    } else if (isPublic && isPreviewOnly) {
      hasAccess = true;
      accessReason = "preview_access";
    } else if (isPublic && isFree) {
      hasAccess = true;
      accessReason = "free_model";
    } else if (isPublic && user && (await hasCompletedPurchase(user.id, params.id))) {
      hasAccess = true;
      accessReason = "purchased";
    }

    if (!hasAccess) {
      return NextResponse.json({
        error: "Access denied",
        reason: "Model is not public or you don't have permission to download"
      }, { status: 403 });
    }

    // Find target file
    let targetFile;
    if (fileId) {
      targetFile = modelData.model_files?.find((f: any) => f.id === fileId);
      if (!targetFile) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
    } else {
      targetFile = modelData.model_files?.find((f: any) => f.file_type === fileType);
      if (!targetFile) {
        return NextResponse.json({ error: `No ${fileType} file found` }, { status: 404 });
      }
    }

    // Track download event with comprehensive analytics
    const downloadRecord = {
      model_id: params.id,
      user_id: user?.id || null,
      download_type: downloadType,
      file_type: targetFile.file_type,
      ip_address: ipAddress,
      user_agent: userAgent,
      referrer: referrer,
      access_reason: accessReason,
      file_size_mb: targetFile.size_mb || null,
      file_format: targetFile.format || null,
      downloaded_at: new Date().toISOString()
    };

    // Insert download record (this will trigger the automatic count update)
    const { error: downloadError } = await supabaseAdmin
      .from("model_downloads")
      .insert(downloadRecord);

    if (downloadError) {
      log.warn("download_track_insert_failed", { err: downloadError.message });
      // Continue with download even if tracking fails
    }

    // Generate signed URL with appropriate TTL based on download type
    const ttl = downloadType === "preview" ? 300 : 3600; // 5 min for preview, 1 hour for full
    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from("models")
      .createSignedUrl(targetFile.storage_path, ttl);

    if (signedUrlError || !signedUrlData) {
      log.error("signed_url_generation_failed", { err: signedUrlError?.message, modelId: params.id });
      trackError(ENDPOINT, "POST", signedUrlError?.message || "createSignedUrl returned no data", user?.id);
      await sendOpsAlert("Download signed URL generation failed", {
        modelId: params.id,
        userId: user?.id,
        error: signedUrlError?.message,
      });
      return NextResponse.json({
        error: "Failed to generate download link"
      }, { status: 500 });
    }

    // Security: Validate redirect target
    const publicUrl = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL;
    if (!signedStorageUrlMatchesProject(signedUrlData.signedUrl, publicUrl)) {
      return NextResponse.json({ 
        error: "Invalid redirect target" 
      }, { status: 400 });
    }

    // Return download information
    return NextResponse.json({
      success: true,
      download_url: signedUrlData.signedUrl,
      expires_at: new Date(Date.now() + ttl * 1000).toISOString(),
      file_info: {
        name: `${modelData.title}_${targetFile.file_type}.${targetFile.format}`,
        size_mb: targetFile.size_mb,
        format: targetFile.format,
        type: targetFile.file_type
      },
      analytics: {
        download_id: "tracked",
        access_reason: accessReason,
        tracked_at: downloadRecord.downloaded_at
      }
    });

  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to process download";
    log.error("download_post_failed", { err: message });
    trackError(ENDPOINT, "POST", message);
    await sendOpsAlert("Download route threw an unhandled exception", {
      modelId: params.id,
      error: message,
    });
    return NextResponse.json({
      error: message
    }, { status: 500 });
  }
}

// Legacy GET endpoint for backward compatibility
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const log = createRequestLogger(req, "api.models.download.legacy");
  try {
    const user = await getUserFromRequest(req);
    const url = new URL(req.url);
    const fileId = url.searchParams.get("fileId");
    
    // Get model with files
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

    // Check access permissions
    const isOwner = user && user.id === modelData.owner_id;
    const isPublic = modelData.status === 'LIVE';
    const isFree = (modelData.price_cents ?? 0) === 0;

    if (!isOwner && !isPublic) {
      return NextResponse.json({ error: "Download not available" }, { status: 403 });
    }

    if (!isOwner && isPublic && !isFree) {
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

    // Find target file
    let targetFile;
    if (fileId) {
      targetFile = modelData.model_files?.find((f: any) => f.id === fileId);
      if (!targetFile) {
        return NextResponse.json({ error: "File not found" }, { status: 404 });
      }
    } else {
      targetFile = modelData.model_files?.find((f: any) => f.file_type === 'original');
      if (!targetFile) {
        return NextResponse.json({ error: "No original file found" }, { status: 404 });
      }
    }

    // Track download (simplified for legacy endpoint)
    const downloadRecord = {
      model_id: params.id,
      user_id: user?.id || null,
      download_type: "full",
      file_type: targetFile.file_type,
      ip_address: req.headers.get("x-forwarded-for") || "127.0.0.1",
      user_agent: req.headers.get("user-agent") || "",
      referrer: req.headers.get("referer") || "",
      access_reason: isOwner ? "owner" : "public_model"
    };

    await supabaseAdmin.from("model_downloads").insert(downloadRecord);

    // Generate signed URL
    const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
      .from("models")
      .createSignedUrl(targetFile.storage_path, 3600);

    if (signedUrlError || !signedUrlData) {
      log.error("legacy_signed_url_generation_failed", { err: signedUrlError?.message, modelId: params.id });
      trackError(ENDPOINT, "GET", signedUrlError?.message || "createSignedUrl returned no data", user?.id);
      await sendOpsAlert("Download signed URL generation failed (legacy route)", {
        modelId: params.id,
        userId: user?.id,
        error: signedUrlError?.message,
      });
      return NextResponse.json({
        error: "Failed to generate download link"
      }, { status: 500 });
    }

    const publicUrl = getPublicEnv().NEXT_PUBLIC_SUPABASE_URL;
    if (!signedStorageUrlMatchesProject(signedUrlData.signedUrl, publicUrl)) {
      return NextResponse.json({ error: "Invalid redirect target" }, { status: 400 });
    }

    return NextResponse.redirect(signedUrlData.signedUrl);

  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to process download";
    log.error("legacy_download_failed", { err: message });
    trackError(ENDPOINT, "GET", message);
    await sendOpsAlert("Download route threw an unhandled exception (legacy route)", {
      modelId: params.id,
      error: message,
    });
    return NextResponse.json({
      error: message
    }, { status: 500 });
  }
}
