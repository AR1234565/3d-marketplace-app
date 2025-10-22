-- Migration: Add Enhanced Moderator System columns to profiles table
-- This script adds the missing columns for the Enhanced Moderator System

-- Add new role options (extend existing role constraint)
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('BUYER', 'CREATOR', 'SUPER', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'));

-- Add new columns for Enhanced Moderator System
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_by UUID REFERENCES profiles(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing users to be active
UPDATE profiles SET is_active = TRUE WHERE is_active IS NULL;
UPDATE profiles SET last_active_at = NOW() WHERE last_active_at IS NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON profiles(last_active_at);

-- Verify the changes
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
ORDER BY ordinal_position;

