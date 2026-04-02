"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfiguratorPanel } from "@/components/dashboard/configurator-panel"
import { BasicAnalytics } from "@/components/BasicAnalytics"
import { Download, Package, Heart, ShoppingCart, Eye, Share2, Palette } from "lucide-react"
import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { authedFetch } from "@/lib/authedFetch"
import { Model, ModelCard } from "@/lib/types"
import { fetchJSON, formatPrice, formatDate } from "@/lib/apiUtils"
import type { OrderContract } from "@/lib/api/orderContract"

export function UserDashboard() {
  const { user } = useAuth()
  const [showConfigurator, setShowConfigurator] = useState(false)
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)

  type PurchasedModel = Model & { purchased_at?: string; order_id?: string }
  const [purchasedModels, setPurchasedModels] = useState<PurchasedModel[]>([])
  const [favoriteModels, setFavoriteModels] = useState<ModelCard[]>([])
  const [loading, setLoading] = useState(true)
  const [favoritesLoading, setFavoritesLoading] = useState(false)
  const [error, setError] = useState("")

  // Fetch user's purchased models from orders
  useEffect(() => {
    const fetchPurchasedModels = async () => {
      try {
        setLoading(true)
        const response = await authedFetch("/api/orders", { cache: "no-store" })
        const data = await response.json()
        
        if (data.error) {
          setError(data.error)
        } else {
          // Get all purchased models from completed orders
          const orders = (data.orders || []) as OrderContract[]
          const purchased: PurchasedModel[] = []
          
          orders.forEach((order) => {
            if (order.status === "completed" && order.order_items?.length) {
              order.order_items.forEach((item) => {
                if (item.model) {
                  purchased.push({
                    ...item.model,
                    creator_id: item.model.owner.id,
                    files: [],
                    tags: [],
                    thumbnail_signed_url: item.model.thumbnail_url ?? undefined,
                    purchased_at: order.created_at,
                    order_id: order.id,
                  } as PurchasedModel)
                }
              })
            }
          })
          
          setPurchasedModels(purchased)
        }
      } catch (err: any) {
        setError(err.message || "Failed to fetch purchased models")
      } finally {
        setLoading(false)
      }
    }

    if (user) {
      fetchPurchasedModels()
    }
  }, [user])

  // Fetch user's favorites
  const fetchFavorites = async () => {
    if (!user) return
    
    try {
      setFavoritesLoading(true)
      const data = await fetchJSON<{ data: ModelCard[] }>("/api/favorites", {
        cache: "no-store"
      })
      setFavoriteModels(data.data || [])
    } catch (err: any) {
      console.error("Failed to fetch favorites:", err)
      setFavoriteModels([])
    } finally {
      setFavoritesLoading(false)
    }
  }

  // Calculate stats from real data
  const totalPurchases = purchasedModels.length
  const totalDownloads = purchasedModels.reduce((sum, model) => sum + (model.downloads || 0), 0)
  const totalFavorites = favoriteModels.length
  const cartItems = [] // No cart system yet

  const stats = [
    { title: "Purchased Models", value: totalPurchases.toString(), change: "My purchases", icon: Package },
    { title: "Total Downloads", value: totalDownloads.toString(), change: "All time", icon: Download },
    { title: "Favorites", value: totalFavorites.toString(), change: "Saved models", icon: Heart },
    { title: "Cart Items", value: cartItems.length.toString(), change: "Shopping cart", icon: ShoppingCart },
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
                    <p className="text-xs text-muted-foreground">{stat.change}</p>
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

      {/* Quick Actions */}
      <div className="flex flex-col sm:flex-row gap-4">
        <Button 
          variant="outline" 
          className="bg-transparent border-border"
          onClick={() => window.location.href = "/marketplace"}
        >
          <Package className="h-4 w-4 mr-2" />
          Browse Marketplace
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

      {/* User Content */}
      <Tabs defaultValue="purchases" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="purchases">My Purchases</TabsTrigger>
          <TabsTrigger value="favorites" onClick={fetchFavorites}>Favorites</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="shared">Shared with Me</TabsTrigger>
          <TabsTrigger value="cart">Cart & Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="purchases" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>My Purchased Models</CardTitle>
              <CardDescription>Models you've purchased from the marketplace</CardDescription>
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
              ) : purchasedModels.length === 0 ? (
                <div className="text-center py-12">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="text-muted-foreground mb-4">No purchased models yet</div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Start shopping to see your purchases here
                  </p>
                  <Button 
                    onClick={() => window.location.href = "/marketplace"}
                    className="bg-gradient-main text-primary-foreground glow-hover"
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Browse Marketplace
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {purchasedModels.map((model) => (
                    <Card key={model.id} className="bg-muted border-border">
                      <CardContent className="p-0">
                        <div className="relative aspect-square overflow-hidden rounded-t-lg">
                          <img
                            src={model.thumbnail_signed_url || "/placeholder.svg"}
                            alt={model.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge variant="default" className="bg-green-500">
                              Purchased
                            </Badge>
                          </div>
                        </div>
                        <div className="p-4 space-y-3">
                          <div>
                            <h3 className="font-semibold">{model.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              Purchased {model.purchased_at ? formatDate(model.purchased_at) : ''}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1 bg-gradient-main"
                              onClick={() => {
                                setSelectedModel(model)
                                setShowConfigurator(true)
                              }}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View in Configurator
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="bg-transparent"
                              onClick={() => window.location.href = `/api/download/${model.id}`}
                            >
                              <Download className="h-4 w-4" />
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

          {/* Purchased Courses/Tutorials - Placeholder */}
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>My Purchased Courses & Tutorials</CardTitle>
              <CardDescription>Courses and tutorials you've purchased</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Download className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <div className="text-muted-foreground mb-4">No purchased courses yet</div>
                <p className="text-sm text-muted-foreground">
                  Courses and tutorials will appear here once they're available in the marketplace
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="favorites" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>My Favorites</CardTitle>
            </CardHeader>
            <CardContent>
              {favoritesLoading ? (
                <div className="text-center py-8">
                  <div className="text-muted-foreground">Loading favorites...</div>
                </div>
              ) : favoriteModels.length === 0 ? (
                <div className="text-center py-12">
                  <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <div className="text-muted-foreground mb-4">No favorites yet</div>
                  <p className="text-sm text-muted-foreground mb-4">
                    Models you favorite will appear here
                  </p>
                  <Button 
                    onClick={() => window.location.href = "/marketplace"}
                    className="bg-gradient-main text-primary-foreground glow-hover"
                  >
                    <Heart className="h-4 w-4 mr-2" />
                    Browse Marketplace
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {favoriteModels.map((model) => (
                    <Card key={model.id} className="bg-muted border-border">
                      <CardContent className="p-0">
                        <div className="relative aspect-square overflow-hidden rounded-t-lg">
                          <img
                            src={model.thumbnail_url || "/placeholder.svg"}
                            alt={model.title}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge variant="default" className="bg-red-500">
                              <Heart className="h-3 w-3 mr-1 fill-current" />
                              Favorited
                            </Badge>
                          </div>
                        </div>
                        <div className="p-4 space-y-3">
                          <div>
                            <h3 className="font-semibold">{model.title}</h3>
                            <p className="text-sm text-muted-foreground">
                              Favorited {formatDate(model.favorited_at || '')}
                            </p>
                            <p className="text-lg font-bold text-primary">
                              {formatPrice(model.price_cents, model.currency)}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="default"
                              size="sm"
                              className="flex-1 bg-gradient-main"
                              onClick={() => window.location.href = `/api/download/${model.id}`}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Download
                            </Button>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="bg-transparent"
                              onClick={() => window.location.href = `/marketplace/product/${model.id}`}
                            >
                              <Eye className="h-4 w-4" />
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
          <BasicAnalytics />
        </TabsContent>

        <TabsContent value="shared" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Shared with Me</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-muted-foreground mb-4">No shared models yet</div>
                <p className="text-sm text-muted-foreground">
                  Models shared with you by other users will appear here
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cart" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Shopping Cart</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <div className="text-muted-foreground mb-4">Your cart is empty</div>
                <p className="text-sm text-muted-foreground mb-4">
                  Add models to your cart to purchase them
                </p>
                <Button 
                  onClick={() => window.location.href = "/marketplace"}
                  className="bg-gradient-main text-primary-foreground glow-hover"
                >
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  Browse Marketplace
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
