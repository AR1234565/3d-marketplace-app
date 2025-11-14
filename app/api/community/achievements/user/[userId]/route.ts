import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

/**
 * GET /api/community/achievements/user/[userId]
 * Get user's achievements
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const { userId } = params;

    // Get user's achievements
    const { data: userAchievements, error } = await supabaseAdmin
      .from('user_achievements')
      .select(`
        id,
        achievement_id,
        earned_at,
        achievements:achievement_id (
          id,
          achievement_type,
          name,
          description,
          icon_url,
          points,
          requirements
        )
      `)
      .eq('user_id', userId)
      .order('earned_at', { ascending: false });

    if (error) {
      console.error('GET /api/community/achievements/user/[userId] error:', error);
      return NextResponse.json({ error: 'Failed to fetch user achievements' }, { status: 500 });
    }

    // Calculate stats
    const totalPoints = (userAchievements || []).reduce((sum, ua: any) => {
      return sum + (ua.achievements?.points || 0);
    }, 0);

    const achievementsByType: Record<string, number> = {};
    (userAchievements || []).forEach((ua: any) => {
      const type = ua.achievements?.achievement_type || 'other';
      achievementsByType[type] = (achievementsByType[type] || 0) + 1;
    });

    return NextResponse.json({
      user_id: userId,
      achievements: userAchievements || [],
      stats: {
        total_achievements: userAchievements?.length || 0,
        total_points: totalPoints,
        by_type: achievementsByType,
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/achievements/user/[userId] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

