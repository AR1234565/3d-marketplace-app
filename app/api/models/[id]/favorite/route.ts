import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.models.favorite");

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createSupabaseServerClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const modelId = params.id;

    // Check if model exists
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    // Check if user has favorited this model
    const { data: existingFavorite, error: favoriteError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('model_id', modelId)
      .eq('reaction_type', 'favorite')
      .single();

    const favorited = !favoriteError && existingFavorite;

    // Get current favorite count
    const { count: favoriteCount } = await supabaseAdmin
      .from('comment_likes')
      .select('*', { count: 'exact', head: true })
      .eq('model_id', modelId)
      .eq('reaction_type', 'favorite');

    return NextResponse.json({ 
      favorited: !!favorited,
      count: favoriteCount || 0
    }, { status: 200 });

  } catch (error: any) {
    log.error('Favorite check error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const cookieStore = cookies();
    const supabase = createSupabaseServerClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const modelId = params.id;
    if (!modelId) {
      return NextResponse.json({ error: 'Model ID required' }, { status: 400 });
    }

    // Check if model exists
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, title, owner_id')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    // Check if user already favorited this model
    const { data: existingFavorite, error: checkError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('model_id', modelId)
      .eq('reaction_type', 'favorite')
      .single();

    let favorited: boolean;
    let count: number;

    if (existingFavorite) {
      // Remove favorite
      const { error: deleteError } = await supabaseAdmin
        .from('comment_likes')
        .delete()
        .eq('user_id', user.id)
        .eq('model_id', modelId)
        .eq('reaction_type', 'favorite');

      if (deleteError) {
        log.error('Error removing favorite:', { detail: deleteError });
        return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
      }

      favorited = false;
    } else {
      // Get or create a dummy comment for this model (for favorites)
      // Use a system user ID or the model owner for the dummy comment
      let { data: dummyComment, error: commentError } = await supabaseAdmin
        .from('model_comments')
        .select('id')
        .eq('model_id', modelId)
        .eq('content', 'FAVORITE_PLACEHOLDER')
        .single();

      if (commentError || !dummyComment) {
        // Create dummy comment if it doesn't exist
        // Use the model owner as the dummy comment creator
        const { data: newComment, error: createError } = await supabaseAdmin
          .from('model_comments')
          .insert({
            model_id: modelId,
            user_id: model.owner_id, // Use model owner instead of current user
            content: 'FAVORITE_PLACEHOLDER',
            is_deleted: true // Mark as deleted so it doesn't show in normal comments
          })
          .select('id')
          .single();

        if (createError) {
          log.error('Error creating dummy comment:', { detail: createError });
          return NextResponse.json({ error: 'Failed to create favorite placeholder' }, { status: 500 });
        }
        dummyComment = newComment;
      }

      // Add favorite
      const { error: insertError } = await supabaseAdmin
        .from('comment_likes')
        .insert({
          user_id: user.id,
          comment_id: dummyComment.id,
          model_id: modelId,
          reaction_type: 'favorite'
        });

      if (insertError) {
        log.error('Error adding favorite:', { detail: insertError });
        return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
      }

      favorited = true;
    }

    // Get updated favorite count from comment_likes table
    const { count: favoriteCount, error: countError } = await supabaseAdmin
      .from('comment_likes')
      .select('*', { count: 'exact', head: true })
      .eq('model_id', modelId)
      .eq('reaction_type', 'favorite');

    if (countError) {
      log.error('Error fetching favorite count:', { detail: countError });
      count = 0;
    } else {
      count = favoriteCount || 0;
    }

    return NextResponse.json({ 
      favorited, 
      count 
    }, { status: 200 });

  } catch (error: any) {
    log.error('Favorite toggle error:', { detail: error });
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
