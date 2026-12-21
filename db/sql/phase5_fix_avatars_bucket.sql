-- Harden the `avatars` storage bucket.
--
-- `avatars` is a Storage bucket, not a database table (an earlier audit
-- mistakenly counted it as a missing table — see docs/INCIDENTS.md). It already
-- exists, is private, and stores objects at:
--
--     avatars/<user-id>/avatar.<ext>
--
-- with the exact same string mirrored in `profiles.avatar_url`. Reads go
-- through short-lived signed URLs created server-side.
--
-- What was missing: no size or MIME restriction at the storage layer. Only
-- app/api/profile/avatar/route.ts validated the upload, so the bucket itself
-- would happily accept anything up to the global limit.
--
-- Deliberately NOT adding row-level policies here: `storage.objects` has RLS
-- enabled and this bucket has none, which means anon/authenticated have no
-- access at all. The app uses the service role, which bypasses RLS. Adding
-- permissive owner policies would widen access without any caller needing it.
--
-- Idempotent.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  5242880, -- 5 MB, matching FILE_SIZE_LIMITS.THUMBNAIL_MAX_SIZE in lib/file-types.ts
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];
