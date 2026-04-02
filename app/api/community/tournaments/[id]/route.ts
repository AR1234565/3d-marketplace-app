import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';
import { normalizeEmbeddedProfile } from '@/lib/embeddedProfile';

// Validation schema
const UpdateTournamentSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  description: z.string().max(5000).optional(),
  challenge_type: z.string().max(100).optional(),
  start_date: z.string().datetime().optional(),
  end_date: z.string().datetime().optional(),
  status: z.enum(['upcoming', 'active', 'completed', 'cancelled']).optional(),
  rewards: z.record(z.any()).optional(),
});

/**
 * GET /api/community/tournaments/[id]
 * Get a single tournament with details
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // Get tournament with creator info
    const { data: tournament, error: tournamentError } = await supabaseAdmin
      .from('tournaments')
      .select(`
        id,
        title,
        description,
        challenge_type,
        start_date,
        end_date,
        status,
        rewards,
        created_at,
        updated_at,
        created_by,
        profiles:created_by (
          id,
          display_name,
          avatar_url
        )
      `)
      .eq('id', id)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    const creatorProfile = normalizeEmbeddedProfile(tournament.profiles);
    // Get author avatar
    const avatarUrl = creatorProfile?.avatar_url
      ? await signAvatarPath(creatorProfile.avatar_url)
      : null;

    // Get entry count
    const { count: entryCount } = await supabaseAdmin
      .from('tournament_entries')
      .select('*', { count: 'exact', head: true })
      .eq('tournament_id', id);

    return NextResponse.json({
      id: tournament.id,
      title: tournament.title,
      description: tournament.description,
      challenge_type: tournament.challenge_type,
      start_date: tournament.start_date,
      end_date: tournament.end_date,
      status: tournament.status,
      rewards: tournament.rewards,
      created_at: tournament.created_at,
      updated_at: tournament.updated_at,
      entry_count: entryCount || 0,
      created_by: {
        id: creatorProfile?.id || tournament.created_by,
        display_name: creatorProfile?.display_name || 'Unknown',
        avatar_url: avatarUrl,
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/tournaments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/community/tournaments/[id]
 * Update a tournament (MODERATOR+ only)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Check permissions: MODERATOR+ can update
    const userIsAdmin = await isAdmin(user.id);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get tournament
    const { data: tournament, error: tournamentError } = await supabaseAdmin
      .from('tournaments')
      .select('id')
      .eq('id', id)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Parse and validate request body
    let body;
    try {
      body = await req.json();
    } catch (parseError) {
      return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const validation = UpdateTournamentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const updateData: any = {};

    if (validation.data.title !== undefined) {
      updateData.title = validation.data.title.trim();
    }
    if (validation.data.description !== undefined) {
      updateData.description = validation.data.description?.trim() || null;
    }
    if (validation.data.challenge_type !== undefined) {
      updateData.challenge_type = validation.data.challenge_type || null;
    }
    if (validation.data.start_date !== undefined) {
      updateData.start_date = validation.data.start_date;
    }
    if (validation.data.end_date !== undefined) {
      updateData.end_date = validation.data.end_date;
    }
    if (validation.data.status !== undefined) {
      updateData.status = validation.data.status;
    }
    if (validation.data.rewards !== undefined) {
      updateData.rewards = validation.data.rewards;
    }

    // Update tournament
    const { data: updatedTournament, error: updateError } = await supabaseAdmin
      .from('tournaments')
      .update(updateData)
      .eq('id', id)
      .select('id, title, updated_at')
      .single();

    if (updateError) {
      console.error('Tournament update error:', updateError);
      return NextResponse.json({ error: 'Failed to update tournament' }, { status: 500 });
    }

    // Log admin action
    await supabaseAdmin.from('admin_logs').insert({
      action: 'tournament_updated',
      performed_by: user.id,
      target_type: 'tournament',
      target_id: id,
      details: { updates: updateData },
    });

    return NextResponse.json({
      id: updatedTournament.id,
      title: updatedTournament.title,
      updated_at: updatedTournament.updated_at,
      message: 'Tournament updated successfully',
    });
  } catch (error: any) {
    console.error('PATCH /api/community/tournaments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/community/tournaments/[id]
 * Delete a tournament (MODERATOR+ only)
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = params;

    // Check permissions: MODERATOR+ can delete
    const userIsAdmin = await isAdmin(user.id);
    if (!userIsAdmin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get tournament
    const { data: tournament, error: tournamentError } = await supabaseAdmin
      .from('tournaments')
      .select('id, title')
      .eq('id', id)
      .single();

    if (tournamentError || !tournament) {
      return NextResponse.json({ error: 'Tournament not found' }, { status: 404 });
    }

    // Delete tournament (CASCADE will handle related records)
    const { error: deleteError } = await supabaseAdmin
      .from('tournaments')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Tournament delete error:', deleteError);
      return NextResponse.json({ error: 'Failed to delete tournament' }, { status: 500 });
    }

    // Log admin action
    await supabaseAdmin.from('admin_logs').insert({
      action: 'tournament_deleted',
      performed_by: user.id,
      target_type: 'tournament',
      target_id: id,
      details: { tournament_title: tournament.title },
    });

    return NextResponse.json({ message: 'Tournament deleted successfully' });
  } catch (error: any) {
    console.error('DELETE /api/community/tournaments/[id] exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export function OPTIONS() {
  return new Response(null, { status: 204 });
}

