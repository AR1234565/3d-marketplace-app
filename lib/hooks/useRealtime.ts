"use client"

import { useEffect, useState, useRef } from 'react';
import { supabaseClient } from '@/lib/supabaseClient';

interface RealtimeSubscription {
  channel: any;
  unsubscribe: () => void;
}

/**
 * Hook for Supabase realtime subscriptions
 * Manages channel subscriptions and cleanup
 */
export function useRealtime<T>(
  channelName: string,
  event: 'INSERT' | 'UPDATE' | 'DELETE' | '*',
  filter?: string,
  callback?: (payload: any) => void
) {
  const [data, setData] = useState<T | null>(null);
  const subscriptionRef = useRef<RealtimeSubscription | null>(null);

  useEffect(() => {
    const channel = supabaseClient
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event,
          schema: 'public',
          filter: filter,
        },
        (payload) => {
          if (callback) {
            callback(payload);
          } else {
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
  }, [channelName, event, filter, callback]);

  return { data, subscription: subscriptionRef.current };
}

/**
 * Hook for realtime thread comments
 * Subscribes to new comments on a thread
 */
export function useRealtimeComments(threadId: string, onNewComment?: (comment: any) => void) {
  const [newComments, setNewComments] = useState<any[]>([]);

  useEffect(() => {
    if (!threadId) return;

    const channel = supabaseClient
      .channel(`thread-comments-${threadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'thread_comments',
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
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
        {
          event: '*',
          schema: 'public',
          table: 'comment_likes',
          filter: filter,
        },
        async () => {
          // Fetch updated count
          // Note: This is a simplified version - you might want to count in real-time
          if (onLikeUpdate) {
            // Callback will handle fetching the count
            onLikeUpdate(0); // Placeholder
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

