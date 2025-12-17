-- Complete Database Setup for Local Supabase
-- Run this in Supabase Studio SQL Editor (http://localhost:54323)

-- Step 1: Create profiles table (if it doesn't exist)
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
  role_granted_by UUID REFERENCES profiles(id),
  role_granted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Create unique index for display names (allows NULL)
CREATE UNIQUE INDEX IF NOT EXISTS unique_display_name 
ON profiles (display_name) 
WHERE display_name IS NOT NULL;

-- Step 3: Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Step 4: Drop existing policies if they exist and create new ones
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
CREATE POLICY "Users can view all profiles" ON profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON profiles;
CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Step 5: Create function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert profile with minimal required fields
  -- Use ON CONFLICT to handle race conditions
  INSERT INTO public.profiles (id, email, role, user_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    'BUYER',
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log error but don't fail the auth signup
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 6: Create trigger to automatically create profile
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Step 7: Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 8: Create trigger to update updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Step 9: Create profiles for existing auth users (if any)
INSERT INTO public.profiles (id, email, role)
SELECT id, email, 'BUYER'
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles WHERE id IS NOT NULL)
ON CONFLICT (id) DO NOTHING;

-- Step 10: Verify the setup
SELECT 
  'profiles table created' as status,
  COUNT(*) as existing_profiles
FROM profiles;

