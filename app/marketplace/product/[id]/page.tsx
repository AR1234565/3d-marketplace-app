"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import {
  Star,
  Heart,
  Share2,
  Download,
  Eye,
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize,
  ShoppingCart,
  UserPlus,
  MessageCircle,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react"
import { useState } from "react"
import Link from "next/link"

// Mock product data
const productData = {
  id: 1,
  title: "Futuristic Spaceship",
  description:
    "A highly detailed futuristic spaceship model perfect for sci-fi games, animations, and visualizations. Features modular components and PBR materials.",
  price: 49.99,
  creator: {
    name: "Alex Chen",
    avatar: "/creator-avatar.png",
    followers: 1234,
    verified: true,
    totalSales: 89,
  },
  rating: 4.8,
  reviews: 124,
  likes: 89,
  downloads: 234,
  thumbnail: "/futuristic-spaceship-3d-model.jpg",
  polygons: "15,432",
  vertices: "18,567",
  formats: ["FBX", "OBJ", "GLTF", "BLEND"],
  textures: ["Diffuse", "Normal", "Roughness", "Metallic", "Emission"],
  dimensions: "12.5 x 8.2 x 4.1 meters",
  category: "Vehicles",
  tags: ["spaceship", "sci-fi", "vehicle", "futuristic", "game-ready"],
  license: {
    standard: { price: 49.99, description: "Personal and commercial use" },
    extended: { price: 99.99, description: "Unlimited commercial use + resale rights" },
  },
  turntableVideos: [
    "/spaceship-turntable-1.mp4",
    "/spaceship-turntable-2.mp4",
    "/spaceship-turntable-3.mp4",
    "/spaceship-turntable-4.mp4",
  ],
}

// Mock related products
const relatedProducts = [
  {
    id: 2,
    title: "Space Station Module",
    price: 34.99,
    thumbnail: "/space-station-module.jpg",
    creator: "Alex Chen",
    rating: 4.7,
  },
  {
    id: 3,
    title: "Alien Fighter Ship",
    price: 59.99,
    thumbnail: "/alien-fighter-ship.jpg",
    creator: "Maya Rodriguez",
    rating: 4.9,
  },
  {
    id: 4,
    title: "Cargo Transport",
    price: 39.99,
    thumbnail: "/cargo-transport.jpg",
    creator: "David Kim",
    rating: 4.6,
  },
]

