/**
 * Cache utilities for API responses
 * Provides caching layer for community content
 */

export interface CacheOptions {
  revalidate?: number; // Time in seconds to revalidate
  tags?: string[]; // Cache tags for invalidation
}

/**
 * Generate cache key from path and params
 */
export function generateCacheKey(path: string, params?: Record<string, any>): string {
  const paramString = params
    ? Object.entries(params)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join('&')
    : '';
  
  return paramString ? `${path}?${paramString}` : path;
}

/**
 * Cache tags for community content
 */
export const CACHE_TAGS = {
  THREADS: 'community-threads',
  THREAD: (id: string) => `thread-${id}`,
  BLOGS: 'community-blogs',
  BLOG: (id: string) => `blog-${id}`,
  TUTORIALS: 'community-tutorials',
  TUTORIAL: (id: string) => `tutorial-${id}`,
  COMMENTS: (threadId: string) => `thread-comments-${threadId}`,
  USER_PROFILE: (userId: string) => `user-profile-${userId}`,
  LEADERBOARD: 'leaderboard',
} as const;

/**
 * Default cache options for different content types
 */
export const CACHE_OPTIONS: Record<string, CacheOptions> = {
  // Listings - cache for 60 seconds
  threads: { revalidate: 60, tags: [CACHE_TAGS.THREADS] },
  blogs: { revalidate: 60, tags: [CACHE_TAGS.BLOGS] },
  tutorials: { revalidate: 60, tags: [CACHE_TAGS.TUTORIALS] },
  
  // Detail pages - cache for 30 seconds
  thread: { revalidate: 30, tags: [CACHE_TAGS.THREADS] },
  blog: { revalidate: 30, tags: [CACHE_TAGS.BLOGS] },
  tutorial: { revalidate: 30, tags: [CACHE_TAGS.TUTORIALS] },
  
  // Comments - cache for 10 seconds (more dynamic)
  comments: { revalidate: 10, tags: [CACHE_TAGS.THREADS] },
  
  // User profiles - cache for 5 minutes
  userProfile: { revalidate: 300, tags: [CACHE_TAGS.USER_PROFILE('*')] },
  
  // Leaderboard - cache for 5 minutes
  leaderboard: { revalidate: 300, tags: [CACHE_TAGS.LEADERBOARD] },
};

/**
 * Get cache options for a content type
 */
export function getCacheOptions(contentType: string, id?: string): CacheOptions {
  const baseOptions = CACHE_OPTIONS[contentType] || { revalidate: 60 };
  
  if (id) {
    // Add specific cache tag for this content
    const tagMap: Record<string, (id: string) => string> = {
      thread: CACHE_TAGS.THREAD,
      blog: CACHE_TAGS.BLOG,
      tutorial: CACHE_TAGS.TUTORIAL,
      comments: CACHE_TAGS.COMMENTS,
      userProfile: CACHE_TAGS.USER_PROFILE,
    };
    
    const tagFn = tagMap[contentType];
    if (tagFn) {
      return {
        ...baseOptions,
        tags: [...(baseOptions.tags || []), tagFn(id)],
      };
    }
  }
  
  return baseOptions;
}

/**
 * Next.js revalidatePath helper
 * Use this to invalidate cache when content is updated
 */
export function getRevalidatePaths(contentType: string, id?: string): string[] {
  const paths: string[] = [];
  
  switch (contentType) {
    case 'thread':
      paths.push('/api/community/threads');
      paths.push('/community');
      if (id) {
        paths.push(`/api/community/threads/${id}`);
        paths.push(`/community/thread/${id}`);
      }
      break;
    case 'blog':
      paths.push('/api/community/blogs');
      paths.push('/community');
      if (id) {
        paths.push(`/api/community/blogs/${id}`);
        paths.push(`/community/blogs/${id}`);
      }
      break;
    case 'tutorial':
      paths.push('/api/community/tutorials');
      paths.push('/community');
      if (id) {
        paths.push(`/api/community/tutorials/${id}`);
        paths.push(`/community/tutorials/${id}`);
      }
      break;
    case 'comment':
      if (id) {
        // Invalidate thread comments
        paths.push(`/api/community/threads/${id}/comments`);
      }
      break;
  }
  
  return paths;
}

