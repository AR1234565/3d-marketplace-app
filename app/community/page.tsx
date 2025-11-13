"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { MessageSquare, ThumbsUp, Trophy, Search, Plus, Eye, Clock, Users, Star } from "lucide-react"
import { useState } from "react"
import Link from "next/link"

// Mock data
const threads = [
  {
    id: 1,
    title: "Best practices for low-poly character modeling?",
    author: "GameDev_Pro",
    authorAvatar: "/placeholder-user.jpg",
    category: "Q&A",
    tags: ["modeling", "characters", "low-poly"],
    replies: 23,
    likes: 45,
    views: 234,
    lastActivity: "2 hours ago",
    isAnswered: true,
  },
  {
    id: 2,
    title: "Texture optimization techniques for mobile games",
    author: "MobileDev_Sarah",
    authorAvatar: "/placeholder-user.jpg",
    category: "Tutorial",
    tags: ["textures", "mobile", "optimization"],
    replies: 12,
    likes: 67,
    views: 189,
    lastActivity: "4 hours ago",
    isAnswered: false,
  },
  {
    id: 3,
    title: "Blender vs Maya for architectural visualization",
    author: "ArchViz_Mike",
    authorAvatar: "/placeholder-user.jpg",
    category: "Discussion",
    tags: ["blender", "maya", "architecture"],
    replies: 34,
    likes: 89,
    views: 456,
    lastActivity: "1 day ago",
    isAnswered: false,
  },
]

const blogs = [
  {
    id: 1,
    title: "The Future of 3D Modeling: AI-Assisted Workflows",
    author: "Alex Chen",
    authorAvatar: "/creator-avatar.png",
    excerpt: "Exploring how artificial intelligence is revolutionizing the 3D modeling industry...",
    readTime: "8 min read",
    publishDate: "2024-01-25",
    likes: 156,
    views: 1234,
    thumbnail: "/blog-ai-3d-modeling.jpg",
  },
  {
    id: 2,
    title: "Creating Photorealistic Materials in Blender",
    author: "Maya Rodriguez",
    authorAvatar: "/creator-avatar-2.jpg",
    excerpt: "A comprehensive guide to achieving photorealistic materials using Blender's shader nodes...",
    readTime: "12 min read",
    publishDate: "2024-01-22",
    likes: 234,
    views: 2156,
    thumbnail: "/blog-blender-materials.jpg",
  },
]

const tutorials = [
  {
    id: 1,
    title: "Complete Character Rigging Workflow",
    author: "David Kim",
    authorAvatar: "/creator-avatar-3.jpg",
    difficulty: "Advanced",
    duration: "45 min",
    rating: 4.8,
    students: 1234,
    thumbnail: "/tutorial-character-rigging.jpg",
  },
  {
    id: 2,
    title: "Environment Modeling for Games",
    author: "Lisa Zhang",
    authorAvatar: "/creator-avatar-6.jpg",
    difficulty: "Intermediate",
    duration: "30 min",
    rating: 4.9,
    students: 2156,
    thumbnail: "/tutorial-environment-modeling.jpg",
  },
]

const leaderboard = [
  {
    rank: 1,
    user: "Alex Chen",
    avatar: "/creator-avatar.png",
    points: 2847,
    badge: "Master Creator",
    totalLikes: 1234,
    totalViews: 45678,
  },
  {
    rank: 2,
    user: "Maya Rodriguez",
    avatar: "/creator-avatar-2.jpg",
    points: 2156,
    badge: "Expert Modeler",
    totalLikes: 987,
    totalViews: 34567,
  },
  {
    rank: 3,
    user: "David Kim",
    avatar: "/creator-avatar-3.jpg",
    points: 1876,
    badge: "Tutorial Master",
    totalLikes: 756,
    totalViews: 23456,
  },
]

