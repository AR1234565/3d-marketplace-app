// lib/avatarSignedUrl.ts
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function signAvatarPath(avatarPath?: string | null, ttlSeconds = 3600): Promise<string | null> {
  if (!avatarPath) return null;
  
  try {
    const { data, error } = await supabaseAdmin.storage
      .from('avatars')
      .createSignedUrl(avatarPath, ttlSeconds);
    
    if (error || !data?.signedUrl) {
      console.warn('[signAvatarPath] failed', avatarPath, error?.message);
      return null;
    }
    
    return data.signedUrl;
  } catch (e: any) {
    console.warn('[signAvatarPath] exception', avatarPath, e?.message || e);
    return null;
  }
}

// Batch sign multiple avatar paths
export async function signAvatarPaths(avatarPaths: (string | null)[]): Promise<(string | null)[]> {
  const promises = avatarPaths.map(path => signAvatarPath(path));
  return Promise.all(promises);
}
