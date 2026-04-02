"use client"

import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { MessageSquare, ThumbsUp, Share2, Flag, Pin, Lock, Trash2, Edit, Reply, Heart, Loader2, Bookmark, Eye } from "lucide-react"
import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { useThread, useThreadComments, ThreadComment } from "@/lib/hooks/useCommunity"
import { usePaginatedInfiniteScroll } from "@/lib/hooks/useInfiniteScroll"
import { useRealtimeComments } from "@/lib/hooks/useRealtime"
import { authedFetch } from "@/lib/authedFetch"
import { useRouter } from "next/navigation"
import { ReportButton } from "@/components/community/ReportButton"
import { ThreadModerationActions } from "@/components/community/ThreadModerationActions"
import { CommentModerationActions } from "@/components/community/CommentModerationActions"
import { useAuth } from "@/components/auth-provider"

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

export default function ThreadDetailPage({ params }: { params: { id: string } }) {
  const { thread, loading, error } = useThread(params.id);
  const { comments: initialComments, loading: commentsLoading } = useThreadComments(params.id);
  const [comments, setComments] = useState<ThreadComment[]>([]);
  const router = useRouter();
  const { user } = useAuth();
  const [newReply, setNewReply] = useState("")
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [isLiked, setIsLiked] = useState(false)
  const [isBookmarked, setIsBookmarked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  // Update comments when initialComments change
  useEffect(() => {
    if (initialComments) {
      setComments(initialComments);
    }
  }, [initialComments]);

  // Realtime updates for new comments
  useRealtimeComments(params.id, (newComment) => {
    const nc = newComment as { id?: string };
    // Check if comment already exists (avoid duplicates)
    const exists = comments.some(c => c.id === nc.id) ||
      comments.some(c => c.replies?.some(r => r.id === nc.id));
    
    if (!exists) {
      // Fetch full comment data with author info
      authedFetch(`/api/community/threads/${params.id}/comments`)
        .then(res => res.json())
        .then(data => {
          if (data.comments) {
            setComments(data.comments);
          }
        })
        .catch(console.error);
    }
  });

  // Check if user is moderator
  const isModerator = user && ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(user.role)

  // Track view on mount
  useEffect(() => {
    if (thread?.id) {
      authedFetch(`/api/community/threads/${thread.id}/view`, { method: 'POST' }).catch(console.error);
    }
  }, [thread?.id]);

  // Update state from thread data
  useEffect(() => {
    if (thread) {
      setIsLiked(thread.user_liked || false);
      setIsBookmarked(thread.user_bookmarked || false);
      setLikeCount(thread.like_count);
    }
  }, [thread]);

  const handleLike = async () => {
    if (!thread) return;
    
    // Optimistic update
    const previousLiked = isLiked;
    const previousCount = likeCount;
    setIsLiked(!isLiked);
    setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
    
    try {
      const response = await authedFetch(`/api/community/threads/${thread.id}/like`, {
        method: 'POST',
      });
      if (response.ok) {
        const data = await response.json();
        // Update with server response
        setIsLiked(data.liked);
        setLikeCount(data.count);
      } else {
        // Rollback on error
        setIsLiked(previousLiked);
        setLikeCount(previousCount);
        alert('Failed to update like. Please try again.');
      }
    } catch (err) {
      // Rollback on error
      setIsLiked(previousLiked);
      setLikeCount(previousCount);
      console.error('Error toggling like:', err);
      alert('Failed to update like. Please try again.');
    }
  };

  const handleBookmark = async () => {
    if (!thread) return;
    
    // Optimistic update
    const previousBookmarked = isBookmarked;
    setIsBookmarked(!isBookmarked);
    
    try {
      const method = isBookmarked ? 'DELETE' : 'POST';
      const response = await authedFetch(`/api/community/threads/${thread.id}/bookmark`, {
        method,
      });
      if (response.ok) {
        // Success - state already updated optimistically
      } else {
        // Rollback on error
        setIsBookmarked(previousBookmarked);
        alert('Failed to update bookmark. Please try again.');
      }
    } catch (err) {
      // Rollback on error
      setIsBookmarked(previousBookmarked);
      console.error('Error toggling bookmark:', err);
      alert('Failed to update bookmark. Please try again.');
    }
  };

  const handleCommentLike = async (commentId: string) => {
    // Find comment and update optimistically
    const updateCommentLike = (comments: ThreadComment[]): ThreadComment[] => {
      return comments.map(comment => {
        if (comment.id === commentId) {
          const wasLiked = comment.user_liked || false;
          return {
            ...comment,
            user_liked: !wasLiked,
            like_count: wasLiked ? comment.like_count - 1 : comment.like_count + 1,
          };
        }
        // Check nested replies
        if (comment.replies && comment.replies.length > 0) {
          return {
            ...comment,
            replies: updateCommentLike(comment.replies),
          };
        }
        return comment;
      });
    };

    // Optimistic update
    const previousComments = comments;
    setComments(updateCommentLike(comments));

    try {
      const response = await authedFetch(`/api/community/comments/${commentId}/like`, {
        method: 'POST',
      });
      if (response.ok) {
        const data = await response.json();
        // Update with server response
        setComments(prevComments => {
          return prevComments.map(comment => {
            if (comment.id === commentId) {
              return {
                ...comment,
                user_liked: data.liked,
                like_count: data.count,
              };
            }
            if (comment.replies && comment.replies.length > 0) {
              return {
                ...comment,
                replies: comment.replies.map(reply => {
                  if (reply.id === commentId) {
                    return {
                      ...reply,
                      user_liked: data.liked,
                      like_count: data.count,
                    };
                  }
                  return reply;
                }),
              };
            }
            return comment;
          });
        });
      } else {
        // Rollback on error
        setComments(previousComments);
        alert('Failed to update like. Please try again.');
      }
    } catch (err) {
      // Rollback on error
      setComments(previousComments);
      console.error('Error toggling comment like:', err);
      alert('Failed to update like. Please try again.');
    }
  };

  const handleSubmitReply = async () => {
    if (!thread || !newReply.trim() || !user) return;
    
    const replyContent = newReply.trim();
    const parentId = replyingTo;
    
    // Optimistic update - add comment immediately
    const optimisticComment: ThreadComment = {
      id: `temp-${Date.now()}`,
      content: replyContent,
      is_pinned: false,
      is_answer: false,
      is_hidden: false,
      moderation_status: 'approved',
      like_count: 0,
      helpful_count: 0,
      is_deleted: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      parent_comment_id: parentId,
      author_id: user.id,
      author: {
        id: user.id,
        display_name:
          [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
          user.email?.split('@')[0] ||
          'You',
        avatar_url: user.avatar ?? null,
      },
      user_liked: false,
      is_author: true,
    };

    // Clear form immediately
    setNewReply("");
    const previousReplyingTo = replyingTo;
    setReplyingTo(null);

    // Add optimistic comment
    if (parentId) {
      // Add as reply to parent comment
      setComments(prevComments => {
        return prevComments.map(comment => {
          if (comment.id === parentId) {
            return {
              ...comment,
              replies: [...(comment.replies || []), optimisticComment],
            };
          }
          // Check nested replies
          if (comment.replies && comment.replies.length > 0) {
            return {
              ...comment,
              replies: comment.replies.map(reply => {
                if (reply.id === parentId) {
                  return {
                    ...reply,
                    replies: [...(reply.replies || []), optimisticComment],
                  };
                }
                return reply;
              }),
            };
          }
          return comment;
        });
      });
    } else {
      // Add as top-level comment
      setComments(prevComments => [optimisticComment, ...prevComments]);
    }

    try {
      const response = await authedFetch(`/api/community/threads/${thread.id}/comments`, {
        method: 'POST',
        jsonBody: {
          content: replyContent,
          parent_comment_id: parentId,
        },
      });
      if (response.ok) {
        const data = await response.json();
        // Replace optimistic comment with real one
        setComments(prevComments => {
          if (parentId) {
            return prevComments.map(comment => {
              if (comment.id === parentId) {
                return {
                  ...comment,
                  replies: (comment.replies || []).map(reply => 
                    reply.id === optimisticComment.id ? data.comment : reply
                  ),
                };
              }
              if (comment.replies && comment.replies.length > 0) {
                return {
                  ...comment,
                  replies: comment.replies.map(reply => {
                    if (reply.id === parentId) {
                      return {
                        ...reply,
                        replies: (reply.replies || []).map(r => 
                          r.id === optimisticComment.id ? data.comment : r
                        ),
                      };
                    }
                    return reply;
                  }),
                };
              }
              return comment;
            });
          } else {
            return prevComments.map(comment => 
              comment.id === optimisticComment.id ? data.comment : comment
            );
          }
        });
      } else {
        // Rollback on error
        setNewReply(replyContent);
        setReplyingTo(previousReplyingTo);
        // Remove optimistic comment
        setComments(prevComments => {
          if (parentId) {
            return prevComments.map(comment => {
              if (comment.id === parentId) {
                return {
                  ...comment,
                  replies: (comment.replies || []).filter(r => r.id !== optimisticComment.id),
                };
              }
              if (comment.replies && comment.replies.length > 0) {
                return {
                  ...comment,
                  replies: comment.replies.map(reply => {
                    if (reply.id === parentId) {
                      return {
                        ...reply,
                        replies: (reply.replies || []).filter(r => r.id !== optimisticComment.id),
                      };
                    }
                    return reply;
                  }),
                };
              }
              return comment;
            });
          } else {
            return prevComments.filter(c => c.id !== optimisticComment.id);
          }
        });
        alert('Failed to post reply. Please try again.');
      }
    } catch (err) {
      // Rollback on error
      setNewReply(replyContent);
      setReplyingTo(previousReplyingTo);
      setComments(prevComments => {
        if (parentId) {
          return prevComments.map(comment => {
            if (comment.id === parentId) {
              return {
                ...comment,
                replies: (comment.replies || []).filter(r => r.id !== optimisticComment.id),
              };
            }
            if (comment.replies && comment.replies.length > 0) {
              return {
                ...comment,
                replies: comment.replies.map(reply => {
                  if (reply.id === parentId) {
                    return {
                      ...reply,
                      replies: (reply.replies || []).filter(r => r.id !== optimisticComment.id),
                    };
                  }
                  return reply;
                }),
              };
            }
            return comment;
          });
        } else {
          return prevComments.filter(c => c.id !== optimisticComment.id);
        }
      });
      console.error('Error submitting reply:', err);
      alert('Failed to post reply. Please try again.');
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

  if (error || !thread) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-2">Thread not found</h1>
            <p className="text-muted-foreground mb-4">{error || 'The thread you are looking for does not exist.'}</p>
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
            <Link href="/community?tab=threads" className="hover:text-primary">
              Threads
            </Link>
            <span>/</span>
            <span>Thread #{params.id}</span>
          </div>

          {/* Thread Header */}
          <Card className="bg-card border-border mb-6">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{thread.category}</Badge>
                    {thread.is_answered && (
                      <Badge variant="default" className="bg-green-500">
                        Answered
                      </Badge>
                    )}
                    {thread.is_pinned && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-500">
                        <Pin className="h-3 w-3 mr-1" />
                        Pinned
                      </Badge>
                    )}
                    {thread.is_locked && (
                      <Badge variant="outline" className="border-red-500 text-red-500">
                        <Lock className="h-3 w-3 mr-1" />
                        Locked
                      </Badge>
                    )}
                  </div>
                  <h1 className="text-2xl font-bold">{thread.title}</h1>
                  <div className="flex flex-wrap gap-1">
                    {thread.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {thread.is_author && (
                    <Link href={`/community/threads/${thread.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  )}
                  {isModerator && (
                    <ThreadModerationActions
                      threadId={thread.id}
                      isPinned={thread.is_pinned}
                      isLocked={thread.is_locked}
                      moderationStatus={thread.moderation_status}
                      onActionComplete={() => window.location.reload()}
                    />
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={thread.author.avatar_url || "/placeholder.svg"} />
                  <AvatarFallback>{thread.author.display_name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{thread.author.display_name}</span>
                    <span className="text-sm text-muted-foreground">
                      {formatRelativeTime(thread.created_at)}
                    </span>
                  </div>
                  <p className="text-foreground leading-relaxed whitespace-pre-wrap">{thread.content}</p>
                  <div className="flex items-center gap-4 pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleLike}
                      className={isLiked ? "text-red-500" : ""}
                    >
                      <Heart className={`h-4 w-4 mr-1 ${isLiked ? "fill-current" : ""}`} />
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
                      content_type="thread"
                      content_id={thread.id}
                      variant="ghost"
                      size="sm"
                    />
                    <div className="flex items-center gap-1 text-sm text-muted-foreground ml-auto">
                      <Eye className="h-4 w-4" />
                      <span>{thread.view_count} views</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Replies */}
          <div className="space-y-4 mb-8">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              {thread.reply_count} {thread.reply_count === 1 ? 'Reply' : 'Replies'}
            </h2>

            {commentsLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : comments.length === 0 ? (
              <Card className="bg-card border-border">
                <CardContent className="p-8 text-center text-muted-foreground">
                  No replies yet. Be the first to respond!
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <CommentCard
                    key={comment.id}
                    comment={comment}
                    onLike={() => handleCommentLike(comment.id)}
                    onReply={() => setReplyingTo(comment.id)}
                    threadAuthorId={thread.author.id}
                    isModerator={isModerator || false}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Reply Form */}
          {!thread.is_locked && (
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle>{replyingTo ? 'Reply to Comment' : 'Add Your Reply'}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder={replyingTo ? "Write your reply..." : "Share your knowledge and help the community..."}
                  value={newReply}
                  onChange={(e) => setNewReply(e.target.value)}
                  className="min-h-[120px] bg-input border-border"
                />
                <div className="flex justify-between items-center">
                  {replyingTo && (
                    <Button variant="ghost" size="sm" onClick={() => setReplyingTo(null)}>
                      Cancel
                    </Button>
                  )}
                  <p className="text-sm text-muted-foreground ml-auto mr-4">Be respectful and constructive in your response</p>
                  <Button
                    onClick={handleSubmitReply}
                    disabled={!newReply.trim()}
                    className="bg-gradient-main text-primary-foreground glow-hover"
                  >
                    Post Reply
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

// Comment Card Component
function CommentCard({
  comment,
  onLike,
  onReply,
  threadAuthorId,
  isModerator = false,
}: {
  comment: ThreadComment;
  onLike: () => void;
  onReply: () => void;
  threadAuthorId: string;
  isModerator?: boolean;
}) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-6">
        <div className="flex gap-4">
          <Avatar className="h-10 w-10">
            <AvatarImage src={comment.author.avatar_url || "/placeholder.svg"} />
            <AvatarFallback>{comment.author.display_name[0]}</AvatarFallback>
          </Avatar>
          <div className="flex-1 space-y-3">
              <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{comment.author.display_name}</span>
                {comment.is_answer && (
                  <Badge variant="default" className="bg-green-500 text-xs">
                    Answer
                  </Badge>
                )}
                {comment.is_pinned && (
                  <Badge variant="outline" className="border-yellow-500 text-yellow-500 text-xs">
                    <Pin className="h-3 w-3 mr-1" />
                    Pinned
                  </Badge>
                )}
                <span className="text-sm text-muted-foreground">
                  {formatRelativeTime(comment.created_at)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={onReply}>
                  <Reply className="h-4 w-4" />
                </Button>
                {isModerator && (
                  <CommentModerationActions
                    commentId={comment.id}
                    isHidden={comment.is_hidden}
                    isPinned={comment.is_pinned}
                    moderationStatus={comment.moderation_status}
                    onActionComplete={() => window.location.reload()}
                  />
                )}
              </div>
            </div>
            <p className="text-foreground leading-relaxed whitespace-pre-wrap">{comment.content}</p>
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={onLike}
                className={comment.user_liked ? "text-red-500" : ""}
              >
                <ThumbsUp className={`h-4 w-4 mr-1 ${comment.user_liked ? "fill-current" : ""}`} />
                {comment.like_count}
              </Button>
              <Button variant="ghost" size="sm" onClick={onReply}>
                <Reply className="h-4 w-4 mr-1" />
                Reply
              </Button>
              <ReportButton
                content_type="thread_comment"
                content_id={comment.id}
                variant="ghost"
                size="sm"
              />
            </div>
            {/* Nested Replies */}
            {comment.replies && comment.replies.length > 0 && (
              <div className="ml-8 mt-4 space-y-4 border-l-2 border-border pl-4">
                {comment.replies.map((reply) => (
                  <CommentCard
                    key={reply.id}
                    comment={reply}
                    onLike={() => {}}
                    onReply={onReply}
                    threadAuthorId={threadAuthorId}
                    isModerator={isModerator}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
