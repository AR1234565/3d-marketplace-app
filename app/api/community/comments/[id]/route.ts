import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { normalizeEmbeddedProfile } from '@/lib/embeddedProfile';

// Validation schema
const UpdateCommentSchema = z.object({
  content: z.string().min(1).max(5000).optional(),
  is_answer: z.boolean().optional(), // For Q&A threads, mark as answer
});

/**
 * GET /api/community/comments/[id]
 * Get a single comment
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const { data: comment, error: commentError } = await supabaseAdmin
      .from('thread_comments')
      .select(`
        id,
        content,
        is_pinned,
        is_answer,
        like_count,
        helpful_count,
        is_deleted,
        created_at,
        updated_at,
        parent_comment_id,
        thread_id,
        author_id,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', id)
      .eq('is_deleted', false)
      .single();

    if (commentError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    const authorProfile = normalizeEmbeddedProfile(comment.profiles);
    // Get author avatar
    const avatarUrl = authorProfile?.avatar_url
      ? await signAvatarPath(authorProfile.avatar_url)
      : null;

    // Check if current user has liked this comment
    const user = await getUserFromRequest(req);
    let userLiked = false;
    if (user) {
      const { data: like } = await supabaseAdmin
        .from('comment_likes')
        .select('id')
        .eq('thread_comment_id', id)
        .eq('user_id', user.id)
        .eq('reaction_type', 'like')
        .single();
      userLiked = !!like;
    }

    return NextResponse.json({
      id: comment.id,
      content: comment.content,
      is_pinned: comment.is_pinned,
      is_answer: comment.is_answer,
      like_count: comment.like_count,
      helpful_count: comment.helpful_count,
      created_at: comment.created_at,
      updated_at: comment.updated_at,
      parent_comment_id: comment.parent_comment_id,
      thread_id: comment.thread_id,
      author: {
        id: authorProfile?.id || comment.author_id,
        display_name: authorProfile?.display_name || 'Unknown',
        avatar_url: avatarUrl,
      },
      user_liked: userLiked,
      is_author: user ? user.id === comment.author_id : false,
    });
  } catch (error: any) {
    console.error('GET /api/community/comments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/comments/[id]
 * Update a comment (author or MODERATOR+ only)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Get comment to check ownership
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('thread_comments')
      .select('id, author_id, thread_id, is_deleted')
      .eq('id', id)
      .single();

    if (commentError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    if (comment.is_deleted) {
      return NextResponse.json({ error: 'Comment is deleted' }, { status: 404 });
    }

    // Check permissions: author can update, MODERATOR+ can update any
    const isAuthor = comment.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = UpdateCommentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    // Authors can update content
    if (validation.data.content !== undefined) {
      // Sanitize content
      updateData.content = validation.data.content.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    }

    // Only thread author can mark comments as answer (for Q&A threads)
    if (validation.data.is_answer !== undefined) {
      if (userIsAdmin) {
        // MODERATOR+ can mark as answer
        updateData.is_answer = validation.data.is_answer;
      } else if (isAuthor) {
        // Check if user is thread author
        const { data: thread } = await supabaseAdmin
          .from('community_threads')
          .select('author_id, category')
          .eq('id', comment.thread_id)
          .single();

        if (thread && thread.author_id === user.id && thread.category === 'q_and_a') {
          updateData.is_answer = validation.data.is_answer;
        } else {
          return NextResponse.json(
            { error: 'Only thread author can mark answers in Q&A threads' },
            { status: 403 }
          );
        }
      }
    }

    // Update comment
    const { data: updatedComment, error: updateError } = await supabaseAdmin
      .from('thread_comments')
      .update(updateData)
      .eq('id', id)
      .select('id, content, updated_at, is_answer')
      .single();

    if (updateError) {
      console.error('Comment update error:', updateError);
      return NextResponse.json({ error: 'Failed to update comment' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'comment_updated',
        performed_by: user.id,
        target_type: 'comment',
        target_id: id,
        details: { updates: updateData },
      });
    }

    return NextResponse.json({
      id: updatedComment.id,
      content: updatedComment.content,
      updated_at: updatedComment.updated_at,
      is_answer: updatedComment.is_answer,
      message: 'Comment updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/comments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/comments/[id]
 * Delete a comment (soft delete - author or MODERATOR+ only)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Get comment to check ownership
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('thread_comments')
      .select('id, author_id, content, thread_id')
      .eq('id', id)
      .single();

    if (commentError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Check permissions: author can delete, MODERATOR+ can delete any
    const isAuthor = comment.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Soft delete (set is_deleted = true)
    const { error: deleteError } = await supabaseAdmin
      .from('thread_comments')
      .update({ is_deleted: true })
      .eq('id', id);

    if (deleteError) {
      console.error('Comment delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete comment' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'comment_deleted',
        performed_by: user.id,
        target_type: 'comment',
        target_id: id,
        details: { comment_content: comment.content.substring(0, 100) },
      });
    }

    return NextResponse.json({ message: 'Comment deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/comments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

