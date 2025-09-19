import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const modelId = params.id;

    // Verify the model exists and belongs to the user
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, owner_id, status')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      console.log('POST /api/models/[id]/unpublish - Model not found:', modelError);
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    if (model.owner_id !== user.id) {
      console.log('POST /api/models/[id]/unpublish - Unauthorized access to model:', { modelOwner: model.owner_id, userId: user.id });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Update model status to DRAFT
    const { data, error } = await supabaseAdmin
      .from('models')
      .update({ status: 'DRAFT' })
      .eq('id', modelId)
      .select('id, status')
      .single();

    if (error) {
      console.log('POST /api/models/[id]/unpublish - Database error:', error);
      return NextResponse.json({ error: 'Failed to unpublish model', details: error.message }, { status: 400 });
    }

    return NextResponse.json({ 
      success: true, 
      model_id: data.id,
      status: data.status
    }, { status: 200 });

  } catch (e: any) {
    console.error('POST /api/models/[id]/unpublish exception:', e?.message || e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
