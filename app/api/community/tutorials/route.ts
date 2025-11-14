import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

// Validation schemas
const CreateTutorialSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(5000).optional(),
  tutorial_type: z.enum(['text', 'video', 'hybrid']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  thumbnail_url: z.string().url().optional().or(z.literal('')),
  estimated_duration_minutes: z.number().int().min(1).optional(),
  status: z.enum(['draft', 'published', 'archived']).default('published'),
  tags: z.array(z.string().max(50)).max(10).optional().default([]),
});

// Rate limiting helper
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_TUTORIALS_PER_HOUR = 3;

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_TUTORIALS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_TUTORIALS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_TUTORIALS_PER_HOUR - userLimit.count };
}

/**
 * GET /api/community/tutorials
 * List tutorials with filtering, sorting, and pagination
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Filter parameters
    const tutorial_type = searchParams.get('tutorial_type');
    const difficulty = searchParams.get('difficulty');
    const status = searchParams.get('status') || 'published';
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'created_at';
    const order = searchParams.get('order') || 'desc';

    // Build query
    let query = supabaseAdmin
      .from('tutorials')
      .select(`
        id,
        title,
        description,
        tutorial_type,
        difficulty,
        thumbnail_url,
        estimated_duration_minutes,
        view_count,
        completion_count,
        like_count,
        status,
        created_at,
        updated_at,
        author_id,
        profiles:author_id (
          id,
          display_name,
          avatar_url
        )
      `, { count: 'exact' });

    // Apply filters - only show published tutorials that aren't rejected
    query = query.eq('status', status);
    query = query.neq('moderation_status', 'rejected');

    if (tutorial_type) {
      query = query.eq('tutorial_type', tutorial_type);
    }

    if (difficulty) {
      query = query.eq('difficulty', difficulty);
    }

    // Search in title and description
    if (search) {
      const searchTerm = search.trim().substring(0, 200);
      query = query.or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`);
    }

    // Apply sorting
    const validSorts = ['created_at', 'view_count', 'like_count', 'completion_count', 'updated_at'];
    const sortField = validSorts.includes(sort) ? sort : 'created_at';
    const sortOrder = order === 'asc' ? { ascending: true } : { ascending: false };

    query = query
      .order(sortField, sortOrder)
      .range(offset, offset + limit - 1);

    const { data: tutorials, error, count } = await query;

    if (error) {
      console.error('GET /api/community/tutorials error:', error);
      return NextResponse.json({ error: 'Failed to fetch tutorials' }, { status: 500 });
    }

    // Get tags for all tutorials
    const tutorialIds = tutorials?.map(t => t.id) || [];
    let tagsMap = new Map<string, string[]>();

    if (tutorialIds.length > 0) {
      const { data: tags } = await supabaseAdmin
        .from('tutorial_tags')
        .select('tutorial_id, tag')
        .in('tutorial_id', tutorialIds);

      tags?.forEach(tag => {
        if (!tagsMap.has(tag.tutorial_id)) {
          tagsMap.set(tag.tutorial_id, []);
        }
        tagsMap.get(tag.tutorial_id)!.push(tag.tag);
      });
    }

    // Generate signed avatar URLs and format response
    const tutorialsWithData = await Promise.all((tutorials || []).map(async (tutorial: any) => {
      const avatarUrl = tutorial.profiles?.avatar_url 
        ? await signAvatarPath(tutorial.profiles.avatar_url)
        : null;

      return {
        id: tutorial.id,
        title: tutorial.title,
        description: tutorial.description,
        tutorial_type: tutorial.tutorial_type,
        difficulty: tutorial.difficulty,
        thumbnail_url: tutorial.thumbnail_url,
        estimated_duration_minutes: tutorial.estimated_duration_minutes,
        view_count: tutorial.view_count,
        completion_count: tutorial.completion_count,
        like_count: tutorial.like_count,
        status: tutorial.status,
        created_at: tutorial.created_at,
        updated_at: tutorial.updated_at,
        author: {
          id: tutorial.profiles?.id || tutorial.author_id,
          display_name: tutorial.profiles?.display_name || 'Unknown',
          avatar_url: avatarUrl,
        },
        tags: tagsMap.get(tutorial.id) || [],
      };
    }));

    return NextResponse.json({
      tutorials: tutorialsWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/tutorials exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/tutorials
 * Create a new tutorial
 */
export async function POST(req: NextRequest) {
  try {
    // Authentication check
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions (BUYER+ can create tutorials)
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
    const { success, data, error: validationError } = CreateTutorialSchema.safeParse(body);

    if (!success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validationError.issues },
        { status: 400 }
      );
    }

    const { title, description, tutorial_type, difficulty, thumbnail_url, estimated_duration_minutes, status, tags } = data;

    // Prepare tutorial data
    const tutorialData: any = {
      author_id: user.id,
      title: title.trim(),
      description: description?.trim() || null,
      tutorial_type,
      difficulty: difficulty || null,
      thumbnail_url: thumbnail_url && thumbnail_url.trim() ? thumbnail_url.trim() : null,
      estimated_duration_minutes: estimated_duration_minutes || null,
      status: status || 'published',
      moderation_status: 'approved', // Flag-based: content is live by default
    };

    // Insert tutorial
    const { data: newTutorial, error } = await supabaseAdmin
      .from('tutorials')
      .insert(tutorialData)
      .select('id')
      .single();

    if (error) {
      console.error('Error creating tutorial:', error);
      return NextResponse.json({ error: 'Failed to create tutorial', details: error.message }, { status: 500 });
    }

    // Insert tags if provided
    if (tags && tags.length > 0) {
      const tagInserts = tags.map(tag => ({
        tutorial_id: newTutorial.id,
        tag: tag.toLowerCase().trim(),
      }));
      const { error: tagsError } = await supabaseAdmin.from('tutorial_tags').insert(tagInserts);
      if (tagsError) {
        console.error('Error inserting tags:', tagsError);
        // Log but don't fail the tutorial creation
      }
    }

    return NextResponse.json({ id: newTutorial.id }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/tutorials exception:', error?.message || error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

