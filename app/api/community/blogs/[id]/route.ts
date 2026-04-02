import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { normalizeEmbeddedProfile } from '@/lib/embeddedProfile';

// Validation schemas
const UpdateBlogSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  content: z.string().min(10).max(50000).optional(),
  excerpt: z.string().max(500).optional(),
  category: z.enum(['news', 'tips', 'reviews', 'case_studies', 'video_tutorials']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  video_url: z.string().url().optional().or(z.literal('')),
  video_duration: z.number().int().min(0).optional(),
  thumbnail_url: z.string().url().optional().or(z.literal('')),
});

// Simple HTML sanitization
function sanitizeHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '');
}

// Calculate read time
function calculateReadTime(content: string): number {
  const words = content.replace(/<[^>]*>/g, '').split(/\s+/).length;
  return Math.ceil(words / 200);
}

/**
 * GET /api/community/blogs/[id]
 * Get a single blog with full details
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Get blog with author info
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select(`
        id,
        title,
        content,
        excerpt,
        category,
        status,
        video_url,
        video_duration,
        has_video,
        thumbnail_url,
        read_time_minutes,
        view_count,
        like_count,
        published_at,
        created_at,
        updated_at,
        author_id,
        moderation_status,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', id)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check if blog is rejected (hide from public)
    const user = await getUserFromRequest(req);
    const isAuthor = user && blog.author_id === user.id;
    if (blog.moderation_status === 'rejected' && !isAuthor) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Get tags
    const { data: tags } = await supabaseAdmin
      .from('blog_tags')
      .select('tag')
      .eq('blog_id', id);

    const authorProfile = normalizeEmbeddedProfile(blog.profiles);
    // Get author avatar
    const avatarUrl = authorProfile?.avatar_url
      ? await signAvatarPath(authorProfile.avatar_url)
      : null;

    // Check if current user has liked this blog
    let userLiked = false;
    if (user) {
      const { data: like } = await supabaseAdmin
        .from('comment_likes')
        .select('id')
        .eq('blog_id', id)
        .eq('user_id', user.id)
        .eq('reaction_type', 'like')
        .single();
      userLiked = !!like;
    }

    // Check if current user has bookmarked this blog
    let userBookmarked = false;
    if (user) {
      const { data: bookmark } = await supabaseAdmin
        .from('blog_bookmarks')
        .select('id')
        .eq('blog_id', id)
        .eq('user_id', user.id)
        .single();
      userBookmarked = !!bookmark;
    }

    return NextResponse.json({
      id: blog.id,
      title: blog.title,
      content: blog.content,
      excerpt: blog.excerpt,
      category: blog.category,
      status: blog.status,
      video_url: blog.video_url,
      video_duration: blog.video_duration,
      has_video: blog.has_video,
      thumbnail_url: blog.thumbnail_url,
      read_time_minutes: blog.read_time_minutes,
      view_count: blog.view_count,
      like_count: blog.like_count,
      published_at: blog.published_at,
      created_at: blog.created_at,
      updated_at: blog.updated_at,
      author: {
        id: authorProfile?.id || blog.author_id,
        display_name: authorProfile?.display_name || 'Unknown',
        avatar_url: avatarUrl,
      },
      tags: tags?.map(t => t.tag) || [],
      user_liked: userLiked,
      user_bookmarked: userBookmarked,
      is_author: isAuthor || false,
    });
  } catch (error: any) {
    console.error('GET /api/community/blogs/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/blogs/[id]
 * Update a blog (author or MODERATOR+ only)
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

    // Get blog to check ownership
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, author_id, status, published_at')
      .eq('id', id)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check permissions: author can update, MODERATOR+ can update any
    const isAuthor = blog.author_id === user.id;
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

    const validation = UpdateBlogSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title.trim();
    }
    if (validation.data.content !== undefined) {
      updateData.content = sanitizeHtml(validation.data.content);
      updateData.read_time_minutes = calculateReadTime(updateData.content);
    }
    if (validation.data.excerpt !== undefined) {
      updateData.excerpt = validation.data.excerpt ? sanitizeHtml(validation.data.excerpt) : null;
    }
    if (validation.data.category !== undefined) {
      updateData.category = validation.data.category;
    }

    // Status updates
    if (validation.data.status !== undefined) {
      updateData.status = validation.data.status;
      if (validation.data.status === 'published' && !blog.published_at) {
        updateData.published_at = new Date().toISOString();
      }
    }

    // Video fields
    if (validation.data.video_url !== undefined) {
      updateData.video_url = validation.data.video_url && validation.data.video_url.trim() 
        ? validation.data.video_url.trim() 
        : null;
      updateData.has_video = !!(updateData.video_url);
    }
    if (validation.data.video_duration !== undefined) {
      updateData.video_duration = validation.data.video_duration || null;
    }
    if (validation.data.thumbnail_url !== undefined) {
      updateData.thumbnail_url = validation.data.thumbnail_url && validation.data.thumbnail_url.trim()
        ? validation.data.thumbnail_url.trim()
        : null;
    }

    // Update blog
    const { data: updatedBlog, error: updateError } = await supabaseAdmin
      .from('community_blogs')
      .update(updateData)
      .eq('id', id)
      .select('id, title, updated_at')
      .single();

    if (updateError) {
      console.error('Blog update error:', updateError);
      return NextResponse.json({ error: 'Failed to update blog' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'blog_updated',
        performed_by: user.id,
        target_type: 'blog',
        target_id: id,
        details: { updates: updateData },
      });
    }

    return NextResponse.json({
      id: updatedBlog.id,
      title: updatedBlog.title,
      updated_at: updatedBlog.updated_at,
      message: 'Blog updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/blogs/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/blogs/[id]
 * Delete a blog (author or MODERATOR+ only)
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

    // Get blog to check ownership
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, author_id, title')
      .eq('id', id)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check permissions: author can delete, MODERATOR+ can delete any
    const isAuthor = blog.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete blog (CASCADE will handle related records)
    const { error: deleteError } = await supabaseAdmin
      .from('community_blogs')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Blog delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete blog' }, { status: 500 });
    }

    // Log moderation action if done by admin
    if (userIsAdmin && !isAuthor) {
      await supabaseAdmin.from('admin_logs').insert({
        action: 'blog_deleted',
        performed_by: user.id,
        target_type: 'blog',
        target_id: id,
        details: { blog_title: blog.title },
      });
    }

    return NextResponse.json({ message: 'Blog deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/blogs/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

