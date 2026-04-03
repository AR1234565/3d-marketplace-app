// lib/supabaseClient.ts
import { createClient } from "@supabase/supabase-js";
import { getPublicEnv } from "@/lib/env/publicEnv";

// Custom storage that uses cookies instead of localStorage
const cookieStorage = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') return null;
    const cookies = document.cookie.split(';').reduce((acc, cookie) => {
      const [k, v] = cookie.trim().split('=');
      if (k && v) acc[k] = v;
      return acc;
    }, {} as Record<string, string>);
    return cookies[key] || null;
  },
  setItem: (key: string, value: string) => {
    if (typeof window === 'undefined') return;
    // Set cookie with proper attributes
    document.cookie = `${key}=${value}; Path=/; SameSite=Lax; Secure=${window.location.protocol === 'https:'}`;
  },
  removeItem: (key: string) => {
    if (typeof window === 'undefined') return;
    document.cookie = `${key}=; Path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  }
};

const publicEnv = getPublicEnv();
export const supabaseClient = createClient(
  publicEnv.NEXT_PUBLIC_SUPABASE_URL,
  publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: typeof window !== 'undefined' ? cookieStorage : undefined,
    },
  }
);
