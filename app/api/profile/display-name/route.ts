import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const dynamic = "force-dynamic";

export async function PUT(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { displayName } = await req.json();

    if (!displayName) {
      return NextResponse.json(
        { error: "Display name is required" },
        { status: 400 }
      );
    }

    // Validate display name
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

    // Check if user can change display name (not set during signup)
    const { data: currentProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("display_name, display_name_set_during_signup")
      .eq("id", user.id)
      .single();

    if (profileError || !currentProfile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    // Check if user already set display name during signup
    if (currentProfile.display_name_set_during_signup) {
      return NextResponse.json(
        { error: "Display name cannot be changed as it was set during signup" },
        { status: 400 }
      );
    }

    // Check if display name is already taken
    const { data: existingUser, error: checkError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("display_name", displayName)
      .neq("id", user.id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
      return NextResponse.json(
        { error: "Failed to check display name availability" },
        { status: 500 }
      );
    }

    if (existingUser) {
      return NextResponse.json(
        { error: "Display name is already taken. Please choose a different one." },
        { status: 400 }
      );
    }

    // Update display name
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({
        display_name: displayName,
        display_name_set_during_signup: true, // Mark as set (one-time change)
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .select("display_name, display_name_set_during_signup")
      .single();

    if (updateError) {
      // Handle unique constraint violation
      if (updateError.code === '23505' && updateError.message.includes('display_name')) {
        return NextResponse.json(
          { error: "Display name is already taken. Please choose a different one." },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: "Failed to update display name" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      displayName: updatedProfile.display_name,
      message: "Display name updated successfully"
    });

  } catch (error: any) {
    console.error("Display name update error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Get current profile info
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("display_name, display_name_set_during_signup")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "Profile not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      displayName: profile.display_name,
      canChange: !profile.display_name_set_during_signup,
      setDuringSignup: profile.display_name_set_during_signup
    });

  } catch (error: any) {
    console.error("Display name get error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
