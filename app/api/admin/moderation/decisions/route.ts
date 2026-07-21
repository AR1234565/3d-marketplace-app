import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createRequestLogger } from "@/lib/logger";

export const runtime = "nodejs";

const DecisionSchema = z.object({
  moderationId: z.string().uuid(),
  decision: z.enum(['approve', 'reject', 'request_changes']),
  reason: z.string().min(1),
  notes: z.string().optional().nullable(),
});

/**
 * POST: Submit moderation decision
 */
export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.admin.moderation.decisions");
  try {
    log.debug("decision_request_start");

    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    log.debug("decision_user_found", { userId: user.id });

    // Check if caller has permission to make moderation decisions
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      log.error("decision_profile_lookup_failed", { err: profileError.message });
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    const callerRole = profile.role;
    const canMakeDecisions = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);

    if (!canMakeDecisions) {
      log.warn("decision_insufficient_permissions", { role: callerRole });
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const parsed = DecisionSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const { moderationId, decision, reason, notes } = parsed.data;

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
      log.error("decision_insert_failed", { err: decisionError.message });
      return NextResponse.json({ error: decisionError.message }, { status: 500 });
    }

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
      log.error("moderation_update_failed", { err: moderationError.message });
      return NextResponse.json({ error: moderationError.message }, { status: 500 });
    }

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
      }
    } catch (notificationError: any) {
      log.warn("decision_notification_failed", { err: notificationError?.message });
      // Don't fail the request if notification creation fails
    }

    // 4. If approved, update model status to LIVE (if not already)
    if (decision === 'approve') {
      const { error: modelError } = await supabaseAdmin
        .from("models")
        .update({ status: 'LIVE' })
        .eq("id", moderationData.model_id);

      if (modelError) {
        log.warn("decision_model_status_update_failed", { err: modelError.message });
        // Don't fail the request, just log the error
      }
    }

    // 5. If rejected, update model status to DRAFT
    if (decision === 'reject') {
      const { error: modelError } = await supabaseAdmin
        .from("models")
        .update({ status: 'DRAFT' })
        .eq("id", moderationData.model_id);

      if (modelError) {
        log.warn("decision_model_status_update_failed", { err: modelError.message });
        // Don't fail the request, just log the error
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
    log.error("decision_unexpected_error", { err: e?.message });
    return NextResponse.json({ error: e.message || "Failed to submit moderation decision" }, { status: 500 });
  }
}

/**
 * GET: Get moderation decision history
 */
export async function GET(req: NextRequest) {
  const log = createRequestLogger(req, "api.admin.moderation.decisions");
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if caller has permission to view moderation history
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      log.error("history_profile_lookup_failed", { err: profileError.message });
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    const callerRole = profile.role;
    const canViewHistory = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(callerRole);

    if (!canViewHistory) {
      log.warn("history_insufficient_permissions", { role: callerRole });
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');
    const moderatorId = searchParams.get('moderator_id');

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
      log.error("history_decisions_query_failed", { err: decisionsError.message });
      return NextResponse.json({ error: decisionsError.message }, { status: 500 });
    }

    // Get total count
    let countQuery = supabaseAdmin
      .from("moderation_decisions")
      .select("*", { count: 'exact', head: true });

    if (moderatorId) {
      countQuery = countQuery.eq("moderator_id", moderatorId);
    }

    const { count, error: countError } = await countQuery;

    if (countError) {
      log.error("history_count_query_failed", { err: countError.message });
      return NextResponse.json({ error: countError.message }, { status: 500 });
    }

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

    return NextResponse.json(response);
  } catch (e: any) {
    log.error("history_unexpected_error", { err: e?.message });
    return NextResponse.json({ error: e.message || "Failed to fetch moderation history" }, { status: 500 });
  }
}
