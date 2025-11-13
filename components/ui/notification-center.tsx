"use client"

import { useState, useEffect } from "react"
import { Bell } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { formatDistanceToNow } from "date-fns"

interface Notification {
  id: string
  type: string
  title: string
  message: string
  link_url?: string
  status: "unread" | "read" | "archived"
  created_at: string
  read_at?: string
  metadata: Record<string, any>
}

export function NotificationCenter() {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (user) {
      loadNotifications()
      // Refresh every 30 seconds
      const interval = setInterval(loadNotifications, 30000)
      return () => clearInterval(interval)
    }
  }, [user])

  const loadNotifications = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/notifications?limit=20")
      if (response.ok) {
        const data = await response.json()
        setNotifications(data.notifications || [])
        setUnreadCount(data.unreadCount || 0)
      }
    } catch (error) {
      console.error("Error loading notifications:", error)
    } finally {
      setLoading(false)
    }
  }

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await authedFetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      })
      if (response.ok) {
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === notificationId ? { ...n, status: "read" as const, read_at: new Date().toISOString() } : n
          )
        )
        setUnreadCount((prev) => Math.max(0, prev - 1))
      }
    } catch (error) {
      console.error("Error marking notification as read:", error)
    }
  }

  const markAllAsRead = async () => {
    try {
      const response = await authedFetch("/api/notifications/mark-all-read", {
        method: "POST",
      })
      if (response.ok) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, status: "read" as const, read_at: new Date().toISOString() }))
        )
        setUnreadCount(0)
      }
    } catch (error) {
      console.error("Error marking all as read:", error)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      // Moderation
      case "content_approved":
        return "✅"
      case "content_rejected":
        return "❌"
      case "content_flagged":
        return "⚠️"
      case "flag_confirmation":
        return "✅"
      case "flag_resolved":
        return "🚩"
      case "moderation_decision":
        return "⚖️"
      case "role_change":
        return "👤"
      case "bulk_operation":
        return "📦"
      // Commerce
      case "order_placed":
        return "📦"
      case "order_completed":
        return "✅"
      case "order_failed":
        return "❌"
      case "payment_succeeded":
        return "💳"
      case "payment_failed":
        return "❌"
      case "cart_item_added":
        return "🛒"
      case "license_granted":
        return "📜"
      case "download_available":
        return "⬇️"
      // Messaging
      case "new_message":
        return "💬"
      case "conversation_started":
        return "👋"
      case "message_read":
        return "👁️"
      case "mention":
        return "🔔"
      default:
        return "🔔"
    }
  }

  const getNotificationColor = (type: string) => {
    switch (type) {
      // Moderation
      case "content_approved":
        return "text-green-600 dark:text-green-400"
      case "content_rejected":
        return "text-red-600 dark:text-red-400"
      case "content_flagged":
        return "text-orange-600 dark:text-orange-400"
      case "flag_confirmation":
        return "text-green-600 dark:text-green-400"
      case "flag_resolved":
        return "text-blue-600 dark:text-blue-400"
      case "role_change":
        return "text-purple-600 dark:text-purple-400"
      case "bulk_operation":
        return "text-gray-600 dark:text-gray-400"
      // Commerce
      case "order_placed":
        return "text-blue-600 dark:text-blue-400"
      case "order_completed":
        return "text-green-600 dark:text-green-400"
      case "order_failed":
        return "text-red-600 dark:text-red-400"
      case "payment_succeeded":
        return "text-green-600 dark:text-green-400"
      case "payment_failed":
        return "text-red-600 dark:text-red-400"
      case "cart_item_added":
        return "text-purple-600 dark:text-purple-400"
      case "license_granted":
        return "text-indigo-600 dark:text-indigo-400"
      case "download_available":
        return "text-teal-600 dark:text-teal-400"
      // Messaging
      case "new_message":
        return "text-blue-600 dark:text-blue-400"
      case "conversation_started":
        return "text-cyan-600 dark:text-cyan-400"
      case "message_read":
        return "text-gray-600 dark:text-gray-400"
      case "mention":
        return "text-orange-600 dark:text-orange-400"
      default:
        return "text-gray-600 dark:text-gray-400"
    }
  }

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return formatDistanceToNow(date, { addSuffix: true })
  }

  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="px-2 py-1.5 text-sm font-semibold">Notifications</div>
        <div className="max-h-[400px] overflow-y-auto">
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            notifications.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className="flex flex-col items-start gap-1 p-3 cursor-pointer"
                onClick={() => {
                  markAsRead(notification.id)
                  if (notification.link_url) {
                    window.location.href = notification.link_url
                  }
                }}
              >
                <div className="flex items-start gap-2 w-full">
                  <span className="text-lg">{getNotificationIcon(notification.type)}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm font-medium ${
                          notification.status === "unread" ? "font-semibold" : ""
                        } ${getNotificationColor(notification.type)}`}
                      >
                        {notification.title}
                      </p>
                      {notification.status === "unread" && (
                        <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatTime(notification.created_at)}
                    </p>
                  </div>
                </div>
              </DropdownMenuItem>
            ))
          )}
        </div>
        <div className="border-t p-2">
          <div className="flex justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              className="h-7 text-xs"
            >
              Mark all read
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                window.location.href = "/notifications"
              }}
              className="h-7 text-xs"
            >
              View all
            </Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

