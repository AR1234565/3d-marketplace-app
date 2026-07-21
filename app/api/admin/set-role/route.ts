import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";

export const runtime = "nodejs";

const SetRoleSchema = z.object({
  email: z.string().email(),
  role: z.enum(['CREATOR', 'SUPER']),
});

/**
 * POST: SUPER users can promote others to CREATOR or SUPER
 * Body: { email: string, role: "CREATOR" | "SUPER" }
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if caller is SUPER
    const callerRole = await getUserRole(user.id);
    if (callerRole !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const parsed = SetRoleSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or role" }, { status: 400 });
    }
    const { email, role } = parsed.data;

    // Find user by email in profiles table
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .single();
    
    if (profileError || !profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Update role in profiles table
    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ role })
      .eq("id", profile.id);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ 
      ok: true, 
      message: `User ${email} promoted to ${role}`,
      user: { email, role }
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to set role" }, { status: 500 });
  }
}
