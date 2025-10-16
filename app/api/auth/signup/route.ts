// app/api/auth/signup/route.ts
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const { firstName, lastName, email, password, userType, displayName } = await req.json();

    if (!firstName || !lastName || !email || !password || !userType) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    // Validate display name if provided
    if (displayName) {
      if (displayName.length < 3 || displayName.length > 50) {
        return NextResponse.json(
          { error: "Display name must be between 3 and 50 characters" },
          { status: 400 }
        );
      }
      
      // Check for basic character validation (alphanumeric, spaces, hyphens, underscores)
      if (!/^[a-zA-Z0-9\s\-_]+$/.test(displayName)) {
        return NextResponse.json(
          { error: "Display name can only contain letters, numbers, spaces, hyphens, and underscores" },
          { status: 400 }
        );
      }
    }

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
        first_name: firstName,
        last_name: lastName,
        email,
        user_type: userType,
        display_name: displayName || null,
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
    return NextResponse.json(
      { error: e.message || "Signup failed" },
      { status: 500 }
    );
  }
}
