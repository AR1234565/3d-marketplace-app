import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";

export async function GET(req: Request) {
  try {
    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    // SECURITY: Only allow in development environment
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Profiles check not available in production" }, { status: 403 });
    }

    console.log('Checking profiles table structure...');
    
    // Get the current profiles table structure
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (profilesError) {
      console.error('Error fetching profiles:', profilesError);
      return NextResponse.json({ error: profilesError.message }, { status: 500 });
    }
    
    // Check if avatar_url column exists by trying to select it
    const { data: avatarTest, error: avatarError } = await supabaseAdmin
      .from('profiles')
      .select('avatar_url')
      .limit(1);
    
    const hasAvatarUrlColumn = !avatarError;
    
    return NextResponse.json({
      message: "Profiles table check completed",
      hasAvatarUrlColumn,
      avatarError: avatarError?.message || null,
      sampleProfile: profiles?.[0] || null,
      columns: profiles?.[0] ? Object.keys(profiles[0]) : []
    });
    
  } catch (error: any) {
    console.error("Error checking profiles table:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    // SECURITY: Only allow in development environment
    if (process.env.NODE_ENV === "production") {
      return NextResponse.json({ error: "Schema modification not available in production" }, { status: 403 });
    }

    console.log('Adding avatar_url column to profiles table...');
    
    // Try to add the avatar_url column
    const { error: addColumnError } = await supabaseAdmin.rpc('exec_sql', {
      sql: 'ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;'
    });
    
    if (addColumnError) {
      console.error('Error adding avatar_url column:', addColumnError);
      return NextResponse.json({ error: addColumnError.message }, { status: 500 });
    }
    
    return NextResponse.json({ 
      message: "Avatar URL column added successfully",
      success: true
    });
    
  } catch (error: any) {
    console.error("Error adding avatar_url column:", error);
    return NextResponse.json({ 
      error: error.message 
    }, { status: 500 });
  }
}
