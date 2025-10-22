"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/components/auth-provider"
import { SuperUserDashboard } from "@/components/dashboard/super-user-dashboard"
import { CreatorDashboard } from "@/components/dashboard/creator-dashboard"
import { UserDashboard } from "@/components/dashboard/user-dashboard"
import { RoleSwitcher } from "@/components/dashboard/enhanced-role-switcher"
import { EnhancedAdminDashboard } from "@/components/admin/EnhancedAdminDashboard"
export default function DashboardPage() {
  const { user, switchRole } = useAuth()

  const renderDashboard = () => {
    switch (user?.role) {
      case "FOUNDER":
      case "SUPER_ADMIN":
      case "ADMIN":
      case "SUPER":
        return <EnhancedAdminDashboard />
      case "CREATOR":
        return <CreatorDashboard />
      default:
        return <UserDashboard />
    }
  }

  const handleRoleChange = (role: "user" | "creator" | "super_user" | "founder" | "super_admin" | "admin" | "moderator") => {
    const newRole = role === "super_user" ? "SUPER" : 
                   role === "creator" ? "CREATOR" : 
                   role === "founder" ? "FOUNDER" :
                   role === "super_admin" ? "SUPER_ADMIN" :
                   role === "admin" ? "ADMIN" :
                   role === "moderator" ? "MODERATOR" :
                   "BUYER"
    switchRole(newRole)
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen flex flex-col">
        <Navigation />

        <main className="flex-1">
          <div className="container mx-auto px-4 py-8">
            {/* Header with Role Switcher */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
              <div>
                <h1 className="text-3xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">
                  Welcome back, {user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.email?.split('@')[0] || 'User'}
                </p>
              </div>
              <RoleSwitcher 
                currentRole={
                  user?.role === "SUPER" ? "super_user" : 
                  user?.role === "CREATOR" ? "creator" : 
                  user?.role === "FOUNDER" ? "founder" :
                  user?.role === "SUPER_ADMIN" ? "super_admin" :
                  user?.role === "ADMIN" ? "admin" :
                  user?.role === "MODERATOR" ? "moderator" :
                  "user"
                } 
                onRoleChange={handleRoleChange} 
              />
            </div>

            {/* Dashboard Content */}
            {renderDashboard()}
          </div>
        </main>

        <Footer />
      </div>
    </ProtectedRoute>
  )
}
