import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

interface PendingInvitation {
  id: string;
  email: string;
  targetRole: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
  status: string;
  votes: {
    voter: string;
    vote: string;
    reason?: string;
  }[];
  createdAt: string;
  expiresAt: string;
}

interface PendingInvitationsResponse {
  invitations: PendingInvitation[];
  total: number;
}

/**
 * GET: Get pending role invitations
 * Query params: ?status=pending&limit=10&offset=0
 */
export async function GET(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting pending invitations request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to view invitations
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.log("❌ [DEBUG] Profile error:", profileError.message);
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    console.log("✅ [DEBUG] User role:", profile.role);

    const callerRole = profile.role;
    const canView = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canView) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to view invitations");

    // Check if role_invitations table exists
    const { data: invitations, error: inviteError } = await supabaseAdmin
      .from("role_invitations")
      .select("*")
      .limit(1);

    if (inviteError) {
      console.log("❌ [DEBUG] Role invitations table error:", inviteError.message);
      // Table doesn't exist or has issues
      return NextResponse.json({ 
        invitations: [], 
        total: 0,
        message: "Role invitations table not available yet"
      });
    }

    console.log("✅ [DEBUG] Role invitations table exists");

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'pending';
    const limit = parseInt(searchParams.get('limit') || '10');
    const offset = parseInt(searchParams.get('offset') || '0');

    console.log("🔍 [DEBUG] Query params:", { status, limit, offset });

    // Get invitations with inviter details
    const { data: invitationsData, error: invitationsError } = await supabaseAdmin
      .from("role_invitations")
      .select(`
        id,
        email,
        target_role,
        status,
        created_at,
        expires_at,
        invited_by,
        profiles!invited_by (
          id,
          display_name,
          email
        )
      `)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (invitationsError) {
      console.log("❌ [DEBUG] Invitations query error:", invitationsError.message);
      return NextResponse.json({ error: invitationsError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found invitations:", invitationsData?.length || 0);

    // Get total count
    const { count, error: countError } = await supabaseAdmin
      .from("role_invitations")
      .select("*", { count: 'exact', head: true })
      .eq("status", status);

    if (countError) {
      console.log("❌ [DEBUG] Count query error:", countError.message);
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Total count:", count);

    // Get votes for each invitation
    const invitationIds = invitationsData.map(inv => inv.id);
    const { data: votes, error: votesError } = await supabaseAdmin
      .from("role_votes")
      .select(`
        invitation_id,
        vote,
        reason,
        voter_id,
        profiles!voter_id (
          display_name,
          email
        )
      `)
      .in("invitation_id", invitationIds);

    if (votesError) {
      console.log("❌ [DEBUG] Votes query error:", votesError.message);
      return NextResponse.json({ error: votesError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found votes:", votes?.length || 0);

    // Group votes by invitation
    const votesByInvitation = votes.reduce((acc, vote: any) => {
      if (!acc[vote.invitation_id]) {
        acc[vote.invitation_id] = [];
      }
      acc[vote.invitation_id].push({
        voter: vote.profiles?.display_name || 'Unknown User',
        vote: vote.vote,
        reason: vote.reason
      });
      return acc;
    }, {} as Record<string, any[]>);

    // Format response
    const formattedInvitations: PendingInvitation[] = invitationsData.map((inv: any) => ({
      id: inv.id,
      email: inv.email,
      targetRole: inv.target_role,
      invitedBy: {
        id: inv.invited_by,
        name: inv.profiles?.display_name || 'Unknown User',
        email: inv.profiles?.email
      },
      status: inv.status,
      votes: votesByInvitation[inv.id] || [],
      createdAt: inv.created_at,
      expiresAt: inv.expires_at
    }));

    const response: PendingInvitationsResponse = {
      invitations: formattedInvitations,
      total: count || 0
    };

    console.log("✅ [DEBUG] Returning response with", formattedInvitations.length, "invitations");
    return NextResponse.json(response);
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch invitations" }, { status: 500 });
  }
}
