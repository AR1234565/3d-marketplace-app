import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { z } from 'zod';

const CreateModelFilesSchema = z.object({
  model_id: z.string().uuid(),
  files: z.array(z.object({
    file_type: z.enum(['original', 'optimized', 'thumbnail', 'texture']),
    file_url: z.string(),
    format: z.string().optional(),
    size_mb: z.number().optional(),
  })),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
      console.log('POST /api/models/[id]/files - Request body:', body);
    } catch (parseError) {
      console.log('POST /api/models/[id]/files - JSON parse error:', parseError);
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = CreateModelFilesSchema.safeParse(body);
    if (!validation.success) {
      console.log('POST /api/models/[id]/files - Validation error:', validation.error.issues);
      return NextResponse.json({ 
        error: 'Invalid request data', 
        details: validation.error.issues,
        received: body 
      }, { status: 400 });
    }

    const { model_id, files } = validation.data;

    // Verify the model exists and belongs to the user
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, owner_id')
      .eq('id', model_id)
      .single();

    if (modelError || !model) {
      console.log('POST /api/models/[id]/files - Model not found:', modelError);
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    if (model.owner_id !== user.id) {
      console.log('POST /api/models/[id]/files - Unauthorized access to model:', { modelOwner: model.owner_id, userId: user.id });
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Insert model_files records
    const modelFilesData = files.map(file => ({
      model_id: model_id,
      file_type: file.file_type,
      storage_path: file.file_url, // file_url is actually the storage path
      format: file.format || null,
      size_bytes: file.size_mb ? Math.round(file.size_mb * 1024 * 1024) : null,
    }));

    console.log('POST /api/models/[id]/files - Inserting model_files:', modelFilesData);

    const { data, error } = await supabaseAdmin
      .from('model_files')
      .insert(modelFilesData)
      .select('id');

    if (error) {
      console.log('POST /api/models/[id]/files - Database error:', error);
      return NextResponse.json({ error: 'Failed to create model files', details: error.message }, { status: 400 });
    }

    return NextResponse.json({ 
      success: true, 
      created_files: data.length,
      file_ids: data.map(f => f.id)
    }, { status: 201 });

  } catch (e: any) {
    console.error('POST /api/models/[id]/files exception:', e?.message || e);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
