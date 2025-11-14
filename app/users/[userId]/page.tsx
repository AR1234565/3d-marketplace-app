"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MessageSquare, FileText, BookOpen, UserPlus, UserMinus, Eye, Heart, MessageCircle, Loader2 } from "lucide-react"
import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { authedFetch } from "@/lib/authedFetch"
import { useAuth } from "@/components/auth-provider"
import Link from "next/link"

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

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const userId = params.userId as string;

  const [profile, setProfile] = useState<any>(null);
  const [threads, setThreads] = useState<any[]>([]);
  const [blogs, setBlogs] = useState<any[]>([]);
  const [tutorials, setTutorials] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ threads: 0, blogs: 0, tutorials: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [followingLoading, setFollowingLoading] = useState(false);

  useEffect(() => {
    if (userId) {
      loadUserProfile();
      loadCommunityContent();
    }
  }, [userId]);

  const loadUserProfile = async () => {
    try {
      // Try to get user profile from /api/users endpoint or directly from profiles
      const response = await authedFetch(`/api/users?search=${userId}&limit=1`);
      if (response.ok) {
        const data = await response.json();
        const userProfile = data.users?.find((u: any) => u.id === userId);
        if (userProfile) {
          setProfile(userProfile);
        }
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadCommunityContent = async () => {
    try {
      setLoading(true);
      const response = await authedFetch(`/api/users/${userId}/community`);
      if (response.ok) {
        const data = await response.json();
        setThreads(data.threads || []);
        setBlogs(data.blogs || []);
        setTutorials(data.tutorials || []);
        setStats(data.stats || { threads: 0, blogs: 0, tutorials: 0 });
        setIsFollowing(data.isFollowing || false);
      }
    } catch (error) {
      console.error('Error loading community content:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser) {
      router.push('/auth');
      return;
    }

    try {
      setFollowingLoading(true);
      const method = isFollowing ? 'DELETE' : 'POST';
      const response = await authedFetch(`/api/users/${userId}/follow`, {
        method,
      });

      if (response.ok) {
        setIsFollowing(!isFollowing);
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update follow status');
      }
    } catch (error) {
      console.error('Error updating follow status:', error);
      alert('Failed to update follow status');
    } finally {
      setFollowingLoading(false);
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

  const isOwnProfile = currentUser?.id === userId;

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          {/* Profile Header */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={profile?.avatar_url || undefined} />
                  <AvatarFallback className="text-2xl">
                    {profile?.display_name?.[0] || 'U'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h1 className="text-2xl font-bold">{profile?.display_name || 'User'}</h1>
                    {profile?.role && (
                      <Badge variant="outline">{profile.role}</Badge>
                    )}
                  </div>
                  {profile?.bio && (
                    <p className="text-muted-foreground mb-4">{profile.bio}</p>
                  )}
                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <div>
                      <span className="font-semibold">{stats.threads}</span> Threads
                    </div>
                    <div>
                      <span className="font-semibold">{stats.blogs}</span> Blogs
                    </div>
                    <div>
                      <span className="font-semibold">{stats.tutorials}</span> Tutorials
                    </div>
                  </div>
                </div>
                {!isOwnProfile && currentUser && (
                  <Button
                    onClick={handleFollow}
                    disabled={followingLoading}
                    variant={isFollowing ? "outline" : "default"}
                  >
                    {followingLoading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="h-4 w-4 mr-2" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Follow
                      </>
                    )}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Community Content Tabs */}
          <Tabs defaultValue="threads" className="w-full">
            <TabsList>
              <TabsTrigger value="threads">
                Threads ({stats.threads})
              </TabsTrigger>
              <TabsTrigger value="blogs">
                Blogs ({stats.blogs})
              </TabsTrigger>
              <TabsTrigger value="tutorials">
                Tutorials ({stats.tutorials})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="threads" className="space-y-4 mt-6">
              {threads.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No threads yet
                  </CardContent>
                </Card>
              ) : (
                threads.map((thread) => (
                  <Link key={thread.id} href={`/community/thread/${thread.id}`}>
                    <Card className="hover:border-primary transition-colors cursor-pointer">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">{thread.title}</h3>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span>{formatRelativeTime(thread.created_at)}</span>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                <span>{thread.view_count || 0}</span>
                              </div>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                <span>{thread.like_count || 0}</span>
                              </div>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <MessageCircle className="h-4 w-4" />
                                <span>{thread.reply_count || 0}</span>
                              </div>
                            </div>
                          </div>
                          {thread.category && (
                            <Badge variant="outline">{thread.category}</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </TabsContent>

            <TabsContent value="blogs" className="space-y-4 mt-6">
              {blogs.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No blogs yet
                  </CardContent>
                </Card>
              ) : (
                blogs.map((blog) => (
                  <Link key={blog.id} href={`/community/blogs/${blog.id}`}>
                    <Card className="hover:border-primary transition-colors cursor-pointer">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">{blog.title}</h3>
                            {blog.excerpt && (
                              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                                {blog.excerpt}
                              </p>
                            )}
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span>{formatRelativeTime(blog.published_at || blog.created_at)}</span>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                <span>{blog.view_count || 0}</span>
                              </div>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                <span>{blog.like_count || 0}</span>
                              </div>
                            </div>
                          </div>
                          {blog.category && (
                            <Badge variant="outline">{blog.category}</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </TabsContent>

            <TabsContent value="tutorials" className="space-y-4 mt-6">
              {tutorials.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center text-muted-foreground">
                    No tutorials yet
                  </CardContent>
                </Card>
              ) : (
                tutorials.map((tutorial) => (
                  <Link key={tutorial.id} href={`/community/tutorials/${tutorial.id}`}>
                    <Card className="hover:border-primary transition-colors cursor-pointer">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">{tutorial.title}</h3>
                            {tutorial.description && (
                              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                                {tutorial.description}
                              </p>
                            )}
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span>{formatRelativeTime(tutorial.created_at)}</span>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Eye className="h-4 w-4" />
                                <span>{tutorial.view_count || 0}</span>
                              </div>
                              <span>•</span>
                              <div className="flex items-center gap-1">
                                <Heart className="h-4 w-4" />
                                <span>{tutorial.like_count || 0}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-col gap-2">
                            {tutorial.difficulty && (
                              <Badge variant="outline">{tutorial.difficulty}</Badge>
                            )}
                            {tutorial.tutorial_type && (
                              <Badge variant="secondary">{tutorial.tutorial_type}</Badge>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}

