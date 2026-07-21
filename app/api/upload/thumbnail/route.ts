import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { isValidThumbnailFile, buildStoragePath, getFileSizeMB, STORAGE_PATHS } from "@/lib/file-types";
import { checkRateLimit } from "@/lib/rateLimit";
import { createRequestLogger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = STORAGE_PATHS.BUCKET;
const THUMBNAIL_UPLOAD_WINDOW_MS = 60 * 60 * 1000;
const THUMBNAIL_UPLOAD_MAX_PER_HOUR = 20;

export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.upload.thumbnail");
  try {
    // Check authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check role (CREATOR or SUPER only)
    const role = await getUserRole(user.id);
    if (!["CREATOR", "SUPER"].includes(role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const rateLimit = checkRateLimit(`upload-thumbnail:${user.id}`, {
      windowMs: THUMBNAIL_UPLOAD_WINDOW_MS,
      max: THUMBNAIL_UPLOAD_MAX_PER_HOUR,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many uploads. Please try again later." },
        { status: 429 }
      );
    }

    const filename = req.headers.get("x-filename") || "thumbnail.jpg";
    const contentType = req.headers.get("content-type") || "image/jpeg";
    const modelId = req.headers.get("x-model-id");
    
    if (!modelId) {
      return NextResponse.json({ error: "Model ID required" }, { status: 400 });
    }
    
    // Read file first to get size
    const bytes = new Uint8Array(await req.arrayBuffer());
    
    // Create a File object for validation
    const file = new File([bytes], filename, { type: contentType });
    
    // Validate file using shared validation
    const validation = isValidThumbnailFile(file);
    if (!validation.valid) {
      const status = validation.error?.includes('MB') ? 413 : 400;
      return NextResponse.json({ error: validation.error }, { status });
    }

    // Build private storage path
    const storagePath = buildStoragePath(user.id, modelId, 'thumbnail', filename);
    const sizeMB = getFileSizeMB(bytes.length);

    // Upload to Supabase Storage (private bucket)
    log.debug("uploading_thumbnail", { storagePath, contentType, size: bytes.length });
    const { data: uploadData, error } = await supabaseAdmin.storage.from(BUCKET).upload(storagePath, bytes, {
      contentType,
      upsert: false,
    });

    if (error) {
      log.error("thumbnail_upload_failed", { err: error.message });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    log.debug("thumbnail_upload_successful", { path: uploadData?.path });

    return NextResponse.json({
      ok: true,
      model_id: modelId,
      thumbnail_url: storagePath, // Return storage path, not public URL
      size_mb: sizeMB
    });
  } catch (e: any) {
    log.error("thumbnail_upload_exception", { err: e?.message });
    return NextResponse.json({ error: e.message || "Upload failed" }, { status: 500 });
  }
}
