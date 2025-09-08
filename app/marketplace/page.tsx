"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Slider } from "@/components/ui/slider"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Search, Grid3X3, List, Star, Heart, Download, Eye } from "lucide-react"
import { useState } from "react"
import Link from "next/link"

// Mock data for products
const mockProducts = [
  {
    id: 1,
    title: "Futuristic Spaceship",
    price: 49.99,
    creator: "Alex Chen",
    creatorAvatar: "/creator-avatar.png",
    rating: 4.8,
    reviews: 124,
    thumbnail: "/futuristic-spaceship-3d-model.jpg",
    polygons: "15K",
    formats: ["FBX", "OBJ", "GLTF"],
    category: "Vehicles",
    likes: 89,
    downloads: 234,
  },
  {
    id: 2,
    title: "Cyberpunk Character",
    price: 79.99,
    creator: "Maya Rodriguez",
    creatorAvatar: "/creator-avatar-2.jpg",
    rating: 4.9,
    reviews: 89,
    thumbnail: "/cyberpunk-character-3d-model.jpg",
    polygons: "25K",
    formats: ["FBX", "BLEND"],
    category: "Characters",
    likes: 156,
    downloads: 445,
  },
  {
    id: 3,
    title: "Neon City Environment",
    price: 129.99,
    creator: "David Kim",
    creatorAvatar: "/creator-avatar-3.jpg",
    rating: 4.7,
    reviews: 67,
    thumbnail: "/neon-city-environment-3d.jpg",
    polygons: "50K",
    formats: ["FBX", "OBJ", "GLTF", "BLEND"],
    category: "Environments",
    likes: 203,
    downloads: 178,
  },
  {
    id: 4,
    title: "Sci-Fi Weapon Pack",
    price: 34.99,
    creator: "Sarah Johnson",
    creatorAvatar: "/creator-avatar-4.jpg",
    rating: 4.6,
    reviews: 156,
    thumbnail: "/sci-fi-weapons-3d-pack.jpg",
    polygons: "8K",
    formats: ["FBX", "OBJ"],
    category: "Props",
    likes: 78,
    downloads: 567,
  },
  {
    id: 5,
    title: "Holographic Interface",
    price: 24.99,
    creator: "Mike Wilson",
    creatorAvatar: "/creator-avatar-5.jpg",
    rating: 4.5,
    reviews: 92,
    thumbnail: "/holographic-interface-3d.jpg",
    polygons: "5K",
    formats: ["GLTF", "FBX"],
    category: "UI Elements",
    likes: 45,
    downloads: 289,
  },
  {
    id: 6,
    title: "Robot Companion",
    price: 89.99,
    creator: "Lisa Zhang",
    creatorAvatar: "/creator-avatar-6.jpg",
    rating: 4.8,
    reviews: 134,
    thumbnail: "/robot-companion-3d-model.jpg",
    polygons: "18K",
    formats: ["FBX", "BLEND", "OBJ"],
    category: "Characters",
    likes: 167,
    downloads: 356,
  },
]

const categories = ["All", "Characters", "Vehicles", "Environments", "Props", "UI Elements", "Architecture"]
const formats = ["FBX", "OBJ", "GLTF", "BLEND", "STL", "3DS"]

