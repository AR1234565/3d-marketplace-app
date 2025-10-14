"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ThumbsUp, Heart } from "lucide-react";
import { fetchJSON, isSignedIn } from "@/lib/apiUtils";
import { CommentReactionResponse, ReactionType } from "@/lib/types";

interface LikeButtonProps {
  commentId: string;
  initialLiked: boolean;
  initialCount: number;
  reactionType?: ReactionType;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "ghost";
  showCount?: boolean;
}

export function LikeButton({
  commentId,
  initialLiked,
  initialCount,
  reactionType = "like",
  size = "sm",
  variant = "ghost",
  showCount = true,
}: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async () => {
    if (!isSignedIn()) {
      return;
    }

    if (isLoading) return; // Prevent double-click

    setIsLoading(true);
    
    // Optimistic update
    const newLiked = !liked;
    const newCount = newLiked ? count + 1 : Math.max(count - 1, 0);
    
    setLiked(newLiked);
    setCount(newCount);

    try {
      const response = await fetchJSON<CommentReactionResponse>(
        `/api/comments/${commentId}/like`,
        {
          method: "POST",
          jsonBody: { reaction_type: reactionType },
        }
      );

      // Reconcile with server response
      setLiked(response.liked);
      setCount(response.count);
    } catch (error) {
      // Revert optimistic update on error
      setLiked(liked);
      setCount(count);
      
      console.error("Failed to toggle reaction:", error);
      // Could show a toast notification here
    } finally {
      setIsLoading(false);
    }
  };

  const getIcon = () => {
    switch (reactionType) {
      case "helpful":
        return <ThumbsUp className="h-3 w-3" />;
      case "like":
      default:
        return <Heart className="h-3 w-3" />;
    }
  };

  const getTooltipText = () => {
    switch (reactionType) {
      case "helpful":
        return liked ? "Mark as not helpful" : "Mark as helpful";
      case "like":
      default:
        return liked ? "Unlike" : "Like";
    }
  };

  const getLabel = () => {
    switch (reactionType) {
      case "helpful":
        return "Helpful";
      case "like":
      default:
        return "Like";
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleToggle}
      disabled={isLoading || !isSignedIn()}
      className={`transition-all duration-200 ${
        liked 
          ? "text-blue-500 hover:text-blue-600" 
          : "text-muted-foreground hover:text-blue-500"
      } ${isLoading ? "opacity-50" : ""} ${
        !isSignedIn() ? "opacity-50" : ""
      }`}
      title={!isSignedIn() ? `Sign in to ${getLabel().toLowerCase()}` : getTooltipText()}
    >
      {getIcon()}
      {showCount && count > 0 && (
        <span className="ml-1 text-xs">{count}</span>
      )}
    </Button>
  );
}
