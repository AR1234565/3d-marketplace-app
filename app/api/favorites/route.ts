import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signPath } from '@/lib/signedUrl';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.favorites");

export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    const supabase = createSupabaseServerClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's favorites with model details
    const { data: favorites, error: favoritesError } = await supabaseAdmin
      .from('comment_likes')
      .select(`
        created_at,
        models!inner(
          id,
          title,
          description,
          price_cents,
          currency,
          price,
          favorite_count,
          last_updated,
          model_files!left(storage_path, file_type)
        )
      `)
      .eq('user_id', user.id)
      .eq('reaction_type', 'favorite')
      .order('created_at', { ascending: false });

    if (favoritesError) {
      log.error('Error fetching favorites:', { detail: favoritesError });
      return NextResponse.json({ error: 'Failed to fetch favorites' }, { status: 500 });
    }

    // Transform data to ModelCard format
    const modelCards = await Promise.all(
      (favorites || []).map(async (favorite: any) => {
        const model = favorite.models;
        const files = Array.isArray(model.model_files) ? model.model_files : [];
        
        // Find thumbnail
        const thumbnailFile = files.find((f: any) => f?.file_type === 'thumbnail')?.storage_path ||
                             files.find((f: any) => f?.file_type === 'optimized')?.storage_path ||
                             files.find((f: any) => f?.file_type === 'original')?.storage_path;
        
        const thumbnail_url = thumbnailFile ? await signPath(thumbnailFile, 600) : null;

        return {
          id: model.id,
          title: model.title,
          description: model.description,
          price_cents: model.price_cents,
          currency: model.currency || 'USD',
          price: model.price || (model.price_cents ? model.price_cents / 100 : 0),
          thumbnail_url,
          last_updated: model.last_updated,
          favorite_count: model.favorite_count || 0,
          favorited_at: favorite.created_at
        };
      })
    );

    return NextResponse.json({ 
      data: modelCards 
    }, { status: 200 });

  } catch (error: any) {
    log.error('Favorites list error:', { detail: error });
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
