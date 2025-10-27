import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

/**
 * POST: Submit moderation decision
 */
export async function POST(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting moderation decision request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to make moderation decisions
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
    const canMakeDecisions = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);
    
    if (!canMakeDecisions) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to make moderation decisions");

    const body = await req.json();
    const { moderationId, decision, reason, notes } = body;

    if (!moderationId || !decision || !reason) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!['approve', 'reject', 'request_changes'].includes(decision)) {
      return NextResponse.json({ error: "Invalid decision type" }, { status: 400 });
    }

    // Start transaction-like operations
    const now = new Date().toISOString();

    // 1. Create moderation decision record
    const { data: decisionData, error: decisionError } = await supabaseAdmin
      .from("moderation_decisions")
      .insert({
        moderation_id: moderationId,
        moderator_id: user.id,
        decision_type: decision,
        reason: reason,
        notes: notes || null
      })
      .select("id")
      .single();

    if (decisionError) {
      console.log("❌ [DEBUG] Decision creation error:", decisionError.message);
      return NextResponse.json({ error: decisionError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Decision record created:", decisionData.id);

    // 2. Update moderation status
    let newStatus = 'approved';
    if (decision === 'reject') {
      newStatus = 'rejected';
    } else if (decision === 'request_changes') {
      newStatus = 'changes_requested';
    }

    const { data: moderationData, error: moderationError } = await supabaseAdmin
      .from("content_moderation")
      .update({
        status: newStatus,
        decision: decision,
        decision_reason: reason,
        notes: notes || null,
        reviewed_at: now,
        updated_at: now
      })
      .eq("id", moderationId)
      .select("id, model_id, status")
      .single();

    if (moderationError) {
      console.log("❌ [DEBUG] Moderation update error:", moderationError.message);
      return NextResponse.json({ error: moderationError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Moderation status updated:", moderationData);

    // 3. Create notification for content creator
    try {
      // Get model owner information
      const { data: modelInfo } = await supabaseAdmin
        .from("models")
        .select("id, title, owner_id")
        .eq("id", moderationData.model_id)
        .single();

      if (modelInfo && modelInfo.owner_id) {
        // Determine notification type and title
        const notificationType = decision === 'approve' ? 'content_approved' : 
                               decision === 'reject' ? 'content_rejected' : 'moderation_decision';
        const notificationTitle = decision === 'approve' ? 
          `✅ Your model "${modelInfo.title}" was approved` :
          decision === 'reject' ?
          `❌ Your model "${modelInfo.title}" was rejected` :
          `📝 Changes requested for "${modelInfo.title}"`;

        const notificationMessage = decision === 'approve' ?
          "Your model has been reviewed and approved. It's now live on the marketplace!" :
          decision === 'reject' ?
          `Reason: ${reason}` :
          `Reason: ${reason}`;

        // Create notification for creator
        await supabaseAdmin.from("notifications").insert({
          user_id: modelInfo.owner_id,
          type: notificationType,
          title: notificationTitle,
          message: notificationMessage,
          link_url: `/marketplace/product/${modelInfo.id}`,
          metadata: {
            modelId: modelInfo.id,
            modelTitle: modelInfo.title,
            decision: decision,
            moderatorId: user.id,
            reason: reason
          }
        });

        console.log("✅ [DEBUG] Notification created for creator");
      }
    } catch (notificationError) {
      console.error("⚠️ [DEBUG] Failed to create notification:", notificationError);
      // Don't fail the request if notification creation fails
    }

    // 4. If approved, update model status to LIVE (if not already)
    if (decision === 'approve') {
      const { error: modelError } = await supabaseAdmin
        .from("models")
        .update({ status: 'LIVE' })
        .eq("id", moderationData.model_id);

      if (modelError) {
        console.log("⚠️ [DEBUG] Model status update error:", modelError.message);
        // Don't fail the request, just log the error
      } else {
        console.log("✅ [DEBUG] Model status updated to LIVE");
      }
    }

    // 5. If rejected, update model status to DRAFT
    if (decision === 'reject') {
      const { error: modelError } = await supabaseAdmin
        .from("models")
        .update({ status: 'DRAFT' })
        .eq("id", moderationData.model_id);

      if (modelError) {
        console.log("⚠️ [DEBUG] Model status update error:", modelError.message);
        // Don't fail the request, just log the error
      } else {
        console.log("✅ [DEBUG] Model status updated to DRAFT");
      }
    }

    return NextResponse.json({
      success: true,
      decisionId: decisionData.id,
      moderationId: moderationData.id,
      modelId: moderationData.model_id,
      status: moderationData.status,
      decision: decision
    });
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to submit moderation decision" }, { status: 500 });
  }
}

/**
 * GET: Get moderation decision history
 */
export async function GET(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting moderation history request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to view moderation history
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
    const canViewHistory = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);
    
    if (!canViewHistory) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to view moderation history");

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const moderatorId = searchParams.get('moderator_id');

    console.log("🔍 [DEBUG] Query params:", { limit, offset, moderatorId });

    // Build query for moderation history
    let query = supabaseAdmin
      .from("moderation_decisions")
      .select(`
        id,
        moderation_id,
        moderator_id,
        decision_type,
        reason,
        notes,
        created_at,
        content_moderation:moderation_id (
          id,
          model_id,
          status,
          priority,
          models:model_id (
            id,
            title,
            description,
            status
          )
        ),
        profiles:moderator_id (
          id,
          display_name,
          email
        )
      `)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Filter by moderator if specified
    if (moderatorId) {
      query = query.eq("moderator_id", moderatorId);
    }

    const { data: decisions, error: decisionsError } = await query;

    if (decisionsError) {
      console.log("❌ [DEBUG] Decisions query error:", decisionsError.message);
      return NextResponse.json({ error: decisionsError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Found decisions:", decisions?.length || 0);

    // Get total count
    let countQuery = supabaseAdmin
      .from("moderation_decisions")
      .select("*", { count: 'exact', head: true });

    if (moderatorId) {
      countQuery = countQuery.eq("moderator_id", moderatorId);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      console.log("❌ [DEBUG] Count query error:", countError.message);
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

    console.log("✅ [DEBUG] Total count:", count);

    // Format response
    const formattedDecisions = decisions?.map((decision: any) => ({
      id: decision.id,
      moderationId: decision.moderation_id,
      moderator: {
        id: decision.profiles?.id,
        name: decision.profiles?.display_name,
        email: decision.profiles?.email
      },
      decisionType: decision.decision_type,
      reason: decision.reason,
      notes: decision.notes,
      createdAt: decision.created_at,
      moderation: {
        id: decision.content_moderation?.id,
        modelId: decision.content_moderation?.model_id,
        status: decision.content_moderation?.status,
        priority: decision.content_moderation?.priority,
        model: {
          id: decision.content_moderation?.models?.id,
          title: decision.content_moderation?.models?.title,
          description: decision.content_moderation?.models?.description,
          status: decision.content_moderation?.models?.status
        }
      }
    })) || [];

    const response = {
      success: true,
      decisions: formattedDecisions,
      total: count || 0,
      limit,
      offset
    };

    console.log("✅ [DEBUG] Returning response with", formattedDecisions.length, "decisions");
    return NextResponse.json(response);
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to fetch moderation history" }, { status: 500 });
  }
}
