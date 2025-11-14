import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

// Validation schemas
const CreateBlogSchema = z.object({
  title: z.string().min(3).max(200),
  content: z.string().min(10).max(50000),
  excerpt: z.string().max(500).optional(),
  category: z.enum(['news', 'tips', 'reviews', 'case_studies', 'video_tutorials']).optional(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  video_url: z.string().url().optional().or(z.literal('')),
  video_duration: z.number().int().min(0).optional(),
  thumbnail_url: z.string().url().optional().or(z.literal('')),
  tags: z.array(z.string().max(50)).max(10).optional().default([]),
});

// Rate limiting helper
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_BLOGS_PER_HOUR = 5;

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_BLOGS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_BLOGS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_BLOGS_PER_HOUR - userLimit.count };
}

// Simple HTML sanitization (remove script tags)
function sanitizeHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '') // Remove event handlers
    .replace(/on\w+='[^']*'/gi, '');
}

// Calculate read time (average reading speed: 200 words per minute)
function calculateReadTime(content: string): number {
  const words = content.replace(/<[^>]*>/g, '').split(/\s+/).length;
  return Math.ceil(words / 200);
}

/**
 * GET /api/community/blogs
 * List blogs with filtering, sorting, and pagination
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Filter parameters
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'published';
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'published_at';
    const order = searchParams.get('order') || 'desc';

    // Build query
    let query = supabaseAdmin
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
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `, { count: 'exact' });

    // Apply filters - only show published blogs that aren't rejected
    query = query.eq('status', status);
    query = query.neq('moderation_status', 'rejected');

    if (category) {
      query = query.eq('category', category);
    }

    // Search in title, content, and excerpt
    if (search) {
      const searchTerm = search.trim().substring(0, 200);
      query = query.or(`title.ilike.%${searchTerm}%,content.ilike.%${searchTerm}%,excerpt.ilike.%${searchTerm}%`);
    }

    // Apply sorting
    const validSorts = ['published_at', 'created_at', 'view_count', 'like_count', 'updated_at'];
    const sortField = validSorts.includes(sort) ? sort : 'published_at';
    const sortOrder = order === 'asc' ? { ascending: true } : { ascending: false };

    query = query
      .order(sortField, sortOrder)
      .range(offset, offset + limit - 1);

    const { data: blogs, error, count } = await query;

    if (error) {
      console.error('GET /api/community/blogs error:', error);
      return NextResponse.json({ error: 'Failed to fetch blogs' }, { status: 500 });
    }

    // Get tags for all blogs
    const blogIds = blogs?.map(b => b.id) || [];
    let tagsMap = new Map<string, string[]>();

    if (blogIds.length > 0) {
      const { data: tags } = await supabaseAdmin
        .from('blog_tags')
        .select('blog_id, tag')
        .in('blog_id', blogIds);

      tags?.forEach(tag => {
        if (!tagsMap.has(tag.blog_id)) {
          tagsMap.set(tag.blog_id, []);
        }
        tagsMap.get(tag.blog_id)!.push(tag.tag);
      });
    }

    // Generate signed avatar URLs and format response
    const blogsWithData = await Promise.all((blogs || []).map(async (blog: any) => {
      const avatarUrl = blog.profiles?.avatar_url 
        ? await signAvatarPath(blog.profiles.avatar_url)
        : null;

      return {
        id: blog.id,
        title: blog.title,
        content: blog.excerpt || blog.content.substring(0, 300) + (blog.content.length > 300 ? '...' : ''),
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
          id: blog.profiles?.id || blog.author_id,
          display_name: blog.profiles?.display_name || 'Unknown',
          avatar_url: avatarUrl,
        },
        tags: tagsMap.get(blog.id) || [],
      };
    }));

    return NextResponse.json({
      blogs: blogsWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/blogs exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/blogs
 * Create a new blog
 */
export async function POST(req: NextRequest) {
  try {
    // Authentication check
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions (BUYER+ can create blogs)
    const accessCheck = await checkAccess(user.id, {
      requiredRole: 'BUYER',
      allowHigher: true,
    });

    if (!accessCheck.hasAccess) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Rate limiting
    const rateLimit = checkRateLimit(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.', remaining: rateLimit.remaining },
        { status: 429 }
      );
    }

    // Parse and validate request body
    const body = await req.json();
    const { success, data, error: validationError } = CreateBlogSchema.safeParse(body);

    if (!success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validationError.issues },
        { status: 400 }
      );
    }

    const { title, content, excerpt, category, status, video_url, video_duration, thumbnail_url, tags } = data;

    // Sanitize content
    const sanitizedContent = sanitizeHtml(content);
    const sanitizedExcerpt = excerpt ? sanitizeHtml(excerpt) : null;

    // Calculate read time
    const readTime = calculateReadTime(sanitizedContent);

    // Determine if has video
    const hasVideo = !!(video_url && video_url.trim());

    // Prepare blog data
    const blogData: any = {
      author_id: user.id,
      title: title.trim(),
      content: sanitizedContent,
      excerpt: sanitizedExcerpt,
      category: category || null,
      status: status || 'published',
      video_url: video_url && video_url.trim() ? video_url.trim() : null,
      video_duration: video_duration || null,
      has_video: hasVideo,
      thumbnail_url: thumbnail_url && thumbnail_url.trim() ? thumbnail_url.trim() : null,
      read_time_minutes: readTime,
      moderation_status: 'approved', // Flag-based: content is live by default
    };

    // Set published_at if status is published
    if (status === 'published') {
      blogData.published_at = new Date().toISOString();
    }

    // Insert blog
    const { data: newBlog, error } = await supabaseAdmin
      .from('community_blogs')
      .insert(blogData)
      .select('id')
      .single();

    if (error) {
      console.error('Error creating blog:', error);
      return NextResponse.json({ error: 'Failed to create blog', details: error.message }, { status: 500 });
    }

    // Insert tags if provided
    if (tags && tags.length > 0) {
      const tagInserts = tags.map(tag => ({
        blog_id: newBlog.id,
        tag: tag.toLowerCase().trim(),
      }));
      const { error: tagsError } = await supabaseAdmin.from('blog_tags').insert(tagInserts);
      if (tagsError) {
        console.error('Error inserting tags:', tagsError);
        // Log but don't fail the blog creation
      }
    }

    return NextResponse.json({ id: newBlog.id }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/blogs exception:', error?.message || error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

