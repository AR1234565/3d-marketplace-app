import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.roles.demote");

export const runtime = "nodejs";

const DemoteSchema = z.object({
  userId: z.string().uuid(),
  newRole: z.enum(['BUYER', 'CREATOR']),
  reason: z.string().min(1),
});

interface DemoteRequest {
  userId: string;
  newRole: 'BUYER' | 'CREATOR';
  reason: string;
}

interface DemoteResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * POST: Demote user to lower role
 * Body: { userId: string, newRole: 'BUYER' | 'CREATOR', reason: string }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const parsed = DemoteSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "User ID, new role, and reason are required" }, { status: 400 });
    }
    const { userId, newRole, reason }: DemoteRequest = parsed.data;

    // Check if caller has permission to demote users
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

    // Get target user details first to check hierarchy
    const { data: targetUser, error: userError } = await supabaseAdmin
      .from("profiles")
      .select("id, email, role, display_name")
      .eq("id", userId)
      .single();

    if (userError || !targetUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const callerLevel = roleHierarchy[callerRole as keyof typeof roleHierarchy] || 0;
    const targetLevel = roleHierarchy[targetUser.role as keyof typeof roleHierarchy] || 0;
    const newLevel = roleHierarchy[newRole as keyof typeof roleHierarchy] || 0;

    // Only FOUNDER can directly demote anyone
    // Others must use invitation system for demotions
    if (callerRole !== 'FOUNDER') {
      return NextResponse.json({ 
        error: "Only FOUNDER can directly demote users. Other roles must use the invitation system for demotions.",
        suggestion: "Use the invitation system to initiate a demotion vote"
      }, { status: 403 });
    }

    // FOUNDER can only demote users below their level
    if (callerLevel <= targetLevel) {
      return NextResponse.json({ 
        error: "You cannot demote users at your own level or higher"
      }, { status: 403 });
    }

    // Check if user already has this role or lower
    if (targetLevel <= newLevel) {
      return NextResponse.json({ 
        error: "User already has this role or lower",
        currentRole: targetUser.role
      }, { status: 409 });
    }

    // Prevent demoting FOUNDER
    if (targetUser.role === 'FOUNDER') {
      return NextResponse.json({ 
        error: "Cannot demote FOUNDER role"
      }, { status: 403 });
    }

    // Update user role
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({
        role: newRole,
        role_granted_by: user.id,
        role_granted_at: new Date().toISOString()
      })
      .eq("id", userId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Log the demotion action
    await supabaseAdmin
      .from("admin_logs")
      .insert({
        action: "user_demoted",
        performed_by: user.id,
        target_type: "user",
        target_id: userId,
        details: {
          previous_role: targetUser.role,
          new_role: newRole,
          reason
        }
      });

    const response: DemoteResponse = {
      success: true,
      message: `User ${targetUser.email} demoted from ${targetUser.role} to ${newRole}`,
      user: {
        id: targetUser.id,
        email: targetUser.email,
        role: newRole
      }
    };

    return NextResponse.json(response);
  } catch (e: any) {
    log.error("User demotion error:", { detail: e });
    return NextResponse.json({ error: e.message || "Failed to demote user" }, { status: 500 });
  }
}