export default function CommunityPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")

  const categories = ["all", "Q&A", "Tutorial", "Discussion", "Showcase"]

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold">Community</h1>
              <p className="text-muted-foreground">Connect, learn, and share with fellow 3D creators</p>
            </div>
            <Button className="bg-gradient-main text-primary-foreground glow-hover">
              <Plus className="h-4 w-4 mr-2" />
              New Post
            </Button>
          </div>

          {/* Community Tabs */}
          <Tabs defaultValue="threads" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="threads">Threads</TabsTrigger>
              <TabsTrigger value="blogs">Blogs</TabsTrigger>
              <TabsTrigger value="tutorials">Tutorials</TabsTrigger>
              <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
            </TabsList>

            <TabsContent value="threads" className="space-y-6">
              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search threads..."
                    className="pl-10 bg-input border-border"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex gap-2 overflow-x-auto">
                  {categories.map((category) => (
                    <Button
                      key={category}
                      variant={selectedCategory === category ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedCategory(category)}
                      className={selectedCategory === category ? "bg-gradient-main" : "bg-transparent border-border"}
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Threads List */}
              <div className="space-y-4">
                {threads.map((thread) => (
                  <Link key={thread.id} href={`/community/thread/${thread.id}`}>
                    <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer">
                      <CardContent className="p-6">
                        <div className="flex gap-4">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={thread.authorAvatar || "/placeholder.svg"} />
                            <AvatarFallback>{thread.author[0]}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-start justify-between">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold hover:text-primary transition-colors">{thread.title}</h3>
                                  {thread.isAnswered && (
                                    <Badge variant="default" className="bg-green-500 text-xs">
                                      Answered
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <span>by {thread.author}</span>
                                  <span>•</span>
                                  <Badge variant="secondary" className="text-xs">
                                    {thread.category}
                                  </Badge>
                                  <span>•</span>
                                  <span>{thread.lastActivity}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex flex-wrap gap-1">
                                {thread.tags.map((tag) => (
                                  <Badge key={tag} variant="outline" className="text-xs">
                                    #{tag}
                                  </Badge>
                                ))}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <MessageSquare className="h-4 w-4" />
                                  <span>{thread.replies}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <ThumbsUp className="h-4 w-4" />
                                  <span>{thread.likes}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Eye className="h-4 w-4" />
                                  <span>{thread.views}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="blogs" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {blogs.map((blog) => (
                  <Link key={blog.id} href={`/community/blog/${blog.id}`}>
                    <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                      <CardContent className="p-0">
                        <div className="aspect-video overflow-hidden rounded-t-lg">
                          <img
                            src={blog.thumbnail || "/placeholder.svg"}
                            alt={blog.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        <div className="p-6 space-y-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={blog.authorAvatar || "/placeholder.svg"} />
                              <AvatarFallback>{blog.author[0]}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground">{blog.author}</span>
                            <span className="text-sm text-muted-foreground">•</span>
                            <span className="text-sm text-muted-foreground">{blog.publishDate}</span>
                          </div>
                          <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                            {blog.title}
                          </h3>
                          <p className="text-muted-foreground text-sm line-clamp-2">{blog.excerpt}</p>
                          <div className="flex items-center justify-between pt-2">
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="h-4 w-4" />
                              <span>{blog.readTime}</span>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <ThumbsUp className="h-4 w-4" />
                                <span>{blog.likes}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                <span>{blog.views}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="tutorials" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {tutorials.map((tutorial) => (
                  <Link key={tutorial.id} href={`/community/tutorial/${tutorial.id}`}>
                    <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                      <CardContent className="p-0">
                        <div className="aspect-video overflow-hidden rounded-t-lg relative">
                          <img
                            src={tutorial.thumbnail || "/placeholder.svg"}
                            alt={tutorial.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute top-2 right-2">
                            <Badge
                              variant={
                                tutorial.difficulty === "Advanced"
                                  ? "destructive"
                                  : tutorial.difficulty === "Intermediate"
                                    ? "secondary"
                                    : "default"
                              }
                            >
                              {tutorial.difficulty}
                            </Badge>
                          </div>
                          <div className="absolute bottom-2 right-2 bg-background/80 backdrop-blur px-2 py-1 rounded text-xs">
                            {tutorial.duration}
                          </div>
                        </div>
                        <div className="p-6 space-y-3">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={tutorial.authorAvatar || "/placeholder.svg"} />
                              <AvatarFallback>{tutorial.author[0]}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm text-muted-foreground">{tutorial.author}</span>
                          </div>
                          <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                            {tutorial.title}
                          </h3>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                              <span className="text-sm font-medium">{tutorial.rating}</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Users className="h-4 w-4" />
                              <span>{tutorial.students} students</span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="leaderboard" className="space-y-6">
              <Card className="bg-card border-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="h-5 w-5 text-yellow-500" />
                    Community Leaderboard
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {leaderboard.map((user) => (
                      <div
                        key={user.rank}
                        className="flex items-center justify-between p-4 border border-border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-main text-primary-foreground font-bold">
                            {user.rank}
                          </div>
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={user.avatar || "/placeholder.svg"} />
                            <AvatarFallback>{user.user[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold">{user.user}</p>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs">
                                {user.badge}
                              </Badge>
                              <span className="text-sm text-muted-foreground">{user.points} points</span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <ThumbsUp className="h-4 w-4" />
                              <span>{user.totalLikes}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Eye className="h-4 w-4" />
                              <span>{user.totalViews}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Footer />
    </div>
  )
}
