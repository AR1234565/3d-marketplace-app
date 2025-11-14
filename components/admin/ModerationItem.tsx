"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Eye,
  Clock,
  MessageSquare,
  FileText,
  BookOpen,
  User,
} from "lucide-react"
import { authedFetch } from "@/lib/authedFetch"
import Link from "next/link"

interface Report {
  id: string
  reporter_id: string
  content_type: string
  report_type: string
  description: string | null
  status: string
  priority: string
  created_at: string
  thread_id?: string
  thread_comment_id?: string
  blog_id?: string
  tutorial_id?: string
  reporter?: {
    id: string
    display_name: string
    avatar_url: string | null
  }
  assigned_moderator?: {
    id: string
    display_name: string
  }
}

interface ModerationItemProps {
  report: Report
  onActionComplete?: () => void
}

const contentTypeIcons: Record<string, any> = {
  thread: MessageSquare,
  thread_comment: MessageSquare,
  blog: FileText,
  tutorial: BookOpen,
}

const contentTypeLabels: Record<string, string> = {
  thread: "Thread",
  thread_comment: "Comment",
  blog: "Blog",
  tutorial: "Tutorial",
}

const reportTypeLabels: Record<string, string> = {
  spam: "Spam",
  harassment: "Harassment",
  inappropriate_content: "Inappropriate Content",
  threats: "Threats",
  impersonation: "Impersonation",
  off_topic: "Off-Topic",
  trolling: "Trolling",
  copyright: "Copyright Violation",
  plagiarism: "Plagiarism",
  scam: "Scam",
  broken_content: "Broken Content",
  misinformation: "Misinformation",
  other: "Other",
}

export function ModerationItem({ report, onActionComplete }: ModerationItemProps) {
  const [loading, setLoading] = useState(false)

  const getContentUrl = () => {
    if (report.thread_id) {
      return `/community/thread/${report.thread_id}`
    }
    if (report.thread_comment_id) {
      // For comments, link to the thread (we'd need to fetch the thread_id)
      return `/community/thread/${report.thread_id || ''}`
    }
    if (report.blog_id) {
      return `/community/blogs/${report.blog_id}`
    }
    if (report.tutorial_id) {
      return `/community/tutorials/${report.tutorial_id}`
    }
    return "#"
  }

  const getContentId = () => {
    return report.thread_id || report.thread_comment_id || report.blog_id || report.tutorial_id || ""
  }

  const handleModerate = async (action: string) => {
    if (!getContentId()) return

    try {
      setLoading(true)
      let url = ""
      let body: any = { action }

      if (report.content_type === "thread" && report.thread_id) {
        url = `/api/community/threads/${report.thread_id}/moderate`
      } else if (report.content_type === "thread_comment" && report.thread_comment_id) {
        url = `/api/community/comments/${report.thread_comment_id}/moderate`
      } else {
        alert("Moderation actions for blogs and tutorials coming soon")
        return
      }

      const response = await authedFetch(url, {
        method: "PATCH",
        jsonBody: body,
      })

      if (response.ok) {
        alert("Action completed successfully")
        if (onActionComplete) {
          onActionComplete()
        }
      } else {
        const data = await response.json()
        alert(data.error || "Failed to perform action")
      }
    } catch (error) {
      console.error("Error performing moderation action:", error)
      alert("Failed to perform action")
    } finally {
      setLoading(false)
    }
  }

  const ContentIcon = contentTypeIcons[report.content_type] || FileText
  const priorityColors: Record<string, string> = {
    urgent: "bg-red-500",
    high: "bg-orange-500",
    normal: "bg-blue-500",
    low: "bg-gray-500",
  }

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500",
    investigating: "bg-blue-500",
    resolved: "bg-green-500",
    dismissed: "bg-gray-500",
  }

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Left: Report Info */}
          <div className="flex-1 space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <ContentIcon className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {contentTypeLabels[report.content_type] || report.content_type}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {reportTypeLabels[report.report_type] || report.report_type}
                    </Badge>
                    <Badge
                      className={`text-xs text-white ${priorityColors[report.priority] || "bg-gray-500"}`}
                    >
                      {report.priority}
                    </Badge>
                    <Badge
                      className={`text-xs text-white ${statusColors[report.status] || "bg-gray-500"}`}
                    >
                      {report.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Reported {new Date(report.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {report.description && (
              <div className="bg-muted p-3 rounded-md">
                <p className="text-sm">{report.description}</p>
              </div>
            )}

            <div className="flex items-center gap-4 text-sm">
              {report.reporter && (
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={report.reporter.avatar_url || undefined} />
                    <AvatarFallback>{report.reporter.display_name[0]}</AvatarFallback>
                  </Avatar>
                  <span className="text-muted-foreground">
                    Reported by {report.reporter.display_name}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex flex-col gap-2 lg:min-w-[200px]">
            <Link href={getContentUrl()} target="_blank">
              <Button variant="outline" size="sm" className="w-full">
                <Eye className="h-4 w-4 mr-2" />
                View Content
              </Button>
            </Link>

            {report.status === "pending" && (
              <>
                {report.content_type === "thread" && report.thread_id && (
                  <>
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full bg-green-600 hover:bg-green-700"
                      onClick={() => handleModerate("approve")}
                      disabled={loading}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full"
                      onClick={() => handleModerate("reject")}
                      disabled={loading}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                  </>
                )}

                {report.content_type === "thread_comment" && report.thread_comment_id && (
                  <>
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full bg-green-600 hover:bg-green-700"
                      onClick={() => handleModerate("approve")}
                      disabled={loading}
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Approve
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="w-full"
                      onClick={() => handleModerate("reject")}
                      disabled={loading}
                    >
                      <XCircle className="h-4 w-4 mr-2" />
                      Reject
                    </Button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

