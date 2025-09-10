// app/api/models/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseClient } from "@/lib/supabaseClient";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await supabaseClient
    .from("models")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ models: data });
}

export async function POST(req: NextRequest) {
  try {
    const { title, description = "", storage_path, preview_url = null, price_cents = 0, file_ext = null } =
      await req.json();

    if (!title || !storage_path) {
      return NextResponse.json({ error: "title & storage_path required" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("models")
      .insert({
        title,
        description,
        price_cents,
        storage_path,
        preview_url,
        file_ext,
        status: "LIVE",
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ model: data });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "save failed" }, { status: 500 });
  }
}
