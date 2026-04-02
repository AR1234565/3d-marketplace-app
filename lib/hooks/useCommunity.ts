import { useState, useEffect } from 'react';
import { authedFetch } from '@/lib/authedFetch';

// Types
export interface Thread {
  id: string;
  title: string;
  content: string;
  category: string;
  status: string;
  is_pinned: boolean;
  is_locked: boolean;
  is_answered: boolean;
  moderation_status?: string;
  view_count: number;
  reply_count: number;
  like_count: number;
  created_at: string;
  updated_at: string;
  last_activity_at: string;
  author: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  tags: string[];
  user_liked?: boolean;
  user_bookmarked?: boolean;
  is_author?: boolean;
}

export interface Blog {
  id: string;
  title: string;
  content: string;
  excerpt: string | null;
  category: string | null;
  status: string;
  video_url: string | null;
  video_duration: number | null;
  has_video: boolean;
  thumbnail_url: string | null;
  read_time_minutes: number | null;
  view_count: number;
  like_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  author: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  tags: string[];
  user_liked?: boolean;
  user_bookmarked?: boolean;
  is_author?: boolean;
}

export interface Tutorial {
  id: string;
  title: string;
  description: string | null;
  tutorial_type: string;
  difficulty: string | null;
  /** Present when tutorial includes video content (e.g. header embed). */
  video_url?: string | null;
  thumbnail_url: string | null;
  estimated_duration_minutes: number | null;
  view_count: number;
  completion_count: number;
  like_count: number;
  status: string;
  created_at: string;
  updated_at: string;
  author: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  tags: string[];
  user_liked?: boolean;
  is_author?: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  user: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  score: number;
  leaderboard_type: string;
  period: string;
  calculated_at: string;
}

// Hook for fetching threads
export function useThreads(filters?: {
  category?: string;
  status?: string;
  search?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<any>(null);

  useEffect(() => {
    async function fetchThreads() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filters?.category) params.append('category', filters.category);
        if (filters?.status) params.append('status', filters.status);
        if (filters?.search) params.append('search', filters.search);
        if (filters?.sort) params.append('sort', filters.sort);
        if (filters?.order) params.append('order', filters.order);
        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());

        const response = await authedFetch(`/api/community/threads?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch threads');
        }
        const data = await response.json();
        setThreads(data.threads || []);
        setPagination(data.pagination);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setThreads([]);
      } finally {
        setLoading(false);
      }
    }

    fetchThreads();
  }, [filters?.category, filters?.status, filters?.search, filters?.sort, filters?.order, filters?.page, filters?.limit]);

  return { threads, loading, error, pagination };
}

// Hook for fetching blogs
export function useBlogs(filters?: {
  category?: string;
  status?: string;
  search?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}) {
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<any>(null);

  useEffect(() => {
    async function fetchBlogs() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filters?.category) params.append('category', filters.category);
        if (filters?.status) params.append('status', filters.status || 'published');
        if (filters?.search) params.append('search', filters.search);
        if (filters?.sort) params.append('sort', filters.sort);
        if (filters?.order) params.append('order', filters.order);
        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());

        const response = await authedFetch(`/api/community/blogs?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch blogs');
        }
        const data = await response.json();
        setBlogs(data.blogs || []);
        setPagination(data.pagination);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setBlogs([]);
      } finally {
        setLoading(false);
      }
    }

    fetchBlogs();
  }, [filters?.category, filters?.status, filters?.search, filters?.sort, filters?.order, filters?.page, filters?.limit]);

  return { blogs, loading, error, pagination };
}

