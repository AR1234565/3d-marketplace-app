"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/components/auth-provider"
import { SuperUserDashboard } from "@/components/dashboard/super-user-dashboard"
import { CreatorDashboard } from "@/components/dashboard/creator-dashboard"
import { UserDashboard } from "@/components/dashboard/user-dashboard"
import { RoleSwitcher } from "@/components/dashboard/role-switcher"
import { testUsers } from "@/lib/test-users"

export default function DashboardPage() {
  const { user, switchRole } = useAuth()

  const currentTestUser = testUsers.find((u) => u.id === user?.id)

  const renderDashboard = () => {
    switch (user?.role) {
      case "super_user":
        return <SuperUserDashboard />
      case "creator":
        return <CreatorDashboard />
      default:
        return <UserDashboard />
    }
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
                  Welcome back, {user?.firstName} {user?.lastName}
                </p>
                {currentTestUser && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Current User:</span>
                    <span className="text-sm font-medium">{currentTestUser.name}</span>
                    <span className="text-xs bg-muted px-2 py-1 rounded capitalize">
                      {currentTestUser.role.replace("_", " ")}
                    </span>
                  </div>
                )}
              </div>
              <RoleSwitcher currentRole={user?.role || "user"} onRoleChange={switchRole} />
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
