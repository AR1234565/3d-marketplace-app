# Migrations

`000_base_schema.sql` is the **complete current schema** of the `public` schema,
generated from the live Supabase project by `scripts/dump-schema.py`.

## Applying to a fresh project

1. Create a Supabase project.
2. Run `000_base_schema.sql` in the SQL editor (or with `psql`). Apply it once,
   before anything else.
3. Recreate storage buckets manually — bucket config is not SQL.
4. Copy `.env.example` to `.env.local` and fill in your project's URL and keys.

## Regenerating

```bash
SUPABASE_ACCESS_TOKEN=... python3 scripts/dump-schema.py > db/migrations/000_base_schema.sql
```

The generator is **read-only** and uses the Supabase Management API, so it needs
no direct Postgres connection or database password.

## What's in it

53 tables · 169 RLS policies · 35 functions · 29 triggers · 263 indexes ·
244 constraints · 2 views

## Verified

Applied end-to-end inside a transaction against a scratch schema and rolled back
(2026-12-20). The file executes cleanly against a live Postgres; object counts
match the source database exactly.

## Correction (2026-12-20): two of the "missing tables" were never tables

An earlier audit reported `avatars`, `model_favorites` and `previews` as missing
tables. That was wrong — the regex matched `supabaseAdmin.storage.from(...)` as
if it were a database table:

| Name | What it actually is | Status |
|---|---|---|
| `avatars` | **Storage bucket** (private) | Exists. Hardened in `db/sql/phase5_fix_avatars_bucket.sql` (5 MB limit, MIME allow-list) |
| `previews` | **Storage bucket** (public) | Exists. Untouched |
| `model_favorites` | Nothing — it never existed | Favorites live in `comment_likes` with `reaction_type = 'favorite'`; the founder tools now query that |

Storage buckets are **not** part of this SQL file. Recreate them with the
dashboard or with the `storage.buckets` insert in
`db/sql/phase5_fix_avatars_bucket.sql`, or the avatar route will 500.


## Legacy SQL

`db/sql/*.sql` are the original incremental migration files. They are
**historical**: `000_base_schema.sql` supersedes them for building from scratch.
Anything in those files not reflected in `000_base_schema.sql` was never applied
to the live project.
