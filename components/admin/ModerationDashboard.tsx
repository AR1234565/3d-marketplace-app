"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
  Shield, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Users,
  Flag,
  Eye,
  ThumbsUp,
  ThumbsDown,
  Edit,
  Search,
  Filter,
  MoreHorizontal
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { createLogger } from "@/lib/logger"

const modLog = createLogger("ModerationDashboard")

interface ModerationItem {
  id: string
  modelId: string
  status: string
  priority: string
  assignedTo?: {
    id: string
    name: string
    email: string
  }
  createdAt: string
  reviewedAt?: string
  decision?: string
  decisionReason?: string
  notes?: string
  model: {
    id: string
    title: string
    description: string
    priceCents: number
    status: string
    createdAt: string
    owner: {
      id: string
      name: string
      email: string
    }
  }
}

interface ContentFlag {
  id: string
  modelId: string
  flagType: string
  severity: string
  description?: string
  status: string
  createdAt: string
  resolvedAt?: string
  resolutionNotes?: string
  flaggedBy: {
    id: string
    name: string
    email: string
  } | null
  resolvedBy?: {
    id: string
    name: string
    email: string
  } | null
  model: {
    id: string
    title: string
    description: string
    status: string
    owner: {
      id: string
      name: string
      email: string
    } | null
  } | null
}

