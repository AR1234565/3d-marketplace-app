import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.view");

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const userAgent = req.headers.get('user-agent') || '';
    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0] : req.headers.get('x-real-ip') || '127.0.0.1';

    // Check if model exists
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, status')
      .eq('id', params.id)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    if (model.status !== 'LIVE') {
      return NextResponse.json({ error: "Cannot view unpublished models" }, { status: 400 });
    }

    // Create view record (this will trigger the view count update via trigger)
    const { error: viewError } = await supabaseAdmin
      .from('model_views')
      .insert({
        model_id: params.id,
        ip_address: ip,
        user_agent: userAgent
      });

    if (viewError) {
      log.error('View tracking error:', { detail: viewError });
      // Don't fail the request for view tracking errors
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    log.error('Track view error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
