import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.roles.vote");

export const runtime = "nodejs";

const VoteSchema = z.object({
  invitationId: z.string().uuid(),
  vote: z.enum(['approve', 'reject']),
  reason: z.string().optional(),
});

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

    const parsed = VoteSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invitation ID and vote are required" }, { status: 400 });
    }
    const { invitationId, vote, reason }: VoteRequest = parsed.data;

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

    // Correct voting hierarchy logic - UNANIMOUS DECISION REQUIRED
    let newStatus = 'pending';
    let statusMessage = '';
    
    // Get all eligible voters for logging purposes
    let eligibleVoters: any[] | null = null;
    
    // FOUNDER has ultimate authority - single vote decides everything
    if (callerRole === 'FOUNDER') {
      if (vote === 'approve') {
        newStatus = 'approved';
        statusMessage = 'Invitation approved by FOUNDER (ultimate authority)';
      } else {
        newStatus = 'rejected';
        statusMessage = 'Invitation rejected by FOUNDER (ultimate authority)';
      }
    }
    // For SUPER_ADMIN/ADMIN votes, require UNANIMOUS approval
    else {
      // Get all eligible voters (FOUNDER + all SUPER_ADMINs + all ADMINs)
      const { data: eligibleVotersData, error: votersError } = await supabaseAdmin
        .from("profiles")
        .select("id, role")
        .in("role", ['FOUNDER', 'SUPER_ADMIN', 'ADMIN']);
      
      if (!votersError && eligibleVotersData) {
        eligibleVoters = eligibleVotersData;
        const totalEligibleVoters = eligibleVoters.length;
        const totalVotesCast = approveVotes + rejectVotes;
        
        log.debug(`🗳️ [DEBUG] Voting status: ${totalVotesCast}/${totalEligibleVoters} votes cast`);
        
        // Check if all eligible voters have voted
        if (totalVotesCast >= totalEligibleVoters) {
          // UNANIMOUS DECISION: ALL votes must be APPROVE
          if (rejectVotes === 0 && approveVotes === totalEligibleVoters) {
            newStatus = 'approved';
            statusMessage = `Invitation unanimously approved (${approveVotes}/${totalEligibleVoters} votes)`;
          } else {
            newStatus = 'rejected';
            statusMessage = `Invitation rejected - unanimous approval required but ${rejectVotes} vote(s) were against the proposal`;
          }
        } else {
          statusMessage = `Awaiting ${totalEligibleVoters - totalVotesCast} more votes (${totalVotesCast}/${totalEligibleVoters} cast)`;
        }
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
        log.debug("🎯 [DEBUG] Attempting to update user role for:", { details: [invitation.email, "to", invitation.target_role] });
        
        const { data: targetUser, error: userError } = await supabaseAdmin
          .from("profiles")
          .select("id, role")
          .eq("email", invitation.email)
          .single();

        if (userError) {
          log.error("❌ [DEBUG] Error finding target user:", { detail: userError.message });
        } else if (targetUser) {
          log.debug("✅ [DEBUG] Found target user:", { details: [targetUser.id, "current role:", targetUser.role] });
          
          const { error: updateError } = await supabaseAdmin
            .from("profiles")
            .update({
              role: invitation.target_role,
              role_granted_by: user.id,
              role_granted_at: new Date().toISOString()
            })
            .eq("id", targetUser.id);

          if (updateError) {
            log.error("❌ [DEBUG] Error updating user role:", { detail: updateError.message });
          } else {
            log.debug("✅ [DEBUG] Successfully updated user role to:", { detail: invitation.target_role });
          }
        }
      }
      // If rejected, log the rejection with professional message
      else if (newStatus === 'rejected') {
        log.debug("❌ [DEBUG] Role change rejected for:", { detail: invitation.email });
        
        // Log rejection reason for audit trail
        await supabaseAdmin
          .from("admin_logs")
          .insert({
            action: "role_change_rejected",
            performed_by: user.id,
            target_type: "role_invitation",
            target_id: invitationId,
            details: {
              email: invitation.email,
              target_role: invitation.target_role,
              reason: "Unanimous approval required but not achieved",
              vote_summary: {
                approve: approveVotes,
                reject: rejectVotes,
                total_eligible: eligibleVoters?.length || 0
              }
            }
          });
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
    log.error("Role vote error:", { detail: e });
    return NextResponse.json({ error: e.message || "Failed to cast vote" }, { status: 500 });
  }
}
