"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfiguratorPanel } from "@/components/dashboard/configurator-panel"
import { Download, Package, Heart, ShoppingCart, Eye, Share2, Palette } from "lucide-react"
import { useState } from "react"

// Mock data
const stats = [
  { title: "Purchases", value: "23", change: "+3 this month", icon: Package },
  { title: "Downloads", value: "45", change: "+8 this month", icon: Download },
  { title: "Favorites", value: "67", change: "+12 this month", icon: Heart },
  { title: "Cart Items", value: "4", change: "Ready to checkout", icon: ShoppingCart },
]

const purchases = [
  {
    id: 1,
    title: "Futuristic Spaceship",
    creator: "Alex Chen",
    price: 49.99,
    purchaseDate: "2024-01-20",
    thumbnail: "/futuristic-spaceship-3d-model.jpg",
    downloaded: true,
  },
  {
    id: 2,
    title: "Cyberpunk Character",
    creator: "Maya Rodriguez",
    price: 79.99,
    purchaseDate: "2024-01-15",
    thumbnail: "/cyberpunk-character-3d-model.jpg",
    downloaded: false,
  },
]

const sharedWithMe = [
  {
    id: 1,
    title: "Robot Companion",
    sharedBy: "Lisa Zhang",
    sharedDate: "2024-01-22",
    thumbnail: "/robot-companion-3d-model.jpg",
    canDownload: false,
  },
  {
    id: 2,
    title: "Sci-Fi Weapon Pack",
    sharedBy: "Sarah Johnson",
    sharedDate: "2024-01-18",
    thumbnail: "/sci-fi-weapons-3d-pack.jpg",
    canDownload: false,
  },
]

const cartItems = [
  {
    id: 1,
    title: "Holographic Interface",
    creator: "Mike Wilson",
    price: 24.99,
    thumbnail: "/holographic-interface-3d.jpg",
  },
  {
    id: 2,
    title: "Neon City Environment",
    creator: "David Kim",
    price: 129.99,
    thumbnail: "/neon-city-environment-3d.jpg",
  },
]

export function UserDashboard() {
  const [showConfigurator, setShowConfigurator] = useState(false)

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
          onClick={() => setShowConfigurator(!showConfigurator)}
          className="bg-gradient-main text-primary-foreground glow-hover"
        >
          <Palette className="h-4 w-4 mr-2" />
          Open Configurator
        </Button>
        <Button variant="outline" className="bg-transparent border-border">
          <Package className="h-4 w-4 mr-2" />
          Browse Marketplace
        </Button>
      </div>

      {/* Configurator Panel */}
      {showConfigurator && <ConfiguratorPanel onClose={() => setShowConfigurator(false)} />}

      {/* User Content */}
      <Tabs defaultValue="purchases" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="purchases">My Purchases</TabsTrigger>
          <TabsTrigger value="shared">Shared with Me</TabsTrigger>
          <TabsTrigger value="cart">Cart & Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="purchases" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Purchase Library</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {purchases.map((purchase) => (
                  <Card key={purchase.id} className="bg-muted border-border">
                    <CardContent className="p-0">
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <img
                          src={purchase.thumbnail || "/placeholder.svg"}
                          alt={purchase.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2">
                          <Badge variant={purchase.downloaded ? "default" : "secondary"} className="bg-green-500">
                            {purchase.downloaded ? "Downloaded" : "Available"}
                          </Badge>
                        </div>
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold">{purchase.title}</h3>
                          <p className="text-sm text-muted-foreground">by {purchase.creator}</p>
                          <p className="text-sm text-muted-foreground">Purchased {purchase.purchaseDate}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            className="flex-1 bg-gradient-main"
                            disabled={purchase.downloaded}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            {purchase.downloaded ? "Downloaded" : "Download"}
                          </Button>
                          <Button variant="outline" size="sm" className="bg-transparent">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="shared" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Shared with Me</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {sharedWithMe.map((item) => (
                  <Card key={item.id} className="bg-muted border-border">
                    <CardContent className="p-0">
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <img
                          src={item.thumbnail || "/placeholder.svg"}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2">
                          <Badge variant="secondary">View Only</Badge>
                        </div>
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold">{item.title}</h3>
                          <p className="text-sm text-muted-foreground">Shared by {item.sharedBy}</p>
                          <p className="text-sm text-muted-foreground">Shared {item.sharedDate}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            <Eye className="h-4 w-4 mr-1" />
                            View Only
                          </Button>
                          <Button variant="outline" size="sm" className="bg-transparent">
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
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
              <div className="space-y-4">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 border border-border rounded-lg">
                    <div className="w-16 h-16 rounded-lg overflow-hidden">
                      <img
                        src={item.thumbnail || "/placeholder.svg"}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold">{item.title}</h3>
                      <p className="text-sm text-muted-foreground">by {item.creator}</p>
                      <p className="text-lg font-bold text-primary">${item.price}</p>
                    </div>
                    <Button variant="outline" size="sm" className="bg-transparent">
                      Remove
                    </Button>
                  </div>
                ))}
                <div className="border-t border-border pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-semibold">Total: $154.98</span>
                  </div>
                  <Button className="w-full bg-gradient-main text-primary-foreground glow-hover">
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Checkout
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
