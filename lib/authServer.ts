import { createClient } from "@supabase/supabase-js";
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * NEW: Cookie-based authentication (preferred method)
 */
export async function getUserFromCookies() {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch (error) {
    console.error('Cookie auth error:', error);
    return null;
  }
}

/**
 * LEGACY: Token-based authentication (fallback method)
 */
export async function getUserFromToken(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;

  const supabase = createClient(URL, ANON, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return data.user;
}

/**
 * UPDATED: Try cookie auth first, fallback to token auth
 */
export async function getUserFromRequest(req: Request) {
  // Try cookie-based authentication first
  const cookieUser = await getUserFromCookies();
  if (cookieUser) {
    console.log('✅ Authentication via cookies successful');
    return cookieUser;
  }

  // Fallback to token-based authentication
  const tokenUser = await getUserFromToken(req);
  if (tokenUser) {
    console.log('✅ Authentication via Bearer token successful');
    return tokenUser;
  }

  console.log('❌ No valid authentication found');
  return null;
}
