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

    // Enterprise-grade approach: Simple queries + application composition
    console.log("🔍 [DEBUG] Using enterprise-grade query approach");

    // Step 1: Get moderation items with basic data (fast, indexed query)
    let moderationQuery = supabaseAdmin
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
        notes
      `)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Filter by assigned moderator if specified
    if (assignedTo) {
      moderationQuery = moderationQuery.eq("assigned_to", assignedTo);
    }

    const { data: moderationItems, error: moderationError } = await moderationQuery;

    if (moderationError) {
      console.log("❌ [DEBUG] Moderation query error:", moderationError.message);
      return NextResponse.json({ error: moderationError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found moderation items:", moderationItems?.length || 0);

    // Step 2: Get related data separately (enterprise pattern)
    const assignedToIds = [...new Set(moderationItems?.map(m => m.assigned_to).filter(Boolean) || [])];
    const modelIds = moderationItems?.filter(m => m.content_type === 'model').map(m => m.content_id) || [];

    console.log("🔍 [DEBUG] Fetching related data:", { 
      assignedToIds: assignedToIds.length, 
      modelIds: modelIds.length 
    });

    // Step 3: Parallel data fetching (enterprise pattern)
    const [assignedProfilesData, modelsData] = await Promise.all([
      // Get assigned profiles
      assignedToIds.length > 0 ? supabaseAdmin
        .from("profiles")
        .select("id, display_name, email")
        .in("id", assignedToIds) : Promise.resolve({ data: [] }),
      
      // Get models data
      modelIds.length > 0 ? supabaseAdmin
        .from("models")
        .select(`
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
        `)
        .in("id", modelIds) : Promise.resolve({ data: [] })
    ]);

    console.log("✅ [DEBUG] Related data fetched:", {
      assignedProfiles: assignedProfilesData.data?.length || 0,
      models: modelsData.data?.length || 0
    });

    // Step 4: Compose response (application layer)
    const assignedProfilesMap = new Map(assignedProfilesData.data?.map(p => [p.id, p]) || []);
    const modelsMap = new Map(modelsData.data?.map(m => [m.id, m]) || []);

    const formattedItems = moderationItems?.map(item => {
      const model = modelsMap.get(item.content_id);
      const assignedProfile = assignedProfilesMap.get(item.assigned_to);

      return {
        id: item.id,
        modelId: item.content_id,
        status: item.status,
        priority: item.priority,
        assignedTo: assignedProfile ? {
          id: assignedProfile.id,
          name: assignedProfile.display_name,
          email: assignedProfile.email
        } : null,
        createdAt: item.created_at,
        reviewedAt: item.reviewed_at,
        decision: item.decision,
        decisionReason: item.decision_reason,
        notes: item.notes,
        model: model ? {
          id: model.id,
          title: model.title,
          description: model.description,
          priceCents: model.price_cents,
          status: model.status,
          createdAt: model.created_at,
          owner: model.profiles && Array.isArray(model.profiles) && model.profiles.length > 0 ? {
            id: model.profiles[0].id,
            name: model.profiles[0].display_name,
            email: model.profiles[0].email
          } : null
        } : null
      };
    }) || [];

    // Get total count (simple query)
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
