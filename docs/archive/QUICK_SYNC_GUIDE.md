# Quick Sync Guide - Live to Local

> **Note (public release):** the original helper scripts (`sync_data.js`,
> `sync_live_to_local.sh`, `sync_live_to_local.ps1`) were removed from this
> repository because they hard-coded a live project reference and expected a
> service-role key on the command line. Use the Supabase CLI flow in
> [`SYNC_WITH_CLI.md`](./SYNC_WITH_CLI.md) instead, or export the variables
> below and run your own script locally.

## Step 1: Get Your Live Supabase Service Role Key

1. Go to your live Supabase Dashboard: https://supabase.com/dashboard/project/YOUR_PROJECT_REF
2. Navigate to **Settings** → **API**
3. Copy the **`service_role` key** (the secret one, not the anon key)
4. ⚠️ Keep this secret! Never commit it to git.

## Step 2: Set Up Local Database Schema

1. Open local Supabase Studio: http://localhost:54323
2. Go to **SQL Editor**
3. Copy and paste the entire `setup_local_database.sql` file
4. Click **Run** (or press Ctrl+Enter)
5. Verify it worked - you should see "profiles table created"

## Step 3: Sync Data Using Node.js Script

### Option A: Using Environment Variables (Recommended)

1. Create a `.env.sync` file (or add to your existing `.env.local`):
   ```env
   LIVE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   LIVE_SUPABASE_KEY=your-service-role-key-here
   LOCAL_SUPABASE_URL=http://localhost:54321
   LOCAL_SUPABASE_KEY=your-local-service-role-key-here
   ```

2. Install dotenv (if not already installed):
   ```powershell
   npm install dotenv
   ```

3. Update `sync_data.js` to load .env file (I'll do this)

4. Run the sync:
   ```powershell
   node sync_data.js
   ```

### Option B: Direct Command Line

```powershell
$env:LIVE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
$env:LIVE_SUPABASE_KEY="your-service-role-key-here"
$env:LOCAL_SUPABASE_URL="http://localhost:54321"
$env:LOCAL_SUPABASE_KEY="your-local-service-role-key-here"
node sync_data.js
```

## Step 4: Verify Sync

1. Open local Supabase Studio: http://localhost:54323
2. Go to **Table Editor**
3. Check that your tables have data
4. Compare row counts with live database

## What Gets Synced

✅ **Synced by the script:**
- All table data (profiles, models, comments, etc.)
- Relationships are preserved (foreign keys)

❌ **NOT synced (needs manual steps):**
- Storage files (avatars, model files) - need to download separately
- Auth users passwords - you'll need to reset passwords for local testing
- Edge Functions
- Realtime subscriptions

## Troubleshooting

### "Cannot connect to live Supabase"
- Check your service role key is correct
- Make sure the URL is correct (no trailing slash)

### "Cannot connect to local Supabase"
- Make sure Docker containers are running
- Check local Supabase is accessible at http://localhost:54321

### "Table does not exist"
- Run `setup_local_database.sql` first to create the schema
- The script only syncs data, not schema

### "Permission denied" or RLS errors
- The script uses service role key which bypasses RLS
- Make sure you're using the service_role key, not the anon key

## Alternative: Manual Table-by-Table Sync

If the script doesn't work, you can sync manually:

1. For each table in live Supabase Studio SQL Editor:
   ```sql
   SELECT * FROM profiles;
   ```

2. Copy the results

3. In local Supabase Studio, create INSERT statements:
   ```sql
   INSERT INTO profiles (id, email, role, ...) VALUES
   ('uuid-1', 'email1@example.com', 'BUYER', ...),
   ('uuid-2', 'email2@example.com', 'CREATOR', ...);
   ```


