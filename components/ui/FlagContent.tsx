"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Flag, AlertTriangle } from "lucide-react"
import { authedFetch } from "@/lib/authedFetch"
import { toast } from "sonner"

interface FlagContentProps {
  contentType: 'model' | 'comment' | 'profile' | 'tag'
  contentId: string
  contentTitle?: string
  trigger?: React.ReactNode
  onFlagged?: () => void
}

const FLAG_TYPES = {
  model: [
    { value: 'inappropriate_content', label: 'Inappropriate Content' },
    { value: 'copyright_violation', label: 'Copyright Violation' },
    { value: 'spam', label: 'Spam' },
    { value: 'misleading_description', label: 'Misleading Description' },
    { value: 'low_quality', label: 'Low Quality' },
    { value: 'other', label: 'Other' }
  ],
  comment: [
    { value: 'spam', label: 'Spam' },
    { value: 'harassment', label: 'Harassment' },
    { value: 'inappropriate_language', label: 'Inappropriate Language' },
    { value: 'fake_review', label: 'Fake Review' },
    { value: 'other', label: 'Other' }
  ],
  profile: [
    { value: 'inappropriate_avatar', label: 'Inappropriate Avatar' },
    { value: 'fake_profile', label: 'Fake Profile' },
    { value: 'harassment', label: 'Harassment' },
    { value: 'spam', label: 'Spam' },
    { value: 'other', label: 'Other' }
  ],
  tag: [
    { value: 'inappropriate_tag', label: 'Inappropriate Tag' },
    { value: 'spam_tag', label: 'Spam Tag' },
    { value: 'irrelevant_tag', label: 'Irrelevant Tag' },
    { value: 'other', label: 'Other' }
  ]
}

const SEVERITY_LEVELS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' }
]

export function FlagContent({ 
  contentType, 
  contentId, 
  contentTitle, 
  trigger,
  onFlagged 
}: FlagContentProps) {
  const [open, setOpen] = useState(false)
  const [flagType, setFlagType] = useState("")
  const [severity, setSeverity] = useState("medium")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!flagType) {
      toast.error("Please select a flag type")
      return
    }

    try {
      setSubmitting(true)
      
      const response = await authedFetch("/api/admin/moderation/flags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contentType,
          contentId,
          flagType,
          severity,
          description: description.trim() || null
        })
      })

      const data = await response.json()
      
      if (data.success) {
        toast.success("Content flagged successfully. Thank you for helping keep our community safe!")
        setOpen(false)
        setFlagType("")
        setSeverity("medium")
        setDescription("")
        onFlagged?.()
      } else {
        toast.error(data.error || "Failed to flag content")
      }
    } catch (error: any) {
      console.error("Error flagging content:", error)
      toast.error("Failed to flag content. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const defaultTrigger = (
    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
      <Flag className="h-4 w-4 mr-1" />
      Flag
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Flag Content
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          {contentTitle && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm text-muted-foreground">Flagging:</p>
              <p className="font-medium">{contentTitle}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="flag-type">Reason for flagging</Label>
            <Select value={flagType} onValueChange={setFlagType}>
              <SelectTrigger>
                <SelectValue placeholder="Select a reason..." />
              </SelectTrigger>
              <SelectContent>
                {FLAG_TYPES[contentType].map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="severity">Severity</Label>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEVERITY_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Additional details (optional)</Label>
            <Textarea
              id="description"
              placeholder="Please provide any additional context that might help moderators..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={() => setOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={submitting || !flagType}
              className="bg-red-600 hover:bg-red-700"
            >
              {submitting ? "Submitting..." : "Submit Flag"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
