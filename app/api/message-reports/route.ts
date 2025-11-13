import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

// POST /api/message-reports - Report a message or user
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { conversationId, messageId, reportedUserId, reportType, description } = body;

    if (!reportedUserId || !reportType) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Validate report type
    const validTypes = ['spam', 'harassment', 'inappropriate_content', 'threats', 'impersonation', 'other'];
    if (!validTypes.includes(reportType)) {
      return NextResponse.json({ error: 'Invalid report type' }, { status: 400 });
    }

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
      console.error('Error creating report:', insertError);
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Report submitted successfully',
      reportId: report.id 
    });
  } catch (error) {
    console.error('Message reports POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET /api/message-reports - Get reports (for moderators)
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
      console.error('Error fetching reports:', error);
      return NextResponse.json({ error: 'Failed to fetch reports' }, { status: 500 });
    }

    return NextResponse.json({ reports: reports || [] });
  } catch (error) {
    console.error('Message reports GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

