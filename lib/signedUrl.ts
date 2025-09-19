// lib/signedUrl.ts
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function signPath(storagePath?: string|null, ttlSeconds = 600): Promise<string|null> {
  if (!storagePath) return null;
  try {
    const { data, error } = await supabaseAdmin.storage.from('models').createSignedUrl(storagePath, ttlSeconds);
    if (error || !data?.signedUrl) {
      console.warn('[signPath] failed', storagePath, error?.message);
      return null;
    }
    return data.signedUrl;
  } catch (e: any) {
    console.warn('[signPath] exception', storagePath, e?.message || e);
    return null;
  }
}
