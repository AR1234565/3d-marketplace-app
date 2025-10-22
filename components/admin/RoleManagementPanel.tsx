"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { 
  Users, 
  UserPlus, 
  Shield, 
  Crown, 
  UserCheck, 
  UserX, 
  Search,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle
} from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  avatar?: string
  createdAt: string
  lastActiveAt?: string
}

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

interface RoleManagementPanelProps {
  onInviteUser: (email: string, role: string, reason: string) => Promise<void>
  onVoteOnInvitation: (invitationId: string, vote: 'approve' | 'reject', reason: string) => Promise<void>
}

export function RoleManagementPanel({ onInviteUser, onVoteOnInvitation }: RoleManagementPanelProps) {
  const { user } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedRole, setSelectedRole] = useState<string>("all")
  const [permissions, setPermissions] = useState<any>(null)

  // Role configuration
  const roleConfig = {
    FOUNDER: { label: "Founder", icon: Crown, color: "bg-yellow-500", level: 5 },
    SUPER_ADMIN: { label: "Super Admin", icon: Shield, color: "bg-red-500", level: 4 },
    ADMIN: { label: "Admin", icon: UserCheck, color: "bg-blue-500", level: 3 },
    MODERATOR: { label: "Moderator", icon: Users, color: "bg-green-500", level: 2 },
    CREATOR: { label: "Creator", icon: UserPlus, color: "bg-purple-500", level: 1 },
    BUYER: { label: "Buyer", icon: Users, color: "bg-gray-500", level: 0 }
  }

  useEffect(() => {
    if (user) {
      loadData()
      loadPermissions()
    }
  }, [user])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Load users
      const usersResponse = await authedFetch("/api/admin/users")
      const usersData = await usersResponse.json()
      if (usersData.success) {
        setUsers(usersData.users)
      }

      // Load pending invitations
      const invitationsResponse = await authedFetch("/api/admin/roles/pending")
      const invitationsData = await invitationsResponse.json()
      if (invitationsData.success) {
        setPendingInvitations(invitationsData.invitations)
      }
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  const loadPermissions = async () => {
    if (user) {
      const response = await authedFetch(`/api/permissions/user-permissions?userId=${user.id}`)
      const { permissions: perms } = await response.json()
      setPermissions(perms)
    }
  }

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = selectedRole === "all" || user.role === selectedRole
    return matchesSearch && matchesRole
  })

  const handleInviteUser = async (email: string, role: string, reason: string) => {
    try {
      await onInviteUser(email, role, reason)
      await loadData() // Refresh data
    } catch (error) {
      console.error("Error inviting user:", error)
    }
  }

  const handleVote = async (invitationId: string, vote: 'approve' | 'reject', reason: string) => {
    try {
      await onVoteOnInvitation(invitationId, vote, reason)
      await loadData() // Refresh data
    } catch (error) {
      console.error("Error voting:", error)
    }
  }

  if (loading) {
    return (
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Role Management
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="users">Users ({users.length})</TabsTrigger>
            <TabsTrigger value="invitations">
              Pending Invitations ({pendingInvitations.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
            {/* Search and Filter */}
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {Object.entries(roleConfig).map(([role, config]) => (
                    <SelectItem key={role} value={role}>
                      {config.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Users List */}
            <div className="space-y-2">
              {filteredUsers.map((user) => {
                const config = roleConfig[user.role as keyof typeof roleConfig]
                const Icon = config?.icon || Users
                return (
                  <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback>
                          {user.firstName[0]}{user.lastName[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="text-sm text-muted-foreground">{user.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={`${config?.color} text-white`}>
                        <Icon className="h-3 w-3 mr-1" />
                        {config?.label}
                      </Badge>
                      {permissions?.promoteUsers && (
                        <Button size="sm" variant="outline">
                          Manage
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </TabsContent>

          <TabsContent value="invitations" className="space-y-4">
            {/* Invitations List */}
            <div className="space-y-3">
              {pendingInvitations.map((invitation) => (
                <div key={invitation.id} className="p-4 border rounded-lg">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{invitation.email}</span>
                        <Badge variant="outline">
                          {roleConfig[invitation.targetRole as keyof typeof roleConfig]?.label}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        Invited by {invitation.invitedBy.name} ({invitation.invitedBy.email})
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                        </div>
                        <div className="flex items-center gap-1">
                          <CheckCircle className="h-3 w-3 text-green-500" />
                          {invitation.votes.filter(v => v.vote === 'approve').length} Approve
                        </div>
                        <div className="flex items-center gap-1">
                          <XCircle className="h-3 w-3 text-red-500" />
                          {invitation.votes.filter(v => v.vote === 'reject').length} Reject
                        </div>
                      </div>
                    </div>
                    {permissions?.voteOnInvitations && (
                      <div className="flex gap-2">
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleVote(invitation.id, 'approve', '')}
                        >
                          Approve
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleVote(invitation.id, 'reject', '')}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
