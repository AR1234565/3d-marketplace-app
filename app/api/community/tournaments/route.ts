import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { getUserFromRequest } from '@/lib/authServer';
import { checkAccess, isAdmin } from '@/lib/permissions';
import { z } from 'zod';
import { signAvatarPath } from '@/lib/avatarSignedUrl';

// Validation schemas
const CreateTournamentSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().max(5000).optional(),
  challenge_type: z.string().max(100).optional(),
  start_date: z.string().datetime(),
  end_date: z.string().datetime(),
  rewards: z.record(z.any()).optional(),
});

/**
 * GET /api/community/tournaments
 * List tournaments with filtering
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status'); // upcoming, active, completed, cancelled
    const challengeType = searchParams.get('challenge_type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50);
    const offset = (page - 1) * limit;

    // Build query
    let query = supabaseAdmin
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
      `, { count: 'exact' });

    if (status) {
      query = query.eq('status', status);
    }

    if (challengeType) {
      query = query.eq('challenge_type', challengeType);
    }

    query = query
      .order('start_date', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data: tournaments, error, count } = await query;

    if (error) {
      console.error('GET /api/community/tournaments error:', error);
      return NextResponse.json({ error: 'Failed to fetch tournaments' }, { status: 500 });
    }

    // Generate signed avatar URLs
    const tournamentsWithData = await Promise.all((tournaments || []).map(async (tournament: any) => {
      const avatarUrl = tournament.profiles?.avatar_url
        ? await signAvatarPath(tournament.profiles.avatar_url)
        : null;

      return {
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
        created_by: {
          id: tournament.profiles?.id || tournament.created_by,
          display_name: tournament.profiles?.display_name || 'Unknown',
          avatar_url: avatarUrl,
        },
      };
    }));

    return NextResponse.json({
      tournaments: tournamentsWithData,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error: any) {
    console.error('GET /api/community/tournaments exception:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/community/tournaments
 * Create a new tournament (MODERATOR+ only)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check permissions (MODERATOR+ can create tournaments)
    const accessCheck = await checkAccess(user.id, {
      requiredRole: 'MODERATOR',
      allowHigher: true,
    });

    if (!accessCheck.hasAccess) {
      return NextResponse.json({ error: 'Forbidden. Only moderators can create tournaments.' }, { status: 403 });
    }

    // Parse and validate request body
    const body = await req.json();
    const { success, data, error: validationError } = CreateTournamentSchema.safeParse(body);

    if (!success) {
      return NextResponse.json(
        { error: 'Invalid request data', details: validationError.issues },
        { status: 400 }
      );
    }

    const { title, description, challenge_type, start_date, end_date, rewards } = data;

    // Validate dates
    const start = new Date(start_date);
    const end = new Date(end_date);
    const now = new Date();

    if (start >= end) {
      return NextResponse.json({ error: 'End date must be after start date' }, { status: 400 });
    }

    // Prepare tournament data
    const tournamentData: any = {
      created_by: user.id,
      title: title.trim(),
      description: description?.trim() || null,
      challenge_type: challenge_type || null,
      start_date: start_date,
      end_date: end_date,
      status: start > now ? 'upcoming' : 'active',
      rewards: rewards || {},
    };

    // Insert tournament
    const { data: newTournament, error } = await supabaseAdmin
      .from('tournaments')
      .insert(tournamentData)
      .select('id')
      .single();

    if (error) {
      console.error('Error creating tournament:', error);
      return NextResponse.json({ error: 'Failed to create tournament', details: error.message }, { status: 500 });
    }

    // Log admin action
    await supabaseAdmin.from('admin_logs').insert({
      action: 'tournament_created',
      performed_by: user.id,
      target_type: 'tournament',
      target_id: newTournament.id,
      details: { title },
    });

    return NextResponse.json({ id: newTournament.id }, { status: 201 });
  } catch (error: any) {
    console.error('POST /api/community/tournaments exception:', error?.message || error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

