# Archived documentation

Files here are **historical or superseded**: status snapshots, old plans, prior “complete” specs, and one-off guides kept for reference.

**Do not treat these as current truth** for implementation or onboarding.

For active documentation, start at [`../README.md`](../README.md) or [`../DEVELOPER_HANDBOOK.md`](../DEVELOPER_HANDBOOK.md).

Subfolders:

- **`Future-roadmap/`** — older roadmap notes (AI, product plan).
- **Root of this folder** — moderator/community/commerce status docs, database collaboration notes, legacy technical dump (`COMPLETE_TECHNICAL_DOCUMENTATION.md`), `VERSION_LOG.md`, etc.

### Internal ops notes (helper scripts removed)

`QUICK_SYNC_GUIDE.md`, `INSTALL_PG_TOOLS.md` and `SYNC_WITH_CLI.md` were moved here
when the repo was prepared for public release. The helper scripts they reference
(`sync_data.js`, `sync_live_to_local.sh`, `sync_live_to_local.ps1`) were deleted
because they hard-coded a live Supabase project reference and expected a
service-role key as a command-line argument.

For the current approach, use the Supabase CLI directly (`supabase link`,
`supabase db dump`) against your own project.

