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
import { FavoriteButton } from "@/components/FavoriteButton"
import { FlagContent } from "@/components/ui/FlagContent"
import { ConfiguratorPanel } from "@/components/dashboard/configurator-panel"
import { Search, Grid3X3, List, Star, Heart, Download, Eye, Flag } from "lucide-react"
import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { Model } from "@/lib/types"
import { authedFetch } from "@/lib/authedFetch"
import { fetchJSON, isSignedIn } from "@/lib/apiUtils"
import { useAuth } from "@/components/auth-provider"

const categories = ["All", "Characters", "Vehicles", "Environments", "Props", "UI Elements", "Architecture"]
const formats = ["FBX", "OBJ", "GLTF", "BLEND", "STL", "3DS"]

export default function MarketplacePage() {
  const { user } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedFormats, setSelectedFormats] = useState<string[]>([])
  const [priceRange, setPriceRange] = useState([0, 200])
  const [polygonRange, setPolygonRange] = useState([0, 100])
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [sortBy, setSortBy] = useState("popular")
  const [models, setModels] = useState<Model[]>([])
  const [userFavorites, setUserFavorites] = useState<Set<string>>(new Set())
  const [modelFlags, setModelFlags] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showConfigurator, setShowConfigurator] = useState(false)
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalModels, setTotalModels] = useState(0)
  const itemsPerPage = 12

  /**
   * The filters the API is actually being asked about. Debounced so dragging a
   * price/polygon slider does not fire one request per pixel, and so typing in
   * the search box waits for a pause.
   */
  const [appliedFilters, setAppliedFilters] = useState({
    q: "",
    categories: [] as string[],
    formats: [] as string[],
    price: [0, 200] as number[],
    poly: [0, 100] as number[],
    sort: "popular",
  })
  const filtersInitialised = useRef(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setAppliedFilters({
        q: searchQuery.trim(),
        categories: selectedCategories,
        formats: selectedFormats,
        price: priceRange,
        poly: polygonRange,
        sort: sortBy,
      })
      // A changed filter changes the result set, so page N may no longer exist.
      if (filtersInitialised.current) setCurrentPage(1)
      filtersInitialised.current = true
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, selectedCategories, selectedFormats, priceRange, polygonRange, sortBy])

  // Fetch models from API
  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true)
        const params = new URLSearchParams({
          scope: "live",
          page: String(currentPage),
          limit: String(itemsPerPage),
          sort: appliedFilters.sort,
        })
        if (appliedFilters.q) params.set("q", appliedFilters.q)
        appliedFilters.categories.forEach((c) => params.append("category", c))
        appliedFilters.formats.forEach((f) => params.append("format", f))
        // Sliders are dollars and thousands of polygons; the API takes cents and counts.
        if (appliedFilters.price[0] > 0) params.set("minPrice", String(appliedFilters.price[0] * 100))
        if (appliedFilters.price[1] < 200) params.set("maxPrice", String(appliedFilters.price[1] * 100))
        if (appliedFilters.poly[0] > 0) params.set("minPoly", String(appliedFilters.poly[0] * 1000))
        if (appliedFilters.poly[1] < 100) params.set("maxPoly", String(appliedFilters.poly[1] * 1000))

        const response = await authedFetch(`/api/models?${params.toString()}`, { cache: "no-store" })
        const data = await response.json()
        
        if (data.error) {
          setError(data.error)
          // Never leave stale cards on screen behind an error banner.
          setModels([])
          setTotalModels(0)
          setTotalPages(0)
        } else {
          setModels(data.data || [])
          // Calculate totalPages from API response or fallback to 1 if we have models
          const calculatedTotalPages = data.totalPages || (data.data && data.data.length > 0 ? 1 : 0)
          setTotalPages(calculatedTotalPages)
          setTotalModels(data.total || (data.data ? data.data.length : 0))
        }
      } catch (err) {
        setError("Failed to load models")
      } finally {
        setLoading(false)
      }
    }

    fetchModels()
  }, [currentPage, appliedFilters])

  // Fetch user's favorites and flagged models
  useEffect(() => {
    const fetchUserData = async () => {
      if (!user || !isSignedIn()) return
      
      try {
        // Fetch favorites
        const favoritesData = await fetchJSON<{ data: Array<{ id: string }> }>("/api/favorites", {
          cache: "no-store"
        })
        const favoriteIds = new Set(favoritesData.data?.map(item => item.id) || [])
        setUserFavorites(favoriteIds)

        // Fetch flagged models by this user
        const flagsResponse = await authedFetch(`/api/admin/moderation/flags?userId=${user.id}&contentType=model`)
        const flagsData = await flagsResponse.json()
        if (flagsData.success) {
          const flaggedModelIds = new Set<string>(flagsData.flags?.map((flag: any) => flag.modelId).filter((id: any): id is string => typeof id === 'string') || [])
          setModelFlags(flaggedModelIds)
        }
      } catch (err) {
        console.error("Failed to fetch user data:", err)
        // Don't set error state for user data - it's not critical
      }
    }

    fetchUserData()
  }, [user])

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
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                  </select>
                </div>
              </div>

              {/* Results Count */}
              <div className="text-sm text-muted-foreground">
                {loading ? "Loading..." : `Showing ${models.length} results`}
              </div>

              {/* Product Grid */}
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <div className="text-muted-foreground">Loading models...</div>
                </div>
              ) : error ? (
                <div className="flex justify-center items-center py-12">
                  <div className="text-destructive">Error: {error}</div>
                </div>
              ) : models.length === 0 ? (
                <div className="flex justify-center items-center py-12">
                  <div className="text-muted-foreground">No models found</div>
                </div>
              ) : (
                <div
                  className={viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6" : "space-y-4"}
                >
                  {models.map((model) => (
                    <Link key={model.id} href={`/marketplace/product/${model.id}`}>
                    <Card className="group bg-card border-border hover:border-primary/50 transition-all duration-300 glow-hover cursor-pointer card-hover">
                      <CardContent className="p-0">
                        {viewMode === "grid" ? (
                          <div className="space-y-4">
                            {/* Thumbnail */}
                            <div className="relative aspect-square overflow-hidden rounded-t-lg">
                              <img
                                src={model.thumbnail_signed_url || "/placeholder.svg"}
                                alt={model.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                onError={(e) => {
                                  // Fallback to placeholder if image fails to load
                                  if (e.currentTarget.src !== "/placeholder.svg") {
                                    e.currentTarget.src = "/placeholder.svg";
                                  }
                                }}
                              />
                              <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <FavoriteButton
                                  modelId={model.id}
                                  initialFavorited={userFavorites.has(model.id)}
                                  initialCount={model.favorite_count || 0}
                                  size="sm"
                                  variant="secondary"
                                  showCount={false}
                                />
                                {user && modelFlags.has(model.id) && (
                                  <div className="bg-yellow-500 text-white px-2 py-1 rounded-md text-xs font-medium">
                                    Flagged
                                  </div>
                                )}
                              </div>
                              <div className="absolute bottom-2 left-2 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                                <Badge variant="secondary" className="bg-background/80 backdrop-blur">
                                  3D
                                </Badge>
                              </div>
                            </div>

                            {/* Content */}
                            <div className="p-4 space-y-3">
                              <div>
                                <h3 className="font-semibold text-lg group-hover:text-primary transition-colors duration-300">
                                  {model.title}
                                </h3>
                                <p className="text-2xl font-bold text-primary group-hover:scale-105 transition-transform duration-300 inline-block">
                                  ${((model.price_cents || 0) / 100).toFixed(2)}
                                </p>
                              </div>

                              {/* Description */}
                              {model.description && (
                                <p className="text-sm text-muted-foreground line-clamp-2">
                                  {model.description}
                                </p>
                              )}

                              {/* Stats */}
                              <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-1 group/rating">
                                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400 group-hover/rating:scale-110 transition-transform duration-300" />
                                  <span>4.5</span>
                                  <span className="text-muted-foreground">(0)</span>
                                </div>
                                <div className="flex items-center gap-3 text-muted-foreground">
                                  <div className="flex items-center gap-1 group/stat hover:text-primary transition-colors duration-300">
                                    <Eye className="h-4 w-4 group-hover/stat:scale-110 transition-transform duration-300" />
                                    <span>0</span>
                                  </div>
                                  <div className="flex items-center gap-1 group/stat hover:text-primary transition-colors duration-300">
                                    <Download className="h-4 w-4 group-hover/stat:scale-110 transition-transform duration-300" />
                                    <span>{model.downloads || 0}</span>
                                  </div>
                                </div>
                              </div>

                              {/* File Format */}
                              <div className="flex flex-wrap gap-1">
                                <Badge
                                  variant="outline"
                                  className="text-xs hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                                >
                                  3D
                                </Badge>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex gap-2 pt-2">
                                <Button 
                                  variant="default" 
                                  size="sm" 
                                  className="flex-1 bg-gradient-main text-primary-foreground"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setSelectedModel(model);
                                    setShowConfigurator(true);
                                  }}
                                >
                                  <Eye className="h-4 w-4 mr-1" />
                                  View in Configurator
                                </Button>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="bg-transparent"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    window.location.href = `/marketplace/product/${model.id}`;
                                  }}
                                >
                                  Details
                                </Button>
                                {user && user.id !== model.owner_id && (
                                  <FlagContent
                                    contentType="model"
                                    contentId={model.id}
                                    contentTitle={model.title}
                                    userId={user.id}
                                    onFlagged={() => {
                                      // Refresh flag status after flagging
                                      setModelFlags(prev => new Set([...prev, model.id]))
                                    }}
                                    trigger={
                                      <Button 
                                        variant="outline" 
                                        size="sm" 
                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                        }}
                                      >
                                        <Flag className="h-4 w-4" />
                                      </Button>
                                    }
                                  />
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* List View */
                          <div className="flex gap-4 p-4">
                            <div className="w-24 h-24 flex-shrink-0 overflow-hidden rounded-lg">
                              <img
                                src={model.thumbnail_signed_url || "/placeholder.svg"}
                                alt={model.title}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div className="flex-1 space-y-2">
                              <div className="flex justify-between items-start">
                                <div>
                                  <h3 className="font-semibold text-lg group-hover:text-primary transition-colors duration-300">
                                    {model.title}
                                  </h3>
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span>Uploaded {model.created_at ? new Date(model.created_at).toLocaleDateString() : 'Unknown'}</span>
                                  </div>
                                </div>
                                <p className="text-xl font-bold text-primary group-hover:scale-105 transition-transform duration-300">
                                  ${((model.price_cents || 0) / 100).toFixed(2)}
                                </p>
                              </div>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4 text-sm">
                                  <div className="flex items-center gap-1">
                                    <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                    <span>4.5 (0)</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Download className="h-4 w-4 text-muted-foreground" />
                                    <span>{model.downloads || 0}</span>
                                  </div>
                                  <Badge
                                    variant="secondary"
                                    className="hover:bg-primary hover:text-primary-foreground transition-colors duration-300"
                                  >
                                    3D
                                  </Badge>
                                </div>
                                <div className="flex gap-2">
                                  <Button 
                                    variant="default" 
                                    size="sm" 
                                    className="bg-gradient-main text-primary-foreground"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setSelectedModel(model);
                                      setShowConfigurator(true);
                                    }}
                                  >
                                    <Eye className="h-4 w-4 mr-1" />
                                    View in Configurator
                                  </Button>
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="bg-transparent"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      window.location.href = `/marketplace/product/${model.id}`;
                                    }}
                                  >
                                    Details
                                  </Button>
                                  {user && user.id !== model.owner_id && (
                                    <FlagContent
                                      contentType="model"
                                      contentId={model.id}
                                      contentTitle={model.title}
                                      userId={user.id}
                                      onFlagged={() => {
                                        // Refresh flag status after flagging
                                        setModelFlags(prev => new Set([...prev, model.id]))
                                      }}
                                      trigger={
                                        <Button 
                                          variant="outline" 
                                          size="sm" 
                                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                          }}
                                        >
                                          <Flag className="h-4 w-4" />
                                        </Button>
                                      }
                                    />
                                  )}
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
              )}

              {/* Pagination */}
              {!loading && models.length > 0 && (
                <div className="flex justify-center items-center gap-2 pt-8">
                  <Button 
                    variant="outline" 
                    disabled={currentPage === 1} 
                    className="interactive-scale bg-transparent"
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  >
                    Previous
                  </Button>
                  
                  {/* Page number buttons - show up to 5 pages */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        className={currentPage === pageNum ? "bg-gradient-main interactive-scale" : "interactive-scale bg-transparent"}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                  
                  <Button 
                    variant="outline" 
                    disabled={currentPage === totalPages || totalPages === 0} 
                    className="interactive-scale bg-transparent"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Configurator Panel */}
      {showConfigurator && selectedModel && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-auto">
            <ConfiguratorPanel 
              onClose={() => {
                setShowConfigurator(false)
                setSelectedModel(null)
              }} 
              model={selectedModel}
            />
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}
