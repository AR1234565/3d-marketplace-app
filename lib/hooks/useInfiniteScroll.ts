"use client"

import { useState, useEffect, useCallback, useRef } from 'react';

interface UseInfiniteScrollOptions {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void | Promise<void>;
  threshold?: number; // Distance from bottom to trigger load (in pixels)
  rootMargin?: string; // IntersectionObserver rootMargin
}

/**
 * Hook for infinite scroll functionality
 * Triggers onLoadMore when user scrolls near the bottom
 */
export function useInfiniteScroll({
  hasMore,
  loading,
  onLoadMore,
  threshold = 200,
  rootMargin = '0px',
}: UseInfiniteScrollOptions) {
  const [isFetching, setIsFetching] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMore && !loading && !isFetching) {
          setIsFetching(true);
          Promise.resolve(onLoadMore()).finally(() => {
            setIsFetching(false);
          });
        }
      },
      {
        rootMargin: rootMargin,
        threshold: 0.1,
      }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, isFetching, onLoadMore, rootMargin]);

  return {
    observerTarget,
    isFetching,
  };
}

/**
 * Hook for paginated infinite scroll
 * Manages page state and loading
 */
export function usePaginatedInfiniteScroll<T>(
  fetchFn: (page: number) => Promise<{ data: T[]; hasMore: boolean }>,
  initialPage = 1
) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(initialPage);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;

    try {
      setLoading(true);
      setError(null);
      const result = await fetchFn(page);
      
      setItems((prev) => [...prev, ...result.data]);
      setHasMore(result.hasMore);
      setPage((prev) => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load more');
    } finally {
      setLoading(false);
    }
  }, [page, hasMore, loading, fetchFn]);

  const reset = useCallback(() => {
    setItems([]);
    setPage(initialPage);
    setHasMore(true);
    setError(null);
  }, [initialPage]);

  const { observerTarget, isFetching } = useInfiniteScroll({
    hasMore,
    loading,
    onLoadMore: loadMore,
  });

  return {
    items,
    hasMore,
    loading: loading || isFetching,
    error,
    loadMore,
    reset,
    observerTarget,
  };
}

