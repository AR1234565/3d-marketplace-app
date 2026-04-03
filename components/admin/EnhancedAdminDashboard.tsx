"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Users, 
  Package, 
  Flag, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Eye, 
  Ban, 
  Trash2, 
  Edit, 
  Download,
  Shield,
  Crown,
  UserCheck,
  Mail,
  Settings
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { Model } from "@/lib/types"
import { RoleManagementPanel } from "@/components/admin/RoleManagementPanel"
import { InvitationModal } from "@/components/admin/InvitationModal"
import { VotingInterface } from "@/components/admin/VotingInterface"
import { ModerationDashboard } from "@/components/admin/ModerationDashboard"
import { createLogger } from "@/lib/logger"

const adminDashLog = createLogger("EnhancedAdminDashboard")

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

export function EnhancedAdminDashboard() {
  const { user } = useAuth()
  const [models, setModels] = useState<Model[]>([])
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([])
  const [flagCount, setFlagCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [permissions, setPermissions] = useState<any>(null)
  const [availableRoles, setAvailableRoles] = useState<string[]>([])

  // Fetch all models for admin view
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        
        // Load models
        const response = await authedFetch("/api/models?scope=live", { cache: "no-store" })
        const data = await response.json()
        
        if (data.error) {
          setError(data.error)
        } else {
          setModels(data.data || [])
        }

        // Load permissions
        if (user) {
          const response = await authedFetch(`/api/permissions/user-permissions?userId=${user.id}`)
          const { permissions: perms } = await response.json()
          setPermissions(perms)
          
          const rolesResponse = await authedFetch(`/api/permissions/promotable-roles?userId=${user.id}`)
          const { roles } = await rolesResponse.json()
          setAvailableRoles(roles)
        }

        // Load pending invitations
        const invitationsResponse = await authedFetch("/api/admin/roles/pending")
        const invitationsData = await invitationsResponse.json()
        if (invitationsData.invitations) {
          setPendingInvitations(invitationsData.invitations)
        }

        // Load flag count
        try {
          const flagsResponse = await authedFetch("/api/admin/moderation/flags?status=open&limit=1")
          const flagsData = await flagsResponse.json()
          if (flagsData.success) {
            setFlagCount(flagsData.total || 0)
          }
        } catch (flagError) {
          adminDashLog.error("flag_count_failed", {
            err: flagError instanceof Error ? flagError.message : "unknown",
          })
          setFlagCount(0)
        }
      } catch (err: any) {
        setError(err.message || "Failed to fetch data")
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchData()
    }
  }, [user])

  // Calculate stats from real data
  const totalModels = models.length
  const liveModels = models.length
  const totalDownloads = models.reduce((sum, model) => sum + (model.downloads || 0), 0)
  const totalRevenue = models.reduce((sum, model) => sum + (model.price || 0), 0)

  const stats = [
    { title: "Total Models", value: totalModels, icon: Package, color: "text-blue-500" },
    { title: "Live Models", value: liveModels, icon: CheckCircle, color: "text-green-500" },
    { title: "Total Downloads", value: totalDownloads.toLocaleString(), icon: Download, color: "text-purple-500" },
    { title: "Content Flags", value: flagCount, icon: Flag, color: "text-red-500" },
  ]

  const handleInviteUser = async (email: string, role: string, reason: string) => {
    try {
      const response = await authedFetch("/api/admin/roles/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, targetRole: role, reason })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to send invitation")
      }

      // Refresh invitations
      const invitationsResponse = await authedFetch("/api/admin/roles/pending")
      const invitationsData = await invitationsResponse.json()
      if (invitationsData.invitations) {
        setPendingInvitations(invitationsData.invitations)
      }
    } catch (error: any) {
      throw new Error(error.message || "Failed to send invitation")
    }
  }

  const handleVoteOnInvitation = async (invitationId: string, vote: 'approve' | 'reject', reason: string) => {
    try {
      const response = await authedFetch("/api/admin/roles/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invitationId, vote, reason })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Failed to cast vote")
      }

      // Refresh invitations
      const invitationsResponse = await authedFetch("/api/admin/roles/pending")
      const invitationsData = await invitationsResponse.json()
      if (invitationsData.invitations) {
        setPendingInvitations(invitationsData.invitations)
      }
    } catch (error: any) {
      throw new Error(error.message || "Failed to cast vote")
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Crown className="h-8 w-8 text-yellow-500" />
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <Badge variant="outline" className="ml-auto">
              {user?.role}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            Manage users, content, and platform settings
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => {
            const Icon = stat.icon
            return (
              <Card key={index} className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">
                        {stat.title}
                      </p>
                      <p className="text-2xl font-bold">{stat.value}</p>
                    </div>
                    <Icon className={`h-8 w-8 ${stat.color}`} />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Main Content */}
        <Tabs defaultValue="role-management" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="role-management">Role Management</TabsTrigger>
            <TabsTrigger value="moderation">Moderation</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="models">Models</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="role-management" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">Role Management</h2>
              {permissions?.inviteUsers && (
                <Button onClick={() => setShowInviteModal(true)}>
                  <Mail className="h-4 w-4 mr-2" />
                  Send Invitation
                </Button>
              )}
            </div>
            
            <RoleManagementPanel 
              onInviteUser={handleInviteUser}
              onVoteOnInvitation={handleVoteOnInvitation}
            />
          </TabsContent>

          <TabsContent value="moderation" className="space-y-6">
            <ModerationDashboard />
          </TabsContent>

          <TabsContent value="users" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>User Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="text-muted-foreground mb-4">User management coming soon</div>
                  <p className="text-sm text-muted-foreground">
                    Advanced user management features will be available here
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="models" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Model Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {models.map((model) => (
                    <div key={model.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                          <Package className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <div>
                          <h3 className="font-medium">{model.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            {model.downloads} downloads • ${model.price}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button size="sm" variant="outline">
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>Platform Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Settings className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="text-muted-foreground mb-4">Settings coming soon</div>
                  <p className="text-sm text-muted-foreground">
                    Platform configuration options will be available here
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Invitation Modal */}
        <InvitationModal
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onInvite={handleInviteUser}
          availableRoles={availableRoles}
        />
      </div>
    </div>
  )
}
