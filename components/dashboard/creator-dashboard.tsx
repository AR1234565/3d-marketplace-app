"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfiguratorPanel } from "@/components/dashboard/configurator-panel"
import { DollarSign, Download, Eye, TrendingUp, Package, Users, Share2, Edit, Globe, EyeOff } from "lucide-react"
import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { Model } from "@/lib/types"

export function CreatorDashboard() {
  const { user } = useAuth()
  const [showConfigurator, setShowConfigurator] = useState(false)
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [models, setModels] = useState<Model[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  // Fetch creator's models
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true)
        const response = await authedFetch("/api/models?scope=mine", { cache: "no-store" })
        const data = await response.json()
        
        if (data.error) {
          setError(data.error)
        } else {
          setModels(data.data || [])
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
  const totalRevenue = models.reduce((sum, model) => sum + (model.price || 0), 0)
  const totalDownloads = models.reduce((sum, model) => sum + (model.downloads || 0), 0)
  const totalModels = models.length
  const publicModels = models.length // All models returned by API are available

  const stats = [
    { title: "Total Revenue", value: `$${totalRevenue.toFixed(2)}`, change: "Real-time", icon: DollarSign },
    { title: "Models Created", value: totalModels.toString(), change: "Total", icon: Package },
    { title: "Total Downloads", value: totalDownloads.toString(), change: "All time", icon: Download },
    { title: "Public Models", value: publicModels.toString(), change: "Live", icon: Users },
  ]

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

      {/* Creator Tools */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Button
          onClick={() => window.location.href = "/my-models"}
          className="bg-gradient-main text-primary-foreground glow-hover"
        >
          <Package className="h-4 w-4 mr-2" />
          Manage My Models
        </Button>
      </div>

      {/* Configurator Panel */}
      {showConfigurator && selectedModel && (
        <ConfiguratorPanel 
          onClose={() => {
            setShowConfigurator(false)
            setSelectedModel(null)
          }} 
          model={selectedModel}
        />
      )}

      {/* My Models */}
      <Tabs defaultValue="models" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="models">My Models</TabsTrigger>
          <TabsTrigger value="analytics">Sales & Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="models" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>My Models</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground">Loading your models...</div>
                </div>
              ) : error ? (
                <div className="text-center py-8">
                  <div className="text-destructive">Error: {error}</div>
                </div>
              ) : models.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-muted-foreground mb-4">No models uploaded yet</div>
                  <Button 
                    onClick={() => window.location.href = "/my-models"}
                    className="bg-gradient-main text-primary-foreground glow-hover"
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Upload Your First Model
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {models.map((model) => (
                    <Card key={model.id} className="bg-muted border-border">
                      <CardContent className="p-0">
                        <div className="relative aspect-square overflow-hidden rounded-t-lg">
                          <img
                            src={model.thumbnail_signed_url || "/placeholder.svg"}
                            alt={model.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge 
                              variant={model.status === 'LIVE' ? "default" : "secondary"}
                              className={model.status === 'LIVE' ? "bg-green-500" : ""}
                            >
                              {model.status === 'LIVE' ? 'Live' : 'Draft'}
                            </Badge>
                          </div>
                        </div>
                        <div className="p-4 space-y-3">
                          <div>
                            <h3 className="font-semibold">{model.title}</h3>
                            <p className="text-lg font-bold text-primary">
                              {model.currency} {(model.price || 0).toFixed(2)}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <p className="text-muted-foreground">Downloads</p>
                              <p className="font-semibold">{model.downloads}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground">Format</p>
                              <p className="font-semibold">3D Model</p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 bg-transparent"
                              onClick={() => {
                                setSelectedModel(model)
                                setShowConfigurator(true)
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View in Configurator
                            </Button>
                            <Button 
                              variant={model.status === 'LIVE' ? "outline" : "default"}
                              size="sm" 
                              className={model.status === 'LIVE' ? "bg-transparent" : "bg-gradient-main text-primary-foreground"}
                              onClick={async () => {
                                try {
                                  const newStatus = model.status === 'LIVE' ? 'DRAFT' : 'LIVE';
                                  const endpoint = newStatus === 'LIVE' ? 'publish' : 'unpublish';
                                  
                                  const response = await authedFetch(`/api/models/${model.id}/${endpoint}`, {
                                    method: "POST",
                                  });
                                  
                                  const data = await response.json();
                                  if (data.error) {
                                    throw new Error(data.error);
                                  }
                                  
                                  // Refresh models list
                                  const refreshResponse = await authedFetch("/api/models?scope=mine", { cache: "no-store" });
                                  const refreshData = await refreshResponse.json();
                                  if (!refreshData.error) {
                                    setModels(refreshData.data || []);
                                  }
                                } catch (err: any) {
                                  console.error('Failed to toggle publish status:', err);
                                  alert(err.message || "Failed to update model status");
                                }
                              }}
                            >
                              {model.status === 'LIVE' ? (
                                <>
                                  <EyeOff className="h-4 w-4 mr-1" />
                                  Unpublish
                                </>
                              ) : (
                                <>
                                  <Globe className="h-4 w-4 mr-1" />
                                  Publish
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Analytics Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Performance Summary</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Revenue:</span>
                      <span className="font-semibold">${totalRevenue.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Downloads:</span>
                      <span className="font-semibold">{totalDownloads}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Models Created:</span>
                      <span className="font-semibold">{totalModels}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Public Models:</span>
                      <span className="font-semibold">{publicModels}</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Recent Activity</h3>
                  <div className="space-y-2">
                    {models.slice(0, 3).map((model) => (
                      <div key={model.id} className="flex justify-between items-center p-2 bg-muted rounded">
                        <span className="text-sm">{model.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {model.created_at ? new Date(model.created_at).toLocaleDateString() : 'Unknown'}
                        </span>
                      </div>
                    ))}
                    {models.length === 0 && (
                      <p className="text-sm text-muted-foreground">No models yet</p>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
