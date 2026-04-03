#!/usr/bin/env bash
set -euo pipefail

# Server-side deploy script.
# Expected directory layout on server:
#   /opt/3d-marketplace-app  (git clone of this repo)
#   /opt/3d-marketplace-app/.env.production  (NOT committed)
#   systemd service marketplace-next.service uses EnvironmentFile=.env.production

BRANCH="${BRANCH:-main}"

echo "[deploy] Fetching latest code…"
git fetch --prune origin

git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "[deploy] Installing dependencies…"
npm ci

# Load production env for build (so NEXT_PUBLIC_* values are baked correctly)
if [ -f .env.production ]; then
  echo "[deploy] Loading .env.production for build…"
  set -a
  # shellcheck disable=SC1091
  . ./.env.production
  set +a
elif [ "${DEPLOY_REQUIRE_ENV_FILE:-}" = "1" ]; then
  echo "[deploy] ERROR: .env.production not found (DEPLOY_REQUIRE_ENV_FILE=1)." >&2
  exit 1
else
  echo "[deploy] WARNING: .env.production not found; building with current environment."
fi

echo "[deploy] Building…"
npm run build

echo "[deploy] Restarting Next.js service…"
sudo systemctl restart marketplace-next.service

echo "[deploy] Done."
