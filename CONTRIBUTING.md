# Contributing

Thanks for looking. This is primarily a portfolio project, but issues and pull
requests are welcome — especially anything under "partial" or "not built" in
[`FEATURES.md`](./FEATURES.md).

## Before you start

- Open an issue describing the change first, so we don't duplicate work.
- Run these before pushing; CI runs the same three plus a production build:

```bash
npm run type-check
npm run lint          # warnings are tolerated, errors are not
npm run test:smoke
```

## Contributor agreement

By submitting a pull request you agree that:

1. You wrote the contribution, or you have the right to submit it.
2. You license it to Techversol under the Apache License 2.0.
3. Techversol may relicense your contribution — including under a commercial
   licence — as part of this project or a derivative of it.

This keeps the project able to offer a commercial edition later without having
to track down every past contributor. If that is not acceptable to you, please
open an issue instead of a pull request.

## Local setup

```bash
cp .env.example .env.local     # fill in Supabase URL + anon key
npm install
npm run dev
```

Database — a fresh Supabase project needs, in this order:

1. `db/migrations/000_base_schema.sql` — the complete schema
2. `db/sql/phase5_fix_avatars_bucket.sql` — creates the `avatars` storage bucket
   (storage config is not part of a SQL dump)

Optionally `python3 scripts/seed-demo.py` fills the catalogue with 20 generated
models, and `python3 scripts/create-demo-users.py` creates the demo logins.

## Conventions in this codebase

- TypeScript strict. `any` is tolerated where Supabase generics make it
  unavoidable; lint warns rather than fails.
- Every route that takes a body validates it with Zod before touching the
  database, and logs through `lib/logger.ts` (never `console.log`).
- Routes fail loudly: a database error returns `503`, not an empty `200`. See
  `docs/INCIDENTS.md` (INC-001) for why.
- If you change what the app can do, update `FEATURES.md`. That file is the
  project's honest contract with a reader.
