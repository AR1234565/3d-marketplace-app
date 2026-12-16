import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.edit");

const EditModelSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().optional(),
  price_cents: z.number().int().min(0).max(999999).optional(),
  polygon_count: z.number().int().min(0).optional(),
});

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parsed = EditModelSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
    }
    const { title, description, price_cents, polygon_count } = parsed.data;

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
      log.error('Update error:', { detail: updateError });
      return NextResponse.json({ error: "Failed to update model" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      model: updatedModel 
    });

  } catch (error) {
    log.error('Edit model error:', { detail: error });
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
