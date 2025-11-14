"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { ProtectedRoute } from "@/components/protected-route"
import { ModerationQueue } from "@/components/admin/ModerationQueue"
import { useAuth } from "@/components/auth-provider"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function ModerationPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading && user) {
      const isModerator = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(user.role)
      if (!isModerator) {
        router.push("/dashboard")
      }
    } else if (!isLoading && !user) {
      router.push("/auth")
    }
  }, [user, isLoading, router])

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  const isModerator = ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(user.role)
  if (!isModerator) {
    return null
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold">Moderation Queue</h1>
            <p className="text-muted-foreground">
              Review and manage community reports and content moderation
            </p>
          </div>
          <ModerationQueue />
        </div>
      </main>
      <Footer />
    </div>
  )
}

