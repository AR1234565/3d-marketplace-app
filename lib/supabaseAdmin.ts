// lib/supabaseAdmin.ts
import { createClient } from "@supabase/supabase-js";

// IMPORTANT: Do not import this in any client component.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE!
);
