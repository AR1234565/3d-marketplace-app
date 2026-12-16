import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabaseServer';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.comments.like");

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

    const commentId = params.id;
    if (!commentId) {
      return NextResponse.json({ error: 'Comment ID required' }, { status: 400 });
    }

    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const reactionType = body.reaction_type || 'like';
    if (!['like', 'helpful'].includes(reactionType)) {
      return NextResponse.json({ error: 'Invalid reaction type' }, { status: 400 });
    }

    // Check if comment exists
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('model_comments')
      .select('id, model_id')
      .eq('id', commentId)
      .single();

    if (commentError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Check if user already reacted to this comment
    const { data: existingReaction, error: checkError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('comment_id', commentId)
      .eq('reaction_type', reactionType)
      .single();

    let liked: boolean;
    let count: number;

    if (existingReaction) {
      // Remove reaction
      const { error: deleteError } = await supabaseAdmin
        .from('comment_likes')
        .delete()
        .eq('user_id', user.id)
        .eq('comment_id', commentId)
        .eq('reaction_type', reactionType);

      if (deleteError) {
        log.error('Error removing reaction:', { detail: deleteError });
        return NextResponse.json({ error: 'Failed to remove reaction' }, { status: 500 });
      }

      liked = false;
    } else {
      // Add reaction
      const { error: insertError } = await supabaseAdmin
        .from('comment_likes')
        .insert({
          user_id: user.id,
          comment_id: commentId,
          reaction_type: reactionType
        });

      if (insertError) {
        log.error('Error adding reaction:', { detail: insertError });
        return NextResponse.json({ error: 'Failed to add reaction' }, { status: 500 });
      }

      liked = true;
    }

    // Get updated reaction count for this comment
    const { data: reactions, error: countError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('comment_id', commentId)
      .eq('reaction_type', reactionType);

    if (countError) {
      log.error('Error fetching reaction count:', { detail: countError });
      count = 0;
    } else {
      count = reactions?.length || 0;
    }

    return NextResponse.json({ 
      liked, 
      count,
      reaction_type: reactionType
    }, { status: 200 });

  } catch (error: any) {
    log.error('Comment reaction toggle error:', { detail: error });
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}
