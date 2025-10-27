"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Flag, AlertTriangle, CheckCircle, XCircle, Loader2 } from "lucide-react"
import { authedFetch } from "@/lib/authedFetch"
import { toast } from "sonner"

interface FlagContentProps {
  contentType: 'model' | 'comment' | 'profile' | 'tag'
  contentId: string
  contentTitle?: string
  trigger?: React.ReactNode
  onFlagged?: () => void
  userId?: string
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
  onFlagged,
  userId 
}: FlagContentProps) {
  const [open, setOpen] = useState(false)
  const [flagType, setFlagType] = useState("")
  const [severity, setSeverity] = useState("medium")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [alreadyFlagged, setAlreadyFlagged] = useState(false)
  const [checkingDuplicate, setCheckingDuplicate] = useState(false)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  // Check for existing flags when dialog opens
  useEffect(() => {
    if (open && userId) {
      checkExistingFlags()
    }
  }, [open, userId, contentId, contentType])

  const checkExistingFlags = async () => {
    try {
      setCheckingDuplicate(true)
      const response = await authedFetch(`/api/admin/moderation/flags?contentId=${contentId}&contentType=${contentType}&userId=${userId}`)
      const data = await response.json()
      
      if (data.success && data.flags && data.flags.length > 0) {
        setAlreadyFlagged(true)
        toast.info("You have already flagged this content")
      } else {
        setAlreadyFlagged(false)
      }
    } catch (error) {
      console.error("Error checking existing flags:", error)
      // Don't show error to user, just allow them to proceed
    } finally {
      setCheckingDuplicate(false)
    }
  }

  const validateForm = () => {
    const errors: Record<string, string> = {}
    
    if (!flagType) {
      errors.flagType = "Please select a reason for flagging"
    }
    
    if (description.trim().length > 500) {
      errors.description = "Description must be less than 500 characters"
    }
    
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async () => {
    if (!validateForm()) {
      return
    }

    if (alreadyFlagged) {
      toast.error("You have already flagged this content")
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
        toast.success("Content flagged successfully. Thank you for helping keep our community safe!", {
          description: "Our moderation team will review this content shortly."
        })
        setOpen(false)
        resetForm()
        onFlagged?.()
      } else {
        toast.error(data.error || "Failed to flag content")
      }
    } catch (error: any) {
      console.error("Error flagging content:", error)
      toast.error("Failed to flag content. Please try again.", {
        description: "If the problem persists, please contact support."
      })
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setFlagType("")
    setSeverity("medium")
    setDescription("")
    setValidationErrors({})
    setAlreadyFlagged(false)
  }

  const handleDialogClose = (open: boolean) => {
    setOpen(open)
    if (!open) {
      resetForm()
    }
  }

  const defaultTrigger = (
    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 hover:bg-red-50">
      <Flag className="h-4 w-4 mr-1" />
      Flag
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={handleDialogClose}>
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

          {/* Duplicate Flag Warning */}
          {alreadyFlagged && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-yellow-600" />
              <p className="text-sm text-yellow-800">You have already flagged this content</p>
            </div>
          )}

          {/* Loading State */}
          {checkingDuplicate && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md flex items-center gap-2">
              <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
              <p className="text-sm text-blue-800">Checking for existing flags...</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="flag-type">Reason for flagging *</Label>
            <Select value={flagType} onValueChange={(value) => {
              setFlagType(value)
              if (validationErrors.flagType) {
                setValidationErrors(prev => ({ ...prev, flagType: "" }))
              }
            }}>
              <SelectTrigger className={validationErrors.flagType ? "border-red-500" : ""}>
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
            {validationErrors.flagType && (
              <p className="text-sm text-red-500 flex items-center gap-1">
                <XCircle className="h-3 w-3" />
                {validationErrors.flagType}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="severity">Severity Level</Label>
            <Select value={severity} onValueChange={setSeverity}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEVERITY_LEVELS.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        level.value === 'high' ? 'bg-red-500' : 
                        level.value === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                      }`} />
                      {level.label}
                    </div>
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
              onChange={(e) => {
                setDescription(e.target.value)
                if (validationErrors.description) {
                  setValidationErrors(prev => ({ ...prev, description: "" }))
                }
              }}
              rows={3}
              className={validationErrors.description ? "border-red-500" : ""}
            />
            {validationErrors.description && (
              <p className="text-sm text-red-500 flex items-center gap-1">
                <XCircle className="h-3 w-3" />
                {validationErrors.description}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              {description.length}/500 characters
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={() => handleDialogClose(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={submitting || !flagType || alreadyFlagged || checkingDuplicate}
              className="bg-red-600 hover:bg-red-700"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : alreadyFlagged ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Already Flagged
                </>
              ) : (
                <>
                  <Flag className="h-4 w-4 mr-2" />
                  Submit Flag
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
