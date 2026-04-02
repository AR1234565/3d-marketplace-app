"use client"

import { useEffect, useState, useRef } from 'react';
import { supabaseClient } from '@/lib/supabaseClient';
import type {
  RealtimePostgresChangesFilter,
  RealtimePostgresChangesPayload,
  RealtimePostgresInsertPayload,
} from '@supabase/realtime-js';

interface RealtimeSubscription {
  channel: ReturnType<typeof supabaseClient.channel>;
  unsubscribe: () => void;
}

type PgEvent = 'INSERT' | 'UPDATE' | 'DELETE' | '*';

function pgInsertFilter(table: string, filter?: string): RealtimePostgresChangesFilter<'INSERT'> {
  return {
    event: 'INSERT',
    schema: 'public',
    table,
    ...(filter ? { filter } : {}),
  };
}

function pgWildcardFilter(table: string, filter?: string): RealtimePostgresChangesFilter<'*'> {
  return {
    event: '*',
    schema: 'public',
    table,
    ...(filter ? { filter } : {}),
  };
}

/** Variable-event subscriptions: runtime matches PostgREST; assert to `*` filter for overload resolution. */
function pgEventFilter(
  event: PgEvent,
  table: string,
  filter?: string
): RealtimePostgresChangesFilter<'*'> {
  return {
    event,
    schema: 'public',
    table,
    ...(filter ? { filter } : {}),
  } as RealtimePostgresChangesFilter<'*'>;
}

/**
 * Hook for Supabase realtime subscriptions (generic row watch).
 */
export function useRealtime<T extends Record<string, unknown>>(
  channelName: string,
  tableName: string,
  event: PgEvent,
  filter: string | undefined,
  callback?: (payload: RealtimePostgresChangesPayload<T>) => void
) {
  const [data, setData] = useState<T | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    const channel = supabaseClient
      .channel(channelName)
      .on(
        'postgres_changes',
        pgEventFilter(event, tableName, filter),
        (payload: RealtimePostgresChangesPayload<T>) => {
          if (callback) {
            callback(payload);
          } else if (payload.new && typeof payload.new === 'object') {
            setData(payload.new as T);
          }
        }
      )
      .subscribe();

    subscriptionRef.current = {
      channel,
      unsubscribe: () => {
        supabaseClient.removeChannel(channel);
      },
    };

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, [channelName, tableName, event, filter, callback]);

  return { data, subscription: subscriptionRef.current };
}

/**
 * Hook for realtime thread comments
 * Subscribes to new comments on a thread
 */
export function useRealtimeComments(threadId: string, onNewComment?: (comment: unknown) => void) {
  const [newComments, setNewComments] = useState<unknown[]>([]);

  useEffect(() => {
    if (!threadId) return;

    const channel = supabaseClient
      .channel(`thread-comments-${threadId}`)
      .on(
        'postgres_changes',
        pgInsertFilter('thread_comments', `thread_id=eq.${threadId}`),
        (payload: RealtimePostgresInsertPayload<Record<string, unknown>>) => {
          const newComment = payload.new;
          if (onNewComment) {
            onNewComment(newComment);
          } else {
            setNewComments((prev) => [...prev, newComment]);
          }
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [threadId, onNewComment]);

  return { newComments };
}

/**
 * Hook for realtime like updates
 * Subscribes to like count changes
 */
export function useRealtimeLikes(
  contentType: 'thread' | 'comment' | 'blog' | 'tutorial',
  contentId: string,
  onLikeUpdate?: (count: number) => void
) {
  const [likeCount, setLikeCount] = useState<number | null>(null);

  useEffect(() => {
    if (!contentId) return;

    let filter = '';
    if (contentType === 'thread') {
      filter = `thread_id=eq.${contentId}`;
    } else if (contentType === 'comment') {
      filter = `thread_comment_id=eq.${contentId}`;
    } else if (contentType === 'blog') {
      filter = `blog_id=eq.${contentId}`;
    } else if (contentType === 'tutorial') {
      filter = `tutorial_id=eq.${contentId}`;
    }

    const channel = supabaseClient
      .channel(`likes-${contentType}-${contentId}`)
      .on(
        'postgres_changes',
        pgWildcardFilter('comment_likes', filter),
        async () => {
          if (onLikeUpdate) {
            onLikeUpdate(0); // Placeholder; caller may refetch counts
          }
        }
      )
      .subscribe();

    return () => {
      supabaseClient.removeChannel(channel);
    };
  }, [contentType, contentId, onLikeUpdate]);

  return { likeCount };
}
