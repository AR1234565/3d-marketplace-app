import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/community/achievements
 * List all available achievements
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const achievementType = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
    const offset = (page - 1) * limit;

    // Build query
    let query = supabaseAdmin
      .from('achievements')
      .select('*', { count: 'exact' });

    if (achievementType) {
      query = query.eq('achievement_type', achievementType);
    }

    query = query
      .order('points', { ascending: false })
      .order('name', { ascending: true })
      .range(offset, offset + limit - 1);

    const { data: achievements, error, count } = await query;

    if (error) {
      console.error('GET /api/community/achievements error:', error);
      return NextResponse.json({ error: 'Failed to fetch achievements' }, { status: 500 });
    }

    return NextResponse.json({
      achievements: achievements || [],
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/achievements exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