// Mock reviews
const reviews = [
  {
    id: 1,
    user: "GameDev_Pro",
    avatar: "/reviewer-1.jpg",
    rating: 5,
    date: "2024-01-15",
    comment: "Excellent quality model! Perfect for my sci-fi game project. The textures are top-notch.",
    helpful: 12,
  },
  {
    id: 2,
    user: "3D_Artist_Mike",
    avatar: "/reviewer-2.jpg",
    rating: 4,
    date: "2024-01-10",
    comment: "Great detail and clean topology. Would love to see more variations of this design.",
    helpful: 8,
  },
  {
    id: 3,
    user: "VFX_Studio",
    avatar: "/reviewer-3.jpg",
    rating: 5,
    date: "2024-01-05",
    comment: "Used this in our latest commercial. Client loved it! Highly recommended.",
    helpful: 15,
  },
]

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const [selectedLicense, setSelectedLicense] = useState<"standard" | "extended">("standard")
  const [quantity, setQuantity] = useState(1)
  const [isLiked, setIsLiked] = useState(false)
  const [selectedTurntable, setSelectedTurntable] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Breadcrumb */}
          <nav className="flex items-center space-x-2 text-sm text-muted-foreground mb-8">
            <Link href="/marketplace" className="hover:text-primary">
              Marketplace
            </Link>
            <span>/</span>
            <Link href="/marketplace?category=Vehicles" className="hover:text-primary">
              Vehicles
            </Link>
            <span>/</span>
            <span className="text-foreground">{productData.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {/* 3D Viewer */}
              <Card className="bg-card border-border">
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-gradient-to-br from-muted to-background rounded-t-lg overflow-hidden">
                    {/* 3D Viewer Placeholder */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="text-center space-y-4">
                        <div className="h-24 w-24 mx-auto bg-gradient-main rounded-full flex items-center justify-center animate-pulse">
                          <Eye className="h-12 w-12 text-primary-foreground" />
                        </div>
                        <p className="text-muted-foreground">Interactive 3D Viewer</p>
                        <p className="text-sm text-muted-foreground">Click and drag to rotate • Scroll to zoom</p>
                      </div>
                    </div>

                    {/* 3D Viewer Controls */}
                    <div className="absolute top-4 right-4 flex flex-col gap-2">
                      <Button size="sm" variant="secondary" className="h-10 w-10 p-0 bg-background/80 backdrop-blur">
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="secondary" className="h-10 w-10 p-0 bg-background/80 backdrop-blur">
                        <ZoomIn className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="secondary" className="h-10 w-10 p-0 bg-background/80 backdrop-blur">
                        <ZoomOut className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="secondary" className="h-10 w-10 p-0 bg-background/80 backdrop-blur">
                        <Maximize className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* Play/Pause for turntable */}
                    <div className="absolute bottom-4 left-4">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="bg-background/80 backdrop-blur"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                        {isPlaying ? "Pause" : "Auto Rotate"}
                      </Button>
                    </div>
                  </div>

                  {/* Turntable Video Thumbnails */}
                  <div className="p-4 border-t border-border">
                    <div className="flex gap-2 overflow-x-auto">
                      {productData.turntableVideos.map((video, index) => (
                        <button
                          key={index}
                          onClick={() => setSelectedTurntable(index)}
                          className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                            selectedTurntable === index ? "border-primary" : "border-border"
                          }`}
                        >
                          <img
                            src={`/turntable-view-.jpg?height=80&width=80&query=turntable view ${index + 1}`}
                            alt={`Turntable view ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Product Info Tabs */}
              <Tabs defaultValue="details" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="reviews">Reviews ({productData.reviews})</TabsTrigger>
                  <TabsTrigger value="qa">Q&A</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-6">
                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle>Technical Specifications</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Polygons</p>
                          <p className="font-semibold">{productData.polygons}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Vertices</p>
                          <p className="font-semibold">{productData.vertices}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Dimensions</p>
                          <p className="font-semibold">{productData.dimensions}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">Category</p>
                          <p className="font-semibold">{productData.category}</p>
                        </div>
                      </div>

                      <Separator />

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">File Formats</p>
                        <div className="flex flex-wrap gap-2">
                          {productData.formats.map((format) => (
                            <Badge key={format} variant="secondary">
                              {format}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Textures Included</p>
                        <div className="flex flex-wrap gap-2">
                          {productData.textures.map((texture) => (
                            <Badge key={texture} variant="outline">
                              {texture}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-muted-foreground mb-2">Tags</p>
                        <div className="flex flex-wrap gap-2">
                          {productData.tags.map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              #{tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-card border-border">
                    <CardHeader>
                      <CardTitle>Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground leading-relaxed">{productData.description}</p>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="reviews" className="space-y-6">
                  {reviews.map((review) => (
                    <Card key={review.id} className="bg-card border-border">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <Avatar>
                            <AvatarImage src={review.avatar || "/placeholder.svg"} />
                            <AvatarFallback>{review.user[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-semibold">{review.user}</p>
                                <div className="flex items-center gap-2">
                                  <div className="flex">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`h-4 w-4 ${
                                          i < review.rating
                                            ? "fill-yellow-400 text-yellow-400"
                                            : "text-muted-foreground"
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span className="text-sm text-muted-foreground">{review.date}</span>
                                </div>
                              </div>
                            </div>
                            <p className="text-muted-foreground">{review.comment}</p>
                            <div className="flex items-center gap-4 pt-2">
                              <Button variant="ghost" size="sm" className="text-muted-foreground">
                                <ThumbsUp className="h-4 w-4 mr-1" />
                                Helpful ({review.helpful})
                              </Button>
                              <Button variant="ghost" size="sm" className="text-muted-foreground">
                                <ThumbsDown className="h-4 w-4 mr-1" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                <TabsContent value="qa" className="space-y-6">
                  <Card className="bg-card border-border">
                    <CardContent className="p-6 text-center">
                      <MessageCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No questions yet. Be the first to ask!</p>
                      <Button className="mt-4 bg-gradient-main text-primary-foreground">Ask a Question</Button>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Purchase Card */}
              <Card className="bg-card border-border sticky top-24">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-2xl font-bold">{productData.title}</CardTitle>
                    <div className="flex gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsLiked(!isLiked)}
                        className={isLiked ? "text-red-500" : "text-muted-foreground"}
                      >
                        <Heart className={`h-5 w-5 ${isLiked ? "fill-current" : ""}`} />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground">
                        <Share2 className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Price */}
                  <div>
                    <p className="text-3xl font-bold text-primary">${productData.license[selectedLicense].price}</p>
                    <p className="text-sm text-muted-foreground">{productData.license[selectedLicense].description}</p>
                  </div>

                  {/* License Options */}
                  <div className="space-y-3">
                    <p className="font-semibold">License Type</p>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="radio"
                          name="license"
                          value="standard"
                          checked={selectedLicense === "standard"}
                          onChange={(e) => setSelectedLicense(e.target.value as "standard" | "extended")}
                          className="text-primary"
                        />
                        <div>
                          <p className="font-medium">Standard License - ${productData.license.standard.price}</p>
                          <p className="text-sm text-muted-foreground">{productData.license.standard.description}</p>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="radio"
                          name="license"
                          value="extended"
                          checked={selectedLicense === "extended"}
                          onChange={(e) => setSelectedLicense(e.target.value as "standard" | "extended")}
                          className="text-primary"
                        />
                        <div>
                          <p className="font-medium">Extended License - ${productData.license.extended.price}</p>
                          <p className="text-sm text-muted-foreground">{productData.license.extended.description}</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="space-y-2">
                    <p className="font-semibold">Quantity</p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        disabled={quantity <= 1}
                      >
                        -
                      </Button>
                      <span className="w-12 text-center">{quantity}</span>
                      <Button variant="outline" size="icon" onClick={() => setQuantity(quantity + 1)}>
                        +
                      </Button>
                    </div>
                  </div>

                  {/* Add to Cart */}
                  <Button className="w-full bg-gradient-main text-primary-foreground glow-hover" size="lg">
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    Add to Cart
                  </Button>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-semibold">{productData.rating}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">{productData.reviews} reviews</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Heart className="h-4 w-4 text-red-500" />
                        <span className="font-semibold">{productData.likes}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">likes</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Download className="h-4 w-4 text-green-500" />
                        <span className="font-semibold">{productData.downloads}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">downloads</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Creator Card */}
              <Card className="bg-card border-border">
                <CardContent className="p-6">
                  <div className="flex items-center gap-4 mb-4">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={productData.creator.avatar || "/placeholder.svg"} />
                      <AvatarFallback>{productData.creator.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{productData.creator.name}</p>
                        {productData.creator.verified && (
                          <Badge variant="secondary" className="text-xs">
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{productData.creator.followers} followers</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="text-center">
                      <p className="font-semibold text-primary">{productData.creator.totalSales}</p>
                      <p className="text-xs text-muted-foreground">Total Sales</p>
                    </div>
                    <div className="text-center">
                      <p className="font-semibold text-secondary">{productData.creator.followers}</p>
                      <p className="text-xs text-muted-foreground">Followers</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1 bg-transparent">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Follow
                    </Button>
                    <Button variant="outline" className="flex-1 bg-transparent">
                      <MessageCircle className="h-4 w-4 mr-2" />
                      Message
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Related Products */}
          <section className="mt-16">
            <h2 className="text-2xl font-bold mb-6">More from {productData.creator.name}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((product) => (
                <Link key={product.id} href={`/marketplace/product/${product.id}`}>
                  <Card className="group bg-card border-border hover:border-primary/50 transition-all duration-300 glow-hover cursor-pointer">
                    <CardContent className="p-0">
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <img
                          src={product.thumbnail || "/placeholder.svg"}
                          alt={product.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                      <div className="p-4 space-y-2">
                        <h3 className="font-semibold group-hover:text-primary transition-colors">{product.title}</h3>
                        <div className="flex items-center justify-between">
                          <p className="text-lg font-bold text-primary">${product.price}</p>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                            <span className="text-sm">{product.rating}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