export default function MarketplacePage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedFormats, setSelectedFormats] = useState<string[]>([])
  const [priceRange, setPriceRange] = useState([0, 200])
  const [polygonRange, setPolygonRange] = useState([0, 100])
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [sortBy, setSortBy] = useState("popular")

  const handleCategoryChange = (category: string, checked: boolean) => {
    if (checked) {
      setSelectedCategories([...selectedCategories, category])
    } else {
      setSelectedCategories(selectedCategories.filter((c) => c !== category))
    }
  }

  const handleFormatChange = (format: string, checked: boolean) => {
    if (checked) {
      setSelectedFormats([...selectedFormats, format])
    } else {
      setSelectedFormats(selectedFormats.filter((f) => f !== format))
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar Filters */}
            <aside className="w-full lg:w-64 space-y-6">
              <Card className="bg-card border-border card-hover">
                <CardContent className="p-6 space-y-6">
                  {/* Search */}
                  <div className="space-y-2">
                    <Label htmlFor="search">Search Models</Label>
                    <div className="relative group">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground group-hover:text-primary transition-colors duration-300" />
                      <Input
                        id="search"
                        placeholder="Search..."
                        className="pl-10 hover:border-primary/50 transition-all duration-300"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Categories */}
                  <div className="space-y-3">
                    <Label>Categories</Label>
                    <div className="space-y-2">
                      {categories.map((category) => (
                        <div key={category} className="flex items-center space-x-2 group">
                          <Checkbox
                            id={category}
                            checked={selectedCategories.includes(category)}
                            onCheckedChange={(checked) => handleCategoryChange(category, checked as boolean)}
                            className="group-hover:border-primary transition-colors duration-300"
                          />
                          <Label
                            htmlFor={category}
                            className="text-sm font-normal cursor-pointer group-hover:text-primary transition-colors duration-300"
                          >
                            {category}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Price Range */}
                  <div className="space-y-3">
                    <Label className="block text-sm">Price Range</Label>
                    <div className="rounded-md bg-muted/10 p-3">
                      <Slider
                        aria-label="Price range"
                        value={priceRange}
                        onValueChange={setPriceRange}
                        max={200}
                        step={5}
                        className="w-full"
                      />
                      {/* Extra top margin so the thumb never collides with text */}
                      <div className="mt-4 flex justify-between text-xs text-muted-foreground px-1">
                        <span>${priceRange[0]}</span>
                        <span>${priceRange[1]}</span>
                      </div>
                    </div>
                  </div>

                  {/* Polygon Count */}
                  <div className="space-y-3">
                    <Label className="block text-sm">Polygon Count (K)</Label>
                    <div className="rounded-md bg-muted/10 p-3">
                      <Slider
                        aria-label="Polygon count"
                        value={polygonRange}
                        onValueChange={setPolygonRange}
                        max={100}
                        step={1}
                        className="w-full"
                      />
                      <div className="mt-4 flex justify-between text-xs text-muted-foreground px-1">
                        <span>{polygonRange[0]}K</span>
                        <span>{polygonRange[1]}K</span>
                      </div>
                    </div>
                  </div>

                  {/* File Formats */}
                  <div className="space-y-3">
                    <Label>File Formats</Label>
                    <div className="space-y-2">
                      {formats.map((format) => (
                        <div key={format} className="flex items-center space-x-2 group">
                          <Checkbox
                            id={format}
                            checked={selectedFormats.includes(format)}
                            onCheckedChange={(checked) => handleFormatChange(format, checked as boolean)}
                            className="group-hover:border-primary transition-colors duration-300"
                          />
                          <Label
                            htmlFor={format}
                            className="text-sm font-normal cursor-pointer group-hover:text-primary transition-colors duration-300"
                          >
                            {format}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </aside>

            {/* Main Content */}
            <div className="flex-1 space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold">3D Marketplace</h1>
                  <p className="text-muted-foreground">Discover amazing 3D models from talented creators</p>
                </div>

                <div className="flex items-center gap-4">
                  {/* View Mode Toggle */}
                  <div className="flex items-center border border-border rounded-lg p-1 hover:border-primary/50 transition-colors duration-300">
                    <Button
                      variant={viewMode === "grid" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("grid")}
                      className="h-8 w-8 p-0 interactive-scale"
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setViewMode("list")}
                      className="h-8 w-8 p-0 interactive-scale"
                    >
                      <List className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Sort Dropdown */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="bg-input border border-border rounded-md px-3 py-2 text-sm hover:border-primary/50 transition-colors duration-300"
                  >
                    <option value="popular">Most Popular</option>
                    <option value="newest">Newest</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              </div>

              {/* Results Count */}
              <div className="text-sm text-muted-foreground">Showing {mockProducts.length} results</div>

              {/* Product Grid */}
              <div
                className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}
              >
                {mockProducts.map((product) => (
                  <Link key={product.id} href={`/marketplace/product/${product.id}`}>
                    <Card className="group bg-card border-border hover:border-primary/50 transition-all duration-300 glow-hover cursor-pointer card-hover">
                      <CardContent className="p-0">
                        {viewMode === "grid" ? (
                          <div className="space-y-4">
                            {/* Thumbnail */}
                            <div className="relative aspect-square overflow-hidden rounded-t-lg">
                              <img
                                src={product.thumbnail || "/placeholder.svg"}
                                alt={product.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                              <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  className="h-8 w-8 p-0 bg-background/80 backdrop-blur hover:bg-primary hover:text-primary-foreground interactive-scale"
                                >
                                  <Heart className="h-4 w-4" />
                                </Button>
                              </div>
                              <div className="absolute bottom-2 left-2 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                <Badge variant="secondary" className="bg-background/80 backdrop-blur">
                                  {product.category}
                                </Badge>
                              </div>
                            </div>

                            {/* Content */}
                            <div className="p-4 space-y-3">
                              <div>
                                <h3 className="font-semibold text-lg group-hover:text-primary transition-colors duration-300">
                                  {product.title}
                                </h3>
                                <p className="text-2xl font-bold text-primary group-hover:scale-105 transition-transform duration-300 inline-block">
                                  ${product.price}
                                </p>
                              </div>

                              {/* Creator */}
                              <div className="flex items-center gap-2 group/creator">
                                <Avatar className="h-6 w-6 group-hover/creator:scale-110 transition-transform duration-300">
                                  <AvatarImage src={product.creatorAvatar || "/placeholder.svg"} />
                                  <AvatarFallback>{product.creator[0]}</AvatarFallback>
                                </Avatar>
                                <span className="text-sm text-muted-foreground group-hover/creator:text-primary transition-colors duration-300">
                                  {product.creator}
                                </span>
                              </div>

                              {/* Rating & Stats */}
                              <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-1 group/rating">
                                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 group-hover/rating:scale-110 transition-transform duration-300" />
                                  <span>{product.rating}</span>
                                  <span className="text-muted-foreground">({product.reviews})</span>
                                </div>
                                <div className="flex items-center gap-3 text-muted-foreground">
                                  <div className="flex items-center gap-1 group/stat hover:text-primary transition-colors duration-300">
                                    <Eye className="h-4 w-4 group-hover/stat:scale-110 transition-transform duration-300" />
                                    <span>{product.likes}</span>
                                  </div>
                                  <div className="flex items-center gap-1 group/stat hover:text-primary transition-colors duration-300">
                                    <Download className="h-4 w-4 group-hover/stat:scale-110 transition-transform duration-300" />
                                    <span>{product.downloads}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Formats */}
                              <div className="flex flex-wrap gap-1">
                                {product.formats.map((format) => (
                                  <Badge
                                    key={format}
                                    variant="outline"
                                    className="text-xs hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                                  >
                                    {format}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* List View */
                          <div className="flex gap-4 p-4">
                            <div className="w-24 h-24 flex-shrink-0 overflow-hidden rounded-lg">
                              <img
                                src={product.thumbnail || "/placeholder.svg"}
                                alt={product.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex justify-between items-start">
                                <div>
                                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors duration-300">
                                    {product.title}
                                  </h3>
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <Avatar className="h-4 w-4">
                                      <AvatarImage src={product.creatorAvatar || "/placeholder.svg"} />
                                      <AvatarFallback>{product.creator[0]}</AvatarFallback>
                                    </Avatar>
                                    <span>{product.creator}</span>
                                  </div>
                                </div>
                                <p className="text-xl font-bold text-primary group-hover:scale-105 transition-transform duration-300">
                                  ${product.price}
                                </p>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 text-sm">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                    <span>
                                      {product.rating} ({product.reviews})
                                    </span>
                                  </div>
                                  <Badge
                                    variant="secondary"
                                    className="hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                                  >
                                    {product.category}
                                  </Badge>
                                </div>
                                <div className="flex gap-1">
                                  {product.formats.slice(0, 3).map((format) => (
                                    <Badge
                                      key={format}
                                      variant="outline"
                                      className="text-xs hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                                    >
                                      {format}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              <div className="flex justify-center items-center gap-2 pt-8">
                <Button variant="outline" disabled className="interactive-scale bg-transparent">
                  Previous
                </Button>
                <Button variant="default" className="bg-gradient-main interactive-scale">
                  1
                </Button>
                <Button variant="outline" className="interactive-scale bg-transparent">
                  2
                </Button>
                <Button variant="outline" className="interactive-scale bg-transparent">
                  3
                </Button>
                <Button variant="outline" className="interactive-scale bg-transparent">
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
