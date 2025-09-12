// Shared types for the 3D marketplace application

// Model file row type
export type ModelFileRow = {
  id: string;
  file_url: string;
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
  downloads?: number;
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
};
