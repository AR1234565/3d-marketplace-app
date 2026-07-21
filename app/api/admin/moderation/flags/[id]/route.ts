import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getUserFromRequest } from "@/lib/authServer";
import { createRequestLogger } from "@/lib/logger";

export const runtime = "nodejs";

const UpdateFlagSchema = z.object({
  status: z.enum(['in_review', 'resolved', 'dismissed']),
  resolutionNotes: z.string().max(2000).optional().nullable(),
});

/**
 * PATCH: Transition a content flag through the moderation workflow
 * (investigate -> in_review, then resolve/dismiss with a resolution note).
 * Notifies the original flagger of the outcome, mirroring the confirmation
 * notification already sent when the flag was created.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const log = createRequestLogger(req, "api.admin.moderation.flags.id");
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profileError) {
      log.error("flag_update_profile_lookup_failed", { err: profileError.message });
      return NextResponse.json({ error: "Failed to get user role" }, { status: 500 });
    }

    const canModerate = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(profile.role);
    if (!canModerate) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const parsed = UpdateFlagSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    const { status, resolutionNotes } = parsed.data;

    const { data: flag, error: flagError } = await supabaseAdmin
      .from("content_flags")
      .select("id, content_id, content_type, flag_type, flagged_by, status")
      .eq("id", params.id)
      .single();

    if (flagError || !flag) {
      return NextResponse.json({ error: "Flag not found" }, { status: 404 });
    }

    const isTerminal = status === 'resolved' || status === 'dismissed';
    const updateData: Record<string, unknown> = { status };
    if (isTerminal) {
      updateData.resolved_by = user.id;
      updateData.resolved_at = new Date().toISOString();
      updateData.resolution_notes = resolutionNotes || null;
    }

    const { data: updatedFlag, error: updateError } = await supabaseAdmin
      .from("content_flags")
      .update(updateData)
      .eq("id", params.id)
      .select("id, status, resolved_at, resolution_notes")
      .single();

    if (updateError) {
      log.error("flag_update_failed", { err: updateError.message });
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    // Notify the flagger of the outcome once a decision is made.
    if (isTerminal && flag.flagged_by) {
      try {
        const outcomeLabel = status === 'resolved' ? 'action taken' : 'no action needed';
        await supabaseAdmin.from("notifications").insert({
          user_id: flag.flagged_by,
          type: 'flag_resolved',
          title: status === 'resolved' ? '✅ Your flag led to action' : 'ℹ️ Your flag was reviewed',
          message: `Your report has been reviewed (${outcomeLabel}).${resolutionNotes ? ` Note: ${resolutionNotes}` : ''}`,
          metadata: { flagId: flag.id, status, contentType: flag.content_type, contentId: flag.content_id },
        });
      } catch (notifyError: any) {
        log.warn("flag_resolution_notification_failed", { err: notifyError?.message });
      }
    }

    return NextResponse.json({ success: true, flag: updatedFlag });
  } catch (e: any) {
    log.error("flag_update_unexpected_error", { err: e?.message });
    return NextResponse.json({ error: e.message || "Failed to update flag" }, { status: 500 });
  }
}
