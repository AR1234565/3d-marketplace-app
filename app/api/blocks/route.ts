import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.blocks");

const BlockUserSchema = z.object({
  blockedId: z.string().uuid(),
  reason: z.string().max(500).optional().nullable(),
});

// GET /api/blocks - Get blocked users
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: blocks, error } = await supabaseAdmin
      .from('user_blocks')
      .select(`
        id,
        blocked_id,
        reason,
        created_at,
        blocked_user:blocked_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('blocker_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      log.error('Error fetching blocks:', { detail: error });
      return NextResponse.json({ error: 'Failed to fetch blocks' }, { status: 500 });
    }

    return NextResponse.json({ blocks: blocks || [] });
  } catch (error) {
    log.error('Blocks GET error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/blocks - Block a user
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = BlockUserSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }
    const { blockedId, reason } = parsed.data;

    if (blockedId === user.id) {
      return NextResponse.json({ error: 'Invalid user ID' }, { status: 400 });
    }

    // Check if already blocked
    const { data: existing } = await supabaseAdmin
      .from('user_blocks')
      .select('id')
      .eq('blocker_id', user.id)
      .eq('blocked_id', blockedId)
      .single();

    if (existing) {
      return NextResponse.json({ error: 'User already blocked' }, { status: 400 });
    }

    // Block user
    const { error: insertError } = await supabaseAdmin
      .from('user_blocks')
      .insert({
        blocker_id: user.id,
        blocked_id: blockedId,
        reason: reason || null,
      });

    if (insertError) {
      log.error('Error blocking user:', { detail: insertError });
      return NextResponse.json({ error: 'Failed to block user' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'User blocked' });
  } catch (error) {
    log.error('Blocks POST error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

