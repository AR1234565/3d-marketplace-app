import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';

// Validation schema
const AddTagSchema = z.object({
  tag: z.string().min(1).max(50),
});

/**
 * GET /api/community/blogs/[id]/tags
 * Get all tags for a blog
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: blogId } = params;

    // Verify blog exists
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id')
      .eq('id', blogId)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Get tags
    const { data: tags, error: tagsError } = await supabaseAdmin
      .from('blog_tags')
      .select('tag')
      .eq('blog_id', blogId)
      .order('tag', { ascending: true });

    if (tagsError) {
      console.error('Tags fetch error:', tagsError);
      return NextResponse.json({ error: 'Failed to fetch tags' }, { status: 500 });
    }

    return NextResponse.json({
      tags: tags?.map(t => t.tag) || [],
    });
  } catch (error: any) {
    console.error('GET /api/community/blogs/[id]/tags exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/blogs/[id]/tags
 * Add a tag to a blog (author or MODERATOR+ only)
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

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = AddTagSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { tag } = validation.data;

    // Get blog to check ownership
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, author_id')
      .eq('id', blogId)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check permissions: author or MODERATOR+ can add tags
    const isAuthor = blog.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Check current tag count (max 10 tags per blog)
    const { count: tagCount } = await supabaseAdmin
      .from('blog_tags')
      .select('*', { count: 'exact', head: true })
      .eq('blog_id', blogId);

    if (tagCount && tagCount >= 10) {
      return NextResponse.json(
        { error: 'Maximum 10 tags allowed per blog' },
        { status: 400 }
      );
    }

    // Normalize tag
    const normalizedTag = tag.trim().toLowerCase();

    // Check if tag already exists
    const { data: existingTag } = await supabaseAdmin
      .from('blog_tags')
      .select('tag')
      .eq('blog_id', blogId)
      .eq('tag', normalizedTag)
      .single();

    if (existingTag) {
      return NextResponse.json(
        { error: 'Tag already exists on this blog' },
        { status: 400 }
      );
    }

    // Add tag (trigger will normalize it)
    const { data: newTag, error: insertError } = await supabaseAdmin
      .from('blog_tags')
      .insert({
        blog_id: blogId,
        tag: normalizedTag,
      })
      .select('tag')
      .single();

    if (insertError) {
      console.error('Tag creation error:', insertError);
      return NextResponse.json({ error: 'Failed to add tag' }, { status: 500 });
    }

    return NextResponse.json({
      tag: newTag.tag,
      message: 'Tag added successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/blogs/[id]/tags exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/blogs/[id]/tags
 * Remove a tag from a blog (author or MODERATOR+ only)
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
    const { searchParams } = new URL(req.url);
    const tag = searchParams.get('tag');

    if (!tag) {
      return NextResponse.json({ error: 'Tag parameter required' }, { status: 400 });
    }

    // Get blog to check ownership
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id, author_id')
      .eq('id', blogId)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Check permissions: author or MODERATOR+ can remove tags
    const isAuthor = blog.author_id === user.id;
    const userIsAdmin = await isAdmin(user.id);

    if (!isAuthor && !userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Normalize tag
    const normalizedTag = tag.trim().toLowerCase();

    // Remove tag
    const { error: deleteError } = await supabaseAdmin
      .from('blog_tags')
      .delete()
      .eq('blog_id', blogId)
      .eq('tag', normalizedTag);

    if (deleteError) {
      console.error('Tag deletion error:', deleteError);
      return NextResponse.json({ error: 'Failed to remove tag' }, { status: 500 });
    }

    return NextResponse.json({ message: 'Tag removed successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/blogs/[id]/tags exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

