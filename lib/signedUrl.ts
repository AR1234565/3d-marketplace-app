// lib/signedUrl.ts
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export async function signPath(storagePath?: string|null, ttlSeconds = 600): Promise<string|null> {
  if (!storagePath) return null;
  try {
    const { data, error } = await supabaseAdmin.storage.from('models').createSignedUrl(storagePath, ttlSeconds);
    if (error || !data?.signedUrl) {
      // Don't log warnings for missing files - this is expected for thumbnails that haven't been generated yet
      if (error?.message && !error.message.includes('Object not found')) {
        console.warn('[signPath] failed', storagePath, error?.message);
      }
      return null;
    }
    return data.signedUrl;
  } catch (e: any) {
    console.warn('[signPath] exception', storagePath, e?.message || e);
    return null;
  }
}
