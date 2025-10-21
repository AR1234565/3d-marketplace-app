"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star, ThumbsUp, MessageSquare, Send } from "lucide-react";
import { ModelReview } from "@/lib/types";
import { authedFetch } from "@/lib/authedFetch";

interface ModelReviewsProps {
  modelId: string;
  isOwner: boolean;
}

export function ModelReviews({ modelId, isOwner }: ModelReviewsProps) {
  const [reviews, setReviews] = useState<ModelReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [userReview, setUserReview] = useState<ModelReview | null>(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: "",
    comment: ""
  });


  useEffect(() => {
    fetchReviews();
  }, [modelId]);

  const fetchReviews = async () => {
    try {
      const response = await authedFetch(`/api/models/${modelId}/reviews`);
      const data = await response.json();
      const reviewsData = data.reviews || [];
      setReviews(reviewsData);
      
      // Check if current user has reviewed
      await checkUserReviewStatus(reviewsData);
    } catch (error) {
      console.error('Failed to fetch reviews:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkUserReviewStatus = async (reviews: ModelReview[]) => {
    try {
      // Get current user info
      const userResponse = await authedFetch('/api/me');
      if (userResponse.ok) {
        const userData = await userResponse.json();
        const currentUserId = userData.user?.id;
        
        if (currentUserId) {
          // Check if user has already reviewed
          const existingReview = reviews.find(review => review.user_id === currentUserId);
          if (existingReview) {
            setUserHasReviewed(true);
            setUserReview(existingReview);
          } else {
            setUserHasReviewed(false);
            setUserReview(null);
          }
        }
      }
    } catch (error) {
      console.error('Failed to check user review status:', error);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await authedFetch(`/api/models/${modelId}/reviews`, {
        method: 'POST',
        jsonBody: reviewForm,
      });

      if (response.ok) {
        setReviewForm({ rating: 5, title: "", comment: "" });
        setShowReviewForm(false);
        fetchReviews(); // Refresh reviews
      } else {
        const error = await response.json();
        alert(`Failed to submit review: ${error.error}`);
      }
    } catch (error) {
      console.error('Failed to submit review:', error);
      alert('Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (rating: number, interactive = false, onRatingChange?: (rating: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type={interactive ? "button" : undefined}
            onClick={interactive ? () => onRatingChange?.(star) : undefined}
            className={interactive ? "cursor-pointer" : "cursor-default"}
            disabled={!interactive}
          >
            <Star
              className={`h-4 w-4 ${
                star <= rating
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-gray-300"
              }`}
            />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Reviews</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading reviews...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Reviews ({reviews.length})</span>
          {!isOwner && (
            <Button
              variant={userHasReviewed ? "secondary" : "outline"}
              size="sm"
              onClick={() => setShowReviewForm(!showReviewForm)}
              disabled={userHasReviewed}
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              {userHasReviewed ? "Already Reviewed" : "Write Review"}
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Review Form */}
        {showReviewForm && !userHasReviewed && (
          <form onSubmit={handleSubmitReview} className="space-y-4 p-4 border rounded-lg bg-muted/50">
            <div className="space-y-2">
              <Label>Rating *</Label>
              {renderStars(reviewForm.rating, true, (rating) => 
                setReviewForm(prev => ({ ...prev, rating }))
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-title">Title</Label>
              <Input
                id="review-title"
                value={reviewForm.title}
                onChange={(e) => setReviewForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Brief title for your review"
                maxLength={200}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="review-comment">Comment</Label>
              <Textarea
                id="review-comment"
                value={reviewForm.comment}
                onChange={(e) => setReviewForm(prev => ({ ...prev, comment: e.target.value }))}
                placeholder="Share your experience with this model..."
                rows={3}
                maxLength={1000}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  "Submitting..."
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Submit Review
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowReviewForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* User's Existing Review Message */}
        {userHasReviewed && userReview && (
          <div className="p-4 border rounded-lg bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                You have already reviewed this model
              </span>
            </div>
            <div className="text-sm text-blue-700 dark:text-blue-300">
              Your review: {renderStars(userReview.rating)} - {userReview.title}
            </div>
          </div>
        )}

        {/* Reviews List */}
        {reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No reviews yet. Be the first to review this model!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="border rounded-lg p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={review.profiles?.avatar_signed_url || review.profiles?.avatar_url} />
                      <AvatarFallback>
                        {review.profiles?.display_name?.[0]?.toUpperCase() || 
                         review.profiles?.first_name?.[0]}{review.profiles?.last_name?.[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {review.profiles?.display_name || 
                         `${review.profiles?.first_name || ''} ${review.profiles?.last_name || ''}`.trim() || 
                         'Anonymous User'}
                      </p>
                      <div className="flex items-center gap-2">
                        {renderStars(review.rating)}
                        <span className="text-sm text-muted-foreground">
                          {new Date(review.created_at).toLocaleDateString()}
                        </span>
                        {review.is_verified_purchase && (
                          <Badge variant="secondary" className="text-xs">
                            Verified Purchase
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm">
                    <ThumbsUp className="h-4 w-4 mr-1" />
                    {review.helpful_votes}
                  </Button>
                </div>

                {review.title && (
                  <h4 className="font-semibold mb-2">{review.title}</h4>
                )}

                {review.content && (
                  <p className="text-muted-foreground">{review.content}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
