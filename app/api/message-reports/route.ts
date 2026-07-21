import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { checkRateLimit } from '@/lib/rateLimit';
import { createRequestLogger } from '@/lib/logger';

const ReportTypeSchema = z.enum(['spam', 'harassment', 'inappropriate_content', 'threats', 'impersonation', 'other']);

const CreateMessageReportSchema = z.object({
  conversationId: z.string().uuid().optional().nullable(),
  messageId: z.string().uuid().optional().nullable(),
  reportedUserId: z.string().uuid(),
  reportType: ReportTypeSchema,
  description: z.string().max(2000).optional().nullable(),
});

const REPORT_WINDOW_MS = 60 * 60 * 1000;
const REPORT_MAX_PER_HOUR = 10;

// POST /api/message-reports - Report a message or user
export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, 'api.message-reports');
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimit = checkRateLimit(`message-reports:${user.id}`, {
      windowMs: REPORT_WINDOW_MS,
      max: REPORT_MAX_PER_HOUR,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many reports. Please try again later.' },
        { status: 429 }
      );
    }

    const parsed = CreateMessageReportSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Missing or invalid required fields' }, { status: 400 });
    }
    const { conversationId, messageId, reportedUserId, reportType, description } = parsed.data;

    // Create report
    const { data: report, error: insertError } = await supabaseAdmin
      .from('message_reports')
      .insert({
        reporter_id: user.id,
        conversation_id: conversationId || null,
        message_id: messageId || null,
        reported_user_id: reportedUserId,
        report_type: reportType,
        description: description || null,
        status: 'open',
        priority: reportType === 'threats' || reportType === 'harassment' ? 'urgent' : 'normal',
      })
      .select()
      .single();

    if (insertError) {
      log.error('report_create_failed', { err: insertError.message });
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Report submitted successfully',
      reportId: report.id
    });
  } catch (error: any) {
    log.error('message_reports_post_failed', { err: error?.message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET /api/message-reports - Get reports (for moderators)
export async function GET(req: NextRequest) {
  const log = createRequestLogger(req, 'api.message-reports');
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

    let query = supabaseAdmin
      .from('message_reports')
      .select(`
        *,
        reporter:reporter_id (id, display_name, avatar_url),
        reported_user:reported_user_id (id, display_name, avatar_url),
        conversation:conversation_id (id, conversation_type),
        assigned_moderator:assigned_to (id, display_name)
      `)
      .order('created_at', { ascending: false })
      .limit(50);

    if (status) query = query.eq('status', status);
    if (priority) query = query.eq('priority', priority);

    const { data: reports, error } = await query;

    if (error) {
      log.error('reports_fetch_failed', { err: error.message });
      return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
    }

    return NextResponse.json({ reports: reports || [] });
  } catch (error: any) {
    log.error('message_reports_get_failed', { err: error?.message });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

