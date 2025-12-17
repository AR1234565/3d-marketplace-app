import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

/**
 * GET /api/community/bookmarks
 * Get current user's bookmarked threads
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Get user's bookmarks with thread data
    const { data: bookmarks, error: bookmarksError } = await supabaseAdmin
      .from('thread_bookmarks')
      .select(`
        id,
        created_at,
        community_threads:thread_id (
          id,
          title,
          content,
          category,
          status,
          is_pinned,
          is_locked,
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
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (bookmarksError) {
      console.error('Bookmarks fetch error:', bookmarksError);
      return NextResponse.json({ error: 'Failed to fetch bookmarks' }, { status: 500 });
    }

    // Get total count
    const { count } = await supabaseAdmin
      .from('thread_bookmarks')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    // Get tags for all threads
    const threadIds = bookmarks?.map(b => (b.community_threads as any)?.id).filter(Boolean) || [];
    let tagsMap = new Map<string, string[]>();

    if (threadIds.length > 0) {
      const { data: tags } = await supabaseAdmin
        .from('thread_tags')
        .select('thread_id, tag')
        .in('thread_id', threadIds);

      tags?.forEach(tag => {
        if (!tagsMap.has(tag.thread_id)) {
          tagsMap.set(tag.thread_id, []);
        }
        tagsMap.get(tag.thread_id)!.push(tag.tag);
      });
    }

    // Process bookmarks with thread data
    const bookmarksWithData = await Promise.all(
      (bookmarks || [])
        .filter(b => b.community_threads) // Filter out deleted threads
        .map(async (bookmark: any) => {
          const thread = bookmark.community_threads;
          const avatarUrl = thread.profiles?.avatar_url
            ? await signAvatarPath(thread.profiles.avatar_url)
            : null;

          return {
            id: bookmark.id,
            bookmarked_at: bookmark.created_at,
            thread: {
              id: thread.id,
              title: thread.title,
              content: thread.content.substring(0, 200) + (thread.content.length > 200 ? '...' : ''),
              category: thread.category,
              status: thread.status,
              is_pinned: thread.is_pinned,
              is_locked: thread.is_locked,
              view_count: thread.view_count,
              reply_count: thread.reply_count,
              like_count: thread.like_count,
              created_at: thread.created_at,
              updated_at: thread.updated_at,
              last_activity_at: thread.last_activity_at,
              author: {
                id: thread.profiles?.id || thread.author_id,
                display_name: thread.profiles?.display_name || 'Unknown',
                avatar_url: avatarUrl,
              },
              tags: tagsMap.get(thread.id) || [],
            },
          };
        })
    );

    return NextResponse.json({
      bookmarks: bookmarksWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/bookmarks exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

