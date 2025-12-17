import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';

/**
 * GET /api/users/[userId]/community
 * Get user's community content (threads, blogs, tutorials)
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    const { userId } = params;

    if (!userId) {
      return NextResponse.json({ error: 'User ID required' }, { status: 400 });
    }

    // Verify user exists
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, display_name')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get user's threads
    const { data: threads, error: threadsError } = await supabaseAdmin
      .from('community_threads')
      .select(`
        id,
        title,
        category,
        status,
        view_count,
        reply_count,
        like_count,
        created_at,
        last_activity_at
      `)
      .eq('author_id', userId)
      .eq('status', 'open')
      .neq('moderation_status', 'rejected')
      .order('created_at', { ascending: false })
      .limit(10);

    // Get user's blogs
    const { data: blogs, error: blogsError } = await supabaseAdmin
      .from('community_blogs')
      .select(`
        id,
        title,
        excerpt,
        category,
        status,
        view_count,
        like_count,
        published_at,
        created_at
      `)
      .eq('author_id', userId)
      .eq('status', 'published')
      .neq('moderation_status', 'rejected')
      .order('published_at', { ascending: false })
      .limit(10);

    // Get user's tutorials
    const { data: tutorials, error: tutorialsError } = await supabaseAdmin
      .from('tutorials')
      .select(`
        id,
        title,
        description,
        tutorial_type,
        difficulty,
        view_count,
        like_count,
        completion_count,
        created_at
      `)
      .eq('author_id', userId)
      .neq('moderation_status', 'rejected')
      .order('created_at', { ascending: false })
      .limit(10);

    // Get stats
    const { count: threadsCount } = await supabaseAdmin
      .from('community_threads')
      .select('*', { count: 'exact', head: true })
      .eq('author_id', userId)
      .eq('status', 'open')
      .neq('moderation_status', 'rejected');

    const { count: blogsCount } = await supabaseAdmin
      .from('community_blogs')
      .select('*', { count: 'exact', head: true })
      .eq('author_id', userId)
      .eq('status', 'published')
      .neq('moderation_status', 'rejected');

    const { count: tutorialsCount } = await supabaseAdmin
      .from('tutorials')
      .select('*', { count: 'exact', head: true })
      .eq('author_id', userId)
      .neq('moderation_status', 'rejected');

    // Check if current user is following this user
    let isFollowing = false;
    if (user) {
      const { data: contact } = await supabaseAdmin
        .from('user_contacts')
        .select('id')
        .eq('user_id', user.id)
        .eq('contact_id', userId)
        .single();
      isFollowing = !!contact;
    }

    return NextResponse.json({
      success: true,
      threads: threads || [],
      blogs: blogs || [],
      tutorials: tutorials || [],
      stats: {
        threads: threadsCount || 0,
        blogs: blogsCount || 0,
        tutorials: tutorialsCount || 0,
      },
      isFollowing,
    });
  } catch (error) {
    console.error('Get user community content error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

