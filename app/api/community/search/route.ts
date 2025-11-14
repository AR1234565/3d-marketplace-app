import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { z } from 'zod';

// Rate limiting
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_SEARCHES_PER_HOUR = 100;

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_SEARCHES_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_SEARCHES_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_SEARCHES_PER_HOUR - userLimit.count };
}

/**
 * GET /api/community/search
 * Full-text search across threads, blogs, and tutorials
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    
    // Rate limiting (only for authenticated users)
    if (user) {
      const rateLimit = checkRateLimit(user.id);
      if (!rateLimit.allowed) {
        return NextResponse.json(
          { error: 'Too many searches. Please try again later.' },
          { status: 429 }
        );
      }
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('q') || '';
    const contentType = searchParams.get('type') || 'all'; // all, thread, blog, tutorial
    const category = searchParams.get('category') || '';
    const authorId = searchParams.get('author') || '';
    const sortBy = searchParams.get('sort') || 'relevance'; // relevance, date, popularity
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Validate query length
    if (query.length > 200) {
      return NextResponse.json({ error: 'Search query too long (max 200 characters)' }, { status: 400 });
    }

    if (!query.trim()) {
      return NextResponse.json({ error: 'Search query required' }, { status: 400 });
    }

    const results: any = {
      threads: [],
      blogs: [],
      tutorials: [],
      total: 0,
    };

    // Search threads
    if (contentType === 'all' || contentType === 'thread') {
      let threadQuery = supabaseAdmin
        .from('community_threads')
        .select(`
          id,
          title,
          content,
          category,
          status,
          view_count,
          reply_count,
          like_count,
          created_at,
          author_id,
          profiles:author_id (
            id,
            display_name,
            avatar_url
          )
        `)
        .eq('status', 'open')
        .neq('moderation_status', 'rejected')
        .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
        .limit(limit);

      if (category) {
        threadQuery = threadQuery.eq('category', category);
      }
      if (authorId) {
        threadQuery = threadQuery.eq('author_id', authorId);
      }

      // Apply sorting
      if (sortBy === 'date') {
        threadQuery = threadQuery.order('created_at', { ascending: false });
      } else if (sortBy === 'popularity') {
        threadQuery = threadQuery.order('like_count', { ascending: false });
      } else {
        // Relevance: order by view_count + like_count + reply_count
        threadQuery = threadQuery.order('view_count', { ascending: false });
      }

      // Note: range is applied per content type, so we get limit results per type

      const { data: threads, error: threadError } = await threadQuery;

      if (!threadError && threads) {
        results.threads = threads.map((t: any) => ({
          id: t.id,
          type: 'thread',
          title: t.title,
          content: t.content.substring(0, 200) + (t.content.length > 200 ? '...' : ''),
          category: t.category,
          view_count: t.view_count,
          reply_count: t.reply_count,
          like_count: t.like_count,
          created_at: t.created_at,
          author: {
            id: t.profiles?.id || t.author_id,
            display_name: t.profiles?.display_name || 'Unknown',
            avatar_url: t.profiles?.avatar_url || null,
          },
        }));
        results.total += threads.length;
      }
    }

    // Search blogs
    if (contentType === 'all' || contentType === 'blog') {
      let blogQuery = supabaseAdmin
        .from('community_blogs')
        .select(`
          id,
          title,
          excerpt,
          content,
          category,
          status,
          view_count,
          like_count,
          published_at,
          created_at,
          author_id,
          profiles:author_id (
            id,
            display_name,
            avatar_url
          )
        `)
        .eq('status', 'published')
        .neq('moderation_status', 'rejected')
        .or(`title.ilike.%${query}%,excerpt.ilike.%${query}%,content.ilike.%${query}%`);

      if (category) {
        blogQuery = blogQuery.eq('category', category);
      }
      if (authorId) {
        blogQuery = blogQuery.eq('author_id', authorId);
      }

      if (sortBy === 'date') {
        blogQuery = blogQuery.order('published_at', { ascending: false });
      } else if (sortBy === 'popularity') {
        blogQuery = blogQuery.order('like_count', { ascending: false });
      } else {
        blogQuery = blogQuery.order('view_count', { ascending: false });
      }

      blogQuery = blogQuery.range(offset, offset + limit - 1);

      const { data: blogs, error: blogError } = await blogQuery;

      if (!blogError && blogs) {
        results.blogs = blogs.map((b: any) => ({
          id: b.id,
          type: 'blog',
          title: b.title,
          excerpt: b.excerpt || b.content.substring(0, 200) + (b.content.length > 200 ? '...' : ''),
          category: b.category,
          view_count: b.view_count,
          like_count: b.like_count,
          published_at: b.published_at,
          created_at: b.created_at,
          author: {
            id: b.profiles?.id || b.author_id,
            display_name: b.profiles?.display_name || 'Unknown',
            avatar_url: b.profiles?.avatar_url || null,
          },
        }));
        results.total += blogs.length;
      }
    }

    // Search tutorials
    if (contentType === 'all' || contentType === 'tutorial') {
      let tutorialQuery = supabaseAdmin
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
          created_at,
          author_id,
          profiles:author_id (
            id,
            display_name,
            avatar_url
          )
        `)
        .neq('moderation_status', 'rejected')
        .or(`title.ilike.%${query}%,description.ilike.%${query}%`);

      if (authorId) {
        tutorialQuery = tutorialQuery.eq('author_id', authorId);
      }

      if (sortBy === 'date') {
        tutorialQuery = tutorialQuery.order('created_at', { ascending: false });
      } else if (sortBy === 'popularity') {
        tutorialQuery = tutorialQuery.order('like_count', { ascending: false });
      } else {
        tutorialQuery = tutorialQuery.order('view_count', { ascending: false });
      }

      tutorialQuery = tutorialQuery.range(offset, offset + limit - 1);

      const { data: tutorials, error: tutorialError } = await tutorialQuery;

      if (!tutorialError && tutorials) {
        results.tutorials = tutorials.map((t: any) => ({
          id: t.id,
          type: 'tutorial',
          title: t.title,
          description: t.description || '',
          tutorial_type: t.tutorial_type,
          difficulty: t.difficulty,
          view_count: t.view_count,
          like_count: t.like_count,
          completion_count: t.completion_count,
          created_at: t.created_at,
          author: {
            id: t.profiles?.id || t.author_id,
            display_name: t.profiles?.display_name || 'Unknown',
            avatar_url: t.profiles?.avatar_url || null,
          },
        }));
        results.total += tutorials.length;
      }
    }

    return NextResponse.json({
      success: true,
      query,
      results,
      pagination: {
        page,
        limit,
        total: results.total,
      },
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

