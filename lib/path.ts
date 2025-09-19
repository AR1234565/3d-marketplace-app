// lib/path.ts
// Prefer explicit storage_path; otherwise derive a bucket-relative path from legacy file_url.
export function toStoragePathFromRow(row?: { storage_path?: string|null; file_url?: string|null } | null): string | null {
  if (!row) return null;
  if (row.storage_path) return row.storage_path;
  const v = row.file_url ?? '';
  if (!v) return null;
  // full supabase URL?
  try {
    const u = new URL(v);
    const m = u.pathname.match(/\/storage\/v1\/object\/(?:public|sign)\/models\/(.+)$/);
    if (m) return m[1];
  } catch { /* not a URL */ }
  // bare path: strip accidental leading "models/"
  return v.replace(/^models\//, '');
}
