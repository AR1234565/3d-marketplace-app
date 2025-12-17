import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { notifyBlogLiked } from '@/lib/notificationHelpers';

/**
 * POST /api/community/blogs/[id]/like
 * Toggle like on a blog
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

    const blogId = params.id;
    if (!blogId) {
      return NextResponse.json({ error: 'Blog ID required' }, { status: 400 });
    }

    // Check if blog exists
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, title, author_id, status, moderation_status')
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

    // Check if user already liked this blog
    const { data: existingReaction, error: checkError } = await supabaseAdmin
      .from('comment_likes')
      .select('id')
      .eq('user_id', user.id)
      .eq('blog_id', blogId)
      .eq('reaction_type', 'like')
      .single();

    let liked: boolean;

    if (existingReaction) {
      // Remove like
      const { error: deleteError } = await supabaseAdmin
        .from('comment_likes')
        .delete()
        .eq('user_id', user.id)
        .eq('blog_id', blogId)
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
          blog_id: blogId,
          reaction_type: 'like',
        });

      if (insertError) {
        console.error('Error adding like:', insertError);
        return NextResponse.json({ error: 'Failed to add like' }, { status: 500 });
      }

      liked = true;

      // Send notification when blog is liked
      try {
        const { data: userProfile } = await supabaseAdmin
          .from('profiles')
          .select('display_name')
          .eq('id', user.id)
          .single();

        const likerName = userProfile?.display_name || 'Someone';

        await notifyBlogLiked(
          blog.author_id,
          user.id,
          blogId,
          blog.title,
          likerName
        );
      } catch (notifError) {
        console.error('Error sending like notification:', notifError);
        // Don't fail the request if notification fails
      }
    }

    // Get updated blog like_count from database (trigger should have updated it)
    const { data: updatedBlog } = await supabaseAdmin
      .from('community_blogs')
      .select('like_count')
      .eq('id', blogId)
      .single();

    return NextResponse.json({
      liked,
      count: updatedBlog?.like_count || 0,
    });
  } catch (error: any) {
    console.error('Blog like toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

