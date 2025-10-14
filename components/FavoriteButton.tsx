"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Heart } from "lucide-react";
import { fetchJSON, isSignedIn } from "@/lib/apiUtils";
import { ModelFavoriteResponse } from "@/lib/types";

interface FavoriteButtonProps {
  modelId: string;
  initialFavorited: boolean;
  initialCount: number;
  size?: "sm" | "default" | "lg";
  variant?: "default" | "outline" | "ghost" | "secondary";
  showCount?: boolean;
}

export function FavoriteButton({
  modelId,
  initialFavorited,
  initialCount,
  size = "default",
  variant = "ghost",
  showCount = true,
}: FavoriteButtonProps) {
  const [favorited, setFavorited] = useState(initialFavorited);
  const [count, setCount] = useState(initialCount);
  const [isLoading, setIsLoading] = useState(false);

  const handleToggle = async () => {
    if (!isSignedIn()) {
      // Could show a sign-in modal here
      return;
    }

    if (isLoading) return; // Prevent double-click

    setIsLoading(true);
    
    // Optimistic update
    const newFavorited = !favorited;
    const newCount = newFavorited ? count + 1 : Math.max(count - 1, 0);
    
    setFavorited(newFavorited);
    setCount(newCount);

    try {
      const response = await fetchJSON<ModelFavoriteResponse>(
        `/api/models/${modelId}/favorite`,
        {
          method: "POST",
        }
      );

      // Reconcile with server response
      setFavorited(response.favorited);
      setCount(response.count);
    } catch (error) {
      // Revert optimistic update on error
      setFavorited(favorited);
      setCount(count);
      
      console.error("Failed to toggle favorite:", error);
      // Could show a toast notification here
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleToggle}
      disabled={isLoading || !isSignedIn()}
      className={`transition-all duration-200 ${
        favorited 
          ? "text-red-500 hover:text-red-600" 
          : "text-muted-foreground hover:text-red-500"
      } ${isLoading ? "opacity-50" : ""} ${
        !isSignedIn() ? "opacity-50" : ""
      }`}
      title={!isSignedIn() ? "Sign in to add favorites" : favorited ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart 
        className={`h-4 w-4 transition-all duration-200 ${
          favorited ? "fill-current" : ""
        }`} 
      />
      {showCount && count > 0 && (
        <span className="ml-1 text-sm">{count}</span>
      )}
    </Button>
  );
}
