import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

/**
 * POST /api/community/threads/[id]/view
 * Increment thread view count (server-side only, no client manipulation)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Verify thread exists
    const { data: thread, error: threadError } = await supabaseAdmin
      .from('community_threads')
      .select('id, view_count')
      .eq('id', id)
      .single();

    if (threadError || !thread) {
      return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
    }

    // Increment view count (atomic operation)
    const { data: updatedThread, error: updateError } = await supabaseAdmin
      .from('community_threads')
      .update({ view_count: (thread.view_count || 0) + 1 })
      .eq('id', id)
      .select('view_count')
      .single();

    if (updateError) {
      console.error('View count update error:', updateError);
      return NextResponse.json({ error: 'Failed to update view count' }, { status: 500 });
    }

    return NextResponse.json({
      view_count: updatedThread.view_count,
    });
  } catch (error: any) {
    console.error('POST /api/community/threads/[id]/view exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

