# Local Supabase Database Setup Guide

## Quick Setup Steps

Since you're using local Supabase, you need to set up the database schema. Here are two ways to do it:

## Method 1: Using Supabase Studio (Easiest)

1. **Open Supabase Studio** in your browser:
   ```
   http://localhost:54323
   ```

2. **Go to SQL Editor** (left sidebar)

3. **Run the SQL files in this order:**

   First, create the base `profiles` table:
   ```sql
   -- Create profiles table for user data
   CREATE TABLE IF NOT EXISTS profiles (
     id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
     first_name TEXT,
     last_name TEXT,
     email TEXT UNIQUE NOT NULL,
     user_type TEXT DEFAULT 'user',
     role TEXT CHECK (role IN ('BUYER', 'CREATOR', 'SUPER', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')) DEFAULT 'BUYER',
     display_name TEXT,
     display_name_set_during_signup BOOLEAN DEFAULT FALSE,
     avatar_url TEXT,
     bio TEXT,
     website TEXT,
     location TEXT,
     is_active BOOLEAN DEFAULT TRUE,
     last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
     updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
   );

   -- Unique constraint for display names (allows NULL)
   CREATE UNIQUE INDEX IF NOT EXISTS unique_display_name 
   ON profiles (display_name) 
   WHERE display_name IS NOT NULL;

   -- Enable Row Level Security
   ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

   -- Create policies
   DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
   CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);
   
   DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
   CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
   
   DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
   CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
   ```

4. **Create a trigger to auto-create profiles on signup:**
   ```sql
   -- Create function to automatically create profile on user signup
   CREATE OR REPLACE FUNCTION public.handle_new_user()
   RETURNS TRIGGER AS $$
   BEGIN
     INSERT INTO public.profiles (id, email, role)
     VALUES (
       NEW.id,
       NEW.email,
       'BUYER'
     )
     ON CONFLICT (id) DO NOTHING;
     RETURN NEW;
   END;
   $$ LANGUAGE plpgsql SECURITY DEFINER;

   -- Create trigger to automatically create profile
   DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
   CREATE TRIGGER on_auth_user_created
     AFTER INSERT ON auth.users
     FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
   ```

5. **For existing users**, create their profiles:
   ```sql
   -- Create profiles for existing auth users
   INSERT INTO public.profiles (id, email, role)
   SELECT id, email, 'BUYER'
   FROM auth.users
   WHERE id NOT IN (SELECT id FROM public.profiles)
   ON CONFLICT (id) DO NOTHING;
   ```

## Method 2: Using Supabase CLI

If you have the Supabase CLI installed:

```bash
# Navigate to your project (if you have supabase initialized)
cd d:\3d-marketplace-app

# Run the SQL files
supabase db reset  # This will reset and apply migrations if you have them set up
```

Or manually:
```bash
# Connect to your local database
psql postgresql://postgres:postgres@localhost:54322/postgres

# Then run the SQL from lib/database.sql
```

## Verify Setup

After running the SQL, verify it worked:

1. Go to **Table Editor** in Supabase Studio (http://localhost:54323)
2. You should see the `profiles` table
3. Check that it has the columns: `id`, `email`, `role`, `display_name`, `avatar_url`, etc.

## After Setup

1. **Restart your Next.js dev server** (if it's running)
2. **Try signing in again** - the `/api/me` endpoint should work now
3. If you already created a user, run the "For existing users" SQL above to create their profile

## Troubleshooting

### "relation profiles does not exist"
- The table wasn't created. Run the CREATE TABLE SQL again.

### "duplicate key value violates unique constraint"
- The profile already exists. This is fine, you can ignore it.

### Still getting 500 errors?
- Check the Next.js terminal for detailed error messages
- Make sure RLS policies are created
- Verify the trigger function exists


