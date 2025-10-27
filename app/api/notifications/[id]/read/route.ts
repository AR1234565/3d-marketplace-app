import { NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { getUserFromRequest } from "@/lib/authServer"

export const runtime = "nodejs"

/**
 * POST: Mark notification as read
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 })
    }

    const notificationId = params.id

    // Update notification status to read
    const { error } = await supabaseAdmin
      .from("notifications")
      .update({
        status: "read",
        read_at: new Date().toISOString(),
      })
      .eq("id", notificationId)
      .eq("user_id", user.id) // Ensure user can only update their own notifications

    if (error) {
      console.error("Error updating notification:", error)
      return NextResponse.json({ error: "Failed to update notification" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Notification marked as read",
    })
  } catch (e: any) {
    console.error("Error updating notification:", e)
    return NextResponse.json({ error: e.message || "Failed to update notification" }, { status: 500 })
  }
}

