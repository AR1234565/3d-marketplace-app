/**
 * PostgREST/Supabase client typings often infer embedded FK rows as T | T[].
 * For a many-to-one FK, the runtime value is a single object; normalize before reading fields.
 */
export type EmbeddedProfileRow = {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
};

export function normalizeEmbeddedProfile(
  p: EmbeddedProfileRow | EmbeddedProfileRow[] | null | undefined
): EmbeddedProfileRow | null {
  if (p == null) return null;
  if (Array.isArray(p)) return p[0] ?? null;
  return p;
}
