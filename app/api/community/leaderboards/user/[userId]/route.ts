import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';

/**
 * GET /api/community/leaderboards/user/[userId]
 * Get user's leaderboard positions across all types
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    const { userId } = params;

    // Users can only view their own leaderboard data, or it's public
    // For now, we'll allow public access to leaderboard positions
    // You can add permission checks if needed

    // Get all leaderboard entries for this user
    const { data: entries, error } = await supabaseAdmin
      .from('leaderboards')
      .select(`
        id,
        leaderboard_type,
        score,
        rank,
        period,
        calculated_at
      `)
      .eq('user_id', userId)
      .order('period', { ascending: true })
      .order('leaderboard_type', { ascending: true });

    if (error) {
      console.error('GET /api/community/leaderboards/user/[userId] error:', error);
      return NextResponse.json({ error: 'Failed to fetch user leaderboard data' }, { status: 500 });
    }

    // Group by period and type
    const grouped: Record<string, Record<string, any>> = {};

    (entries || []).forEach(entry => {
      if (!grouped[entry.period]) {
        grouped[entry.period] = {};
      }
      grouped[entry.period][entry.leaderboard_type] = {
        score: entry.score,
        rank: entry.rank,
        calculated_at: entry.calculated_at,
      };
    });

    return NextResponse.json({
      user_id: userId,
      positions: grouped,
    });
  } catch (error: any) {
    console.error('GET /api/community/leaderboards/user/[userId] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

