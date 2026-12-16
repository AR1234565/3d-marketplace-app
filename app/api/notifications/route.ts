import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { getUserFromRequest } from "@/lib/authServer"
import { createLogger } from "@/lib/logger";

const log = createLogger("api.notifications");

export const runtime = "nodejs"

const CreateNotificationSchema = z.object({
  userId: z.string().uuid(),
  type: z.string().min(1),
  title: z.string().min(1),
  message: z.string().min(1),
  linkUrl: z.string().optional().nullable(),
  metadata: z.record(z.string(), z.unknown()).optional(),
})

/**
 * GET: Get user notifications
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get("limit") || "50")
    const status = searchParams.get("status") || "all"

    // Build query
    let query = supabaseAdmin
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit)

    // Filter by status if specified
    if (status !== "all") {
      query = query.eq("status", status)
    }

    const { data: notifications, error } = await query

    if (error) {
      log.error("Error fetching notifications:", { detail: error })
      return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 })
    }

    // Get unread count
    const { count: unreadCount } = await supabaseAdmin
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "unread")

    return NextResponse.json({
      success: true,
      notifications: notifications || [],
      unreadCount: unreadCount || 0,
      total: notifications?.length || 0,
    })
  } catch (e: any) {
    log.error("Error in notifications API:", { detail: e })
    return NextResponse.json({ error: e.message || "Failed to get notifications" }, { status: 500 })
  }
}

/**
 * POST: Create notification (for moderators)
 */
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req)
    if (!user) {
      return NextResponse.json({ error: "Not signed in" }, { status: 401 })
    }

    // Check if user is moderator
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (!profile || !["FOUNDER", "SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(profile.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    const parsed = CreateNotificationSchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }
    const { userId, type, title, message, linkUrl, metadata } = parsed.data

    const { data: notification, error } = await supabaseAdmin
      .from("notifications")
      .insert({
        user_id: userId,
        type,
        title,
        message,
        link_url: linkUrl || null,
        metadata: metadata || {},
      })
      .select()
      .single()

    if (error) {
      log.error("Error creating notification:", { detail: error })
      return NextResponse.json({ error: "Failed to create notification" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      notification,
    })
  } catch (e: any) {
    log.error("Error creating notification:", { detail: e })
    return NextResponse.json({ error: e.message || "Failed to create notification" }, { status: 500 })
  }
}

