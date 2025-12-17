import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess } from '@/lib/permissions';
import { z } from 'zod';
import { 
  notifyCommentDeleted,
  notifyContentApproved,
  notifyContentRejected
} from '@/lib/notificationHelpers';

// Validation schema
const ModerateCommentSchema = z.object({
  action: z.enum(['delete', 'hide', 'unhide', 'approve', 'reject', 'pin']),
  reason: z.string().max(500).optional(),
});

/**
 * PATCH /api/community/comments/[id]/moderate
 * Moderate a comment (delete, hide, approve, reject, pin)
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

    // Check moderator permissions
    const accessCheck = await checkAccess(user.id, { requiredPermissions: ['moderateContent'] });
    if (!accessCheck.hasAccess) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const { id } = params;
    const body = await req.json();
    const validation = ModerateCommentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.errors },
        { status: 400 }
      );
    }

    const { action, reason } = validation.data;

    // Get comment to verify it exists
    const { data: comment, error: commentError } = await supabaseAdmin
      .from('thread_comments')
      .select('id, author_id, is_hidden, is_pinned, moderation_status, thread_id')
      .eq('id', id)
      .single();

    if (commentError || !comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    // Prevent self-moderation (except delete)
    if (comment.author_id === user.id && action !== 'delete') {
      return NextResponse.json(
        { error: 'You cannot moderate your own content' },
        { status: 400 }
      );
    }

    let updateData: any = {};
    let moderationUpdate: any = {};

    // Perform the moderation action
    switch (action) {
      case 'delete':
        // Soft delete by setting is_hidden
        updateData.is_hidden = true;
        break;
      case 'hide':
        updateData.is_hidden = true;
        break;
      case 'unhide':
        updateData.is_hidden = false;
        break;
      case 'pin':
        updateData.is_pinned = true;
        break;
      case 'approve':
        updateData.moderation_status = 'approved';
        moderationUpdate.status = 'approved';
        moderationUpdate.resolved_at = new Date().toISOString();
        moderationUpdate.resolved_by = user.id;
        break;
      case 'reject':
        updateData.moderation_status = 'rejected';
        updateData.is_hidden = true; // Hide rejected comments
        moderationUpdate.status = 'rejected';
        moderationUpdate.resolved_at = new Date().toISOString();
        moderationUpdate.resolved_by = user.id;
        break;
    }

    // Update comment
    const { error: updateError } = await supabaseAdmin
      .from('thread_comments')
      .update(updateData)
      .eq('id', id);

    if (updateError) {
      console.error('Error updating comment:', updateError);
      return NextResponse.json({ error: 'Failed to moderate comment' }, { status: 500 });
    }

    // Update content_moderation entry if approving/rejecting
    if (action === 'approve' || action === 'reject') {
      const { error: modError } = await supabaseAdmin
        .from('content_moderation')
        .update(moderationUpdate)
        .eq('content_type', 'thread_comment')
        .eq('content_id', id);

      if (modError) {
        console.error('Error updating moderation entry:', modError);
        // Don't fail the request if moderation update fails
      }
    }

    // Get moderator name for notifications
    let moderatorName = 'A moderator';
    try {
      const { data: modProfile } = await supabaseAdmin
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single();
      moderatorName = modProfile?.display_name || 'A moderator';
    } catch (e) {
      // Use default name if fetch fails
    }

    // Send notifications based on action
    try {
      if (action === 'delete' || action === 'hide') {
        await notifyCommentDeleted(comment.author_id, comment.thread_id, id, moderatorName, reason);
      } else if (action === 'approve') {
        // For comments, we don't have a title, so use a generic message
        await notifyContentApproved(comment.author_id, 'comment', id, 'Your comment', moderatorName);
      } else if (action === 'reject') {
        await notifyContentRejected(comment.author_id, 'comment', id, 'Your comment', moderatorName, reason);
      }
    } catch (notifError) {
      console.error('Error sending moderation notification:', notifError);
      // Don't fail the request if notification fails
    }

    // Log moderation action
    try {
      await supabaseAdmin.from('admin_logs').insert({
        admin_id: user.id,
        action: `comment_${action}`,
        target_type: 'thread_comment',
        target_id: id,
        details: {
          action,
          reason: reason || null,
          comment_author_id: comment.author_id,
          thread_id: comment.thread_id,
        },
      });
    } catch (logError) {
      console.error('Error logging moderation action:', logError);
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: `Comment ${action}ed successfully`,
    });
  } catch (error) {
    console.error('Comment moderation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

