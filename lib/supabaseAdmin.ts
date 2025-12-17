// lib/supabaseAdmin.ts
import { createClient } from "@supabase/supabase-js";

// Prevent client-side usage
if (typeof window !== 'undefined') {
  throw new Error('supabaseAdmin should only be used on the server side');
}

// IMPORTANT: Do not import this in any client component.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
