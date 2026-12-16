import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.conversations");

const CreateConversationSchema = z.object({
  userId: z.string().uuid().optional(),
  conversationType: z.enum(['direct', 'group']).optional().default('direct'),
  subject: z.string().max(200).optional(),
});

// GET /api/conversations - List user's conversations
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all conversations where user is participant
    const { data: conversations, error: convError } = await supabaseAdmin
      .from('conversations')
      .select(`
        *,
        user1:user1_id (id, display_name, avatar_url),
        user2:user2_id (id, display_name, avatar_url),
        participants:conversation_participants (
          user_id,
          is_active
        )
      `)
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (convError) {
      log.error('Error fetching conversations:', { detail: convError });
      return NextResponse.json({ error: 'Failed to fetch conversations' }, { status: 500 });
    }

    // Get last message for each conversation
    const conversationsWithMessages = await Promise.all((conversations || []).map(async (conv: any) => {
      const { data: lastMessage } = await supabaseAdmin
        .from('messages')
        .select('content, created_at, sender_id')
        .eq('conversation_id', conv.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      return {
        ...conv,
        lastMessage,
      };
    }));

    return NextResponse.json({ conversations: conversationsWithMessages });
  } catch (error) {
    log.error('Conversations GET error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/conversations - Create conversation
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = CreateConversationSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    const { userId, conversationType, subject } = parsed.data;

    if (conversationType === 'direct') {
      if (!userId || userId === user.id) {
        return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
      }

      // Check if conversation already exists
      const { data: existing } = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('conversation_type', 'direct')
        .or(`and(user1_id.eq.${user.id},user2_id.eq.${userId}),and(user1_id.eq.${userId},user2_id.eq.${user.id})`)
        .single();

      if (existing) {
        return NextResponse.json({ conversationId: existing.id }, { status: 200 });
      }

      // Create new conversation
      const { data: conversation, error: createError } = await supabaseAdmin
        .from('conversations')
        .insert({
          conversation_type: 'direct',
          user1_id: user.id,
          user2_id: userId,
        })
        .select('id')
        .single();

      if (createError) {
        log.error('Error creating conversation:', { detail: createError });
        return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
      }

      return NextResponse.json({ conversationId: conversation.id }, { status: 201 });
    }

    // For group conversations, create and add participants
    const { data: conversation, error: createError } = await supabaseAdmin
      .from('conversations')
      .insert({
        conversation_type: conversationType,
        subject,
      })
      .select('id')
      .single();

    if (createError) {
      log.error('Error creating conversation:', { detail: createError });
      return NextResponse.json({ error: 'Failed to create conversation' }, { status: 500 });
    }

    return NextResponse.json({ conversationId: conversation.id }, { status: 201 });
  } catch (error) {
    log.error('Conversations POST error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

