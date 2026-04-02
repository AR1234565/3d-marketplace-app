import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { normalizeEmbeddedProfile } from '@/lib/embeddedProfile';
import { getCacheOptions, getRevalidatePaths } from '@/lib/cache';
import { revalidatePath } from 'next/cache';

// Validation schemas
const UpdateThreadSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  content: z.string().min(10).max(10000).optional(),
  category: z.enum(['q_and_a', 'discussion', 'showcase', 'tutorial', 'announcement']).optional(),
  status: z.enum(['open', 'closed', 'resolved', 'archived']).optional(),
  is_pinned: z.boolean().optional(),
  is_locked: z.boolean().optional(),
  is_answered: z.boolean().optional(),
});

/**
 * GET /api/community/threads/[id]
 * Get a single thread with full details
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Get thread with author info
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select(`
        id,
        title,
        content,
        category,
        status,
        is_pinned,
        is_locked,
        is_answered,
        moderation_status,
        view_count,
        reply_count,
        like_count,
        created_at,
        updated_at,
        last_activity_at,
        author_id,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', id)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Get tags
    const { data: tags } = await supabaseAdmin
      .from('thread_tags')
      .select('tag')
      .eq('thread_id', id);

    const authorProfile = normalizeEmbeddedProfile(thread.profiles);
    // Get author avatar
    const avatarUrl = authorProfile?.avatar_url
      ? await signAvatarPath(authorProfile.avatar_url)
      : null;

    // Check if current user has liked this thread
    const user = await getUserFromRequest(req);
    let userLiked = false;
    if (user) {
      const { data: like } = await supabaseAdmin
        .from('comment_likes')
        .select('id')
        .eq('thread_id', id)
        .eq('user_id', user.id)
        .eq('reaction_type', 'like')
        .single();
      userLiked = !!like;
    }

    // Check if current user has bookmarked this thread
    let userBookmarked = false;
    if (user) {
      const { data: bookmark } = await supabaseAdmin
        .from('thread_bookmarks')
        .select('id')
        .eq('thread_id', id)
        .eq('user_id', user.id)
        .single();
      userBookmarked = !!bookmark;
    }

    const response = NextResponse.json({
      id: thread.id,
      title: thread.title,
      content: thread.content,
      category: thread.category,
      status: thread.status,
      is_pinned: thread.is_pinned,
      is_locked: thread.is_locked,
      is_answered: thread.is_answered,
      moderation_status: thread.moderation_status,
      view_count: thread.view_count,
      reply_count: thread.reply_count,
      like_count: thread.like_count,
      created_at: thread.created_at,
      updated_at: thread.updated_at,
      last_activity_at: thread.last_activity_at,
      author: {
        id: authorProfile?.id || thread.author_id,
        display_name: authorProfile?.display_name || 'Unknown',
        avatar_url: avatarUrl,
      },
      tags: tags?.map(t => t.tag) || [],
      user_liked: userLiked,
      user_bookmarked: userBookmarked,
      is_author: user ? user.id === thread.author_id : false,
    });

    // Add cache headers
    const cacheOptions = getCacheOptions('thread', id);
    response.headers.set('Cache-Control', `public, s-maxage=${cacheOptions.revalidate || 30}, stale-while-revalidate=60`);

    return response;
  } catch (error: any) {
    console.error('GET /api/community/threads/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/threads/[id]
 * Update a thread (author or MODERATOR+ only)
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

    // Get thread to check ownership
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, author_id, status')
      .eq('id', id)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Check permissions: author can update, MODERATOR+ can update any
    const isAuthor = thread.author_id === user.id;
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

    const validation = UpdateThreadSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    // Authors can update: title, content, category, status (to closed/resolved)
    // MODERATOR+ can update: everything including is_pinned, is_locked, is_answered
    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title.trim();
    }
    if (validation.data.content !== undefined) {
      // Sanitize content
      updateData.content = validation.data.content.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    }
    if (validation.data.category !== undefined) {
      updateData.category = validation.data.category;
    }

    // Status updates
    if (validation.data.status !== undefined) {
      if (isAuthor) {
        // Authors can only set to closed or resolved
        if (['closed', 'resolved'].includes(validation.data.status)) {
          updateData.status = validation.data.status;
        }
      } else if (userIsAdmin) {
        // MODERATOR+ can set any status
        updateData.status = validation.data.status;
      }
    }

    // Moderation fields (MODERATOR+ only)
    if (userIsAdmin) {
      if (validation.data.is_pinned !== undefined) {
        updateData.is_pinned = validation.data.is_pinned;
      }
      if (validation.data.is_locked !== undefined) {
        updateData.is_locked = validation.data.is_locked;
      }
      if (validation.data.is_answered !== undefined) {
        updateData.is_answered = validation.data.is_answered;
      }
    }

    // Update thread
    const { data: updatedThread, error: updateError } = await supabaseAdmin
      .from('community_threads')
      .update(updateData)
      .eq('id', id)
      .select('id, title, updated_at')
      .single();

    // Revalidate cache
    if (!updateError && updatedThread) {
      const paths = getRevalidatePaths('thread', id);
      paths.forEach(path => {
        try {
          revalidatePath(path);
        } catch (e) {
          // Ignore revalidation errors
        }
      });
    }

    if (updateError) {
      console.error('Thread update error:', updateError);
      return NextResponse.json({ error: 'Failed to update thread' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'thread_updated',
        performed_by: user.id,
        target_type: 'thread',
        target_id: id,
        details: { updates: updateData },
      });
    }

    return NextResponse.json({
      id: updatedThread.id,
      title: updatedThread.title,
      updated_at: updatedThread.updated_at,
      message: 'Thread updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/threads/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/threads/[id]
 * Delete a thread (author or MODERATOR+ only)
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

    // Get thread to check ownership
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, author_id, title')
      .eq('id', id)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Check permissions: author can delete, MODERATOR+ can delete any
    const isAuthor = thread.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete thread (CASCADE will handle related records)
    const { error: deleteError } = await supabaseAdmin
      .from('community_threads')
      .delete()
      .eq('id', id);

    // Revalidate cache
    if (!deleteError) {
      const paths = getRevalidatePaths('thread', id);
      paths.forEach(path => {
        try {
          revalidatePath(path);
        } catch (e) {
          // Ignore revalidation errors
        }
      });
    }

    if (deleteError) {
      console.error('Thread delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete thread' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'thread_deleted',
        performed_by: user.id,
        target_type: 'thread',
        target_id: id,
        details: { thread_title: thread.title },
      });
    }

    return NextResponse.json({ message: 'Thread deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/threads/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

