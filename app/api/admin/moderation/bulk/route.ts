import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createRequestLogger } from "@/lib/logger";

export const runtime = "nodejs";

const BulkOperationSchema = z.object({
  operation: z.enum(['approve', 'reject', 'assign', 'unassign']),
  items: z.array(z.string().uuid()).min(1),
  reason: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  assignedTo: z.string().uuid().optional().nullable(),
});

/**
 * POST: Perform bulk moderation operations
 */
export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, "api.admin.moderation.bulk");
  try {
    log.debug("bulk_request_start");

    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    // Check if caller has permission to perform bulk operations
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      log.error("bulk_profile_lookup_failed", { err: profileError.message });
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    const callerRole = profile.role;
    const canPerformBulkOps = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN'].includes(callerRole);

    if (!canPerformBulkOps) {
      log.warn("bulk_insufficient_permissions", { role: callerRole });
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const parsed = BulkOperationSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const { operation, items, reason, notes, assignedTo } = parsed.data;

    const now = new Date().toISOString();
    const results = [];

    log.debug("bulk_operation_start", { operation, itemCount: items.length });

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

    log.debug("bulk_operation_complete", { successCount, failureCount });

    return NextResponse.json({
      success: true,
      operation: operation,
      totalItems: items.length,
      successCount: successCount,
      failureCount: failureCount,
      results: results
    });
  } catch (e: any) {
    log.error("bulk_unexpected_error", { err: e?.message });
    return NextResponse.json({ error: e.message || "Failed to perform bulk operations" }, { status: 500 });
  }
}
