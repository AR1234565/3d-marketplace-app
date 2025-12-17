import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';

/**
 * POST /api/community/blogs/[id]/bookmark
 * Bookmark a blog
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

    const { id: blogId } = params;

    // Verify blog exists
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, author_id, moderation_status')
      .eq('id', blogId)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check if blog is rejected (hide from public)
    const isAuthor = blog.author_id === user.id;
    if (blog.moderation_status === 'rejected' && !isAuthor) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check if already bookmarked
    const { data: existingBookmark } = await supabaseAdmin
      .from('blog_bookmarks')
      .select('id')
      .eq('blog_id', blogId)
      .eq('user_id', user.id)
      .single();

    if (existingBookmark) {
      return NextResponse.json(
        { error: 'Blog already bookmarked' },
        { status: 400 }
      );
    }

    // Create bookmark
    const { data: bookmark, error: bookmarkError } = await supabaseAdmin
      .from('blog_bookmarks')
      .insert({
        blog_id: blogId,
        user_id: user.id,
      })
      .select('id')
      .single();

    if (bookmarkError) {
      console.error('Bookmark creation error:', bookmarkError);
      return NextResponse.json({ error: 'Failed to bookmark blog' }, { status: 500 });
    }

    return NextResponse.json({
      bookmarked: true,
      message: 'Blog bookmarked successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/blogs/[id]/bookmark exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/blogs/[id]/bookmark
 * Unbookmark a blog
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

    const { id: blogId } = params;

    // Remove bookmark
    const { error: deleteError } = await supabaseAdmin
      .from('blog_bookmarks')
      .delete()
      .eq('blog_id', blogId)
      .eq('user_id', user.id);

    if (deleteError) {
      console.error('Bookmark deletion error:', deleteError);
      return NextResponse.json({ error: 'Failed to unbookmark blog' }, { status: 500 });
    }

    return NextResponse.json({
      bookmarked: false,
      message: 'Blog unbookmarked successfully',
    });
  } catch (error: any) {
    console.error('DELETE /api/community/blogs/[id]/bookmark exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

