"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Mail, 
  Clock, 
  CheckCircle, 
  XCircle, 
  User, 
  Shield, 
  Crown,
  AlertCircle,
  ThumbsUp,
  ThumbsDown
} from "lucide-react"
import { authedFetch } from "@/lib/authedFetch"

interface PendingInvitation {
  id: string
  email: string
  targetRole: string
  invitedBy: {
    id: string
    name: string
    email: string
  }
  status: string
  votes: {
    voter: string
    vote: string
    reason?: string
  }[]
  createdAt: string
  expiresAt: string
}

interface VotingInterfaceProps {
  invitation: PendingInvitation
  onVote: (invitationId: string, vote: 'approve' | 'reject', reason: string) => Promise<void>
  currentUser: {
    id: string
    email: string
    firstName: string
    lastName: string
  }
}

const roleConfig = {
  SUPER_ADMIN: { label: "Super Admin", icon: Crown, color: "bg-red-500" },
  ADMIN: { label: "Admin", icon: Shield, color: "bg-blue-500" },
  MODERATOR: { label: "Moderator", icon: User, color: "bg-green-500" }
}

export function VotingInterface({ invitation, onVote, currentUser }: VotingInterfaceProps) {
  const [vote, setVote] = useState<'approve' | 'reject' | null>(null)
  const [reason, setReason] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [hasVoted, setHasVoted] = useState(false)

  // Check if current user has already voted
  const userVote = invitation.votes.find(v => v.voter === `${currentUser.firstName} ${currentUser.lastName}`)
  const hasUserVoted = !!userVote

  const handleVote = async (voteType: 'approve' | 'reject') => {
    if (hasUserVoted) {
      setError("You have already voted on this invitation")
      return
    }

    try {
      setLoading(true)
      setError("")
      
      await onVote(invitation.id, voteType, reason)
      setHasVoted(true)
    } catch (err: any) {
      setError(err.message || "Failed to cast vote")
    } finally {
      setLoading(false)
    }
  }

  const approveVotes = invitation.votes.filter(v => v.vote === 'approve').length
  const rejectVotes = invitation.votes.filter(v => v.vote === 'reject').length
  const totalVotes = approveVotes + rejectVotes

  const config = roleConfig[invitation.targetRole as keyof typeof roleConfig]
  const Icon = config?.icon || User

  const isExpired = new Date(invitation.expiresAt) < new Date()

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5" />
          Role Invitation Review
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Invitation Details */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="font-medium">Invite:</span>
            <span className="text-muted-foreground">{invitation.email}</span>
            <Badge className={`${config?.color} text-white`}>
              <Icon className="h-3 w-3 mr-1" />
              {config?.label}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-medium">Invited by:</span>
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {invitation.invitedBy.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-muted-foreground">{invitation.invitedBy.name}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              Expires {new Date(invitation.expiresAt).toLocaleDateString()}
            </span>
            {isExpired && (
              <Badge variant="destructive">Expired</Badge>
            )}
          </div>
        </div>

        {/* Vote Summary */}
        <div className="border rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium">Vote Summary</span>
            <Badge variant="outline">{totalVotes} votes</Badge>
          </div>
          <div className="flex gap-4">
            <div className="flex items-center gap-1">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">{approveVotes} Approve</span>
            </div>
            <div className="flex items-center gap-1">
              <XCircle className="h-4 w-4 text-red-500" />
              <span className="text-sm">{rejectVotes} Reject</span>
            </div>
          </div>
        </div>

        {/* Existing Votes */}
        {invitation.votes.length > 0 && (
          <div className="space-y-2">
            <span className="font-medium">Previous Votes:</span>
            <div className="space-y-1">
              {invitation.votes.map((vote, index) => (
                <div key={index} className="flex items-center gap-2 text-sm">
                  <div className="flex items-center gap-1">
                    {vote.vote === 'approve' ? (
                      <ThumbsUp className="h-3 w-3 text-green-500" />
                    ) : (
                      <ThumbsDown className="h-3 w-3 text-red-500" />
                    )}
                    <span className="font-medium">{vote.voter}</span>
                  </div>
                  {vote.reason && (
                    <span className="text-muted-foreground">- {vote.reason}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Voting Interface */}
        {!hasUserVoted && !isExpired && (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="reason">Reason (Optional)</Label>
              <Textarea
                id="reason"
                placeholder="Why are you voting this way?"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={loading}
                rows={3}
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={() => handleVote('approve')}
                disabled={loading}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                onClick={() => handleVote('reject')}
                disabled={loading}
                variant="destructive"
                className="flex-1"
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
            </div>
          </div>
        )}

        {/* User's Vote */}
        {hasUserVoted && (
          <div className="border rounded-lg p-3 bg-muted/50">
            <div className="flex items-center gap-2">
              <span className="font-medium">Your Vote:</span>
              <div className="flex items-center gap-1">
                {userVote.vote === 'approve' ? (
                  <>
                    <ThumbsUp className="h-4 w-4 text-green-500" />
                    <Badge variant="outline" className="text-green-600 border-green-600">
                      Approved
                    </Badge>
                  </>
                ) : (
                  <>
                    <ThumbsDown className="h-4 w-4 text-red-500" />
                    <Badge variant="outline" className="text-red-600 border-red-600">
                      Rejected
                    </Badge>
                  </>
                )}
              </div>
            </div>
            {userVote.reason && (
              <div className="mt-2 text-sm text-muted-foreground">
                Reason: {userVote.reason}
              </div>
            )}
          </div>
        )}

        {/* Status Messages */}
        {isExpired && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This invitation has expired and can no longer be voted on.
            </AlertDescription>
          </Alert>
        )}

        {invitation.status !== 'pending' && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This invitation has been {invitation.status}.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}
