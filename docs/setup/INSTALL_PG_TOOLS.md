# Install PostgreSQL Tools for Full Database Sync

To sync the complete database (schema + data), you need PostgreSQL client tools.

## Option 1: Install PostgreSQL (Includes pg_dump)

### Windows

1. **Download PostgreSQL:**
   - Go to https://www.postgresql.org/download/windows/
   - Download the installer
   - Run the installer

2. **During installation:**
   - Check "Command Line Tools" (includes pg_dump and psql)
   - Note the installation path (usually `C:\Program Files\PostgreSQL\16\bin`)

3. **Add to PATH:**
   - Open System Properties → Environment Variables
   - Add `C:\Program Files\PostgreSQL\16\bin` to PATH
   - Or use the full path in commands

### Verify Installation

```powershell
pg_dump --version
psql --version
```

## Option 2: Use Supabase CLI (Easier)

### Install Supabase CLI

```powershell
# Using npm
npm install -g supabase

# Or using Scoop (Windows package manager)
scoop install supabase
```

### Sync Using Supabase CLI

```powershell
# Login
supabase login

# Link to your live project
supabase link --project-ref abwoinsnezjckwwndwld

# Pull schema
supabase db pull

# This creates migration files you can apply locally
```

## Option 3: Use Node.js Script (Data Only)

I've created `sync_data.js` that syncs data using the Supabase API.

**Setup:**
1. Get your live Supabase service role key:
   - Go to Supabase Dashboard → Settings → API
   - Copy the `service_role` key (keep it secret!)

2. Create `.env.sync` file:
   ```env
   LIVE_SUPABASE_URL=https://abwoinsnezjckwwndwld.supabase.co
   LIVE_SUPABASE_KEY=your-service-role-key-here
   ```

3. Run:
   ```powershell
   node sync_data.js
   ```

**Note:** This only syncs data, not schema. You still need to run `setup_local_database.sql` first.

## Option 4: Manual Export/Import via Supabase Studio

### Export from Live

1. Open your live Supabase Studio
2. Go to **SQL Editor**
3. For each table, run:
   ```sql
   -- Get table structure
   SELECT column_name, data_type 
   FROM information_schema.columns 
   WHERE table_name = 'profiles';
   
   -- Export data (copy results)
   SELECT * FROM profiles;
   ```

### Import to Local

1. Open local Supabase Studio: http://localhost:54323
2. Go to **SQL Editor**
3. Run `setup_local_database.sql` first (creates schema)
4. For each table, create INSERT statements from exported data

## Recommended Approach

1. **First time setup:**
   - Run `setup_local_database.sql` in local Supabase Studio (creates schema)
   - Use `sync_data.js` to sync data (easier, no pg_dump needed)

2. **Full sync (if you have pg_dump):**
   - Use the PowerShell script: `sync_live_to_local.ps1`
   - Or use Supabase CLI: `supabase db pull`


