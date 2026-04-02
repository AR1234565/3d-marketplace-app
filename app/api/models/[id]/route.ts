import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { apiJsonError } from '@/lib/api/response';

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
      return apiJsonError('Not found', 404, 'MODEL_NOT_FOUND');
    }
    if (!data) return apiJsonError('Not found', 404, 'MODEL_NOT_FOUND');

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

    // Get creator information separately
    let creator = null;
    if (data.owner_id) {
      const { data: creatorData } = await supabaseAdmin
        .from('profiles')
        .select('id, display_name, first_name, last_name, avatar_url')
        .eq('id', data.owner_id)
        .single();
      
      if (creatorData) {
        // Generate signed avatar URL for creator
        const creator_avatar_signed_url = await signAvatarPath(creatorData.avatar_url);
        const fullName =
          creatorData.display_name?.trim() ||
          [creatorData.first_name, creatorData.last_name].filter(Boolean).join(' ').trim() ||
          'Creator';
        creator = {
          id: creatorData.id,
          full_name: fullName,
          avatar_url: creator_avatar_signed_url
        };
      }
    }

    // Get statistics data
    const [
      { count: viewCount },
      { count: downloadCount },
      { count: reviewCount },
      { count: commentCount },
      { count: favoriteCount }
    ] = await Promise.all([
      supabaseAdmin.from('model_views').select('*', { count: 'exact', head: true }).eq('model_id', id),
      supabaseAdmin.from('model_downloads').select('*', { count: 'exact', head: true }).eq('model_id', id),
      supabaseAdmin.from('model_comments').select('*', { count: 'exact', head: true }).eq('model_id', id).not('rating', 'is', null),
      supabaseAdmin.from('model_comments').select('*', { count: 'exact', head: true }).eq('model_id', id).is('rating', null),
      supabaseAdmin.from('comment_likes').select('*', { count: 'exact', head: true }).eq('model_id', id).eq('reaction_type', 'favorite')
    ]);

    // Use optimized URL for viewer if available, otherwise use original
    const viewer_signed_url = optimized_signed_url || original_signed_url;

    const priceCents = data.price_cents ?? 0;

    return NextResponse.json({
      id: data.id,
      title: data.title,
      description: data.description,
      price_cents: priceCents,
      /** Same as owner_id; aligns with Model.creator_id consumers */
      creator_id: data.owner_id,
      price: priceCents / 100,
      status: data.status,
      owner_id: data.owner_id,
      created_at: data.created_at,
      favorite_count: favoriteCount || 0,
      view_count: viewCount || 0,
      downloads: downloadCount || 0,
      total_ratings: reviewCount || 0,
      total_comments: commentCount || 0,
      thumbnail_signed_url,
      original_signed_url,
      optimized_signed_url,
      viewer_signed_url, // Add viewer URL for 3D model viewing
      creator,
      files: files.map((f: any) => ({
        id: f.id || Math.random().toString(),
        file_type: f.file_type,
        storage_path: f.storage_path,
        format: f.file_type === 'original' ? 'glb' : f.file_type === 'optimized' ? 'gltf' : 'jpg'
      }))
    }, { status: 200 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('GET /api/models/[id] exception:', msg);
    return apiJsonError('Internal server error', 500, 'INTERNAL');
  }
}