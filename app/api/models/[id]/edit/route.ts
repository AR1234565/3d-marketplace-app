import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { title, description, price_cents, polygon_count } = body;

    // Validate input
    if (!title || title.trim().length === 0) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    if (price_cents !== undefined && (price_cents < 0 || price_cents > 999999)) {
      return NextResponse.json({ error: "Invalid price" }, { status: 400 });
    }

    if (polygon_count !== undefined && polygon_count < 0) {
      return NextResponse.json({ error: "Invalid polygon count" }, { status: 400 });
    }

    // Check if user owns the model
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, owner_id')
      .eq('id', params.id)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    if (model.owner_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update the model
    const updateData: any = {
      title: title.trim(),
      last_updated: new Date().toISOString()
    };

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    if (price_cents !== undefined) {
      updateData.price_cents = price_cents;
    }

    if (polygon_count !== undefined) {
      updateData.polygon_count = polygon_count;
    }

    const { data: updatedModel, error: updateError } = await supabaseAdmin
      .from('models')
      .update(updateData)
      .eq('id', params.id)
      .select('*')
      .single();

    if (updateError) {
      console.error('Update error:', updateError);
      return NextResponse.json({ error: "Failed to update model" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      model: updatedModel 
    });

  } catch (error) {
    console.error('Edit model error:', error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
