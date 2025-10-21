// Shared types for the 3D marketplace application

// Model file row type
export type ModelFileRow = {
  id: string;
  storage_path: string;
  file_type: 'original' | 'optimized' | 'thumbnail' | 'texture';
  format?: string | null;
  size_mb?: number | null;
};

// Main Model type used across the application
export type Model = {
  // Parent fields
  id: string;
  title: string;
  description?: string;
  price?: number;
  currency?: string;
  polygon_count?: number;
  creator_id: string;
  
  // Derived signed URL fields
  thumbnail_signed_url?: string | null;
  viewer_signed_url?: string | null;
  
  // Children
  files: ModelFileRow[];
  
  // Tags
  tags: string[];
  
  // Additional fields that may be present
  created_at?: string;
  average_rating?: number | null;
  review_count?: number;
  price_cents?: number; // Computed field for UI compatibility
  status?: string; // Model status: 'DRAFT' or 'LIVE'
  owner_id?: string; // Owner of the model
  
  // Enterprise features
  total_ratings?: number;
  total_comments?: number;
  view_count?: number;
  last_updated?: string;
  favorite_count?: number;
  
  // Download tracking
  downloads?: number;
  full_downloads?: number;
  
  // Creator information
  creator?: {
    id: string;
    full_name?: string;
    avatar_url?: string;
  } | null;
  preview_downloads?: number;
  thumbnail_downloads?: number;
  authenticated_downloads?: number;
  anonymous_downloads?: number;
  unique_downloaders?: number;
  last_download_at?: string;
};

// Review type for model reviews (now stored in model_comments table)
export type ModelReview = {
  id: string;
  model_id: string;
  user_id: string;
  rating: number;
  title?: string;
  content?: string; // Changed from 'comment' to 'content' to match database
  is_verified_purchase: boolean;
  helpful_votes: number;
  created_at: string;
  updated_at: string;
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    display_name?: string;
    avatar_url?: string;
    avatar_signed_url?: string;
  };
};

// Comment type for model comments
export type ModelComment = {
  id: string;
  model_id: string;
  user_id: string;
  parent_comment_id?: string;
  content: string;
  is_pinned: boolean;
  is_deleted: boolean;
  likes_count: number;
  created_at: string;
  updated_at: string;
  replies?: ModelComment[];
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    display_name?: string;
    avatar_url?: string;
    avatar_signed_url?: string;
  };
};

// Enhanced Profile type
export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  user_type: string;
  role: string;
  avatar_url?: string;
  bio?: string;
  website?: string;
  location?: string;
  display_name?: string;
  company?: string;
  social_links?: Record<string, string>;
  verification_status: string;
  total_models: number;
  total_sales: number;
  total_earnings: number;
  last_active: string;
  created_at: string;
  updated_at: string;
};

// Phase 1: Favorites and Reactions Types

// ModelCard type for dashboard favorites
export type ModelCard = {
  id: string;
  title: string;
  description?: string;
  price_cents?: number;
  currency?: string;
  price?: number;
  thumbnail_url?: string | null;
  last_updated?: string;
  favorite_count?: number;
  favorited_at?: string;
};

// Reaction types for polymorphic comment_likes table
export type ReactionType = 'like' | 'helpful' | 'favorite';

// Comment reaction response
export type CommentReactionResponse = {
  liked: boolean;
  count: number;
  reaction_type: ReactionType;
};

// Model favorite response
export type ModelFavoriteResponse = {
  favorited: boolean;
  count: number;
};

// Favorites list response
export type FavoritesResponse = {
  data: ModelCard[];
};