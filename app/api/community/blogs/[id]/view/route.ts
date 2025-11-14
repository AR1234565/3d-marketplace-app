import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * POST /api/community/blogs/[id]/view
 * Increment view count for a blog (server-side only)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Verify blog exists
    const { data: blog, error: blogError } = await supabaseAdmin
      .from('community_blogs')
      .select('id')
      .eq('id', id)
      .single();

    if (blogError || !blog) {
      return NextResponse.json({ error: 'Blog not found' }, { status: 404 });
    }

    // Increment view count (server-side only, no client control)
    const { error: updateError } = await supabaseAdmin.rpc('increment', {
      table_name: 'community_blogs',
      column_name: 'view_count',
      row_id: id,
    });

    // If RPC doesn't exist, use direct update
    if (updateError) {
      const { data: currentBlog } = await supabaseAdmin
        .from('community_blogs')
        .select('view_count')
        .eq('id', id)
        .single();

      const { error: directUpdateError } = await supabaseAdmin
        .from('community_blogs')
        .update({ view_count: (currentBlog?.view_count || 0) + 1 })
        .eq('id', id);

      if (directUpdateError) {
        console.error('View count update error:', directUpdateError);
        return NextResponse.json({ error: 'Failed to update view count' }, { status: 500 });
      }
    }

    return NextResponse.json({ message: 'View count updated' });
  } catch (error: any) {
    console.error('POST /api/community/blogs/[id]/view exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

