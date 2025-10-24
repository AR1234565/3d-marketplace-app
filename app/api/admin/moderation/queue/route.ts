import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

/**
 * GET: Get moderation queue for moderators
 * Query params: ?status=pending&limit=20&offset=0&assigned_to=uuid
 */
export async function GET(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting moderation queue request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to view moderation queue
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
    const canViewModeration = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);
    
    if (!canViewModeration) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to view moderation queue");

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') || 'pending';
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    const assignedTo = searchParams.get('assigned_to');

    console.log("🔍 [DEBUG] Query params:", { status, limit, offset, assignedTo });

    // Build query for moderation queue
    let query = supabaseAdmin
      .from("content_moderation")
      .select(`
        id,
        content_id,
        content_type,
        status,
        priority,
        assigned_to,
        created_at,
        reviewed_at,
        decision,
        decision_reason,
        notes,
        models:content_id (
          id,
          title,
          description,
          price_cents,
          status,
          owner_id,
          created_at,
          profiles:owner_id (
            id,
            display_name,
            email
          )
        ),
        profiles:assigned_to (
          id,
          display_name,
          email
        )
      `)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Filter by assigned moderator if specified
    if (assignedTo) {
      query = query.eq("assigned_to", assignedTo);
    }

    const { data: moderationItems, error: moderationError } = await query;

    if (moderationError) {
      console.log("❌ [DEBUG] Moderation query error:", moderationError.message);
      return NextResponse.json({ error: moderationError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found moderation items:", moderationItems?.length || 0);

    // Get total count
    let countQuery = supabaseAdmin
      .from("content_moderation")
      .select("*", { count: 'exact', head: true })
      .eq("status", status);

    if (assignedTo) {
      countQuery = countQuery.eq("assigned_to", assignedTo);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.log("❌ [DEBUG] Count query error:", countError.message);
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Total count:", count);

    // Format response
    const formattedItems = moderationItems?.map((item: any) => ({
      id: item.id,
      modelId: item.model_id,
      status: item.status,
      priority: item.priority,
      assignedTo: item.assigned_to ? {
        id: item.profiles?.id,
        name: item.profiles?.display_name,
        email: item.profiles?.email
      } : null,
      createdAt: item.created_at,
      reviewedAt: item.reviewed_at,
      decision: item.decision,
      decisionReason: item.decision_reason,
      notes: item.notes,
      model: {
        id: item.models?.id,
        title: item.models?.title,
        description: item.models?.description,
        priceCents: item.models?.price_cents,
        status: item.models?.status,
        createdAt: item.models?.created_at,
        owner: {
          id: item.models?.profiles?.id,
          name: item.models?.profiles?.display_name,
          email: item.models?.profiles?.email
        }
      }
    })) || [];

    const response = {
      success: true,
      items: formattedItems,
      total: count || 0,
      limit,
      offset
    };

    console.log("✅ [DEBUG] Returning response with", formattedItems.length, "items");
    return NextResponse.json(response);
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch moderation queue" }, { status: 500 });
  }
}

/**
 * POST: Assign moderation item to moderator
 */
export async function POST(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting moderation assignment request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to assign moderation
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
    const canAssignModeration = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canAssignModeration) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to assign moderation");

    const body = await req.json();
    const { moderationId, assignedTo } = body;

    if (!moderationId || !assignedTo) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Update moderation assignment
    const { data, error } = await supabaseAdmin
      .from("content_moderation")
      .update({ 
        assigned_to: assignedTo,
        status: 'under_review',
        updated_at: new Date().toISOString()
      })
      .eq("id", moderationId)
      .select("id, assigned_to, status")
      .single();

    if (error) {
      console.log("❌ [DEBUG] Assignment error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Assignment successful:", data);

    return NextResponse.json({
      success: true,
      moderationId: data.id,
      assignedTo: data.assigned_to,
      status: data.status
    });
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to assign moderation" }, { status: 500 });
  }
}