// Hook for fetching tutorials
export function useTutorials(filters?: {
  tutorial_type?: string;
  difficulty?: string;
  status?: string;
  search?: string;
  sort?: string;
  order?: string;
  page?: number;
  limit?: number;
}) {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<any>(null);

  useEffect(() => {
    async function fetchTutorials() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (filters?.tutorial_type) params.append('tutorial_type', filters.tutorial_type);
        if (filters?.difficulty) params.append('difficulty', filters.difficulty);
        if (filters?.status) params.append('status', filters.status || 'published');
        if (filters?.search) params.append('search', filters.search);
        if (filters?.sort) params.append('sort', filters.sort);
        if (filters?.order) params.append('order', filters.order);
        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());

        const response = await authedFetch(`/api/community/tutorials?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch tutorials');
        }
        const data = await response.json();
        setTutorials(data.tutorials || []);
        setPagination(data.pagination);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setTutorials([]);
      } finally {
        setLoading(false);
      }
    }

    fetchTutorials();
  }, [filters?.tutorial_type, filters?.difficulty, filters?.status, filters?.search, filters?.sort, filters?.order, filters?.page, filters?.limit]);

  return { tutorials, loading, error, pagination };
}

// Hook for fetching leaderboard
export function useLeaderboard(type?: string, period: string = 'all-time', limit: number = 100) {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchLeaderboard() {
      try {
        setLoading(true);
        const params = new URLSearchParams();
        if (type) params.append('type', type);
        params.append('period', period);
        params.append('limit', limit.toString());

        const response = await authedFetch(`/api/community/leaderboards?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch leaderboard');
        }
        const data = await response.json();
        setLeaderboard(data.leaderboard || []);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setLeaderboard([]);
      } finally {
        setLoading(false);
      }
    }

    fetchLeaderboard();
  }, [type, period, limit]);

  return { leaderboard, loading, error };
}

// Hook for fetching single thread
export function useThread(id: string) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function fetchThread() {
      try {
        setLoading(true);
        const response = await authedFetch(`/api/community/threads/${id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch thread');
        }
        const data = await response.json();
        setThread(data);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setThread(null);
      } finally {
        setLoading(false);
      }
    }

    fetchThread();
  }, [id]);

  return { thread, loading, error };
}

// Hook for fetching single blog
export function useBlog(id: string) {
  const [blog, setBlog] = useState<Blog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function fetchBlog() {
      try {
        setLoading(true);
        const response = await authedFetch(`/api/community/blogs/${id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch blog');
        }
        const data = await response.json();
        setBlog(data);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setBlog(null);
      } finally {
        setLoading(false);
      }
    }

    fetchBlog();
  }, [id]);

  return { blog, loading, error };
}

// Hook for fetching single tutorial
export function useTutorial(id: string) {
  const [tutorial, setTutorial] = useState<Tutorial | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function fetchTutorial() {
      try {
        setLoading(true);
        const response = await authedFetch(`/api/community/tutorials/${id}`);
        if (!response.ok) {
          throw new Error('Failed to fetch tutorial');
        }
        const data = await response.json();
        setTutorial(data);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setTutorial(null);
      } finally {
        setLoading(false);
      }
    }

    fetchTutorial();
  }, [id]);

  return { tutorial, loading, error };
}

// Hook for fetching thread comments
export interface ThreadComment {
  id: string;
  content: string;
  is_pinned: boolean;
  is_answer: boolean;
  is_hidden?: boolean;
  moderation_status?: string;
  like_count: number;
  helpful_count: number;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
  parent_comment_id: string | null;
  author_id: string;
  author: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
  replies?: ThreadComment[];
  user_liked?: boolean;
  is_author?: boolean;
}

export function useThreadComments(threadId: string) {
  const [comments, setComments] = useState<ThreadComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<any>(null);

  useEffect(() => {
    if (!threadId) return;

    async function fetchComments() {
      try {
        setLoading(true);
        const response = await authedFetch(`/api/community/threads/${threadId}/comments`);
        if (!response.ok) {
          throw new Error('Failed to fetch comments');
        }
        const data = await response.json();
        setComments(data.comments || []);
        setPagination(data.pagination);
        setError(null);
      } catch (err: any) {
        setError(err.message);
        setComments([]);
      } finally {
        setLoading(false);
      }
    }

    fetchComments();
  }, [threadId]);

  return { comments, loading, error, pagination };
}

