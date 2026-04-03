import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { signPath } from "@/lib/signedUrl";
import { createRequestLogger } from "@/lib/logger";

export const runtime = "nodejs";

/**
 * GET: Get all users for admin management
 * Query params: ?limit=50&offset=0&role=all
 */
export async function GET(req: NextRequest) {
  const log = createRequestLogger(req, "api.admin.users");
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if caller has permission to view users
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      log.error("profile_lookup_failed", { err: profileError.message });
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    const callerRole = profile.role;
    const canViewUsers = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canViewUsers) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const roleFilter = searchParams.get('role') || 'all';

    let query = supabaseAdmin
      .from("profiles")
      .select(`
        id,
        email,
        role,
        avatar_url,
        display_name,
        created_at,
        is_active,
        last_active_at
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply role filter if specified
    if (roleFilter !== 'all') {
      query = query.eq("role", roleFilter);
    }

    const { data: users, error: usersError } = await query;

    if (usersError) {
      log.error("users_query_failed", { err: usersError.message });
      return NextResponse.json({ error: usersError.message }, { status: 500 });
    }

    // Get total count
    let countQuery = supabaseAdmin
      .from("profiles")
      .select("*", { count: 'exact', head: true });

    if (roleFilter !== 'all') {
      countQuery = countQuery.eq("role", roleFilter);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      log.error("users_count_failed", { err: countError.message });
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    // Format response with signed avatar URLs
    const formattedUsers = await Promise.all(users.map(async user => {
      let signedAvatarUrl = null;
      
      // Generate signed URL for avatar if it exists
      if (user.avatar_url) {
        try {
          signedAvatarUrl = await signPath(user.avatar_url);
        } catch {
          // Continue without avatar - not critical
        }
      }
      
      return {
        id: user.id,
        email: user.email,
        firstName: user.display_name?.split(' ')[0] || '',
        lastName: user.display_name?.split(' ').slice(1).join(' ') || '',
        role: user.role,
        avatar: signedAvatarUrl,
        createdAt: user.created_at,
        isActive: user.is_active,
        lastActiveAt: user.last_active_at
      };
    }));

    const response = {
      success: true,
      users: formattedUsers,
      total: count || 0,
      limit,
      offset
    };

    return NextResponse.json(response);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : "Failed to fetch users";
    log.error("unexpected_error", { err: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
