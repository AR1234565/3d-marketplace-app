"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ThumbsUp, Share2, Flag, Bookmark, Eye, Clock, Loader2, Edit, Trash2 } from "lucide-react"
import { useState, useEffect } from "react"
import Link from "next/link"
import { useBlog } from "@/lib/hooks/useCommunity"
import { authedFetch } from "@/lib/authedFetch"
import { useRouter } from "next/navigation"
import { ReportButton } from "@/components/community/ReportButton"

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

export default function BlogDetailPage({ params }: { params: { id: string } }) {
  const { blog, loading, error } = useBlog(params.id);
  const router = useRouter();
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  // Track view on mount
  useEffect(() => {
    if (blog?.id) {
      authedFetch(`/api/community/blogs/${blog.id}/view`, { method: 'POST' }).catch(console.error);
    }
  }, [blog?.id]);

  // Update like state from blog data
  useEffect(() => {
    if (blog) {
      setIsLiked(blog.user_liked || false);
      setIsBookmarked(blog.user_bookmarked || false);
      setLikeCount(blog.like_count);
    }
  }, [blog]);

  const handleLike = async () => {
    if (!blog) return;
    try {
      const response = await authedFetch(`/api/community/blogs/${blog.id}/like`, {
        method: 'POST',
      });
      if (response.ok) {
        const data = await response.json();
        setIsLiked(data.liked);
        setLikeCount(data.count);
      }
    } catch (err) {
      console.error('Error toggling like:', err);
    }
  };

  const handleBookmark = async () => {
    if (!blog) return;
    try {
      const method = isBookmarked ? 'DELETE' : 'POST';
      const response = await authedFetch(`/api/community/blogs/${blog.id}/bookmark`, {
        method,
      });
      if (response.ok) {
        setIsBookmarked(!isBookmarked);
      }
    } catch (err) {
      console.error('Error toggling bookmark:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !blog) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Blog not found</h1>
            <p className="text-muted-foreground mb-4">{error || 'The blog you are looking for does not exist.'}</p>
            <Link href="/community">
              <Button>Back to Community</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />

      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 max-w-4xl">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
            <Link href="/community" className="hover:text-primary">
              Community
            </Link>
            <span>/</span>
            <Link href="/community" className="hover:text-primary">
              Blogs
            </Link>
            <span>/</span>
            <span>{blog.title}</span>
          </div>

          {/* Blog Header */}
          <Card className="bg-card border-border mb-6">
            <CardContent className="p-0">
              {blog.thumbnail_url && (
                <div className="aspect-video overflow-hidden rounded-t-lg">
                  <img
                    src={blog.thumbnail_url}
                    alt={blog.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-8">
                <div className="flex items-start justify-between mb-4">
                  <div className="space-y-3 flex-1">
                    {blog.category && (
                      <Badge variant="secondary">{blog.category}</Badge>
                    )}
                    <h1 className="text-3xl font-bold">{blog.title}</h1>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={blog.author.avatar_url || "/placeholder.svg"} />
                        <AvatarFallback>{blog.author.display_name[0]}</AvatarFallback>
                      </Avatar>
                      <span>{blog.author.display_name}</span>
                      {blog.published_at && (
                        <>
                          <span>•</span>
                          <span>{formatRelativeTime(blog.published_at)}</span>
                        </>
                      )}
                      {blog.read_time_minutes && (
                        <>
                          <span>•</span>
                          <div className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            <span>{blog.read_time_minutes} min read</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {blog.is_author && (
                    <div className="flex items-center gap-2">
                      <Link href={`/community/blogs/${blog.id}/edit`}>
                        <Button variant="outline" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button variant="outline" size="sm" className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                {/* Tags */}
                {blog.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-6">
                    {blog.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-4 pt-4 border-t">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleLike}
                    className={isLiked ? "text-red-500" : ""}
                  >
                    <ThumbsUp className={`h-4 w-4 mr-1 ${isLiked ? "fill-current" : ""}`} />
                    {likeCount}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleBookmark}
                    className={isBookmarked ? "text-yellow-500" : ""}
                  >
                    <Bookmark className={`h-4 w-4 mr-1 ${isBookmarked ? "fill-current" : ""}`} />
                    {isBookmarked ? "Bookmarked" : "Bookmark"}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share2 className="h-4 w-4 mr-1" />
                    Share
                  </Button>
                  <ReportButton
                    content_type="blog"
                    content_id={blog.id}
                    variant="ghost"
                    size="sm"
                  />
                  <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto">
                    <Eye className="h-4 w-4" />
                    <span>{blog.view_count} views</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Blog Content */}
          <Card className="bg-card border-border">
            <CardContent className="p-8">
              <div
                className="prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: blog.content }}
              />
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  )
}

