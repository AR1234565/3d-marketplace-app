import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';

/**
 * POST /api/community/threads/[id]/bookmark
 * Bookmark a thread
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

    const { id: threadId } = params;

    // Verify thread exists
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id')
      .eq('id', threadId)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Check if already bookmarked
    const { data: existingBookmark } = await supabaseAdmin
      .from('thread_bookmarks')
      .select('id')
      .eq('thread_id', threadId)
      .eq('user_id', user.id)
      .single();

    if (existingBookmark) {
      return NextResponse.json(
        { error: 'Thread already bookmarked' },
        { status: 400 }
      );
    }

    // Create bookmark
    const { data: bookmark, error: bookmarkError } = await supabaseAdmin
      .from('thread_bookmarks')
      .insert({
        thread_id: threadId,
        user_id: user.id,
      })
      .select('id')
      .single();

    if (bookmarkError) {
      console.error('Bookmark creation error:', bookmarkError);
      return NextResponse.json({ error: 'Failed to bookmark thread' }, { status: 500 });
    }

    return NextResponse.json({
      bookmarked: true,
      message: 'Thread bookmarked successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/threads/[id]/bookmark exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/threads/[id]/bookmark
 * Unbookmark a thread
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

    const { id: threadId } = params;

    // Remove bookmark
    const { error: deleteError } = await supabaseAdmin
      .from('thread_bookmarks')
      .delete()
      .eq('thread_id', threadId)
      .eq('user_id', user.id);

    if (deleteError) {
      console.error('Bookmark deletion error:', deleteError);
      return NextResponse.json({ error: 'Failed to unbookmark thread' }, { status: 500 });
    }

    return NextResponse.json({
      bookmarked: false,
      message: 'Thread unbookmarked successfully',
    });
  } catch (error: any) {
    console.error('DELETE /api/community/threads/[id]/bookmark exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

