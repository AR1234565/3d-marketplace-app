# Rollback checklist

Use when a deploy breaks production, or behavior is clearly wrong right after `deploy/deploy.sh` + service restart.

This runbook matches **Ubuntu + systemd** + git deploy as in `deploy/deploy.sh`. Adjust names if your unit file or paths differ.

---

## 1. Immediate containment

- [ ] Confirm whether the issue is **app** (new code), **env**, or **database** (see `docs/INCIDENT_TRIAGE.md`).
- [ ] If maintenance APIs were enabled, consider setting `ALLOW_ADMIN_MAINTENANCE` off and restarting **only after** understanding the incident (rollback may be enough).

---

## 2. Roll back application code (git)

On the server, in the deploy directory (same as `DEPLOY_PATH` in GitHub Actions):

```bash
cd /path/to/3d-marketplace-app   # e.g. /opt/3d-marketplace-app
git fetch origin
git checkout main   # or your release branch
git log --oneline -5
```

Pick the last known good commit SHA and reset **or** merge revert:

**Option A — deploy previous commit (fast)**

```bash
git checkout <good-sha>
# ensure .env.production still present
./deploy/deploy.sh
```

**Option B — revert on main (keeps linear history)**

```bash
git checkout main
git revert <bad-sha>   # or revert merge commit
git push origin main
# Let CI/deploy run, or run deploy.sh manually on server after pull
```

Then re-run **`./deploy/deploy.sh`** (or your standard deploy) so `npm ci`, `npm run build`, and **`systemctl restart marketplace-next.service`** run with the rolled-back tree.

---

## 3. Roll back environment only (no code change)

If the bad change was **`.env.production`** (wrong keys, flags on):

- [ ] Restore previous `.env.production` from secure backup (not from git).
- [ ] Verify dangerous flags: `ALLOW_DEV_TEST_ROUTES`, `ALLOW_ADMIN_MAINTENANCE` per `docs/ENV.md`.
- [ ] Restart service:

```bash
sudo systemctl restart marketplace-next.service
sudo systemctl status marketplace-next.service
```

- [ ] If `NEXT_PUBLIC_*` changed, you **must** rebuild (`npm run build`) so client bundle matches—re-run `deploy/deploy.sh` or at least build + restart.

---

## 4. Verify after rollback

| Check | Command / action |
|-------|------------------|
| Service up | `systemctl status marketplace-next.service` |
| Logs | `journalctl -u marketplace-next.service -n 100 --no-pager` (look for `[env]` errors) |
| Local smoke | From dev machine: `npm run test:smoke` |
| HTTP smoke | `./scripts/smoke-http.sh` against rolled-back URL |
| Spot-check | Login, marketplace, one order/download path if previously broken |

---

## 5. If rollback does not fix it

- Database migration may have already run—see `docs/MIGRATION_CHECKLIST.md` and restore DB from backup if applicable (out of scope of this script; document your Supabase backup process separately).
- Stripe webhook / signing secrets: wrong `STRIPE_WEBHOOK_SECRET` causes payment issues without code rollback.

---

## Related

- `docs/RELEASE_CHECKLIST.md` — normal deploy flow  
- `deploy/deploy.sh` — exact build/restart steps  
