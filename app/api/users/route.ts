import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.users");

// GET /api/users - Get list of users for messaging
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const search = url.searchParams.get('search');
    const limit = parseInt(url.searchParams.get('limit') || '50');

    // Build query
    let query = supabaseAdmin
      .from('profiles')
      .select('id, display_name, avatar_url, role, first_name, last_name, email')
      .neq('id', user.id) // Exclude current user
      .order('display_name', { ascending: true })
      .limit(limit);

    // If search query, filter
    if (search) {
      query = query.or(`display_name.ilike.%${search}%,email.ilike.%${search}%,first_name.ilike.%${search}%,last_name.ilike.%${search}%`);
    }

    const { data: users, error } = await query;

    if (error) {
      log.error('Error fetching users:', { detail: error });
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }

    // Remove sensitive data
    const safeUsers = (users || []).map(u => ({
      id: u.id,
      display_name: u.display_name,
      avatar_url: u.avatar_url,
      role: u.role,
      first_name: u.first_name,
      last_name: u.last_name,
    }));

    return NextResponse.json({ users: safeUsers });
  } catch (error) {
    log.error('Users GET error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

