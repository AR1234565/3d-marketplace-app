"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/components/auth-provider"
import { SuperUserDashboard } from "@/components/dashboard/super-user-dashboard"
import { CreatorDashboard } from "@/components/dashboard/creator-dashboard"
import { UserDashboard } from "@/components/dashboard/user-dashboard"
import { RoleSwitcher } from "@/components/dashboard/role-switcher"
export default function DashboardPage() {
  const { user, switchRole } = useAuth()

  const renderDashboard = () => {
    switch (user?.role) {
      case "SUPER":
        return <SuperUserDashboard />
      case "CREATOR":
        return <CreatorDashboard />
      default:
        return <UserDashboard />
    }
  }

  const handleRoleChange = (role: "user" | "creator" | "super_user") => {
    const newRole = role === "super_user" ? "SUPER" : 
                   role === "creator" ? "CREATOR" : 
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
