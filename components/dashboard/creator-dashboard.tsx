"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfiguratorPanel } from "@/components/dashboard/configurator-panel"
import { Upload, DollarSign, Download, Eye, TrendingUp, Package, Users, Share2, Edit } from "lucide-react"
import { useState } from "react"

// Mock data
const stats = [
  { title: "Total Sales", value: "$2,847", change: "+12%", icon: DollarSign },
  { title: "Models Sold", value: "156", change: "+8%", icon: Package },
  { title: "Total Downloads", value: "1,234", change: "+15%", icon: Download },
  { title: "Followers", value: "567", change: "+5%", icon: Users },
]

const myModels = [
  {
    id: 1,
    title: "Futuristic Spaceship",
    price: 49.99,
    status: "public",
    sales: 89,
    revenue: 4455.11,
    thumbnail: "/futuristic-spaceship-3d-model.jpg",
  },
  {
    id: 2,
    title: "Cyberpunk Character",
    price: 79.99,
    status: "private",
    sales: 45,
    revenue: 3599.55,
    thumbnail: "/cyberpunk-character-3d-model.jpg",
  },
  {
    id: 3,
    title: "Neon City Environment",
    price: 129.99,
    status: "public",
    sales: 23,
    revenue: 2989.77,
    thumbnail: "/neon-city-environment-3d.jpg",
  },
]

export function CreatorDashboard() {
  const [showUploadForm, setShowUploadForm] = useState(false)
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
          onClick={() => setShowUploadForm(!showUploadForm)}
          className="bg-gradient-main text-primary-foreground glow-hover"
        >
          <Upload className="h-4 w-4 mr-2" />
          Upload New Model
        </Button>
        <Button
          onClick={() => setShowConfigurator(!showConfigurator)}
          variant="outline"
          className="bg-transparent border-border"
        >
          <Package className="h-4 w-4 mr-2" />
          Open Configurator
        </Button>
      </div>

      {/* Configurator Panel */}
      {showConfigurator && <ConfiguratorPanel onClose={() => setShowConfigurator(false)} />}

      {/* Upload Form */}
      {showUploadForm && (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Upload New Model</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Model Title</Label>
                  <Input id="title" placeholder="Enter model title" className="bg-input border-border" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Price ($)</Label>
                  <Input id="price" type="number" placeholder="49.99" className="bg-input border-border" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <select className="w-full p-2 bg-input border border-border rounded-md">
                    <option>Vehicles</option>
                    <option>Characters</option>
                    <option>Environments</option>
                    <option>Props</option>
                    <option>Architecture</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your model..."
                    className="bg-input border-border min-h-[120px]"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Visibility</Label>
                  <div className="flex gap-4">
                    <label className="flex items-center space-x-2">
                      <input type="radio" name="visibility" value="public" defaultChecked />
                      <span>Public</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="radio" name="visibility" value="private" />
                      <span>Private</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Label>File Upload</Label>
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">Drag and drop your 3D files here</p>
                <p className="text-sm text-muted-foreground mb-4">Supports FBX, OBJ, GLTF, BLEND files</p>
                <Button variant="outline" className="bg-transparent border-border">
                  Choose Files
                </Button>
              </div>
            </div>

            <div className="flex gap-4">
              <Button className="bg-gradient-main text-primary-foreground">Upload Model</Button>
              <Button variant="outline" onClick={() => setShowUploadForm(false)} className="bg-transparent">
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myModels.map((model) => (
                  <Card key={model.id} className="bg-muted border-border">
                    <CardContent className="p-0">
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <img
                          src={model.thumbnail || "/placeholder.svg"}
                          alt={model.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-2 right-2">
                          <Badge variant={model.status === "public" ? "default" : "secondary"}>{model.status}</Badge>
                        </div>
                      </div>
                      <div className="p-4 space-y-3">
                        <div>
                          <h3 className="font-semibold">{model.title}</h3>
                          <p className="text-lg font-bold text-primary">${model.price}</p>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Sales</p>
                            <p className="font-semibold">{model.sales}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Revenue</p>
                            <p className="font-semibold">${model.revenue.toFixed(2)}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                          <Button variant="outline" size="sm" className="bg-transparent">
                            <Share2 className="h-4 w-4" />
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

        <TabsContent value="analytics" className="space-y-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Sales Analytics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 bg-muted rounded-lg flex items-center justify-center">
                <div className="text-center space-y-2">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground" />
                  <p className="text-muted-foreground">Sales chart placeholder</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
