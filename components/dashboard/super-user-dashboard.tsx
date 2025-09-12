"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
} from "lucide-react"
import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"

interface Model {
  id: string
  title: string
  description: string
  price: number
  price_cents: number // Computed field for UI compatibility
  currency: string
  downloads: number
  created_at: string
  thumbnail_signed_url?: string
  status: string
  creator_id: string
}

export function SuperUserDashboard() {
  const { user } = useAuth()
  const [models, setModels] = useState<Model[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Fetch all models for admin view
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true)
        const response = await authedFetch("/api/models?scope=live", { cache: "no-store" })
        const data = await response.json()
        
        if (data.error) {
          setError(data.error)
        } else {
          setModels(data.models || [])
        }
      } catch (err: any) {
        setError(err.message || "Failed to fetch models")
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchModels()
    }
  }, [user])

  // Calculate stats from real data
  const totalModels = models.length
  const liveModels = models.filter(model => model.status === "LIVE").length
  const totalDownloads = models.reduce((sum, model) => sum + (model.downloads || 0), 0)
  const totalRevenue = models.reduce((sum, model) => sum + (model.price || 0), 0)

  const stats = [
    { title: "Total Models", value: totalModels.toString(), change: "All time", icon: Package },
    { title: "Live Models", value: liveModels.toString(), change: "Public", icon: CheckCircle },
    { title: "Total Downloads", value: totalDownloads.toString(), change: "All time", icon: TrendingUp },
    { title: "Platform Revenue", value: `$${totalRevenue.toFixed(2)}`, change: "Estimated", icon: TrendingUp },
  ]

  // No reports system yet
  const reports: any[] = []
  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.title} className="bg-card border-border">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.title}</p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-green-500">{stat.change} from last month</p>
                  </div>
                  <div className="h-12 w-12 bg-gradient-main rounded-lg flex items-center justify-center">
                    <Icon className="h-6 w-6 text-primary-foreground" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Management Tabs */}
      <Tabs defaultValue="users" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users">Manage Users</TabsTrigger>
          <TabsTrigger value="models">Manage Models</TabsTrigger>
          <TabsTrigger value="reports">Reports & Flags</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>User Management</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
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
              {loading ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground">Loading models...</div>
                </div>
              ) : error ? (
                <div className="text-center py-8">
                  <div className="text-destructive">Error: {error}</div>
                </div>
              ) : models.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-muted-foreground mb-4">No models uploaded yet</div>
                  <p className="text-sm text-muted-foreground">
                    Models will appear here once creators start uploading
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {models.map((model) => (
                    <div key={model.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                      <div className="flex items-center gap-4">
                        <div className="h-16 w-16 bg-muted rounded-lg flex items-center justify-center overflow-hidden">
                          {model.thumbnail_signed_url ? (
                            <img
                              src={model.thumbnail_signed_url}
                              alt={model.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="h-8 w-8 text-muted-foreground" />
                          )}
                        </div>
                        <div>
                          <p className="font-semibold">{model.title}</p>
                          <p className="text-sm text-muted-foreground">by Creator</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant={model.status === "LIVE" ? "default" : "secondary"}
                              className={model.status === "LIVE" ? "bg-green-500" : ""}
                            >
                              {model.status}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {model.currency} {model.price.toFixed(2)}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              • {model.downloads} downloads
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.location.href = `/marketplace/product/${model.id}`}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => window.location.href = `/api/download/${model.id}`}
                        >
                          <Download className="h-4 w-4 mr-1" />
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Reports & Moderation Queue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-muted-foreground mb-4">No reports system yet</div>
                <p className="text-sm text-muted-foreground">
                  Content moderation and reporting features will be available here
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
