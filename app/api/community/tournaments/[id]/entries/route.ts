import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

// Validation schema
const SubmitEntrySchema = z.object({
  entry_model_id: z.string().uuid().optional(),
  score: z.number().int().min(0).optional(),
});

/**
 * GET /api/community/tournaments/[id]/entries
 * Get tournament entries/leaderboard
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: tournamentId } = params;
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 500);

    // Verify tournament exists
    const { data: tournament, error: tournamentError } = await supabaseAdmin
      .from('tournaments')
      .select('id, status, end_date')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Get entries ordered by score (descending)
    const { data: entries, error } = await supabaseAdmin
      .from('tournament_entries')
      .select(`
        id,
        user_id,
        entry_model_id,
        score,
        rank,
        entered_at,
        profiles:user_id (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('tournament_id', tournamentId)
      .order('score', { ascending: false })
      .order('entered_at', { ascending: true })
      .limit(limit);

    if (error) {
      console.error('GET /api/community/tournaments/[id]/entries error:', error);
      return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 });
    }

    // Generate signed avatar URLs
    const entriesWithData = await Promise.all((entries || []).map(async (entry: any, index: number) => {
      const avatarUrl = entry.profiles?.avatar_url
        ? await signAvatarPath(entry.profiles.avatar_url)
        : null;

      return {
        rank: entry.rank || index + 1,
        user: {
          id: entry.profiles?.id || entry.user_id,
          display_name: entry.profiles?.display_name || 'Unknown',
          avatar_url: avatarUrl,
        },
        entry_model_id: entry.entry_model_id,
        score: entry.score,
        entered_at: entry.entered_at,
      };
    }));

    return NextResponse.json({
      tournament_id: tournamentId,
      entries: entriesWithData,
      tournament_status: tournament.status,
    });
  } catch (error: any) {
    console.error('GET /api/community/tournaments/[id]/entries exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/tournaments/[id]/entries
 * Submit an entry to a tournament (authenticated users only, during active period)
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: tournamentId } = params;

    // Verify tournament exists and is active
    const { data: tournament, error: tournamentError } = await supabaseAdmin
      .from('tournaments')
      .select('id, status, start_date, end_date')
      .eq('id', tournamentId)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Check if tournament is active
    const now = new Date();
    const startDate = new Date(tournament.start_date);
    const endDate = new Date(tournament.end_date);

    if (tournament.status !== 'active' || now < startDate || now > endDate) {
      return NextResponse.json(
        { error: 'Tournament is not currently accepting entries' },
        { status: 400 }
      );
    }

    // Check if user already has an entry
    const { data: existingEntry } = await supabaseAdmin
      .from('tournament_entries')
      .select('id')
      .eq('tournament_id', tournamentId)
      .eq('user_id', user.id)
      .single();

    if (existingEntry) {
      return NextResponse.json(
        { error: 'You have already submitted an entry to this tournament' },
        { status: 400 }
      );
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = SubmitEntrySchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { entry_model_id, score } = validation.data;

    // If entry_model_id is provided, verify it belongs to the user
    if (entry_model_id) {
      const { data: model } = await supabaseAdmin
        .from('models')
        .select('id, owner_id')
        .eq('id', entry_model_id)
        .single();

      if (!model || model.owner_id !== user.id) {
        return NextResponse.json(
          { error: 'Model not found or does not belong to you' },
          { status: 403 }
        );
      }
    }

    // Create entry
    const { data: newEntry, error: insertError } = await supabaseAdmin
      .from('tournament_entries')
      .insert({
        tournament_id: tournamentId,
        user_id: user.id,
        entry_model_id: entry_model_id || null,
        score: score || 0,
      })
      .select('id')
      .single();

    if (insertError) {
      console.error('Entry creation error:', insertError);
      return NextResponse.json({ error: 'Failed to submit entry' }, { status: 500 });
    }

    return NextResponse.json({
      id: newEntry.id,
      message: 'Entry submitted successfully',
    }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/tournaments/[id]/entries exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

