"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Heart, Reply, Send, MoreHorizontal, Flag } from "lucide-react";
import { FlagContent } from "@/components/ui/FlagContent";
import { authedFetch } from "@/lib/authedFetch";
import { ModelComment } from "@/lib/types";

interface ModelCommentsProps {
  modelId: string;
}

export function ModelComments({ modelId }: ModelCommentsProps) {
  const [comments, setComments] = useState<ModelComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  useEffect(() => {
    fetchComments();
  }, [modelId]);

  const fetchComments = async () => {
    try {
      const response = await authedFetch(`/api/models/${modelId}/comments`);
      const data = await response.json();
      setComments(data.comments || []);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setSubmitting(true);
    try {
      const response = await authedFetch(`/api/models/${modelId}/comments`, {
        method: 'POST',
        jsonBody: { content: newComment.trim() },
      });

      if (response.ok) {
        setNewComment("");
        fetchComments(); // Refresh comments
      } else {
        const error = await response.json();
        alert(`Failed to submit comment: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to submit comment:', error);
      alert('Failed to submit comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyText.trim()) return;

    setSubmitting(true);
    try {
      const response = await authedFetch(`/api/models/${modelId}/comments`, {
        method: 'POST',
        jsonBody: { 
          content: replyText.trim(),
          parent_comment_id: parentId
        },
      });

      if (response.ok) {
        setReplyText("");
        setReplyingTo(null);
        fetchComments(); // Refresh comments
      } else {
        const error = await response.json();
        alert(`Failed to submit reply: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to submit reply:', error);
      alert('Failed to submit reply');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  const renderComment = (comment: ModelComment, isReply = false) => (
    <div key={comment.id} className={`${isReply ? 'ml-8 border-l-2 border-muted pl-4' : ''}`}>
      <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
        <Avatar className="h-8 w-8">
          <AvatarImage src={comment.profiles?.avatar_signed_url || comment.profiles?.avatar_url} />
          <AvatarFallback>
            {comment.profiles?.display_name?.[0]?.toUpperCase() || 
             comment.profiles?.first_name?.[0]}{comment.profiles?.last_name?.[0]}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm">
              {comment.profiles?.display_name || 
               `${comment.profiles?.first_name || ''} ${comment.profiles?.last_name || ''}`.trim() || 
               'Anonymous User'}
            </span>
            <span className="text-xs text-muted-foreground">
              {formatTimeAgo(comment.created_at)}
            </span>
            {comment.is_pinned && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                Pinned
              </span>
            )}
          </div>
          
          <p className="text-sm text-foreground mb-2">{comment.content}</p>
          
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="h-6 px-2">
              <Heart className="h-3 w-3 mr-1" />
              {comment.likes_count}
            </Button>
            
            {!isReply && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2"
                onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
              >
                <Reply className="h-3 w-3 mr-1" />
                Reply
              </Button>
            )}
            
            {/* Flag Comment Button */}
            <FlagContent
              contentType="comment"
              contentId={comment.id}
              contentTitle={`Comment by ${comment.profiles?.display_name || 'Anonymous'}`}
              trigger={
                <Button variant="ghost" size="sm" className="h-6 px-2 text-red-600 hover:text-red-700 hover:bg-red-50">
                  <Flag className="h-3 w-3 mr-1" />
                  Flag
                </Button>
              }
            />
            
            <Button variant="ghost" size="sm" className="h-6 px-2">
              <MoreHorizontal className="h-3 w-3" />
            </Button>
          </div>

          {/* Reply Form */}
          {replyingTo === comment.id && (
            <div className="mt-3 space-y-2">
              <Textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a reply..."
                rows={2}
                className="text-sm"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => handleSubmitReply(comment.id)}
                  disabled={submitting || !replyText.trim()}
                >
                  <Send className="h-3 w-3 mr-1" />
                  Reply
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setReplyingTo(null);
                    setReplyText("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Render Replies */}
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-2">
          {comment.replies.map((reply) => renderComment(reply, true))}
        </div>
      )}
    </div>
  );

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Comments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading comments...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Comments ({comments.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Comment Form */}
        <form onSubmit={handleSubmitComment} className="space-y-3">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts about this model..."
            rows={3}
            maxLength={2000}
          />
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              {newComment.length}/2000 characters
            </span>
            <Button type="submit" disabled={submitting || !newComment.trim()}>
              {submitting ? (
                "Posting..."
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Post Comment
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No comments yet. Start the conversation!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {comments.map((comment) => renderComment(comment))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
