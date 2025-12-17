import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

// Rate limiting helper
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const MAX_REQUESTS_PER_HOUR = 100;

function checkRateLimit(userId: string | null): { allowed: boolean; remaining: number } {
  if (!userId) {
    // Anonymous users have lower limits
    return { allowed: true, remaining: 50 };
  }

  const now = Date.now();
  const userLimit = rateLimitMap.get(userId);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimitMap.set(userId, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return { allowed: true, remaining: MAX_REQUESTS_PER_HOUR - 1 };
  }

  if (userLimit.count >= MAX_REQUESTS_PER_HOUR) {
    return { allowed: false, remaining: 0 };
  }

  userLimit.count++;
  return { allowed: true, remaining: MAX_REQUESTS_PER_HOUR - userLimit.count };
}

/**
 * GET /api/community/leaderboards
 * List leaderboards by type and period
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const leaderboardType = searchParams.get('type'); // threads, comments, likes, blogs, tutorials, etc.
    const period = searchParams.get('period') || 'all-time'; // daily, weekly, monthly, all-time
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 500); // Max 500

    // Validate period
    const validPeriods = ['daily', 'weekly', 'monthly', 'all-time'];
    if (!validPeriods.includes(period)) {
      return NextResponse.json({ error: 'Invalid period' }, { status: 400 });
    }

    // Build query
    let query = supabaseAdmin
      .from('leaderboards')
      .select(`
        id,
        leaderboard_type,
        user_id,
        score,
        rank,
        period,
        calculated_at,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('period', period)
      .order('rank', { ascending: true })
      .limit(limit);

    if (leaderboardType) {
      query = query.eq('leaderboard_type', leaderboardType);
    }

    const { data: leaderboard, error } = await query;

    if (error) {
      console.error('GET /api/community/leaderboards error:', error);
      return NextResponse.json({ error: 'Failed to fetch leaderboard' }, { status: 500 });
    }

    // Generate signed avatar URLs
    const leaderboardWithData = await Promise.all((leaderboard || []).map(async (entry: any) => {
      const avatarUrl = entry.profiles?.avatar_url
        ? await signAvatarPath(entry.profiles.avatar_url)
        : null;

      return {
        rank: entry.rank,
        user: {
          id: entry.profiles?.id || entry.user_id,
          display_name: entry.profiles?.display_name || 'Unknown',
          avatar_url: avatarUrl,
        },
        score: entry.score,
        leaderboard_type: entry.leaderboard_type,
        period: entry.period,
        calculated_at: entry.calculated_at,
      };
    }));

    return NextResponse.json({
      leaderboard: leaderboardWithData,
      type: leaderboardType || 'all',
      period,
      limit,
    });
  } catch (error: any) {
    console.error('GET /api/community/leaderboards exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

