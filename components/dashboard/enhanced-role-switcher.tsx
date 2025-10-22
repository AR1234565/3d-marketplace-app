"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Shield, Palette, User, Crown, UserCheck, Users } from "lucide-react"

interface RoleSwitcherProps {
  currentRole: "user" | "creator" | "super_user" | "founder" | "super_admin" | "admin" | "moderator"
  onRoleChange: (role: "user" | "creator" | "super_user" | "founder" | "super_admin" | "admin" | "moderator") => void
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
  // SECURITY: Only show roles that users can safely switch to themselves
  // Admin roles are hidden to prevent self-promotion attempts
  const safeRoles = [
    {
      id: "user" as const,
      name: "User",
      icon: User,
      description: "Buyer experience",
      color: "bg-primary",
    },
    {
      id: "creator" as const,
      name: "Creator",
      icon: Palette,
      description: "Seller dashboard",
      color: "bg-secondary",
    },
  ]

  // Show admin roles as disabled/informational only
  const adminRoles = [
    {
      id: "moderator" as const,
      name: "Moderator",
      icon: Users,
      description: "Content moderation",
      color: "bg-green-500",
    },
    {
      id: "admin" as const,
      name: "Admin",
      icon: UserCheck,
      description: "User management",
      color: "bg-blue-500",
    },
    {
      id: "super_admin" as const,
      name: "Super Admin",
      icon: Shield,
      description: "Full admin access",
      color: "bg-red-500",
    },
    {
      id: "founder" as const,
      name: "Founder",
      icon: Crown,
      description: "Platform founder",
      color: "bg-yellow-500",
    },
    {
      id: "super_user" as const,
      name: "Super User",
      icon: Shield,
      description: "Legacy admin",
      color: "bg-gradient-main",
    },
  ]

  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="secondary" className="text-xs">
            Demo Mode
          </Badge>
          <span className="text-sm text-muted-foreground">Switch between user roles (admin roles require invitation)</span>
        </div>
        
        {/* Safe roles that users can switch to */}
        <div className="mb-3">
          <div className="text-xs text-muted-foreground mb-2">Available Roles:</div>
          <div className="flex gap-2 flex-wrap">
            {safeRoles.map((role) => {
              const Icon = role.icon
              return (
                <Button
                  key={role.id}
                  variant={currentRole === role.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => onRoleChange(role.id)}
                  className={`flex items-center gap-2 ${
                    currentRole === role.id ? role.color : "bg-transparent border-border"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{role.name}</span>
                </Button>
              )
            })}
          </div>
        </div>

        {/* Admin roles shown as disabled/informational */}
        <div>
          <div className="text-xs text-muted-foreground mb-2">Admin Roles (Invitation Required):</div>
          <div className="flex gap-2 flex-wrap">
            {adminRoles.map((role) => {
              const Icon = role.icon
              const isCurrentRole = currentRole === role.id
              return (
                <Button
                  key={role.id}
                  variant={isCurrentRole ? "default" : "outline"}
                  size="sm"
                  disabled={!isCurrentRole} // Disable clicking for non-current admin roles
                  className={`flex items-center gap-2 ${
                    isCurrentRole ? role.color : "bg-transparent border-border opacity-50"
                  }`}
                  title={isCurrentRole ? "Current role" : "Admin roles require invitation through proper channels"}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{role.name}</span>
                </Button>
              )
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
