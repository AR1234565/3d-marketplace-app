import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess } from '@/lib/permissions';
import { z } from 'zod';
import { 
  notifyThreadPinned, 
  notifyThreadLocked, 
  notifyThreadDeleted,
  notifyContentApproved,
  notifyContentRejected
} from '@/lib/notificationHelpers';

// Validation schema
const ModerateThreadSchema = z.object({
  action: z.enum(['pin', 'unpin', 'lock', 'unlock', 'delete', 'approve', 'reject']),
  reason: z.string().max(500).optional(),
});

/**
 * PATCH /api/community/threads/[id]/moderate
 * Moderate a thread (pin, lock, delete, approve, reject)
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
    const validation = ModerateThreadSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.errors },
        { status: 400 }
      );
    }

    const { action, reason } = validation.data;

    // Get thread to verify it exists
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, title, author_id, is_pinned, is_locked, moderation_status')
      .eq('id', id)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Prevent self-moderation
    if (thread.author_id === user.id && action !== 'delete') {
      return NextResponse.json(
        { error: 'You cannot moderate your own content' },
        { status: 400 }
      );
    }

    let updateData: any = {};
    let moderationUpdate: any = {};

    // Perform the moderation action
    switch (action) {
      case 'pin':
        updateData.is_pinned = true;
        break;
      case 'unpin':
        updateData.is_pinned = false;
        break;
      case 'lock':
        updateData.is_locked = true;
        break;
      case 'unlock':
        updateData.is_locked = false;
        break;
      case 'delete':
        // Soft delete by setting status to archived
        updateData.status = 'archived';
        break;
      case 'approve':
        updateData.moderation_status = 'approved';
        moderationUpdate.status = 'approved';
        moderationUpdate.resolved_at = new Date().toISOString();
        moderationUpdate.resolved_by = user.id;
        break;
      case 'reject':
        updateData.moderation_status = 'rejected';
        moderationUpdate.status = 'rejected';
        moderationUpdate.resolved_at = new Date().toISOString();
        moderationUpdate.resolved_by = user.id;
        break;
    }

    // Update thread
    const { error: updateError } = await supabaseAdmin
      .from('community_threads')
      .update(updateData)
      .eq('id', id);

    if (updateError) {
      console.error('Error updating thread:', updateError);
      return NextResponse.json({ error: 'Failed to moderate thread' }, { status: 500 });
    }

    // Update content_moderation entry if approving/rejecting
    if (action === 'approve' || action === 'reject') {
      const { error: modError } = await supabaseAdmin
        .from('content_moderation')
        .update(moderationUpdate)
        .eq('content_type', 'thread')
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
      if (action === 'pin') {
        await notifyThreadPinned(thread.author_id, id, thread.title, moderatorName);
      } else if (action === 'lock') {
        await notifyThreadLocked(thread.author_id, id, thread.title, moderatorName);
      } else if (action === 'delete') {
        await notifyThreadDeleted(thread.author_id, id, thread.title, moderatorName, reason);
      } else if (action === 'approve') {
        await notifyContentApproved(thread.author_id, 'thread', id, thread.title, moderatorName);
      } else if (action === 'reject') {
        await notifyContentRejected(thread.author_id, 'thread', id, thread.title, moderatorName, reason);
      }
    } catch (notifError) {
      console.error('Error sending moderation notification:', notifError);
      // Don't fail the request if notification fails
    }

    // Log moderation action
    try {
      await supabaseAdmin.from('admin_logs').insert({
        admin_id: user.id,
        action: `thread_${action}`,
        target_type: 'thread',
        target_id: id,
        details: {
          action,
          reason: reason || null,
          thread_author_id: thread.author_id,
        },
      });
    } catch (logError) {
      console.error('Error logging moderation action:', logError);
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: `Thread ${action}ed successfully`,
    });
  } catch (error) {
    console.error('Thread moderation error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

