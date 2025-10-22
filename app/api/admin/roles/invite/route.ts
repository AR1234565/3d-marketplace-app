import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";

export const runtime = "nodejs";

interface InviteRoleRequest {
  email: string;
  targetRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR';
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

    // Check if caller has permission to invite users
    const callerRole = await getUserRole(user.id);
    const canInvite = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canInvite) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { email, targetRole, reason }: InviteRoleRequest = await req.json();
    
    // Validate input
    if (!email || !targetRole) {
      return NextResponse.json({ error: "Email and target role are required" }, { status: 400 });
    }

    if (!['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(targetRole)) {
      return NextResponse.json({ error: "Invalid target role" }, { status: 400 });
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

    if (existingUser && existingUser.role && existingUser.role !== 'BUYER') {
      return NextResponse.json({ 
        error: "User already has a role",
        currentRole: existingUser.role
      }, { status: 409 });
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
      message: `Invitation sent to ${email} for ${targetRole} role`
    };

    return NextResponse.json(response);
  } catch (e: any) {
    console.error("Role invitation error:", e);
    return NextResponse.json({ error: e.message || "Failed to send invitation" }, { status: 500 });
  }
}
