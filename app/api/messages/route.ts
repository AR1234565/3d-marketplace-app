import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { notifyNewMessage } from '@/lib/notificationHelpers';

// POST /api/messages - Send a message
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { conversationId, content, replyToMessageId } = body;

    if (!conversationId || !content || content.trim().length === 0) {
      return NextResponse.json({ error: 'conversationId and content are required' }, { status: 400 });
    }

    if (content.length > 5000) {
      return NextResponse.json({ error: 'Message too long (max 5000 characters)' }, { status: 400 });
    }

    // Verify user has access to conversation and check blocking
    const { data: conversation } = await supabaseAdmin
      .from('conversations')
      .select('id, conversation_type, user1_id, user2_id')
      .eq('id', conversationId)
      .single();

    if (!conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 });
    }

    // Check if user is blocked in direct conversations
    if (conversation.conversation_type === 'direct') {
      const otherUserId = conversation.user1_id === user.id ? conversation.user2_id : conversation.user1_id;
      
      // Check if other user blocked this user
      const { data: isBlocked } = await supabaseAdmin
        .from('user_blocks')
        .select('id')
        .eq('blocker_id', otherUserId)
        .eq('blocked_id', user.id)
        .single();

      if (isBlocked) {
        return NextResponse.json({ error: 'You are blocked by this user and cannot send messages' }, { status: 403 });
      }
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
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id)
        .eq('is_active', true)
        .single();

      if (!participant) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
    }

    // Validate reply target if provided
    if (replyToMessageId) {
      const { data: replyTarget } = await supabaseAdmin
        .from('messages')
        .select('id')
        .eq('id', replyToMessageId)
        .eq('conversation_id', conversationId)
        .single();

      if (!replyTarget) {
        return NextResponse.json({ error: 'Reply target message not found' }, { status: 404 });
      }
    }

    // Create message
    const { data: message, error: messageError } = await supabaseAdmin
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: content.trim(),
        reply_to_message_id: replyToMessageId || null,
      })
      .select(`
        *,
        sender:sender_id (id, display_name, avatar_url)
      `)
      .single();

    if (messageError) {
      console.error('Error creating message:', messageError);
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }

    // Create notification for recipient(s)
    // Get other participant in conversation
    if (conversation.conversation_type === 'direct') {
      const otherUserId = conversation.user1_id === user.id ? conversation.user2_id : conversation.user1_id;
      
      // Get sender name
      const { data: senderProfile } = await supabaseAdmin
        .from('profiles')
        .select('display_name, first_name, last_name')
        .eq('id', user.id)
        .single();
      
      const senderName = senderProfile?.display_name || `${senderProfile?.first_name} ${senderProfile?.last_name}` || 'Someone';
      
      await notifyNewMessage(otherUserId, user.id, conversationId, content, senderName);
    } else {
      // For group conversations, notify all active participants except sender
      const { data: participants } = await supabaseAdmin
        .from('conversation_participants')
        .select('user_id')
        .eq('conversation_id', conversationId)
        .eq('is_active', true)
        .neq('user_id', user.id);

      if (participants) {
        // Get sender name
        const { data: senderProfile } = await supabaseAdmin
          .from('profiles')
          .select('display_name, first_name, last_name')
          .eq('id', user.id)
          .single();
        
        const senderName = senderProfile?.display_name || `${senderProfile?.first_name} ${senderProfile?.last_name}` || 'Someone';

        // Notify each participant
        for (const participant of participants) {
          await notifyNewMessage(participant.user_id, user.id, conversationId, content, senderName);
        }
      }
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    console.error('Messages POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

