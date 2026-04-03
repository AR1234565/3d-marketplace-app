// lib/supabaseAdmin.ts
import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env/serverEnv";

// Prevent client-side usage
if (typeof window !== 'undefined') {
  throw new Error('supabaseAdmin should only be used on the server side');
}

// IMPORTANT: Do not import this in any client component.
const serverEnv = getServerEnv();
export const supabaseAdmin = createClient(
  serverEnv.NEXT_PUBLIC_SUPABASE_URL,
  serverEnv.SUPABASE_SERVICE_ROLE_KEY
);
