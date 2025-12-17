#!/bin/bash
# Bash script to sync live Supabase to local
# Usage: ./sync_live_to_local.sh "your-live-connection-string"

set -e

LIVE_CONNECTION_STRING="${1:-}"
LOCAL_CONNECTION_STRING="${2:-postgresql://postgres:postgres@localhost:54322/postgres}"
OUTPUT_DIR="${3:-supabase_sync}"

if [ -z "$LIVE_CONNECTION_STRING" ]; then
    echo "❌ Error: Live connection string required"
    echo "Usage: $0 \"postgresql://user:pass@host:port/db\" [local-connection-string] [output-dir]"
    exit 1
fi

echo "🔄 Syncing Live Supabase to Local..."

# Create output directory
mkdir -p "$OUTPUT_DIR"

echo "📥 Step 1: Exporting schema from live database..."
SCHEMA_FILE="$OUTPUT_DIR/schema.sql"
pg_dump "$LIVE_CONNECTION_STRING" --schema-only --no-owner --no-acl -f "$SCHEMA_FILE"

if [ $? -ne 0 ]; then
    echo "❌ Failed to export schema"
    exit 1
fi

echo "✅ Schema exported to $SCHEMA_FILE"

echo "📥 Step 2: Exporting data from live database..."
DATA_FILE="$OUTPUT_DIR/data.sql"
pg_dump "$LIVE_CONNECTION_STRING" --data-only --no-owner --no-acl -f "$DATA_FILE"

if [ $? -ne 0 ]; then
    echo "❌ Failed to export data"
    exit 1
fi

echo "✅ Data exported to $DATA_FILE"

echo "📤 Step 3: Importing schema to local database..."
psql "$LOCAL_CONNECTION_STRING" -f "$SCHEMA_FILE"

if [ $? -ne 0 ]; then
    echo "❌ Failed to import schema"
    exit 1
fi

echo "✅ Schema imported"

echo "📤 Step 4: Importing data to local database..."
psql "$LOCAL_CONNECTION_STRING" -f "$DATA_FILE" || echo "⚠️  Data import had errors (this might be normal if tables already exist)"

echo "✅ Data imported"

echo ""
echo "✨ Sync complete! Files saved in $OUTPUT_DIR"
echo "📝 Note: Review the files before committing to git"


