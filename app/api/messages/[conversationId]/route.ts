import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.messages");

interface RouteParams {
  params: {
    conversationId: string;
  };
}

// GET /api/messages/[conversationId] - Get messages in conversation
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    // Verify user has access to conversation
    const { data: conversation } = await supabaseAdmin
      .from('conversations')
      .select('id, conversation_type, user1_id, user2_id')
      .eq('id', params.conversationId)
      .single();

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Check access
    if (conversation.conversation_type === 'direct') {
      if (conversation.user1_id !== user.id && conversation.user2_id !== user.id) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    } else {
      // For group conversations, check participants
      const { data: participant } = await supabaseAdmin
        .from('conversation_participants')
        .select('id')
        .eq('conversation_id', params.conversationId)
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single();

      if (!participant) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    }

    // Get messages
    const { data: messages, error: messagesError } = await supabaseAdmin
      .from('messages')
      .select(`
        *,
        sender:sender_id (id, display_name, avatar_url)
      `)
      .eq('conversation_id', params.conversationId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (messagesError) {
      log.error('Error fetching messages:', { detail: messagesError });
      return NextResponse.json({ error: 'Failed to fetch messages' }, { status: 500 });
    }

    // Mark conversation as read
    await supabaseAdmin
      .from('conversations')
      .update({ is_read: true })
      .eq('id', params.conversationId);

    return NextResponse.json({
      messages: (messages || []).reverse(), // Reverse to show oldest first
      pagination: {
        page,
        limit,
        hasMore: messages.length === limit,
      },
    });
  } catch (error) {
    log.error('Messages GET error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

