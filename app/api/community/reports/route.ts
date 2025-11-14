import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { z } from 'zod';

// Rate limiting
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_REPORTS_PER_HOUR = 10;

function checkRateLimit(userId: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_REPORTS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_REPORTS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_REPORTS_PER_HOUR - userLimit.count };
}

// Validation schema
const ReportSchema = z.object({
  content_type: z.enum(['thread', 'thread_comment', 'blog', 'tutorial']),
  thread_id: z.string().uuid().optional(),
  thread_comment_id: z.string().uuid().optional(),
  blog_id: z.string().uuid().optional(),
  tutorial_id: z.string().uuid().optional(),
  report_type: z.enum([
    'spam',
    'harassment',
    'inappropriate_content',
    'threats',
    'impersonation',
    'off_topic',
    'trolling',
    'copyright',
    'plagiarism',
    'scam',
    'broken_content',
    'misinformation',
    'other'
  ]),
  description: z.string().max(1000).optional(),
});

/**
 * POST /api/community/reports
 * Submit a report for community content
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limiting
    const rateLimit = checkRateLimit(user.id);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many reports. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const validation = ReportSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.errors },
        { status: 400 }
      );
    }

    const { content_type, thread_id, thread_comment_id, blog_id, tutorial_id, report_type, description } = validation.data;

    // Validate that the correct ID is provided based on content_type
    if (content_type === 'thread' && !thread_id) {
      return NextResponse.json({ error: 'thread_id is required for thread reports' }, { status: 400 });
    }
    if (content_type === 'thread_comment' && !thread_comment_id) {
      return NextResponse.json({ error: 'thread_comment_id is required for comment reports' }, { status: 400 });
    }
    if (content_type === 'blog' && !blog_id) {
      return NextResponse.json({ error: 'blog_id is required for blog reports' }, { status: 400 });
    }
    if (content_type === 'tutorial' && !tutorial_id) {
      return NextResponse.json({ error: 'tutorial_id is required for tutorial reports' }, { status: 400 });
    }

    // Check if content exists and get author_id
    let authorId: string | null = null;
    let contentExists = false;

    if (content_type === 'thread' && thread_id) {
      const { data: thread } = await supabaseAdmin
        .from('community_threads')
        .select('author_id')
        .eq('id', thread_id)
        .single();
      if (thread) {
        authorId = thread.author_id;
        contentExists = true;
      }
    } else if (content_type === 'thread_comment' && thread_comment_id) {
      const { data: comment } = await supabaseAdmin
        .from('thread_comments')
        .select('author_id')
        .eq('id', thread_comment_id)
        .single();
      if (comment) {
        authorId = comment.author_id;
        contentExists = true;
      }
    } else if (content_type === 'blog' && blog_id) {
      const { data: blog } = await supabaseAdmin
        .from('community_blogs')
        .select('author_id')
        .eq('id', blog_id)
        .single();
      if (blog) {
        authorId = blog.author_id;
        contentExists = true;
      }
    } else if (content_type === 'tutorial' && tutorial_id) {
      const { data: tutorial } = await supabaseAdmin
        .from('tutorials')
        .select('author_id')
        .eq('id', tutorial_id)
        .single();
      if (tutorial) {
        authorId = tutorial.author_id;
        contentExists = true;
      }
    }

    if (!contentExists) {
      return NextResponse.json({ error: 'Content not found' }, { status: 404 });
    }

    // Prevent self-reporting
    if (authorId === user.id) {
      return NextResponse.json({ error: 'You cannot report your own content' }, { status: 400 });
    }

    // Check for duplicate report (same user, same content)
    const duplicateCheck = await supabaseAdmin
      .from('user_reports')
      .select('id')
      .eq('reporter_id', user.id)
      .eq('content_type', content_type)
      .eq(thread_id ? 'thread_id' : thread_comment_id ? 'thread_comment_id' : blog_id ? 'blog_id' : 'tutorial_id', 
          thread_id || thread_comment_id || blog_id || tutorial_id)
      .limit(1)
      .single();

    if (duplicateCheck.data) {
      return NextResponse.json({ error: 'You have already reported this content' }, { status: 400 });
    }

    // Determine priority based on report type
    const priority = (report_type === 'threats' || report_type === 'harassment') ? 'urgent' : 'normal';

    // Create report
    const reportData: any = {
      reporter_id: user.id,
      content_type,
      report_type,
      description: description?.trim() || null,
      status: 'pending',
      priority,
    };

    // Set the appropriate ID field
    if (thread_id) reportData.thread_id = thread_id;
    if (thread_comment_id) reportData.thread_comment_id = thread_comment_id;
    if (blog_id) reportData.blog_id = blog_id;
    if (tutorial_id) reportData.tutorial_id = tutorial_id;

    const { data: report, error: insertError } = await supabaseAdmin
      .from('user_reports')
      .insert(reportData)
      .select()
      .single();

    if (insertError) {
      console.error('Error creating report:', insertError);
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
    }

    // Log moderation action
    try {
      await supabaseAdmin.from('admin_logs').insert({
        admin_id: user.id,
        action: 'report_submitted',
        target_type: content_type,
        target_id: thread_id || thread_comment_id || blog_id || tutorial_id,
        details: { report_type, priority },
      });
    } catch (logError) {
      console.error('Error logging report submission:', logError);
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: 'Report submitted successfully',
      reportId: report.id,
      remaining: rateLimit.remaining,
    });
  } catch (error) {
    console.error('Community reports POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * GET /api/community/reports
 * Get reports (for moderators only)
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is moderator
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || !['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(profile.role)) {
      return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 });
    }

    const url = new URL(req.url);
    const status = url.searchParams.get('status');
    const priority = url.searchParams.get('priority');
    const content_type = url.searchParams.get('content_type');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = parseInt(url.searchParams.get('offset') || '0');

    let query = supabaseAdmin
      .from('user_reports')
      .select(`
        *,
        reporter:reporter_id (id, display_name, avatar_url),
        assigned_moderator:assigned_to (id, display_name)
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);
    if (priority) query = query.eq('priority', priority);
    if (content_type) query = query.eq('content_type', content_type);

    const { data: reports, error } = await query;

    if (error) {
      console.error('Error fetching reports:', error);
      return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
    }

    return NextResponse.json({ reports: reports || [] });
  } catch (error) {
    console.error('Community reports GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

