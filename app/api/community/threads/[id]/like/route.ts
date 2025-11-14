import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { notifyThreadLiked } from '@/lib/notificationHelpers';

/**
 * POST /api/community/threads/[id]/like
 * Toggle like on a thread
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const threadId = params.id;
    if (!threadId) {
      return NextResponse.json({ error: 'Thread ID required' }, { status: 400 });
    }

    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      // Default to 'like' if no body provided
      body = { reaction_type: 'like' };
    }

    const reactionType = body.reaction_type || 'like';
    if (!['like', 'helpful'].includes(reactionType)) {
      return NextResponse.json({ error: 'Invalid reaction type' }, { status: 400 });
    }

    // Check if thread exists
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, title, author_id, status')
      .eq('id', threadId)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Check if user already reacted to this thread
    const { data: existingReaction, error: checkError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('thread_id', threadId)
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
        .eq('thread_id', threadId)
        .eq('reaction_type', reactionType);

      if (deleteError) {
        console.error('Error removing reaction:', deleteError);
        return NextResponse.json({ error: 'Failed to remove reaction' }, { status: 500 });
      }

      liked = false;
    } else {
      // Add reaction
      const { error: insertError } = await supabaseAdmin
        .from('comment_likes')
        .insert({
          user_id: user.id,
          thread_id: threadId,
          reaction_type: reactionType,
        });

      if (insertError) {
        console.error('Error adding reaction:', insertError);
        return NextResponse.json({ error: 'Failed to add reaction' }, { status: 500 });
      }

      liked = true;

      // Send notification when thread is liked (only for 'like' reaction type)
      if (reactionType === 'like') {
        try {
          const { data: userProfile } = await supabaseAdmin
            .from('profiles')
            .select('display_name')
            .eq('id', user.id)
            .single();

          const likerName = userProfile?.display_name || 'Someone';

          await notifyThreadLiked(
            thread.author_id,
            user.id,
            threadId,
            thread.title,
            likerName
          );
        } catch (notifError) {
          console.error('Error sending like notification:', notifError);
          // Don't fail the request if notification fails
        }
      }
    }

    // Get updated reaction count for this thread
    // Note: The trigger should update like_count automatically, but we'll fetch it
    const { data: reactions, error: countError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('thread_id', threadId)
      .eq('reaction_type', reactionType);

    if (countError) {
      console.error('Error fetching reaction count:', countError);
      count = 0;
    } else {
      count = reactions?.length || 0;
    }

    // Get updated thread like_count from database (trigger should have updated it)
    const { data: updatedThread } = await supabaseAdmin
      .from('community_threads')
      .select('like_count')
      .eq('id', threadId)
      .single();

    return NextResponse.json({
      liked,
      count: updatedThread?.like_count || count,
      reaction_type: reactionType,
    });
  } catch (error: any) {
    console.error('Thread reaction toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

