"use client"

import { useState } from "react"
import { Flag } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { authedFetch } from "@/lib/authedFetch"

interface ReportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  content_type: 'thread' | 'thread_comment' | 'blog' | 'tutorial'
  content_id: string
  trigger?: React.ReactNode
}

const REPORT_TYPES = [
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "inappropriate_content", label: "Inappropriate Content" },
  { value: "threats", label: "Threats" },
  { value: "impersonation", label: "Impersonation" },
  { value: "off_topic", label: "Off-Topic" },
  { value: "trolling", label: "Trolling" },
  { value: "copyright", label: "Copyright Violation" },
  { value: "plagiarism", label: "Plagiarism" },
  { value: "scam", label: "Scam" },
  { value: "broken_content", label: "Broken Content" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const

export function ReportModal({
  open,
  onOpenChange,
  content_type,
  content_id,
  trigger,
}: ReportModalProps) {
  const [reportType, setReportType] = useState<string>("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!reportType) {
      alert("Please select a report type")
      return
    }

    try {
      setSubmitting(true)

      // Build request body based on content_type
      const body: any = {
        content_type,
        report_type: reportType,
        description: description.trim() || undefined,
      }

      // Set the appropriate ID field
      if (content_type === 'thread') {
        body.thread_id = content_id
      } else if (content_type === 'thread_comment') {
        body.thread_comment_id = content_id
      } else if (content_type === 'blog') {
        body.blog_id = content_id
      } else if (content_type === 'tutorial') {
        body.tutorial_id = content_id
      }

      const response = await authedFetch("/api/community/reports", {
        method: "POST",
        jsonBody: body,
      })

      const data = await response.json()

      if (response.ok) {
        alert("Report submitted successfully. Thank you for helping keep the community safe.")
        onOpenChange(false)
        setReportType("")
        setDescription("")
      } else {
        alert(data.error || "Failed to submit report")
      }
    } catch (error) {
      console.error("Error submitting report:", error)
      alert("Failed to submit report. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const contentTypeLabels: Record<string, string> = {
    thread: "Thread",
    thread_comment: "Comment",
    blog: "Blog Post",
    tutorial: "Tutorial",
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <DialogTrigger asChild>
          {trigger}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report {contentTypeLabels[content_type]}</DialogTitle>
          <DialogDescription>
            Help us keep the community safe by reporting inappropriate content
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="reportType">Report Type *</Label>
            <Select value={reportType} onValueChange={setReportType}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Additional Details (Optional)</Label>
            <Textarea
              id="description"
              placeholder="Provide any additional context that might help moderators understand the issue..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              maxLength={1000}
            />
            <p className="text-xs text-muted-foreground">
              {description.length}/1000 characters
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!reportType || submitting}>
            {submitting ? "Submitting..." : "Submit Report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

