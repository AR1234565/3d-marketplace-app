import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { createLogger } from "@/lib/logger";

const log = createLogger("api.admin.roles.promote");

export const runtime = "nodejs";

const PromoteSchema = z.object({
  userId: z.string().uuid(),
  newRole: z.enum(['SUPER_ADMIN', 'ADMIN', 'MODERATOR']),
  reason: z.string().min(1),
});

interface PromoteRequest {
  userId: string;
  newRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR';
  reason: string;
}

interface PromoteResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

/**
 * POST: Promote user to higher role
 * Body: { userId: string, newRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR', reason: string }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const parsed = PromoteSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "User ID, new role, and reason are required" }, { status: 400 });
    }
    const { userId, newRole, reason }: PromoteRequest = parsed.data;

    // Check if caller has permission to promote users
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

    // Check if caller can promote to this specific role
    // FOUNDER: Can promote anyone to any role
    // SUPER_ADMIN: Can promote to ADMIN and MODERATOR only
    // ADMIN: Can promote to MODERATOR only
    // Others: Cannot promote anyone
    if (callerRole === 'FOUNDER') {
      // FOUNDER can promote anyone
    } else if (callerRole === 'SUPER_ADMIN') {
      if (!['ADMIN', 'MODERATOR'].includes(newRole)) {
        return NextResponse.json({ 
          error: "SUPER_ADMIN can only promote users to ADMIN or MODERATOR roles"
        }, { status: 403 });
      }
    } else if (callerRole === 'ADMIN') {
      if (newRole !== 'MODERATOR') {
        return NextResponse.json({ 
          error: "ADMIN can only promote users to MODERATOR role"
        }, { status: 403 });
      }
    } else {
      return NextResponse.json({ 
        error: "Insufficient permissions to promote users. Only FOUNDER, SUPER_ADMIN, and ADMIN can promote users."
      }, { status: 403 });
    }

    // Caller must be higher level than the target role
    if (callerLevel <= newLevel) {
      return NextResponse.json({ 
        error: "You cannot promote users to your own level or higher"
      }, { status: 403 });
    }

    // Check if user already has this role or higher
    if (targetLevel >= newLevel) {
      return NextResponse.json({ 
        error: "User already has this role or higher",
        currentRole: targetUser.role
      }, { status: 409 });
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

    // Log the promotion action
    await supabaseAdmin
      .from("admin_logs")
      .insert({
        action: "user_promoted",
        performed_by: user.id,
        target_type: "user",
        target_id: userId,
        details: {
          previous_role: targetUser.role,
          new_role: newRole,
          reason
        }
      });

    const response: PromoteResponse = {
      success: true,
      message: `User ${targetUser.email} promoted from ${targetUser.role} to ${newRole}`,
      user: {
        id: targetUser.id,
        email: targetUser.email,
        role: newRole
      }
    };

    return NextResponse.json(response);
  } catch (e: any) {
    log.error("User promotion error:", { detail: e });
    return NextResponse.json({ error: e.message || "Failed to promote user" }, { status: 500 });
  }
}
