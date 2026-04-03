/**
 * Open-redirect guard: signed storage URLs must target the same host as the Supabase project URL.
 */
export function signedStorageUrlMatchesProject(
  signedUrl: string,
  supabaseProjectUrl: string
): boolean {
  try {
    return (
      new URL(signedUrl).hostname === new URL(supabaseProjectUrl).hostname
    );
  } catch {
    return false;
  }
}
