import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";

export const runtime = "nodejs";

/**
 * POST: Perform bulk moderation operations
 */
export async function POST(req: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Starting bulk moderation operations request");
    
    const user = await getUserFromRequest(req);
    if (!user) {
      console.log("❌ [DEBUG] No user found");
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    console.log("✅ [DEBUG] User found:", user.id);

    // Check if caller has permission to perform bulk operations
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
    const canPerformBulkOps = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);
    
    if (!canPerformBulkOps) {
      console.log("❌ [DEBUG] Insufficient permissions for role:", callerRole);
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    console.log("✅ [DEBUG] User has permission to perform bulk operations");

    const body = await req.json();
    const { operation, items, reason, notes } = body;

    if (!operation || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!['approve', 'reject', 'assign', 'unassign'].includes(operation)) {
      return NextResponse.json({ error: "Invalid operation" }, { status: 400 });
    }

    const now = new Date().toISOString();
    const results = [];

    console.log("🔍 [DEBUG] Performing bulk operation:", { operation, itemCount: items.length });

    // Process each item
    for (const itemId of items) {
      try {
        let result: { id: string; success: boolean; error: string | null } = { id: itemId, success: false, error: null };

        if (operation === 'approve') {
          // Bulk approve
          const { data, error } = await supabaseAdmin
            .from("content_moderation")
            .update({
              status: 'approved',
              decision: 'approve',
              decision_reason: reason || 'Bulk approved',
              notes: notes || null,
              reviewed_at: now,
              updated_at: now
            })
            .eq("id", itemId)
            .select("id, model_id")
            .single();

          if (error) {
            result.error = error.message;
          } else {
            result.success = true;
            // Also update model status to LIVE
            await supabaseAdmin
              .from("models")
              .update({ status: 'LIVE' })
              .eq("id", data.model_id);
          }
        } else if (operation === 'reject') {
          // Bulk reject
          const { data, error } = await supabaseAdmin
            .from("content_moderation")
            .update({
              status: 'rejected',
              decision: 'reject',
              decision_reason: reason || 'Bulk rejected',
              notes: notes || null,
              reviewed_at: now,
              updated_at: now
            })
            .eq("id", itemId)
            .select("id, model_id")
            .single();

          if (error) {
            result.error = error.message;
          } else {
            result.success = true;
            // Also update model status to DRAFT
            await supabaseAdmin
              .from("models")
              .update({ status: 'DRAFT' })
              .eq("id", data.model_id);
          }
        } else if (operation === 'assign') {
          // Bulk assign (requires assignedTo in body)
          const { assignedTo } = body;
          if (!assignedTo) {
            result.error = "assignedTo required for assign operation";
          } else {
            const { error } = await supabaseAdmin
              .from("content_moderation")
              .update({
                assigned_to: assignedTo,
                status: 'under_review',
                updated_at: now
              })
              .eq("id", itemId);

            if (error) {
              result.error = error.message;
            } else {
              result.success = true;
            }
          }
        } else if (operation === 'unassign') {
          // Bulk unassign
          const { error } = await supabaseAdmin
            .from("content_moderation")
            .update({
              assigned_to: null,
              status: 'pending',
              updated_at: now
            })
            .eq("id", itemId);

          if (error) {
            result.error = error.message;
          } else {
            result.success = true;
          }
        }

        results.push(result);
      } catch (itemError: any) {
        results.push({
          id: itemId,
          success: false,
          error: itemError.message
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    console.log("✅ [DEBUG] Bulk operation completed:", { successCount, failureCount });

    return NextResponse.json({
      success: true,
      operation: operation,
      totalItems: items.length,
      successCount: successCount,
      failureCount: failureCount,
      results: results
    });
  } catch (e: any) {
    console.error("❌ [DEBUG] Unexpected error:", e);
    return NextResponse.json({ error: e.message || "Failed to perform bulk operations" }, { status: 500 });
  }
}
