"use client"

import { useState } from "react"
import { MoreVertical, Trash2, Eye, EyeOff, Pin, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { authedFetch } from "@/lib/authedFetch"

interface CommentModerationActionsProps {
  commentId: string
  isHidden?: boolean
  isPinned?: boolean
  moderationStatus?: string
  onActionComplete?: () => void
}

export function CommentModerationActions({
  commentId,
  isHidden = false,
  isPinned = false,
  moderationStatus = 'approved',
  onActionComplete,
}: CommentModerationActionsProps) {
  const [actionDialog, setActionDialog] = useState<{
    open: boolean
    action: string | null
    title: string
    description: string
  }>({
    open: false,
    action: null,
    title: '',
    description: '',
  })
  const [reason, setReason] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const handleAction = (action: string, title: string, description: string) => {
    setActionDialog({
      open: true,
      action,
      title,
      description,
    })
    setReason("")
  }

  const handleConfirm = async () => {
    if (!actionDialog.action) return

    try {
      setSubmitting(true)
      const response = await authedFetch(`/api/community/comments/${commentId}/moderate`, {
        method: "PATCH",
        jsonBody: {
          action: actionDialog.action,
          reason: reason.trim() || undefined,
        },
      })

      const data = await response.json()

      if (response.ok) {
        alert(data.message || "Action completed successfully")
        setActionDialog({ open: false, action: null, title: '', description: '' })
        setReason("")
        if (onActionComplete) {
          onActionComplete()
        }
      } else {
        alert(data.error || "Failed to perform action")
      }
    } catch (error) {
      console.error("Error performing moderation action:", error)
      alert("Failed to perform action. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  const requiresReason = ['delete', 'hide', 'reject'].includes(actionDialog.action || '')

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Moderation Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          {!isPinned && (
            <DropdownMenuItem onClick={() => handleAction('pin', 'Pin Comment', 'Pin this comment to the top?')}>
              <Pin className="h-4 w-4 mr-2" />
              Pin Comment
            </DropdownMenuItem>
          )}

          {!isHidden ? (
            <DropdownMenuItem onClick={() => handleAction('hide', 'Hide Comment', 'Hide this comment from other users?')}>
              <EyeOff className="h-4 w-4 mr-2" />
              Hide Comment
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => handleAction('unhide', 'Unhide Comment', 'Make this comment visible again?')}>
              <Eye className="h-4 w-4 mr-2" />
              Unhide Comment
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {moderationStatus !== 'approved' && (
            <DropdownMenuItem onClick={() => handleAction('approve', 'Approve Comment', 'Approve this comment and make it visible?')}>
              <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />
              Approve Comment
            </DropdownMenuItem>
          )}

          {moderationStatus !== 'rejected' && (
            <DropdownMenuItem onClick={() => handleAction('reject', 'Reject Comment', 'Reject this comment and hide it?')}>
              <XCircle className="h-4 w-4 mr-2 text-red-500" />
              Reject Comment
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem 
            onClick={() => handleAction('delete', 'Delete Comment', 'Are you sure you want to delete this comment? This action cannot be undone.')}
            className="text-red-600"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Comment
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={actionDialog.open} onOpenChange={(open) => {
        if (!submitting) {
          setActionDialog({ open, action: null, title: '', description: '' })
          setReason("")
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{actionDialog.title}</DialogTitle>
            <DialogDescription>{actionDialog.description}</DialogDescription>
          </DialogHeader>
          
          {requiresReason && (
            <div className="space-y-2 py-4">
              <Label htmlFor="reason">Reason (Optional but Recommended)</Label>
              <Textarea
                id="reason"
                placeholder="Provide a reason for this action..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {reason.length}/500 characters
              </p>
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setActionDialog({ open: false, action: null, title: '', description: '' })
                setReason("")
              }}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleConfirm} 
              disabled={submitting}
              variant={actionDialog.action === 'delete' || actionDialog.action === 'reject' ? 'destructive' : 'default'}
            >
              {submitting ? "Processing..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

