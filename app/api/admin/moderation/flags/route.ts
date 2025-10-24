import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

/**
 * POST: Create a content flag
 */
export async function POST(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting content flag creation request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    const body = await req.json();
    const { contentType, contentId, flagType, severity, description } = body;

    if (!contentType || !contentId || !flagType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!['model', 'comment', 'profile', 'tag'].includes(contentType)) {
      return NextResponse.json({ error: "Invalid content type" }, { status: 400 });
    }

    if (!['low', 'medium', 'high'].includes(severity || 'medium')) {
      return NextResponse.json({ error: "Invalid severity level" }, { status: 400 });
    }

    // Validate content exists based on type
    let contentExists = false;
    let contentTitle = '';

    if (contentType === 'model') {
      const { data: model, error: modelError } = await supabaseAdmin
        .from("models")
        .select("id, title")
        .eq("id", contentId)
        .single();
      
      if (!modelError && model) {
        contentExists = true;
        contentTitle = model.title;
      }
    } else if (contentType === 'comment') {
      const { data: comment, error: commentError } = await supabaseAdmin
        .from("model_comments")
        .select("id, content")
        .eq("id", contentId)
        .single();
      
      if (!commentError && comment) {
        contentExists = true;
        contentTitle = `Comment: ${comment.content.substring(0, 50)}...`;
      }
    } else if (contentType === 'profile') {
      const { data: profile, error: profileError } = await supabaseAdmin
        .from("profiles")
        .select("id, display_name")
        .eq("id", contentId)
        .single();
      
      if (!profileError && profile) {
        contentExists = true;
        contentTitle = `Profile: ${profile.display_name || 'Unknown'}`;
      }
    }

    if (!contentExists) {
      console.log("❌ [DEBUG] Content not found:", contentType, contentId);
      return NextResponse.json({ error: "Content not found" }, { status: 404 });
    }

    console.log("✅ [DEBUG] Content found:", contentTitle);

    // Create content flag
    const { data: flagData, error: flagError } = await supabaseAdmin
      .from("content_flags")
      .insert({
        content_id: contentId,
        content_type: contentType,
        flag_type: flagType,
        severity: severity || 'medium',
        description: description || null,
        flagged_by: user.id,
        status: 'open'
      })
      .select("id")
      .single();

    if (flagError) {
      console.log("❌ [DEBUG] Flag creation error:", flagError.message);
      return NextResponse.json({ error: flagError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Content flag created:", flagData.id);

    return NextResponse.json({
      success: true,
      flagId: flagData.id,
      contentType: contentType,
      contentId: contentId,
      flagType: flagType,
      severity: severity || 'medium'
    });
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to create content flag" }, { status: 500 });
  }
}

/**
 * GET: Get content flags (for moderators)
 */
export async function GET(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting content flags request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to view content flags
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      console.log("❌ [DEBUG] Profile error:", profileError.message);
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    console.log("✅ [DEBUG] User role:", profile.role);

    const callerRole = profile.role;
    const canViewFlags = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);
    
    if (!canViewFlags) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to view content flags");

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'open';
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const severity = searchParams.get('severity');

    console.log("🔍 [DEBUG] Query params:", { status, limit, offset, severity });

    // Build query for content flags
    let query = supabaseAdmin
      .from("content_flags")
      .select(`
        id,
        content_id,
        content_type,
        flag_type,
        severity,
        description,
        flagged_by,
        created_at,
        resolved_at,
        resolved_by,
        resolution_notes,
        status,
        models:content_id (
          id,
          title,
          description,
          status,
          owner_id,
          profiles:owner_id (
            id,
            display_name,
            email
          )
        ),
        profiles:flagged_by (
          id,
          display_name,
          email
        ),
        profiles:resolved_by (
          id,
          display_name,
          email
        )
      `)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Filter by severity if specified
    if (severity) {
      query = query.eq("severity", severity);
    }

    const { data: flags, error: flagsError } = await query;

    if (flagsError) {
      console.log("❌ [DEBUG] Flags query error:", flagsError.message);
      return NextResponse.json({ error: flagsError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found flags:", flags?.length || 0);

    // Get total count
    let countQuery = supabaseAdmin
      .from("content_flags")
      .select("*", { count: 'exact', head: true })
      .eq("status", status);

    if (severity) {
      countQuery = countQuery.eq("severity", severity);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.log("❌ [DEBUG] Count query error:", countError.message);
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Total count:", count);

    // Format response
    const formattedFlags = flags?.map(flag => ({
      id: flag.id,
      modelId: flag.content_id,
      flagType: flag.flag_type,
      severity: flag.severity,
      description: flag.description,
      status: flag.status,
      createdAt: flag.created_at,
      resolvedAt: flag.resolved_at,
      resolutionNotes: flag.resolution_notes,
      flaggedBy: flag.profiles && Array.isArray(flag.profiles) && flag.profiles.length > 0 ? {
        id: flag.profiles[0].id,
        name: flag.profiles[0].display_name,
        email: flag.profiles[0].email
      } : null,
      resolvedBy: flag.resolved_by ? {
        id: flag.resolved_by,
        name: 'Unknown',
        email: 'Unknown'
      } : null,
      model: {
        id: flag.models && Array.isArray(flag.models) && flag.models.length > 0 ? flag.models[0].id : null,
        title: flag.models && Array.isArray(flag.models) && flag.models.length > 0 ? flag.models[0].title : null,
        description: flag.models && Array.isArray(flag.models) && flag.models.length > 0 ? flag.models[0].description : null,
        status: flag.models && Array.isArray(flag.models) && flag.models.length > 0 ? flag.models[0].status : null,
        owner: {
          id: flag.models && Array.isArray(flag.models) && flag.models.length > 0 && flag.models[0].profiles && Array.isArray(flag.models[0].profiles) && flag.models[0].profiles.length > 0 ? flag.models[0].profiles[0].id : null,
          name: flag.models && Array.isArray(flag.models) && flag.models.length > 0 && flag.models[0].profiles && Array.isArray(flag.models[0].profiles) && flag.models[0].profiles.length > 0 ? flag.models[0].profiles[0].display_name : null,
          email: flag.models && Array.isArray(flag.models) && flag.models.length > 0 && flag.models[0].profiles && Array.isArray(flag.models[0].profiles) && flag.models[0].profiles.length > 0 ? flag.models[0].profiles[0].email : null
        }
      }
    })) || [];

    const response = {
      success: true,
      flags: formattedFlags,
      total: count || 0,
      limit,
      offset
    };

    console.log("✅ [DEBUG] Returning response with", formattedFlags.length, "flags");
    return NextResponse.json(response);
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch content flags" }, { status: 500 });
  }
}
