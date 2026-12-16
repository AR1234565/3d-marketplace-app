import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.blocks");

interface RouteParams {
  params: {
    blockedId: string;
  };
}

// DELETE /api/blocks/[blockedId] - Unblock user
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { error: deleteError } = await supabaseAdmin
      .from('user_blocks')
      .delete()
      .eq('blocker_id', user.id)
      .eq('blocked_id', params.blockedId);

    if (deleteError) {
      log.error('Error unblocking user:', { detail: deleteError });
      return NextResponse.json({ error: 'Failed to unblock user' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'User unblocked' });
  } catch (error) {
    log.error('Block DELETE error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

