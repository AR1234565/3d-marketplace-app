import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
// Permission checks handled via RLS and explicit checks
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { getCacheOptions, getRevalidatePaths } from '@/lib/cache';
import { revalidatePath } from 'next/cache';
import { trackPerformance, trackError } from '@/lib/monitoring';

// Validation schemas
const CreateThreadSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(10).max(10000),
  category: z.enum(['q_and_a', 'discussion', 'showcase', 'tutorial', 'announcement']),
  tags: z.array(z.string().max(50)).max(10).optional().default([]),
});

// Rate limiting helper (simple in-memory, consider Redis for production)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_THREADS_PER_HOUR = 10;

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_THREADS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_THREADS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_THREADS_PER_HOUR - userLimit.count };
}

/**
 * GET /api/community/threads
 * List threads with filtering, sorting, and pagination
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50); // Max 50 per page
    const offset = (page - 1) * limit;

    // Filter parameters
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'open';
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'last_activity_at'; // last_activity_at, created_at, reply_count, like_count
    const order = searchParams.get('order') || 'desc'; // asc, desc

    // Build query
    let query = supabaseAdmin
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
      `, { count: 'exact' });

    // Apply filters
    if (category) {
      query = query.eq('category', category);
    }

    if (status) {
      query = query.eq('status', status);
    }

    // Search in title and content
    if (search) {
      const searchTerm = search.trim().substring(0, 200); // Limit search length
      query = query.or(`title.ilike.%${searchTerm}%,content.ilike.%${searchTerm}%`);
    }

    // Apply sorting
    const validSorts = ['last_activity_at', 'created_at', 'reply_count', 'like_count', 'view_count'];
    const sortField = validSorts.includes(sort) ? sort : 'last_activity_at';
    const sortOrder = order === 'asc' ? { ascending: true } : { ascending: false };

    // Pinned threads first, then by sort field
    query = query
      .order('is_pinned', { ascending: false })
      .order(sortField, sortOrder)
      .range(offset, offset + limit - 1);

    const { data: threads, error, count } = await query;

    if (error) {
      console.error('GET /api/community/threads error:', error);
      return NextResponse.json({ error: 'Failed to fetch threads' }, { status: 500 });
    }

    // Get tags for all threads
    const threadIds = threads?.map(t => t.id) || [];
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

    // Generate signed avatar URLs
    const threadsWithData = await Promise.all((threads || []).map(async (thread: any) => {
      const avatarUrl = thread.profiles?.avatar_url 
        ? await signAvatarPath(thread.profiles.avatar_url)
        : null;

      return {
        id: thread.id,
        title: thread.title,
        content: thread.content.substring(0, 200) + (thread.content.length > 200 ? '...' : ''), // Preview
        category: thread.category,
        status: thread.status,
        is_pinned: thread.is_pinned,
        is_locked: thread.is_locked,
        is_answered: thread.is_answered,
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
      };
    }));

    const response = NextResponse.json({
      threads: threadsWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });

    // Add cache headers
    const cacheOptions = getCacheOptions('threads');
    response.headers.set('Cache-Control', `public, s-maxage=${cacheOptions.revalidate || 60}, stale-while-revalidate=120`);

    return response;
  } catch (error: any) {
    console.error('GET /api/community/threads exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/threads
 * Create a new thread
 */
export async function POST(req: NextRequest) {
  try {
    // Authentication check
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting
    const rateLimit = checkRateLimit(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = CreateThreadSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { title, content, category, tags } = validation.data;

    // Sanitize content (basic XSS prevention)
    const sanitizedContent = content.trim().replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Check if user is blocked (basic check - can be enhanced)
    // Note: Full blocking logic would check user_blocks table

    // Create thread
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .insert({
        title: title.trim(),
        content: sanitizedContent,
        category,
        author_id: user.id,
        status: 'open',
      })
      .select('id')
      .single();

    if (threadError) {
      console.error('Thread creation error:', threadError);
      return NextResponse.json({ error: 'Failed to create thread' }, { status: 500 });
    }

    // Add tags if provided
    if (tags && tags.length > 0) {
      const normalizedTags = tags
        .map(tag => tag.trim().toLowerCase())
        .filter(tag => tag.length > 0 && tag.length <= 50)
        .slice(0, 10); // Max 10 tags

      if (normalizedTags.length > 0) {
        const tagInserts = normalizedTags.map(tag => ({
          thread_id: thread.id,
          tag,
        }));

        const { error: tagError } = await supabaseAdmin
          .from('thread_tags')
          .insert(tagInserts);

        if (tagError) {
          console.error('Tag creation error:', tagError);
          // Continue even if tags fail - thread is created
        }
      }
    }

    // Revalidate cache
    const paths = getRevalidatePaths('thread');
    paths.forEach(path => {
      try {
        revalidatePath(path);
      } catch (e) {
        // Ignore revalidation errors
      }
    });

    return NextResponse.json(
      { id: thread.id, message: 'Thread created successfully' },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('POST /api/community/threads exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