export function ModerationDashboard() {
  const { user } = useAuth()
  const [moderationItems, setModerationItems] = useState<ModerationItem[]>([])
  const [contentFlags, setContentFlags] = useState<ContentFlag[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("pending")
  const [priorityFilter, setPriorityFilter] = useState("all")

  // Status configuration
  const statusConfig = {
    pending: { label: "Pending", icon: Clock, color: "bg-yellow-500" },
    under_review: { label: "Under Review", icon: Eye, color: "bg-blue-500" },
    approved: { label: "Approved", icon: CheckCircle, color: "bg-green-500" },
    rejected: { label: "Rejected", icon: XCircle, color: "bg-red-500" },
    changes_requested: { label: "Changes Requested", icon: Edit, color: "bg-orange-500" }
  }

  const priorityConfig = {
    low: { label: "Low", color: "bg-gray-500" },
    normal: { label: "Normal", color: "bg-blue-500" },
    high: { label: "High", color: "bg-orange-500" },
    urgent: { label: "Urgent", color: "bg-red-500" }
  }

  const flagTypeConfig = {
    inappropriate: { label: "Inappropriate", color: "bg-red-500" },
    copyright: { label: "Copyright", color: "bg-purple-500" },
    spam: { label: "Spam", color: "bg-yellow-500" },
    low_quality: { label: "Low Quality", color: "bg-orange-500" },
    misleading: { label: "Misleading", color: "bg-pink-500" },
    other: { label: "Other", color: "bg-gray-500" }
  }

  useEffect(() => {
    if (user) {
      loadModerationData()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  const loadModerationData = async () => {
    try {
      setLoading(true)
      
      // Load moderation queue
      const moderationResponse = await authedFetch(`/api/admin/moderation/queue?status=${statusFilter}&limit=50`)
      const moderationData = await moderationResponse.json()
      if (moderationData.success) {
        setModerationItems(moderationData.items)
      }

      // Load content flags
      const flagsResponse = await authedFetch("/api/admin/moderation/flags?status=open&limit=50")
      const flagsData = await flagsResponse.json()
      if (flagsData.success) {
        setContentFlags(flagsData.flags)
      }
    } catch (error) {
      modLog.error("load_moderation_failed", {
        err: error instanceof Error ? error.message : "unknown",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleModerationDecision = async (itemId: string, decision: string, defaultReason: string) => {
    const reason = window.prompt("Reason for this decision (shown to the creator):", defaultReason)
    if (reason === null) return // cancelled

    try {
      const response = await authedFetch("/api/admin/moderation/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moderationId: itemId,
          decision: decision,
          reason: reason || defaultReason
        })
      })

      if (response.ok) {
        loadModerationData()
      } else {
        const body = await response.json().catch(() => ({}))
        alert(body?.error || "Failed to submit decision")
      }
    } catch (error) {
      modLog.error("moderation_decision_failed", {
        err: error instanceof Error ? error.message : "unknown",
      })
    }
  }

  const handleFlagReview = (flag: ContentFlag) => {
    if (flag.model) {
      window.location.href = `/marketplace/product/${flag.model.id}`
    } else {
      alert(`This flag references a model that has been deleted (ID: ${flag.modelId}). The flag cannot be reviewed as the content no longer exists.`)
    }
  }

  const handleFlagStatusUpdate = async (flag: ContentFlag, status: 'in_review' | 'resolved' | 'dismissed') => {
    let resolutionNotes: string | null = null
    if (status === 'resolved' || status === 'dismissed') {
      resolutionNotes = window.prompt(
        `Resolution note for this flag (${status === 'resolved' ? 'action taken' : 'no action needed'}):`,
        ""
      )
      if (resolutionNotes === null) return // cancelled
    }

    try {
      const response = await authedFetch(`/api/admin/moderation/flags/${flag.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, resolutionNotes })
      })

      if (response.ok) {
        loadModerationData()
      } else {
        const body = await response.json().catch(() => ({}))
        alert(body?.error || "Failed to update flag")
      }
    } catch (error) {
      modLog.error("flag_status_update_failed", {
        err: error instanceof Error ? error.message : "unknown",
      })
    }
  }

  const filteredItems = moderationItems.filter(item => {
    const matchesSearch = item.model.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.model.owner.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesPriority = priorityFilter === "all" || item.priority === priorityFilter
    return matchesSearch && matchesPriority
  })

  const filteredFlags = contentFlags.filter(flag => {
    // If search term is empty, show all flags
    if (!searchTerm.trim()) return true;
    
    // If model doesn't exist (deleted), still show the flag but check description
    if (!flag.model) {
      return flag.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             flag.flagType?.toLowerCase().includes(searchTerm.toLowerCase()) ||
             flag.flaggedBy?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    }
    
    // Otherwise, check model title, owner name, description, etc.
    return flag.model.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           flag.model.owner?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           flag.description?.toLowerCase().includes(searchTerm.toLowerCase())
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Content Moderation</h1>
          <p className="text-muted-foreground">Review and moderate user-generated content</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadModerationData} variant="outline">
            <Shield className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-500" />
              <div>
                <p className="text-sm text-muted-foreground">Pending Review</p>
                <p className="text-2xl font-bold">{moderationItems.filter(i => i.status === 'pending').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Under Review</p>
                <p className="text-2xl font-bold">{moderationItems.filter(i => i.status === 'under_review').length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-red-500" />
              <div>
                <p className="text-sm text-muted-foreground">Content Flags</p>
                <p className="text-2xl font-bold">{contentFlags.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Approved Today</p>
                <p className="text-2xl font-bold">{moderationItems.filter(i => i.status === 'approved' && new Date(i.reviewedAt || '').toDateString() === new Date().toDateString()).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs defaultValue="moderation" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="moderation">Moderation Queue</TabsTrigger>
          <TabsTrigger value="flags">Content Flags</TabsTrigger>
        </TabsList>

        <TabsContent value="moderation" className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Search models or creators..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="changes_requested">Changes Requested</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="normal">Normal</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Moderation Items */}
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const statusInfo = statusConfig[item.status as keyof typeof statusConfig]
              const priorityInfo = priorityConfig[item.priority as keyof typeof priorityConfig]
              const StatusIcon = statusInfo?.icon || Clock
              
              return (
                <Card key={item.id} className="bg-card border-border">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-4">
                        {/* Model Info */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg">{item.model.title}</h3>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {item.model.description}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                              <span>Creator: {item.model.owner.name}</span>
                              <span>Price: ${(item.model.priceCents / 100).toFixed(2)}</span>
                              <span>Created: {new Date(item.model.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>

                        {/* Status and Priority */}
                        <div className="flex items-center gap-2">
                          <Badge className={`${statusInfo?.color} text-white`}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {statusInfo?.label}
                          </Badge>
                          <Badge className={`${priorityInfo?.color} text-white`}>
                            {priorityInfo?.label}
                          </Badge>
                          {item.assignedTo && (
                            <Badge variant="outline">
                              Assigned to: {item.assignedTo.name}
                            </Badge>
                          )}
                        </div>

                        {/* Decision Info */}
                        {item.decision && (
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm font-medium">Decision: {item.decision}</p>
                            {item.decisionReason && (
                              <p className="text-sm text-muted-foreground mt-1">
                                Reason: {item.decisionReason}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-sm text-muted-foreground mt-1">
                                Notes: {item.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => window.location.href = `/marketplace/product/${item.model.id}`}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Review
                        </Button>
                        {item.status === 'pending' && (
                          <>
                            <Button 
                              size="sm" 
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleModerationDecision(item.id, 'approve', 'Approved by moderator')}
                            >
                              <ThumbsUp className="h-4 w-4 mr-2" />
                              Approve
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => handleModerationDecision(item.id, 'reject', 'Rejected by moderator')}
                            >
                              <ThumbsDown className="h-4 w-4 mr-2" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
                )
              })}
          </div>
        </TabsContent>

        <TabsContent value="flags" className="space-y-4">
          {/* Content Flags */}
          <div className="space-y-4">
            {filteredFlags.length === 0 ? (
              <div className="text-center py-12">
                <Flag className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <div className="text-lg font-medium mb-2">No content flags found</div>
                <p className="text-sm text-muted-foreground">
                  {contentFlags.length > 0 
                    ? "All flags have been filtered out or resolved"
                    : "No flags have been submitted yet"}
                </p>
              </div>
            ) : (
              filteredFlags.map((flag) => {
                const flagInfo = flagTypeConfig[flag.flagType as keyof typeof flagTypeConfig]
                const severityInfo = priorityConfig[flag.severity as keyof typeof priorityConfig]
                
                return (
                  <Card key={flag.id} className="bg-card border-border">
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 space-y-4">
                          {/* Flag Info */}
                          <div className="flex items-center gap-3">
                            <div className="flex-1">
                              {flag.model ? (
                                <>
                                  <h3 className="font-semibold text-lg">{flag.model.title}</h3>
                                  <p className="text-sm text-muted-foreground line-clamp-2">
                                    {flag.model.description}
                                  </p>
                                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                    <span>Creator: {flag.model.owner?.name || 'Unknown'}</span>
                                    <span>Flagged by: {flag.flaggedBy?.name || 'Unknown'}</span>
                                    <span>Created: {new Date(flag.createdAt).toLocaleDateString()}</span>
                                  </div>
                                </>
                              ) : (
                                <>
                                  <h3 className="font-semibold text-lg text-red-500">
                                    ⚠️ Model Deleted (ID: {flag.modelId})
                                  </h3>
                                  <p className="text-sm text-muted-foreground">
                                    This flag references a model that no longer exists
                                  </p>
                                  <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                                    <span>Flagged by: {flag.flaggedBy?.name || 'Unknown'}</span>
                                    <span>Created: {new Date(flag.createdAt).toLocaleDateString()}</span>
                                  </div>
                                </>
                              )}
                            </div>
                          </div>

                        {/* Flag Details */}
                        <div className="flex items-center gap-2">
                          <Badge className={`${flagInfo?.color} text-white`}>
                            {flagInfo?.label}
                          </Badge>
                          <Badge className={`${severityInfo?.color} text-white`}>
                            {severityInfo?.label} Severity
                          </Badge>
                          <Badge variant="outline">
                            Status: {flag.status}
                          </Badge>
                        </div>

                        {/* Flag Description */}
                        {flag.description && (
                          <div className="p-3 bg-muted rounded-lg">
                            <p className="text-sm font-medium">Flag Description:</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {flag.description}
                            </p>
                          </div>
                        )}

                        {/* Resolution Info */}
                        {flag.resolvedAt && (
                          <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                            <p className="text-sm font-medium text-green-800 dark:text-green-200">
                              Resolved by: {flag.resolvedBy?.name}
                            </p>
                            {flag.resolutionNotes && (
                              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                                Resolution: {flag.resolutionNotes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-col gap-2 ml-4">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleFlagReview(flag)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          {flag.model ? 'Review Model' : 'View Details'}
                        </Button>
                        {flag.status === 'open' && (
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={() => handleFlagStatusUpdate(flag, 'in_review')}
                          >
                            <Flag className="h-4 w-4 mr-2" />
                            Investigate
                          </Button>
                        )}
                        {flag.status === 'in_review' && (
                          <>
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleFlagStatusUpdate(flag, 'resolved')}
                            >
                              <ThumbsUp className="h-4 w-4 mr-2" />
                              Resolve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleFlagStatusUpdate(flag, 'dismissed')}
                            >
                              <ThumbsDown className="h-4 w-4 mr-2" />
                              Dismiss
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
                )
              })
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
