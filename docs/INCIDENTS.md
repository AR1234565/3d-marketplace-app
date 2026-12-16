# Incidents

Short, factual write-ups of failures found in this codebase. Kept because the
interesting part of an outage is usually not the outage.

---

## INC-001 — Paused database shown as "empty catalogue" (found 2026-12-16)

**Symptom.** `/marketplace` rendered `No models found`. Every dashboard, the
creator analytics page and the admin views were equally, quietly empty. Nothing
logged an error to the user, nothing alerted.

**Root cause.** The Supabase project behind `NEXT_PUBLIC_SUPABASE_URL` was
**paused** (free-tier inactivity), not empty. Observed sequence at the time:

| Check | Result |
|-------|--------|
| `dig abwoinsnezjckwwndwld.supabase.co @1.1.1.1` | no record (NXDOMAIN) |
| `curl https://…supabase.co/rest/v1/` | `Could not resolve host` |
| Later, after waking | DNS resolves, REST returns **HTTP 521** (Cloudflare edge up, origin down) |
| Management API | `status = COMING_UP` → project restoring |

Only the last check distinguishes "paused" from "deleted", and nothing in this
repo does it. Initial diagnosis of "database deleted" was wrong — correcting it
here rather than quietly rewriting history.

**Why it went unnoticed.** `GET /api/models` caught *every* database error and
returned `200 { data: [], total: 0 }`. Combined with in-memory-only monitoring
and no uptime check, "the database is paused/unreachable" and "nobody has
published a model yet" produced byte-identical responses. The UI then rendered
an honest-looking empty state on top of a dead backend.

**Fix.** The route now returns `503` with
`{ error, code, data: [], ... }`, which the marketplace page already renders as
an error. A `500` is returned for unexpected exceptions. Empty is no longer
indistinguishable from broken.

**Follow-ups (tracked in `docs/GAPS_AND_RISKS.md`).**
- Table definitions for `models`, `model_files` and 13 other core tables were
  never committed, so the schema cannot be rebuilt from this repo. Blocking for
  any self-hosted deployment or fresh clone. *(Recoverable: dump the live schema
  now that the project is up.)*
- Monitoring is still in-memory; error logs do not survive a restart.
- No uptime/health check exists to catch this class of failure automatically.
  Free projects pause after inactivity — a scheduled ping is the cheapest fix.

