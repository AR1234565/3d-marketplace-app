"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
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
    voterId: string
    voter: string
    voterEmail: string
    voterRole: string
    vote: string
    reason?: string
    votedAt: string
  }[]
  voteCounts: {
    approve: number
    reject: number
    totalCast: number
    totalEligible: number
    remaining: number
  }
  eligibleVoters: {
    id: string
    display_name: string
    email: string
    role: string
  }[]
  createdAt: string
  expiresAt: string
}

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
  const [showRoleModal, setShowRoleModal] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [newRole, setNewRole] = useState<string>("")
  const [promotionReason, setPromotionReason] = useState("")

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
      loadPendingInvitations()
    }
  }, [user])

  const loadPendingInvitations = async () => {
    try {
      const response = await authedFetch("/api/admin/roles/pending")
      const data = await response.json()
      if (data.invitations) {
        setPendingInvitations(data.invitations)
      }
    } catch (error) {
      console.error("Error loading pending invitations:", error)
    }
  }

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
      await loadPendingInvitations() // Refresh pending invitations
    } catch (error) {
      console.error("Error voting:", error)
    }
  }

  const handleManageUser = (user: User) => {
    setSelectedUser(user)
    setNewRole("")
    setPromotionReason("")
    setShowRoleModal(true)
  }

  const handleRoleChange = async () => {
    if (!selectedUser || !newRole) return

    try {
      const currentLevel = roleConfig[selectedUser.role as keyof typeof roleConfig]?.level || 0
      const newLevel = roleConfig[newRole as keyof typeof roleConfig]?.level || 0
      
      let response: Response
      let successMessage: string
      
      if (newLevel > currentLevel) {
        // PROMOTION: Always use invitation system (requires voting)
        response = await authedFetch("/api/admin/roles/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: selectedUser.email,
            targetRole: newRole,
            reason: promotionReason || "Role promotion by admin"
          })
        })
        successMessage = `Invitation sent to ${selectedUser.firstName} ${selectedUser.lastName} for ${roleConfig[newRole as keyof typeof roleConfig]?.label} role. The promotion will require voting from other admins.`
      } else if (newLevel < currentLevel) {
        // DEMOTION: Check caller's role
        if (user?.role === 'FOUNDER') {
          // FOUNDER: Direct demotion (no voting)
          response = await authedFetch("/api/admin/roles/demote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: selectedUser.id,
              newRole: newRole,
              reason: promotionReason || "Role demotion by founder"
            })
          })
          successMessage = `Successfully demoted ${selectedUser.firstName} ${selectedUser.lastName} to ${roleConfig[newRole as keyof typeof roleConfig]?.label}`
        } else {
          // SUPER_ADMIN/ADMIN: Use invitation system for demotions (requires voting)
          response = await authedFetch("/api/admin/roles/invite", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: selectedUser.email,
              targetRole: newRole,
              reason: promotionReason || "Role demotion by admin"
            })
          })
          successMessage = `Demotion invitation sent to ${selectedUser.firstName} ${selectedUser.lastName} for ${roleConfig[newRole as keyof typeof roleConfig]?.label} role. The demotion will require voting from other admins.`
        }
      } else {
        // SAME LEVEL: Not allowed
        alert("Cannot change to the same role level")
        return
      }

      const data = await response.json()
      if (data.success) {
        // Refresh the user list and pending invitations
        loadData()
        loadPendingInvitations()
        setShowRoleModal(false)
        setSelectedUser(null)
        setNewRole("")
        setPromotionReason("")
        alert(successMessage)
      } else {
        alert(`Failed to change role: ${data.error}`)
      }
    } catch (error) {
      console.error("Error changing role:", error)
      alert("Failed to change role")
    }
  }

  const getAvailableRoles = (currentRole: string) => {
    const currentLevel = roleConfig[currentRole as keyof typeof roleConfig]?.level || 0
    const userLevel = roleConfig[user?.role as keyof typeof roleConfig]?.level || 0
    
    return Object.entries(roleConfig)
      .filter(([role, config]) => {
        const targetLevel = config.level
        
        // Don't show current role
        if (targetLevel === currentLevel) return false
        
        // FOUNDER can promote/demote to any role
        if (user?.role === 'FOUNDER') return true
        
        // SUPER_ADMIN can promote to ADMIN and MODERATOR, demote from ADMIN and MODERATOR to CREATOR/BUYER
        if (user?.role === 'SUPER_ADMIN') {
          if (targetLevel > currentLevel) {
            // Promotion: Can only promote to ADMIN and MODERATOR
            return ['ADMIN', 'MODERATOR'].includes(role)
          } else {
            // Demotion: Can demote from ADMIN and MODERATOR to CREATOR/BUYER
            if (['ADMIN', 'MODERATOR'].includes(currentRole)) {
              return ['CREATOR', 'BUYER'].includes(role)
            }
            return false
          }
        }
        
        // ADMIN can promote to MODERATOR, demote from MODERATOR to CREATOR/BUYER
        if (user?.role === 'ADMIN') {
          if (targetLevel > currentLevel) {
            // Promotion: Can only promote to MODERATOR
            return role === 'MODERATOR'
          } else {
            // Demotion: Can demote from MODERATOR to CREATOR/BUYER
            if (currentRole === 'MODERATOR') {
              return ['CREATOR', 'BUYER'].includes(role)
            }
            return false
          }
        }
        
        // Others cannot promote/demote anyone
        return false
      })
      .map(([role, config]) => ({ role, ...config }))
  }

  const getUserPendingInvitation = (userEmail: string) => {
    return pendingInvitations.find(inv => inv.email === userEmail)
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
    <>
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
                      const pendingInvitation = getUserPendingInvitation(user.email)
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
                              <div className="font-medium flex items-center gap-2">
                                {user.firstName} {user.lastName}
                                {pendingInvitation && (
                                  <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-300">
                                    <Clock className="h-3 w-3 mr-1" />
                                    Pending {pendingInvitation.targetRole}
                                    <span className="ml-1 text-xs">
                                      ({pendingInvitation.voteCounts.totalCast}/{pendingInvitation.voteCounts.totalEligible})
                                    </span>
                                  </Badge>
                                )}
                              </div>
                              <div className="text-sm text-muted-foreground">{user.email}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={`${config?.color} text-white`}>
                              <Icon className="h-3 w-3 mr-1" />
                              {config?.label}
                            </Badge>
                            {permissions?.promoteUsers && !pendingInvitation && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => handleManageUser(user)}
                              >
                                Invite Role
                              </Button>
                            )}
                            {pendingInvitation && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                disabled
                                className="text-orange-600"
                              >
                                <Clock className="h-3 w-3 mr-1" />
                                Awaiting Votes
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
                        
                        {/* Vote Progress */}
                        <div className="mb-3">
                          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                            <div className="flex items-center gap-1">
                              <CheckCircle className="h-3 w-3 text-green-500" />
                              {invitation.voteCounts.approve} Approve
                            </div>
                            <div className="flex items-center gap-1">
                              <XCircle className="h-3 w-3 text-red-500" />
                              {invitation.voteCounts.reject} Reject
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-orange-500" />
                              {invitation.voteCounts.remaining} Pending
                            </div>
                            <div className="flex items-center gap-1">
                              <Users className="h-3 w-3 text-blue-500" />
                              {invitation.voteCounts.totalCast}/{invitation.voteCounts.totalEligible} Total
                            </div>
                          </div>
                          
                          {/* Unanimous Approval Notice */}
                          <div className="mb-2 p-2 bg-blue-50 rounded-md">
                            <div className="text-xs font-medium text-blue-800">
                              ⚠️ Unanimous approval required - ALL votes must be YES
                            </div>
                            <div className="text-xs text-blue-600 mt-1">
                              Any NO vote will result in rejection
                            </div>
                          </div>
                          
                          {/* Progress Bar */}
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-300 ${
                                invitation.voteCounts.reject > 0 ? 'bg-red-500' : 'bg-blue-600'
                              }`}
                              style={{ width: `${(invitation.voteCounts.totalCast / invitation.voteCounts.totalEligible) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        {/* Vote Details (for FOUNDER) */}
                        {user?.role === 'FOUNDER' && invitation.votes.length > 0 && (
                          <div className="mb-3 p-2 bg-gray-50 rounded-md">
                            <div className="text-xs font-medium text-gray-700 mb-1">Vote Details:</div>
                            <div className="space-y-1">
                              {invitation.votes.map((vote, index) => (
                                <div key={index} className="flex items-center gap-2 text-xs">
                                  <Badge 
                                    variant={vote.vote === 'approve' ? 'default' : 'destructive'}
                                    className="text-xs px-1 py-0"
                                  >
                                    {vote.vote === 'approve' ? '✓' : '✗'}
                                  </Badge>
                                  <span className="font-medium">{vote.voter}</span>
                                  <span className="text-muted-foreground">({vote.voterRole})</span>
                                  {vote.reason && <span className="text-muted-foreground">- {vote.reason}</span>}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Pending Voters (for FOUNDER) */}
                        {user?.role === 'FOUNDER' && invitation.voteCounts.remaining > 0 && (
                          <div className="mb-3 p-2 bg-yellow-50 rounded-md">
                            <div className="text-xs font-medium text-yellow-700 mb-1">Awaiting Votes From:</div>
                            <div className="space-y-1">
                              {invitation.eligibleVoters
                                .filter(voter => !invitation.votes.some(vote => vote.voterId === voter.id))
                                .map((voter, index) => (
                                <div key={index} className="text-xs text-yellow-600">
                                  {voter.display_name} ({voter.role})
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Expires {new Date(invitation.expiresAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      {permissions?.voteOnInvitations && (
                        <div className="flex gap-2">
                          {(() => {
                            // Check if current user has already voted
                            const userVote = invitation.votes.find(vote => vote.voterId === user?.id);
                            
                            if (userVote) {
                              // User has already voted - show friendly message
                              return (
                                <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-md">
                                  <CheckCircle className="h-4 w-4 text-green-600" />
                                  <div className="text-sm">
                                    <div className="font-medium text-green-800">Vote Cast!</div>
                                    <div className="text-green-600">
                                      You voted <span className="font-medium">{userVote.vote === 'approve' ? '✓ Approve' : '✗ Reject'}</span>
                                      {userVote.reason && ` - ${userVote.reason}`}
                                    </div>
                                  </div>
                                </div>
                              );
                            } else {
                              // User hasn't voted yet - show vote buttons
                              return (
                                <>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleVote(invitation.id, 'approve', '')}
                                    className="hover:bg-green-50 hover:border-green-300 hover:text-green-700"
                                  >
                                    <CheckCircle className="h-4 w-4 mr-1" />
                                    Approve
                                  </Button>
                                  <Button 
                                    size="sm" 
                                    variant="outline"
                                    onClick={() => handleVote(invitation.id, 'reject', '')}
                                    className="hover:bg-red-50 hover:border-red-300 hover:text-red-700"
                                  >
                                    <XCircle className="h-4 w-4 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              );
                            }
                          })()}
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

          {/* Role Management Modal */}
          <Dialog open={showRoleModal} onOpenChange={setShowRoleModal}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {selectedUser && newRole ? (
                    (() => {
                      const currentLevel = roleConfig[selectedUser.role as keyof typeof roleConfig]?.level || 0
                      const newLevel = roleConfig[newRole as keyof typeof roleConfig]?.level || 0
                      if (newLevel > currentLevel) {
                        return "Send Role Invitation"
                      } else if (newLevel < currentLevel) {
                        if (user?.role === 'FOUNDER') {
                          return "Demote User Role"
                        } else {
                          return "Send Demotion Invitation"
                        }
                      } else {
                        return "Invalid Role Change"
                      }
                    })()
                  ) : "Manage User Role"}
                </DialogTitle>
              </DialogHeader>
          
          {selectedUser && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm text-muted-foreground">Managing role for:</p>
                <p className="font-medium">{selectedUser.firstName} {selectedUser.lastName}</p>
                <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                <div className="text-sm">
                  Current Role: <Badge className={`${roleConfig[selectedUser.role as keyof typeof roleConfig]?.color} text-white`}>
                    {roleConfig[selectedUser.role as keyof typeof roleConfig]?.label}
                  </Badge>
                </div>
              </div>

                  <div className="space-y-2">
                    <Label htmlFor="new-role">Target Role</Label>
                    <Select value={newRole} onValueChange={setNewRole}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select target role..." />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableRoles(selectedUser.role).map(({ role, label, color }) => (
                          <SelectItem key={role} value={role}>
                            <div className="flex items-center gap-2">
                              <Badge className={`${color} text-white`}>
                                {label}
                              </Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="reason">Reason (optional)</Label>
                    <Input
                      id="reason"
                      placeholder="Reason for role invitation..."
                      value={promotionReason}
                      onChange={(e) => setPromotionReason(e.target.value)}
                    />
                  </div>

                  <div className="p-3 bg-blue-50 rounded-md">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> {
                        selectedUser && newRole ? (
                          (() => {
                            const currentLevel = roleConfig[selectedUser.role as keyof typeof roleConfig]?.level || 0
                            const newLevel = roleConfig[newRole as keyof typeof roleConfig]?.level || 0
                            if (newLevel > currentLevel) {
                              return "This will send an invitation that requires voting from other admins before the promotion takes effect."
                            } else if (newLevel < currentLevel) {
                              if (user?.role === 'FOUNDER') {
                                return "This will immediately demote the user (FOUNDER has direct demotion authority)."
                              } else {
                                return "This will send a demotion invitation that requires voting from other admins before the demotion takes effect."
                              }
                            } else {
                              return "Cannot change to the same role level."
                            }
                          })()
                        ) : "Select a target role to see the action details."
                      }
                    </p>
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    <Button 
                      variant="outline" 
                      onClick={() => setShowRoleModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleRoleChange}
                      disabled={!newRole}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {selectedUser && newRole ? (
                        (() => {
                          const currentLevel = roleConfig[selectedUser.role as keyof typeof roleConfig]?.level || 0
                          const newLevel = roleConfig[newRole as keyof typeof roleConfig]?.level || 0
                          if (newLevel > currentLevel) {
                            return "Send Invitation"
                          } else if (newLevel < currentLevel) {
                            if (user?.role === 'FOUNDER') {
                              return "Demote User"
                            } else {
                              return "Send Demotion Invitation"
                            }
                          } else {
                            return "Invalid Action"
                          }
                        })()
                      ) : "Select Role"}
                    </Button>
                  </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}