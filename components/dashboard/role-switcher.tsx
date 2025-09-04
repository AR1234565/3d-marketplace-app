"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Shield, Palette, User } from "lucide-react"

interface RoleSwitcherProps {
  currentRole: "user" | "creator" | "super_user"
  onRoleChange: (role: "user" | "creator" | "super_user") => void
}

export function RoleSwitcher({ currentRole, onRoleChange }: RoleSwitcherProps) {
  const roles = [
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
    {
      id: "super_user" as const,
      name: "Super User",
      icon: Shield,
      description: "Admin controls",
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
          <span className="text-sm text-muted-foreground">Switch roles to preview different views</span>
        </div>
        <div className="flex gap-2">
          {roles.map((role) => {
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
      </CardContent>
    </Card>
  )
}
