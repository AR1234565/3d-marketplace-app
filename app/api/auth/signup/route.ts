// app/api/auth/signup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createRequestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Prevent mass account creation from a single source.
const SIGNUP_WINDOW_MS = 60 * 60 * 1000;
const SIGNUP_MAX_ATTEMPTS = 5;

const SignupSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  userType: z.string().min(1),
  displayName: z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-zA-Z0-9\s\-_]+$/, "Display name can only contain letters, numbers, spaces, hyphens, and underscores")
    .optional(),
});

export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.auth.signup");
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(`signup:${ip}`, {
      windowMs: SIGNUP_WINDOW_MS,
      max: SIGNUP_MAX_ATTEMPTS,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please try again later." },
        { status: 429 }
      );
    }

    const parsed = SignupSchema.safeParse(await req.json());
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return NextResponse.json(
        { error: firstIssue?.message || "Invalid signup data" },
        { status: 400 }
      );
    }
    const { firstName, lastName, email, password, userType, displayName } = parsed.data;

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email for now
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        user_type: userType,
      },
    });

    if (authError) {
      return NextResponse.json(
        { error: authError.message },
        { status: 400 }
      );
    }

    // Create user profile in database
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authData.user.id,
        display_name: displayName || `${firstName} ${lastName}`.trim(),
        email,
        user_type: userType,
        display_name_set_during_signup: !!displayName, // true if displayName provided, false otherwise
        avatar_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select("*")
      .single();

    if (profileError) {
      // If profile creation fails, clean up the auth user
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);

      // Handle unique constraint violation for display_name
      if (profileError.code === '23505' && profileError.message.includes('display_name')) {
        return NextResponse.json(
          { error: "Display name is already taken. Please choose a different one." },
          { status: 400 }
        );
      }

      log.error("profile_create_failed", { err: profileError.message });
      return NextResponse.json(
        { error: "Failed to create user profile" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
        firstName,
        lastName,
        userType,
      },
    });
  } catch (e: any) {
    log.error("signup_failed", { err: e?.message });
    return NextResponse.json(
      { error: e.message || "Signup failed" },
      { status: 500 }
    );
  }
}
