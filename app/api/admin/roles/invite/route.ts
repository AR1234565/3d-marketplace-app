import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.roles.invite");

export const runtime = "nodejs";

const InviteRoleSchema = z.object({
  email: z.string().email(),
  targetRole: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'CREATOR', 'BUYER']),
  reason: z.string().optional(),
});

interface InviteRoleRequest {
  email: string;
  targetRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'CREATOR' | 'BUYER';
  reason?: string;
}

interface InviteRoleResponse {
  success: boolean;
  invitationId: string;
  message: string;
}

/**
 * POST: Send role invitation
 * Body: { email: string, targetRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR', reason?: string }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const parsed = InviteRoleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Email and target role are required" }, { status: 400 });
    }
    const { email, targetRole, reason }: InviteRoleRequest = parsed.data;

    // Check if caller has permission to invite users
    const callerRole = await getUserRole(user.id);
    
    // Role hierarchy for permission checking
    const roleHierarchy = {
      'BUYER': 0,
      'CREATOR': 1,
      'MODERATOR': 2,
      'ADMIN': 3,
      'SUPER_ADMIN': 4,
      'FOUNDER': 5
    };

    const callerLevel = roleHierarchy[callerRole as keyof typeof roleHierarchy] || 0;
    const targetLevel = roleHierarchy[targetRole as keyof typeof roleHierarchy] || 0;

    // Check if caller can invite to this specific role
    // FOUNDER: Can invite anyone to any role
    // SUPER_ADMIN: Can promote to ADMIN and MODERATOR, can demote from ADMIN and MODERATOR to CREATOR/BUYER
    // ADMIN: Can promote to MODERATOR, can demote from MODERATOR to CREATOR/BUYER
    // Others: Cannot invite anyone
    if (callerRole === 'FOUNDER') {
      // FOUNDER can invite anyone to any role
    } else if (callerRole === 'SUPER_ADMIN') {
      // For promotions: Can only promote to ADMIN and MODERATOR
      // For demotions: Can demote from ADMIN and MODERATOR to CREATOR/BUYER
      if (targetLevel >= 2) { // If promoting to ADMIN (3) or MODERATOR (2) or higher
        if (!['ADMIN', 'MODERATOR'].includes(targetRole)) {
          return NextResponse.json({ 
            error: "SUPER_ADMIN can only promote users to ADMIN or MODERATOR roles"
          }, { status: 403 });
        }
      }
      // For demotions (targetLevel < 2), we'll check later if the caller can demote from the current role
    } else if (callerRole === 'ADMIN') {
      // For promotions: Can only promote to MODERATOR
      // For demotions: Can demote from MODERATOR to CREATOR/BUYER
      if (targetLevel >= 2) { // If promoting to MODERATOR (2) or higher
        if (targetRole !== 'MODERATOR') {
          return NextResponse.json({ 
            error: "ADMIN can only promote users to MODERATOR role"
          }, { status: 403 });
        }
      }
      // For demotions (targetLevel < 2), we'll check later if the caller can demote from the current role
    } else {
      return NextResponse.json({ 
        error: "Insufficient permissions to invite users. Only FOUNDER, SUPER_ADMIN, and ADMIN can invite users."
      }, { status: 403 });
    }

    // Check if user already has an active invitation
    const { data: existingInvitation, error: checkError } = await supabaseAdmin
      .from("role_invitations")
      .select("id, status")
      .eq("email", email)
      .eq("status", "pending")
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      return NextResponse.json({ error: "Error checking existing invitations" }, { status: 500 });
    }

    if (existingInvitation) {
      return NextResponse.json({ 
        error: "User already has a pending invitation",
        invitationId: existingInvitation.id
      }, { status: 409 });
    }

    // Check if user already exists and has a role
    const { data: existingUser, error: userError } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("email", email)
      .single();

    if (userError && userError.code !== 'PGRST116') {
      return NextResponse.json({ error: "Error checking existing user" }, { status: 500 });
    }

    if (existingUser && existingUser.role) {
      const existingLevel = roleHierarchy[existingUser.role as keyof typeof roleHierarchy] || 0;
      
      // Check if this is a promotion or demotion
      if (targetLevel > existingLevel) {
        // PROMOTION: Check if caller can promote to this role
        if (callerLevel <= targetLevel) {
          return NextResponse.json({ 
            error: "You cannot promote users to your own level or higher"
          }, { status: 403 });
        }
      } else if (targetLevel < existingLevel) {
        // DEMOTION: Check if caller can demote this user
        if (callerLevel <= existingLevel) {
          return NextResponse.json({ 
            error: "You cannot demote users at your own level or higher"
          }, { status: 403 });
        }
        
        // Additional checks for specific role demotion permissions
        if (callerRole === 'SUPER_ADMIN') {
          if (!['ADMIN', 'MODERATOR'].includes(existingUser.role)) {
            return NextResponse.json({ 
              error: "SUPER_ADMIN can only demote users from ADMIN or MODERATOR roles"
            }, { status: 403 });
          }
          // SUPER_ADMIN can demote to CREATOR and BUYER
          if (!['CREATOR', 'BUYER'].includes(targetRole)) {
            return NextResponse.json({ 
              error: "SUPER_ADMIN can only demote users to CREATOR or BUYER roles"
            }, { status: 403 });
          }
        } else if (callerRole === 'ADMIN') {
          if (existingUser.role !== 'MODERATOR') {
            return NextResponse.json({ 
              error: "ADMIN can only demote users from MODERATOR role"
            }, { status: 403 });
          }
          // ADMIN can demote to CREATOR and BUYER
          if (!['CREATOR', 'BUYER'].includes(targetRole)) {
            return NextResponse.json({ 
              error: "ADMIN can only demote users to CREATOR or BUYER roles"
            }, { status: 403 });
          }
        }
      } else {
        // SAME LEVEL: Not allowed
        return NextResponse.json({ 
          error: "Cannot invite user to same role level",
          currentRole: existingUser.role,
          targetRole: targetRole
        }, { status: 409 });
      }
    }

    // Create invitation
    const { data: invitation, error: inviteError } = await supabaseAdmin
      .from("role_invitations")
      .insert({
        email,
        target_role: targetRole,
        invited_by: user.id,
        status: 'pending',
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 7 days
      })
      .select("id")
      .single();

    if (inviteError) {
      return NextResponse.json({ error: inviteError.message }, { status: 500 });
    }

    // Automatically add inviter's YES vote
    await supabaseAdmin
      .from("role_votes")
      .insert({
        invitation_id: invitation.id,
        voter_id: user.id,
        vote: 'approve',
        reason: reason || 'Invitation initiated by me'
      });

    // Log the invitation action
    await supabaseAdmin
      .from("admin_logs")
      .insert({
        action: "role_invitation_sent",
        performed_by: user.id,
        target_type: "role_invitation",
        target_id: invitation.id,
        details: {
          email,
          target_role: targetRole,
          reason: reason || null
        }
      });

    const response: InviteRoleResponse = {
      success: true,
      invitationId: invitation.id,
      message: `Invitation sent to ${email} for ${targetRole} role. Your automatic YES vote has been recorded. Unanimous approval from all eligible voters is required.`
    };

    return NextResponse.json(response);
  } catch (e: any) {
    log.error("Role invitation error:", { detail: e });
    return NextResponse.json({ error: e.message || "Failed to send invitation" }, { status: 500 });
  }
}
