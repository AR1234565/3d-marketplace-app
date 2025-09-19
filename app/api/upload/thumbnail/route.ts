import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { isValidThumbnailFile, buildStoragePath, getFileSizeMB, STORAGE_PATHS } from "@/lib/file-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = STORAGE_PATHS.BUCKET;

export async function POST(req: NextRequest) {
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
    console.log('Uploading thumbnail to storage:', { storagePath, contentType, size: bytes.length });
    const { data: uploadData, error } = await supabaseAdmin.storage.from(BUCKET).upload(storagePath, bytes, {
      contentType,
      upsert: false,
    });

    if (error) {
      console.error('Thumbnail upload failed:', error);
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.log('Thumbnail upload successful:', uploadData);

    return NextResponse.json({
      ok: true,
      model_id: modelId,
      thumbnail_url: storagePath, // Return storage path, not public URL
      size_mb: sizeMB
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Upload failed" }, { status: 500 });
  }
}
