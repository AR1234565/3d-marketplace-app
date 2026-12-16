import { z } from "zod";

/**
 * Variables available to the browser (NEXT_PUBLIC_*).
 * Validated on first access — fail fast if missing or empty.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_URL is required"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let cached: PublicEnv | null = null;

export function getPublicEnv(): PublicEnv {
  if (cached) return cached;
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  });
  if (!parsed.success) {
    const flat = parsed.error.flatten().fieldErrors;
    throw new Error(
      `[env] Missing or invalid public configuration: ${JSON.stringify(flat)}\n` +
        `[env] Fix: copy .env.example to .env.local and set the two NEXT_PUBLIC_ values.\n` +
        `[env] For a local build check, placeholder values are enough; a real Supabase\n` +
        `[env] project URL and anon key are required to run the app.`
    );
  }
  cached = parsed.data;
  return cached;
}
