import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";

export const runtime = "nodejs";

interface VoteRequest {
  invitationId: string;
  vote: 'approve' | 'reject';
  reason?: string;
}

interface VoteResponse {
  success: boolean;
  message: string;
  invitationStatus?: 'pending' | 'approved' | 'rejected';
}

/**
 * POST: Vote on role invitation
 * Body: { invitationId: string, vote: 'approve' | 'reject', reason?: string }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if caller has permission to vote
    const callerRole = await getUserRole(user.id);
    const canVote = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canVote) {
      return NextResponse.json({ error: "Insufficient permissions to vote" }, { status: 403 });
    }

    const { invitationId, vote, reason }: VoteRequest = await req.json();
    
    // Validate input
    if (!invitationId || !vote) {
      return NextResponse.json({ error: "Invitation ID and vote are required" }, { status: 400 });
    }

    if (!['approve', 'reject'].includes(vote)) {
      return NextResponse.json({ error: "Invalid vote. Must be 'approve' or 'reject'" }, { status: 400 });
    }

    // Get invitation details
    const { data: invitation, error: inviteError } = await supabaseAdmin
      .from("role_invitations")
      .select("*")
      .eq("id", invitationId)
      .single();

    if (inviteError || !invitation) {
      return NextResponse.json({ error: "Invitation not found" }, { status: 404 });
    }

    // Check if invitation is still pending
    if (invitation.status !== 'pending') {
      return NextResponse.json({ 
        error: "Invitation is no longer pending",
        invitationStatus: invitation.status
      }, { status: 409 });
    }

    // Check if invitation has expired
    if (new Date(invitation.expires_at) < new Date()) {
      // Update invitation status to expired
      await supabaseAdmin
        .from("role_invitations")
        .update({ status: 'expired' })
        .eq("id", invitationId);

      return NextResponse.json({ 
        error: "Invitation has expired",
        invitationStatus: 'expired'
      }, { status: 409 });
    }

    // Check if user has already voted
    const { data: existingVote, error: voteError } = await supabaseAdmin
      .from("role_votes")
      .select("id")
      .eq("invitation_id", invitationId)
      .eq("voter_id", user.id)
      .single();

    if (voteError && voteError.code !== 'PGRST116') {
      return NextResponse.json({ error: "Error checking existing vote" }, { status: 500 });
    }

    if (existingVote) {
      return NextResponse.json({ 
        error: "You have already voted on this invitation"
      }, { status: 409 });
    }

    // Insert vote
    const { data: newVote, error: insertError } = await supabaseAdmin
      .from("role_votes")
      .insert({
        invitation_id: invitationId,
        voter_id: user.id,
        vote,
        reason: reason || null
      })
      .select("id")
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    // Check if invitation should be approved or rejected based on votes
    const { data: votes, error: votesError } = await supabaseAdmin
      .from("role_votes")
      .select("vote")
      .eq("invitation_id", invitationId);

    if (votesError) {
      return NextResponse.json({ error: "Error counting votes" }, { status: 500 });
    }

    const approveVotes = votes.filter(v => v.vote === 'approve').length;
    const rejectVotes = votes.filter(v => v.vote === 'reject').length;

    let newStatus = 'pending';
    let statusMessage = '';

    // Simple majority rule - need at least 2 votes and majority approval
    if (approveVotes + rejectVotes >= 2) {
      if (approveVotes > rejectVotes) {
        newStatus = 'approved';
        statusMessage = 'Invitation approved by majority vote';
      } else {
        newStatus = 'rejected';
        statusMessage = 'Invitation rejected by majority vote';
      }
    }

    // Update invitation status if decision is made
    if (newStatus !== 'pending') {
      await supabaseAdmin
        .from("role_invitations")
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq("id", invitationId);

      // If approved, update user role
      if (newStatus === 'approved') {
        const { data: targetUser, error: userError } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("email", invitation.email)
          .single();

        if (!userError && targetUser) {
          await supabaseAdmin
            .from("profiles")
            .update({
              role: invitation.target_role,
              role_granted_by: user.id,
              role_granted_at: new Date().toISOString()
            })
            .eq("id", targetUser.id);
        }
      }
    }

    // Log the vote action
    await supabaseAdmin
      .from("admin_logs")
      .insert({
        action: "role_vote_cast",
        performed_by: user.id,
        target_type: "role_invitation",
        target_id: invitationId,
        details: {
          vote,
          reason: reason || null,
          invitation_status: newStatus
        }
      });

    const response: VoteResponse = {
      success: true,
      message: statusMessage || `Vote recorded. ${approveVotes} approve, ${rejectVotes} reject`,
      invitationStatus: newStatus as 'pending' | 'approved' | 'rejected'
    };

    return NextResponse.json(response);
  } catch (e: any) {
    console.error("Role vote error:", e);
    return NextResponse.json({ error: e.message || "Failed to cast vote" }, { status: 500 });
  }
}
