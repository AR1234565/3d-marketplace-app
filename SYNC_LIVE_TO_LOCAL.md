# Sync Live Supabase to Local

This guide will help you copy all data (schema + data) from your live Supabase project to your local Supabase instance.

## Method 1: Using Supabase CLI (Recommended)

### Prerequisites
- Supabase CLI installed: `npm install -g supabase`
- Access to your live Supabase project

### Step 1: Link to Live Project

```bash
# Login to Supabase
supabase login

# Link to your live project (you'll need your project ref from Supabase dashboard)
supabase link --project-ref your-project-ref
```

### Step 2: Pull Schema and Data

```bash
# Pull the database schema
supabase db pull

# This creates migration files in supabase/migrations/

# Pull the data (optional - be careful with large databases)
supabase db dump -f supabase/seed.sql
```

### Step 3: Apply to Local

```bash
# Reset local database and apply migrations
supabase db reset

# If you created a seed file, apply it
psql postgresql://postgres:postgres@localhost:54322/postgres -f supabase/seed.sql
```

## Method 2: Using pg_dump (Direct Database Copy)

### Step 1: Get Connection Strings

**From Live Supabase Dashboard:**
1. Go to **Settings** → **Database**
2. Copy the **Connection string** (URI format)
3. It looks like: `postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres`

**Local Supabase:**
- Connection: `postgresql://postgres:postgres@localhost:54322/postgres`

### Step 2: Export from Live

```bash
# Export schema only
pg_dump "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" \
  --schema-only \
  --no-owner \
  --no-acl \
  -f schema.sql

# Export data only
pg_dump "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" \
  --data-only \
  --no-owner \
  --no-acl \
  -f data.sql

# Or export everything
pg_dump "postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres" \
  --no-owner \
  --no-acl \
  -f full_dump.sql
```

### Step 3: Import to Local

```bash
# Import schema first
psql postgresql://postgres:postgres@localhost:54322/postgres -f schema.sql

# Then import data
psql postgresql://postgres:postgres@localhost:54322/postgres -f data.sql

# Or import everything at once
psql postgresql://postgres:postgres@localhost:54322/postgres -f full_dump.sql
```

## Method 3: Using Supabase Studio (Manual)

### Step 1: Export from Live Supabase Studio

1. Go to your live Supabase project dashboard
2. Navigate to **SQL Editor**
3. For each table, run:
   ```sql
   -- Export table structure
   SELECT column_name, data_type, is_nullable 
   FROM information_schema.columns 
   WHERE table_name = 'your_table_name';
   
   -- Export table data (copy results)
   SELECT * FROM your_table_name;
   ```

### Step 2: Import to Local Supabase Studio

1. Open local Supabase Studio: http://localhost:54323
2. Go to **SQL Editor**
3. Paste and run the schema SQL
4. Paste and run INSERT statements for data

## Method 4: Quick Script (Automated)

I'll create a script that does this automatically.

## Important Notes

⚠️ **Security Warning:**
- Never commit production database dumps to git
- Use `.gitignore` to exclude dump files
- Be careful with sensitive data

⚠️ **Data Considerations:**
- Large databases may take time to sync
- Some data might need to be sanitized (emails, passwords, etc.)
- Storage files (avatars, model files) need to be synced separately

## What Gets Synced

✅ **Synced:**
- Database schema (tables, functions, triggers, policies)
- Table data
- RLS policies
- Functions and triggers

❌ **NOT Synced (needs manual steps):**
- Storage buckets and files
- Auth users (need to be recreated or exported separately)
- Edge Functions
- Realtime subscriptions

## Storage Files

If you need to sync storage files:

```bash
# Using Supabase CLI
supabase storage dump -f storage_backup

# Restore to local
supabase storage restore storage_backup
```

## Auth Users

Auth users are stored in `auth.users` table. To sync them:

```sql
-- Export from live (in Supabase Studio SQL Editor)
SELECT * FROM auth.users;

-- Import to local (be careful with passwords - they're hashed)
-- You may need to reset passwords for local testing
```

## Quick Check After Sync

```sql
-- Verify tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check row counts
SELECT 
  schemaname,
  tablename,
  n_tup_ins as row_count
FROM pg_stat_user_tables
ORDER BY tablename;
```


