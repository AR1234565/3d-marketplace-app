import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { getUserFromRequest } from "@/lib/authServer"
import { createLogger } from "@/lib/logger";

const log = createLogger("api.notifications.mark-all-read");

export const runtime = "nodejs"

/**
 * POST: Mark all user notifications as read
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 })
    }

    // Update all unread notifications for this user
    const { error } = await supabaseAdmin
      .from("notifications")
      .update({
        status: "read",
        read_at: new Date().toISOString(),
      })
      .eq("user_id", user.id)
      .eq("status", "unread")

    if (error) {
      log.error("Error updating notifications:", { detail: error })
      return NextResponse.json({ error: "Failed to update notifications" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "All notifications marked as read",
    })
  } catch (e: any) {
    log.error("Error updating notifications:", { detail: e })
    return NextResponse.json({ error: e.message || "Failed to update notifications" }, { status: 500 })
  }
}

