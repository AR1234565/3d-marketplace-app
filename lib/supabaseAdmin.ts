// lib/supabaseAdmin.ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/env/serverEnv";

// Prevent client-side usage
if (typeof window !== 'undefined') {
  throw new Error('supabaseAdmin should only be used on the server side');
}

/**
 * IMPORTANT: Do not import this in any client component.
 *
 * The client is created lazily on first property access rather than at module
 * load. Next.js evaluates every route module during `next build` (the "collect
 * page data" step), so creating the client at import time made a fresh clone
 * fail to build unless real (or placeholder) Supabase env vars were present —
 * a confusing first-run experience for anyone cloning this repo.
 *
 * Fail-fast behaviour is unchanged at runtime: `instrumentation.ts` calls
 * `ensureServerEnvLoaded()`, which validates the full server env before the
 * server starts serving requests.
 */
let client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (!client) {
    const serverEnv = getServerEnv();
    client = createClient(
      serverEnv.NEXT_PUBLIC_SUPABASE_URL,
      serverEnv.SUPABASE_SERVICE_ROLE_KEY
    );
  }
  return client;
}

/**
 * Proxy keeps every existing call site working unchanged
 * (`supabaseAdmin.from(...)`, `.rpc(...)`, `.auth.admin...`) while deferring
 * env validation and client construction to first use.
 */
export const supabaseAdmin: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop) {
    const real = getClient() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    return typeof value === "function" ? value.bind(real) : value;
  },
});
