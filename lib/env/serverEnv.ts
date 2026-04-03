import { z } from "zod";
import { getPublicEnv, type PublicEnv } from "./publicEnv";

/**
 * Server-only secrets (never import this module from client components).
 */
const serverSecretsSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY is required for server-side Supabase admin"),
});

export type ServerEnv = PublicEnv & z.infer<typeof serverSecretsSchema>;

let serverCached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (serverCached) return serverCached;
  const pub = getPublicEnv();
  const parsed = serverSecretsSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    throw new Error(
      `[env] Missing or invalid server secrets: ${JSON.stringify(flat)}`
    );
  }
  serverCached = { ...pub, ...parsed.data };
  return serverCached;
}

/** Call from instrumentation to fail fast on server boot when misconfigured. */
export function ensureServerEnvLoaded(): void {
  getServerEnv();
}
