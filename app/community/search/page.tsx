"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, MessageSquare, FileText, BookOpen, Loader2, Eye, Heart, MessageCircle } from "lucide-react"
import { useState, useEffect } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { authedFetch } from "@/lib/authedFetch"
import Link from "next/link"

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

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [contentType, setContentType] = useState(searchParams.get('type') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'relevance');
  const [results, setResults] = useState<any>({ threads: [], blogs: [], tutorials: [] });
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    const query = searchParams.get('q');
    if (query) {
      setSearchQuery(query);
      performSearch(query);
    }
  }, [searchParams]);

  const performSearch = async (query: string) => {
    if (!query.trim()) {
      setResults({ threads: [], blogs: [], tutorials: [] });
      setHasSearched(false);
      return;
    }

    try {
      setLoading(true);
      setHasSearched(true);

      const params = new URLSearchParams({
        q: query,
        type: contentType,
        sort: sortBy,
      });
      if (category) params.append('category', category);

      const response = await authedFetch(`/api/community/search?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        setResults(data.results || { threads: [], blogs: [], tutorials: [] });
      } else {
        console.error('Search failed');
        setResults({ threads: [], blogs: [], tutorials: [] });
      }
    } catch (error) {
      console.error('Search error:', error);
      setResults({ threads: [], blogs: [], tutorials: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      q: searchQuery,
    });
    if (contentType !== 'all') params.append('type', contentType);
    if (category) params.append('category', category);
    if (sortBy !== 'relevance') params.append('sort', sortBy);

    router.push(`/community/search?${params.toString()}`);
    performSearch(searchQuery);
  };

  const totalResults = results.threads.length + results.blogs.length + results.tutorials.length;

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Search Community</h1>
            <p className="text-muted-foreground">
              Find threads, blogs, tutorials, and more
            </p>
          </div>

          {/* Search Form */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <form onSubmit={handleSearch} className="space-y-4">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search threads, blogs, tutorials..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                      maxLength={200}
                    />
                  </div>
                  <Button type="submit" disabled={loading || !searchQuery.trim()}>
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Searching...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Search
                      </>
                    )}
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Content Type</label>
                    <Select value={contentType} onValueChange={setContentType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        <SelectItem value="thread">Threads</SelectItem>
                        <SelectItem value="blog">Blogs</SelectItem>
                        <SelectItem value="tutorial">Tutorials</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All Categories</SelectItem>
                        <SelectItem value="q_and_a">Q&A</SelectItem>
                        <SelectItem value="discussion">Discussion</SelectItem>
                        <SelectItem value="showcase">Showcase</SelectItem>
                        <SelectItem value="tutorial">Tutorial</SelectItem>
                        <SelectItem value="announcement">Announcement</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium">Sort By</label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="relevance">Relevance</SelectItem>
                        <SelectItem value="date">Newest First</SelectItem>
                        <SelectItem value="popularity">Most Popular</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Results */}
          {hasSearched && (
            <div className="space-y-6">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : totalResults === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No results found</h3>
                    <p className="text-muted-foreground">
                      Try adjusting your search terms or filters
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <Tabs defaultValue="all" className="w-full">
                  <TabsList>
                    <TabsTrigger value="all">
                      All ({totalResults})
                    </TabsTrigger>
                    <TabsTrigger value="threads">
                      Threads ({results.threads.length})
                    </TabsTrigger>
                    <TabsTrigger value="blogs">
                      Blogs ({results.blogs.length})
                    </TabsTrigger>
                    <TabsTrigger value="tutorials">
                      Tutorials ({results.tutorials.length})
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="all" className="space-y-4">
                    {results.threads.map((item: any) => (
                      <SearchResultCard key={`thread-${item.id}`} item={item} />
                    ))}
                    {results.blogs.map((item: any) => (
                      <SearchResultCard key={`blog-${item.id}`} item={item} />
                    ))}
                    {results.tutorials.map((item: any) => (
                      <SearchResultCard key={`tutorial-${item.id}`} item={item} />
                    ))}
                  </TabsContent>

                  <TabsContent value="threads" className="space-y-4">
                    {results.threads.length === 0 ? (
                      <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                          No threads found
                        </CardContent>
                      </Card>
                    ) : (
                      results.threads.map((item: any) => (
                        <SearchResultCard key={`thread-${item.id}`} item={item} />
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="blogs" className="space-y-4">
                    {results.blogs.length === 0 ? (
                      <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                          No blogs found
                        </CardContent>
                      </Card>
                    ) : (
                      results.blogs.map((item: any) => (
                        <SearchResultCard key={`blog-${item.id}`} item={item} />
                      ))
                    )}
                  </TabsContent>

                  <TabsContent value="tutorials" className="space-y-4">
                    {results.tutorials.length === 0 ? (
                      <Card>
                        <CardContent className="p-8 text-center text-muted-foreground">
                          No tutorials found
                        </CardContent>
                      </Card>
                    ) : (
                      results.tutorials.map((item: any) => (
                        <SearchResultCard key={`tutorial-${item.id}`} item={item} />
                      ))
                    )}
                  </TabsContent>
                </Tabs>
              )}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

function SearchResultCard({ item }: { item: any }) {
  const typeIcons: Record<string, any> = {
    thread: MessageSquare,
    blog: FileText,
    tutorial: BookOpen,
  };

  const typeColors: Record<string, string> = {
    thread: 'bg-blue-500',
    blog: 'bg-green-500',
    tutorial: 'bg-purple-500',
  };

  const Icon = typeIcons[item.type] || FileText;
  const getUrl = () => {
    if (item.type === 'thread') return `/community/thread/${item.id}`;
    if (item.type === 'blog') return `/community/blogs/${item.id}`;
    if (item.type === 'tutorial') return `/community/tutorials/${item.id}`;
    return '#';
  };

  return (
    <Card className="bg-card border-border hover:border-primary transition-colors">
      <CardContent className="p-6">
        <Link href={getUrl()}>
          <div className="flex gap-4">
            <div className={`${typeColors[item.type]} p-3 rounded-lg`}>
              <Icon className="h-5 w-5 text-white" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline" className="text-xs">
                      {item.type}
                    </Badge>
                    {item.category && (
                      <Badge variant="secondary" className="text-xs">
                        {item.category}
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-semibold text-lg hover:text-primary">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {item.excerpt || item.description || item.content}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage src={item.author.avatar_url || undefined} />
                    <AvatarFallback>{item.author.display_name[0]}</AvatarFallback>
                  </Avatar>
                  <span>{item.author.display_name}</span>
                </div>
                <span>•</span>
                <span>{formatRelativeTime(item.created_at || item.published_at)}</span>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Eye className="h-4 w-4" />
                  <span>{item.view_count || 0}</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Heart className="h-4 w-4" />
                  <span>{item.like_count || 0}</span>
                </div>
                {item.reply_count !== undefined && (
                  <>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <MessageCircle className="h-4 w-4" />
                      <span>{item.reply_count}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </Link>
      </CardContent>
    </Card>
  )
}

