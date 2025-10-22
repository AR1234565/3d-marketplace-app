-- COMPREHENSIVE DATABASE SCHEMA FIX
-- This script fixes the schema mismatch between expected and actual database structure
-- Run this script in your Supabase SQL Editor

-- Step 1: Add missing columns to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS first_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_name TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS user_type TEXT DEFAULT 'user';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS website TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS location TEXT;

-- Step 2: Update role constraint to include all Enhanced Moderator System roles
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('BUYER', 'CREATOR', 'SUPER', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'));

-- Step 3: Backfill missing data from existing data
-- Extract first_name and last_name from display_name where possible
UPDATE profiles 
SET first_name = CASE 
  WHEN display_name IS NOT NULL AND position(' ' in display_name) > 0 THEN
    split_part(display_name, ' ', 1)
  WHEN display_name IS NOT NULL THEN
    split_part(display_name, ' ', 1)
  ELSE NULL
END,
last_name = CASE 
  WHEN display_name IS NOT NULL AND position(' ' in display_name) > 0 THEN
    split_part(display_name, ' ', 2)
  ELSE NULL
END
WHERE first_name IS NULL OR last_name IS NULL;

-- Step 4: Set user_type based on role
UPDATE profiles 
SET user_type = CASE 
  WHEN role = 'CREATOR' THEN 'creator'
  WHEN role = 'SUPER' OR role = 'FOUNDER' OR role = 'SUPER_ADMIN' OR role = 'ADMIN' OR role = 'MODERATOR' THEN 'super_user'
  ELSE 'user'
END
WHERE user_type IS NULL;

-- Step 5: Update existing users to be active
UPDATE profiles SET is_active = TRUE WHERE is_active IS NULL;
UPDATE profiles SET last_active_at = NOW() WHERE last_active_at IS NULL;

-- Step 6: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_user_type ON profiles(user_type);

-- Step 7: Verify the changes
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;

-- Step 8: Show sample data
SELECT id, email, first_name, last_name, role, user_type, display_name, is_active 
FROM profiles 
LIMIT 5;

