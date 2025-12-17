"use client"

import { useState } from "react"
import { MoreVertical, Pin, Lock, Trash2, CheckCircle2, XCircle, AlertTriangle } from "lucide-react"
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

interface ThreadModerationActionsProps {
  threadId: string
  isPinned?: boolean
  isLocked?: boolean
  moderationStatus?: string
  onActionComplete?: () => void
}

export function ThreadModerationActions({
  threadId,
  isPinned = false,
  isLocked = false,
  moderationStatus = 'approved',
  onActionComplete,
}: ThreadModerationActionsProps) {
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
      const response = await authedFetch(`/api/community/threads/${threadId}/moderate`, {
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

  const requiresReason = ['delete', 'reject'].includes(actionDialog.action || '')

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
          
          {!isPinned ? (
            <DropdownMenuItem onClick={() => handleAction('pin', 'Pin Thread', 'Pin this thread to the top of the community page?')}>
              <Pin className="h-4 w-4 mr-2" />
              Pin Thread
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => handleAction('unpin', 'Unpin Thread', 'Remove this thread from pinned position?')}>
              <Pin className="h-4 w-4 mr-2" />
              Unpin Thread
            </DropdownMenuItem>
          )}

          {!isLocked ? (
            <DropdownMenuItem onClick={() => handleAction('lock', 'Lock Thread', 'Lock this thread to prevent new replies?')}>
              <Lock className="h-4 w-4 mr-2" />
              Lock Thread
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => handleAction('unlock', 'Unlock Thread', 'Unlock this thread to allow replies?')}>
              <Lock className="h-4 w-4 mr-2" />
              Unlock Thread
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          {moderationStatus !== 'approved' && (
            <DropdownMenuItem onClick={() => handleAction('approve', 'Approve Thread', 'Approve this thread and make it visible to all users?')}>
              <CheckCircle2 className="h-4 w-4 mr-2 text-green-500" />
              Approve Thread
            </DropdownMenuItem>
          )}

          {moderationStatus !== 'rejected' && (
            <DropdownMenuItem onClick={() => handleAction('reject', 'Reject Thread', 'Reject this thread and hide it from the community?')}>
              <XCircle className="h-4 w-4 mr-2 text-red-500" />
              Reject Thread
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem 
            onClick={() => handleAction('delete', 'Delete Thread', 'Are you sure you want to delete this thread? This action cannot be undone.')}
            className="text-red-600"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete Thread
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

