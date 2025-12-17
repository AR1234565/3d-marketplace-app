"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { MessageSquare, ThumbsUp, Trophy, Search, Plus, Eye, Clock, Users, Star, Loader2 } from "lucide-react"
import { useState, useMemo } from "react"
import Link from "next/link"
import { useThreads, useBlogs, useTutorials, useLeaderboard } from "@/lib/hooks/useCommunity"

// Helper function to format relative time
function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString();
}

export default function CommunityPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [activeTab, setActiveTab] = useState("threads")
  
  // Thread filters
  const threadFilters = useMemo(() => ({
    category: selectedCategory !== "all" ? selectedCategory.toLowerCase().replace('&', '_') : undefined,
    status: 'open',
    search: searchQuery || undefined,
    sort: 'last_activity_at',
    order: 'desc',
    page: 1,
    limit: 20,
  }), [selectedCategory, searchQuery]);

  // Blog filters
  const blogFilters = useMemo(() => ({
    status: 'published',
    search: searchQuery || undefined,
    sort: 'published_at',
    order: 'desc',
    page: 1,
    limit: 20,
  }), [searchQuery]);

  // Tutorial filters
  const tutorialFilters = useMemo(() => ({
    status: 'published',
    search: searchQuery || undefined,
    sort: 'created_at',
    order: 'desc',
    page: 1,
    limit: 20,
  }), [searchQuery]);

  // Fetch data
  const { threads, loading: threadsLoading, error: threadsError } = useThreads(threadFilters);
  const { blogs, loading: blogsLoading, error: blogsError } = useBlogs(blogFilters);
  const { tutorials, loading: tutorialsLoading, error: tutorialsError } = useTutorials(tutorialFilters);
  const { leaderboard, loading: leaderboardLoading, error: leaderboardError } = useLeaderboard(undefined, 'all-time', 100);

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
            <div className="flex items-center gap-2">
              <Link href="/community/search">
                <Button variant="outline">
                  <Search className="h-4 w-4 mr-2" />
                  Advanced Search
                </Button>
              </Link>
              <Link href="/community/threads/new">
                <Button className="bg-gradient-main text-primary-foreground glow-hover">
                  <Plus className="h-4 w-4 mr-2" />
                  New Post
                </Button>
              </Link>
            </div>
          </div>

          {/* Community Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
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
              {threadsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : threadsError ? (
                <div className="text-center py-12 text-destructive">
                  {threadsError}
                </div>
              ) : threads.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No threads found. Be the first to start a discussion!
                </div>
              ) : (
                <div className="space-y-4">
                  {threads.map((thread) => (
                    <Link key={thread.id} href={`/community/thread/${thread.id}`}>
                      <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer">
                        <CardContent className="p-6">
                          <div className="flex gap-4">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={thread.author.avatar_url || "/placeholder.svg"} />
                              <AvatarFallback>{thread.author.display_name[0]}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-2">
                              <div className="flex items-start justify-between">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    {thread.is_pinned && (
                                      <Badge variant="outline" className="border-yellow-500 text-yellow-500 text-xs">
                                        Pinned
                                      </Badge>
                                    )}
                                    <h3 className="font-semibold hover:text-primary transition-colors">{thread.title}</h3>
                                    {thread.is_answered && (
                                      <Badge variant="default" className="bg-green-500 text-xs">
                                        Answered
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span>by {thread.author.display_name}</span>
                                    <span>•</span>
                                    <Badge variant="secondary" className="text-xs">
                                      {thread.category}
                                    </Badge>
                                    <span>•</span>
                                    <span>{formatRelativeTime(thread.last_activity_at)}</span>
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
                                    <span>{thread.reply_count}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <ThumbsUp className="h-4 w-4" />
                                    <span>{thread.like_count}</span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Eye className="h-4 w-4" />
                                    <span>{thread.view_count}</span>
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
              )}
            </TabsContent>

            <TabsContent value="blogs" className="space-y-6">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search blogs..."
                  className="pl-10 bg-input border-border"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {blogsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : blogsError ? (
                <div className="text-center py-12 text-destructive">
                  {blogsError}
                </div>
              ) : blogs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No blogs found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {blogs.map((blog) => (
                    <Link key={blog.id} href={`/community/blogs/${blog.id}`}>
                      <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                        <CardContent className="p-0">
                          <div className="aspect-video overflow-hidden rounded-t-lg">
                            <img
                              src={blog.thumbnail_url || "/placeholder.svg"}
                              alt={blog.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                          <div className="p-6 space-y-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={blog.author.avatar_url || "/placeholder.svg"} />
                                <AvatarFallback>{blog.author.display_name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm text-muted-foreground">{blog.author.display_name}</span>
                              {blog.published_at && (
                                <>
                                  <span className="text-sm text-muted-foreground">•</span>
                                  <span className="text-sm text-muted-foreground">{formatRelativeTime(blog.published_at)}</span>
                                </>
                              )}
                            </div>
                            <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                              {blog.title}
                            </h3>
                            <p className="text-muted-foreground text-sm line-clamp-2">{blog.excerpt || blog.content.substring(0, 150)}</p>
                            <div className="flex items-center justify-between pt-2">
                              {blog.read_time_minutes && (
                                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                  <Clock className="h-4 w-4" />
                                  <span>{blog.read_time_minutes} min read</span>
                                </div>
                              )}
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <ThumbsUp className="h-4 w-4" />
                                  <span>{blog.like_count}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <Eye className="h-4 w-4" />
                                  <span>{blog.view_count}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="tutorials" className="space-y-6">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search tutorials..."
                  className="pl-10 bg-input border-border"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {tutorialsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : tutorialsError ? (
                <div className="text-center py-12 text-destructive">
                  {tutorialsError}
                </div>
              ) : tutorials.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  No tutorials found.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {tutorials.map((tutorial) => (
                    <Link key={tutorial.id} href={`/community/tutorials/${tutorial.id}`}>
                      <Card className="bg-card border-border hover:border-primary/50 transition-colors cursor-pointer group">
                        <CardContent className="p-0">
                          <div className="aspect-video overflow-hidden rounded-t-lg relative">
                            <img
                              src={tutorial.thumbnail_url || "/placeholder.svg"}
                              alt={tutorial.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            {tutorial.difficulty && (
                              <div className="absolute top-2 right-2">
                                <Badge
                                  variant={
                                    tutorial.difficulty === "advanced"
                                      ? "destructive"
                                      : tutorial.difficulty === "intermediate"
                                        ? "secondary"
                                        : "default"
                                  }
                                >
                                  {tutorial.difficulty}
                                </Badge>
                              </div>
                            )}
                            {tutorial.estimated_duration_minutes && (
                              <div className="absolute bottom-2 right-2 bg-background/80 backdrop-blur px-2 py-1 rounded text-xs">
                                {tutorial.estimated_duration_minutes} min
                              </div>
                            )}
                          </div>
                          <div className="p-6 space-y-3">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={tutorial.author.avatar_url || "/placeholder.svg"} />
                                <AvatarFallback>{tutorial.author.display_name[0]}</AvatarFallback>
                              </Avatar>
                              <span className="text-sm text-muted-foreground">{tutorial.author.display_name}</span>
                            </div>
                            <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">
                              {tutorial.title}
                            </h3>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                <ThumbsUp className="h-4 w-4" />
                                <span className="text-sm font-medium">{tutorial.like_count}</span>
                              </div>
                              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                <Users className="h-4 w-4" />
                                <span>{tutorial.completion_count} completed</span>
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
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
                  {leaderboardLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                    </div>
                  ) : leaderboardError ? (
                    <div className="text-center py-12 text-destructive">
                      {leaderboardError}
                    </div>
                  ) : leaderboard.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      No leaderboard data available yet.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {leaderboard.map((entry) => (
                        <div
                          key={`${entry.user.id}-${entry.rank}`}
                          className="flex items-center justify-between p-4 border border-border rounded-lg"
                        >
                          <div className="flex items-center gap-4">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-main text-primary-foreground font-bold">
                              {entry.rank}
                            </div>
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={entry.user.avatar_url || "/placeholder.svg"} />
                              <AvatarFallback>{entry.user.display_name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold">{entry.user.display_name}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs">
                                  {entry.leaderboard_type}
                                </Badge>
                                <span className="text-sm text-muted-foreground">{entry.score} points</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
