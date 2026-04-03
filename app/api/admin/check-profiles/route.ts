import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { getUserRole } from "@/lib/profiles";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import { createRequestLogger } from "@/lib/logger";

export async function GET(req: Request) {
  const log = createRequestLogger(req, "api.admin.check-profiles");
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    log.info("profiles_check_start");
    
    // Get the current profiles table structure
    const { data: profiles, error: profilesError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (profilesError) {
      log.error("profiles_fetch_failed", { err: profilesError.message });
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
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "check_failed";
    log.error("profiles_check_failed", { err: message });
    return NextResponse.json({ 
      error: message 
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const log = createRequestLogger(req, "api.admin.check-profiles");
  try {
    const maintenanceBlock = guardAdminMaintenanceOrNull();
    if (maintenanceBlock) return maintenanceBlock;

    // SECURITY: Require SUPER role authentication
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (role !== "SUPER") {
      return NextResponse.json({ error: "Insufficient permissions. SUPER role required." }, { status: 403 });
    }

    log.info("add_avatar_column_start");
    
    // Try to add the avatar_url column
    const { error: addColumnError } = await supabaseAdmin.rpc('exec_sql', {
      sql: 'ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url TEXT;'
    });
    
    if (addColumnError) {
      log.error("add_avatar_column_failed", { err: addColumnError.message });
      return NextResponse.json({ error: addColumnError.message }, { status: 500 });
    }
    
    return NextResponse.json({ 
      message: "Avatar URL column added successfully",
      success: true
    });
    
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "add_column_failed";
    log.error("add_avatar_column_exception", { err: message });
    return NextResponse.json({ 
      error: message 
    }, { status: 500 });
  }
}
