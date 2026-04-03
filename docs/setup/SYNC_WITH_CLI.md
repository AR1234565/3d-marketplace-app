# Sync Live Database to Local Using Supabase CLI

Now that Supabase CLI is installed, here's how to sync your live database to local.

## Step 1: Login to Supabase

```powershell
supabase login
```

This will open your browser to authenticate. After logging in, you'll be authenticated.

## Step 2: Link to Your Live Project

```powershell
supabase link --project-ref abwoinsnezjckwwndwld
```

This links your local project to your live Supabase project.

## Step 3: Pull Database Schema

```powershell
supabase db pull
```

This will:
- Create migration files in `supabase/migrations/` directory
- Capture the current schema from your live database

## Step 4: Apply Schema to Local

```powershell
# Start local Supabase (if not already running)
supabase start

# Reset local database and apply migrations
supabase db reset
```

This will:
- Reset your local database
- Apply all migrations (including the ones you just pulled)
- This recreates your live schema locally

## Step 5: (Optional) Pull Data

To also sync the data, you have a few options:

### Option A: Using Supabase CLI with pg_dump

If you have PostgreSQL tools installed:

```powershell
# Export from live
supabase db dump -f live_data.sql

# Import to local
psql postgresql://postgres:postgres@localhost:54322/postgres -f live_data.sql
```

### Option B: Using the Node.js Script

Use the `sync_data.js` script I created earlier:

```powershell
$env:LIVE_SUPABASE_KEY="your-service-role-key"
node sync_data.js
```

## Quick Commands Reference

```powershell
# Check status
supabase status

# Start local Supabase
supabase start

# Stop local Supabase
supabase stop

# View local database URL
supabase status | Select-String "DB URL"

# Open local Supabase Studio
start http://localhost:54323
```

## Troubleshooting

### "Project not found"
- Make sure you're logged in: `supabase login`
- Check your project ref is correct: `abwoinsnezjckwwndwld`

### "Cannot connect to local database"
- Make sure local Supabase is running: `supabase start`
- Check Docker containers are up

### "Migration conflicts"
- If you have existing local migrations, you might need to resolve conflicts
- Consider backing up your local database first

## Next Steps

After syncing:
1. ✅ Schema is synced (from `supabase db pull`)
2. ✅ Data is synced (from `sync_data.js` or manual export)
3. ✅ Your local database matches live

You can now develop locally with real data!


