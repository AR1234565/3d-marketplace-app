#!/usr/bin/env bash
# Optional manual smoke against a running Next.js server.
# Usage: SMOKE_BASE_URL=http://127.0.0.1:3000 ./scripts/smoke-http.sh
set -euo pipefail

BASE="${SMOKE_BASE_URL:-http://127.0.0.1:3000}"

echo "[smoke-http] Base URL: $BASE"

code_models=$(curl -sS -o /dev/null -w "%{http_code}" "$BASE/models" || echo "000")
if [[ "$code_models" != "200" ]]; then
  echo "[smoke-http] FAIL: GET /models expected HTTP 200, got $code_models (is the app running?)" >&2
  exit 1
fi
echo "[smoke-http] OK GET /models -> $code_models"

# Public listing API (may return 200 with empty data; needs DB for real rows)
code_api=$(curl -sS -o /dev/null -w "%{http_code}" "$BASE/api/models?scope=live&limit=1" || echo "000")
if [[ "$code_api" != "200" ]]; then
  echo "[smoke-http] WARN: GET /api/models?scope=live returned $code_api (check env/DB)" >&2
else
  echo "[smoke-http] OK GET /api/models -> $code_api"
fi

echo "[smoke-http] Done."
