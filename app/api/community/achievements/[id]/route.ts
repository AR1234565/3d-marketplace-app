import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * GET /api/community/achievements/[id]
 * Get a single achievement
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const { data: achievement, error } = await supabaseAdmin
      .from('achievements')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !achievement) {
      return NextResponse.json({ error: 'Achievement not found' }, { status: 404 });
    }

    return NextResponse.json(achievement);
  } catch (error: any) {
    console.error('GET /api/community/achievements/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

