#!/usr/bin/env bash
#
# Keeps a free-tier Supabase project from pausing after ~7 days of inactivity.
#
# This is not theoretical: the 3d_Marketplace project paused, its API returned
# HTTP 521 (and briefly NXDOMAIN), and the app rendered an empty catalogue for
# weeks because GET /api/models swallowed the error. See docs/INCIDENTS.md.
#
# Install on the server that hosts the app:
#
#   crontab -e
#   17 6 * * * /opt/3d-marketplace-app/deploy/cron/supabase-keepalive.sh >> /var/log/supabase-keepalive.log 2>&1
#
# Daily is enough. Exits non-zero on a bad response so cron mail / an uptime
# monitor can alert you.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"

ENV_FILE="${ENV_FILE:-}"
if [ -z "$ENV_FILE" ]; then
  for candidate in "$ROOT/.env.production" "$ROOT/.env.local"; do
    if [ -f "$candidate" ]; then ENV_FILE="$candidate"; break; fi
  done
fi

if [ -z "$ENV_FILE" ] || [ ! -f "$ENV_FILE" ]; then
  echo "keepalive: no .env.production or .env.local found under $ROOT" >&2
  exit 1
fi

read_env() {
  grep -E "^$1=" "$ENV_FILE" | head -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'
}

URL="$(read_env NEXT_PUBLIC_SUPABASE_URL)"
KEY="$(read_env NEXT_PUBLIC_SUPABASE_ANON_KEY)"

if [ -z "$URL" ] || [ -z "$KEY" ]; then
  echo "keepalive: NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing in $ENV_FILE" >&2
  exit 1
fi

# GoTrue's health endpoint is purpose-built for this and does not depend on any
# table or RLS policy. Both headers are required: apikey alone returns 401.
CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 \
  "$URL/auth/v1/health" \
  -H "apikey: $KEY" -H "Authorization: Bearer $KEY" || echo "000")"

echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) keepalive $URL -> HTTP $CODE"

if [ "$CODE" != "200" ]; then
  echo "keepalive: unexpected response. A 521 usually means the project is paused or restoring." >&2
  exit 1
fi
