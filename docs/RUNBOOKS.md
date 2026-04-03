# Operations runbooks (index)

Practical checklists for this repository. **Node 20+**, **npm**, **Next.js 14**, deploy via **`deploy/deploy.sh`** + **systemd** (`marketplace-next.service`).

| Doc | Purpose |
|-----|---------|
| [`RELEASE_CHECKLIST.md`](./RELEASE_CHECKLIST.md) | Pre-release: commands, CI parity, env, dangerous flags, deploy order, post-deploy smoke |
| [`ROLLBACK_CHECKLIST.md`](./ROLLBACK_CHECKLIST.md) | Failed deploy or bad production behavior: git revert, env restore, restart, verify |
| [`MIGRATION_CHECKLIST.md`](./MIGRATION_CHECKLIST.md) | Schema/SQL/app changes; order of operations; purchase/download contracts |
| [`INCIDENT_TRIAGE.md`](./INCIDENT_TRIAGE.md) | First-response triage for common stabilization issues |
| [`STABILIZATION_BASELINE.md`](./STABILIZATION_BASELINE.md) | Stabilization track closure, deferred items, suggested next work |
| [`DEVELOPER_HANDBOOK.md`](./DEVELOPER_HANDBOOK.md) | Onboarding: architecture, modules, tests, release |
| [`API_FEATURE_INDEX.md`](./API_FEATURE_INDEX.md) | Features → routes → API endpoints |

**Supporting docs**

| Doc | Purpose |
|-----|---------|
| [`ENV.md`](./ENV.md) | Env validation, dangerous flags |
| [`SMOKE.md`](./SMOKE.md) | `npm run test:smoke`, `scripts/smoke-http.sh` |
| [`PURCHASE_STATE.md`](./PURCHASE_STATE.md) | Buyer purchase detection contract |
| [`LOGGING.md`](./LOGGING.md) | Structured logging (`lib/logger.ts`) |

**Commands referenced often**

```bash
npm run type-check
npm run lint
npm run test:smoke
npm run build          # needs env; see RELEASE_CHECKLIST
./deploy/deploy.sh     # on server (after git pull)
```

**CI:** `.github/workflows/ci.yml` (PR/push), `.github/workflows/deploy.yml` (main + SSH deploy).
