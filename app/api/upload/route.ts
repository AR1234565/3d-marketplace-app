// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";       // ensure Node runtime for file streaming
export const dynamic = "force-dynamic";

const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "Models";

export async function POST(req: NextRequest) {
  try {
    const filename = req.headers.get("x-filename") || "file.bin";
    const contentType = req.headers.get("content-type") || "application/octet-stream";
    const ext = filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "bin";
    const objectPath = `${crypto.randomUUID()}.${ext}`;

    // Read raw body
    const bytes = new Uint8Array(await req.arrayBuffer());

    // Upload to Supabase Storage
    const { error } = await supabaseAdmin.storage.from(BUCKET).upload(objectPath, bytes, {
      contentType,
      upsert: false,
    });
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { data: pub } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(objectPath);

    return NextResponse.json({
      ok: true,
      storagePath: objectPath,
      publicUrl: pub.publicUrl,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "upload failed" }, { status: 500 });
  }
}
