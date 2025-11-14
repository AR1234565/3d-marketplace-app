import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * POST /api/community/tutorials/[id]/view
 * Increment view count for a tutorial (server-side only)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Verify tutorial exists
    const { data: tutorial, error: tutorialError } = await supabaseAdmin
      .from('tutorials')
      .select('id')
      .eq('id', id)
      .single();

    if (tutorialError || !tutorial) {
      return NextResponse.json({ error: 'Tutorial not found' }, { status: 404 });
    }

    // Increment view count (server-side only, no client control)
    const { data: currentTutorial } = await supabaseAdmin
      .from('tutorials')
      .select('view_count')
      .eq('id', id)
      .single();

    const { error: updateError } = await supabaseAdmin
      .from('tutorials')
      .update({ view_count: (currentTutorial?.view_count || 0) + 1 })
      .eq('id', id);

    if (updateError) {
      console.error('View count update error:', updateError);
      return NextResponse.json({ error: 'Failed to update view count' }, { status: 500 });
    }

    return NextResponse.json({ message: 'View count updated' });
  } catch (error: any) {
    console.error('POST /api/community/tutorials/[id]/view exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

