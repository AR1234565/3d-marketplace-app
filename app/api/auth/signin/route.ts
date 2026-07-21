// app/api/auth/signin/route.ts
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabaseServer";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { createRequestLogger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const SigninSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Brute-force protection: no user id exists pre-auth, so limit by IP.
const SIGNIN_WINDOW_MS = 15 * 60 * 1000;
const SIGNIN_MAX_ATTEMPTS = 10;

export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.auth.signin");
  try {
    const ip = getClientIp(req);
    const rateLimit = checkRateLimit(`signin:${ip}`, {
      windowMs: SIGNIN_WINDOW_MS,
      max: SIGNIN_MAX_ATTEMPTS,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: "Too many signin attempts. Please try again later." },
        { status: 429 }
      );
    }

    const parsed = SigninSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }
    const { email, password } = parsed.data;

    const supabase = createSupabaseServerClient();

    // Sign in with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      return NextResponse.json(
        { error: authError.message },
        { status: 401 }
      );
    }

    // Get user profile
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    if (profileError) {
      log.error("profile_fetch_failed", { err: profileError.message });
      return NextResponse.json(
        { error: "Failed to fetch user profile" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: authData.user.id,
        email: authData.user.email,
        firstName: profileData.first_name,
        lastName: profileData.last_name,
        userType: profileData.user_type,
        avatar: profileData.avatar_url,
      },
      session: authData.session,
    });
  } catch (e: any) {
    log.error("signin_failed", { err: e?.message });
    return NextResponse.json(
      { error: e.message || "Signin failed" },
      { status: 500 }
    );
  }
}
