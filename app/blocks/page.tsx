"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { Ban, Unlock, MessageCircle, UserX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { formatDistanceToNow } from "date-fns"
import { useSearchParams } from "next/navigation"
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

interface BlockedUser {
  id: string
  blocked_id: string
  reason?: string
  created_at: string
  blocked_user: {
    id: string
    display_name: string
    avatar_url?: string
  }
}

export default function BlocksPage() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const [blocks, setBlocks] = useState<BlockedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [unblocking, setUnblocking] = useState<string | null>(null)
  const [blockDialogOpen, setBlockDialogOpen] = useState(false)
  const [blockReason, setBlockReason] = useState("")
  const [blockingUserId, setBlockingUserId] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      loadBlocks()
      
      // Check if we should open block dialog
      const blockParam = searchParams?.get('block')
      if (blockParam) {
        setBlockingUserId(blockParam)
        setBlockDialogOpen(true)
      }
    }
  }, [user, searchParams])

  const loadBlocks = async () => {
    try {
      setLoading(true)
      const response = await authedFetch("/api/blocks")
      if (response.ok) {
        const data = await response.json()
        setBlocks(data.blocks || [])
      }
    } catch (error) {
      console.error("Error loading blocks:", error)
    } finally {
      setLoading(false)
    }
  }

  const blockUser = async () => {
    if (!blockingUserId) return
    
    try {
      const response = await authedFetch("/api/blocks", {
        method: "POST",
        body: JSON.stringify({
          blockedId: blockingUserId,
          reason: blockReason.trim() || null,
        }),
      })
      
      if (response.ok) {
        await loadBlocks()
        setBlockDialogOpen(false)
        setBlockReason("")
        setBlockingUserId(null)
        alert("User blocked successfully")
      }
    } catch (error) {
      console.error("Error blocking user:", error)
      alert("Failed to block user")
    }
  }

  const unblockUser = async (blockedId: string) => {
    try {
      setUnblocking(blockedId)
      const response = await authedFetch(`/api/blocks/${blockedId}`, {
        method: "DELETE",
      })
      
      if (response.ok) {
        await loadBlocks()
      }
    } catch (error) {
      console.error("Error unblocking user:", error)
    } finally {
      setUnblocking(null)
    }
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Blocked Users</h1>
        <p className="text-muted-foreground">
          Manage users you've blocked from contacting you
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Blocked Users</CardTitle>
          <CardDescription>
            Blocked users cannot send you messages or interact with you
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading blocked users...</p>
            </div>
          ) : blocks.length === 0 ? (
            <div className="text-center py-12">
              <Ban className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No blocked users</h3>
              <p className="text-muted-foreground">
                You haven't blocked any users yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {blocks.map((block) => (
                <div
                  key={block.id}
                  className="flex items-center gap-4 p-4 border rounded-lg hover:bg-accent transition-colors"
                >
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={block.blocked_user.avatar_url || undefined} />
                    <AvatarFallback>
                      {block.blocked_user.display_name?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">
                        {block.blocked_user.display_name || "Unknown User"}
                      </h3>
                      <Badge variant="destructive" className="text-xs">
                        Blocked
                      </Badge>
                    </div>
                    {block.reason && (
                      <p className="text-sm text-muted-foreground">
                        Reason: {block.reason}
                      </p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Blocked {formatDistanceToNow(new Date(block.created_at), { addSuffix: true })}
                    </p>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => unblockUser(block.blocked_id)}
                    disabled={unblocking === block.blocked_id}
                  >
                    <Unlock className="w-4 h-4 mr-2" />
                    {unblocking === block.blocked_id ? "Unblocking..." : "Unblock"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Block User Dialog */}
      <Dialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Block User</DialogTitle>
            <DialogDescription>
              This user will be unable to send you messages or interact with you. You can unblock them later.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason (Optional)</Label>
              <Textarea
                id="reason"
                placeholder="Why are you blocking this user?"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                rows={3}
                maxLength={500}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBlockDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={blockUser} variant="destructive">
              Block User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

