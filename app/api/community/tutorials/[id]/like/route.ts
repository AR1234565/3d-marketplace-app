import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { notifyTutorialLiked } from '@/lib/notificationHelpers';

/**
 * POST /api/community/tutorials/[id]/like
 * Toggle like on a tutorial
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

    const tutorialId = params.id;
    if (!tutorialId) {
      return NextResponse.json({ error: 'Tutorial ID required' }, { status: 400 });
    }

    // Check if tutorial exists
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id, title, author_id, moderation_status')
      .eq('id', tutorialId)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check if tutorial is rejected (hide from public)
    const isAuthor = tutorial.author_id === user.id;
    if (tutorial.moderation_status === 'rejected' && !isAuthor) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Check if user already liked this tutorial
    const { data: existingReaction, error: checkError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('tutorial_id', tutorialId)
      .eq('reaction_type', 'like')
      .single();

    let liked: boolean;

    if (existingReaction) {
      // Remove like
      const { error: deleteError } = await supabaseAdmin
        .from('comment_likes')
        .delete()
        .eq('user_id', user.id)
        .eq('tutorial_id', tutorialId)
        .eq('reaction_type', 'like');

      if (deleteError) {
        console.error('Error removing like:', deleteError);
        return NextResponse.json({ error: 'Failed to remove like' }, { status: 500 });
      }

      liked = false;
    } else {
      // Add like
      const { error: insertError } = await supabaseAdmin
        .from('comment_likes')
        .insert({
          user_id: user.id,
          tutorial_id: tutorialId,
          reaction_type: 'like',
        });

      if (insertError) {
        console.error('Error adding like:', insertError);
        return NextResponse.json({ error: 'Failed to add like' }, { status: 500 });
      }

      liked = true;

      // Send notification when tutorial is liked
      try {
        const { data: userProfile } = await supabaseAdmin
          .from('profiles')
          .select('display_name')
          .eq('id', user.id)
          .single();

        const likerName = userProfile?.display_name || 'Someone';

        await notifyTutorialLiked(
          tutorial.author_id,
          user.id,
          tutorialId,
          tutorial.title,
          likerName
        );
      } catch (notifError) {
        console.error('Error sending like notification:', notifError);
        // Don't fail the request if notification fails
      }
    }

    // Get updated tutorial like_count from database (trigger should have updated it)
    const { data: updatedTutorial } = await supabaseAdmin
      .from('tutorials')
      .select('like_count')
      .eq('id', tutorialId)
      .single();

    return NextResponse.json({
      liked,
      count: updatedTutorial?.like_count || 0,
    });
  } catch (error: any) {
    console.error('Tutorial like toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

