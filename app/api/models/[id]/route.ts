import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';
import { toStoragePathFromRow } from '@/lib/path';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;

    const { data, error } = await supabaseAdmin
      .from('models')
      .select(`
        id, title, description, price_cents, status, owner_id, created_at,
        model_files:model_files!left(storage_path, file_type)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('GET /api/models/[id] query error:', error);
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const files = Array.isArray((data as any).model_files) ? (data as any).model_files : [];
    const byType = (t: string) => files.find((f: any) => f?.file_type === t)?.storage_path || null;

    const thumbnailPath = byType('thumbnail') ?? byType('optimized') ?? byType('original');
    const originalPath  = byType('original');
    const optimizedPath = byType('optimized');

    const [thumbnail_signed_url, original_signed_url, optimized_signed_url] = await Promise.all([
      signPath(thumbnailPath, 600),
      signPath(originalPath, 600),
      signPath(optimizedPath, 600),
    ]);

    return NextResponse.json({
      id: data.id,
      title: data.title,
      description: data.description,
      price_cents: data.price_cents,
      status: data.status,
      owner_id: data.owner_id,
      created_at: data.created_at,
      thumbnail_signed_url,
      original_signed_url,
      optimized_signed_url,
      files: files.map((f: any) => ({
        id: f.id || Math.random().toString(),
        file_type: f.file_type,
        storage_path: f.storage_path,
        format: f.file_type === 'original' ? 'glb' : f.file_type === 'optimized' ? 'gltf' : 'jpg'
      }))
    }, { status: 200 });
  } catch (e: any) {
    console.error('GET /api/models/[id] exception:', e?.message || e);
    return NextResponse.json({ error: 'Internal' }, { status: 200 });
  }
}