# db/sql — historical migration files

These files are the original hand-run migrations, accumulated over roughly a
year against Supabase. They are kept for history and are **not** the way to
build a database.

Use [`db/migrations/000_base_schema.sql`](../migrations/000_base_schema.sql)
instead. It is the complete current schema, generated from a live database and
verified to apply cleanly (53 tables, 169 RLS policies, 35 functions,
29 triggers, 263 indexes, 244 constraints, 2 views).

## Why you can't just run these in order

Several are one-off repair scripts — `fix_*`, `diagnose_*`, `check_*`,
`alternative_fix_documentation.sql`, `verify_*`. Others were superseded by later
phases. Running the directory against a fresh project does **not** reproduce the
current schema, and the correct order is not recoverable from the filenames.

## The two files that are still needed on a fresh setup

- `phase5_fix_avatars_bucket.sql` — creates the `avatars` storage bucket and
  sets its size/MIME limits. **Required**: storage configuration is not part of
  a SQL schema dump, so avatar upload returns 500 without it.
- `phase5_add_model_category.sql` — already reflected in
  `000_base_schema.sql`; kept so an older database can be brought forward.

`phase5_fix_role_change_guard.sql` is also already reflected in
`000_base_schema.sql`; it documents the fix for a trigger that rejected every
profile update.
