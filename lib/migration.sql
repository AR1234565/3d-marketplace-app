-- Migration script to add role field and populate it from user_type
-- Run this after the main database.sql

-- Add role column if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT CHECK (role IN ('BUYER', 'CREATOR', 'SUPER')) DEFAULT 'BUYER';

-- Update existing records to populate role from user_type
UPDATE profiles 
SET role = CASE 
  WHEN user_type = 'creator' THEN 'CREATOR'
  WHEN user_type = 'super_user' THEN 'SUPER'
  ELSE 'BUYER'
END
WHERE role IS NULL OR role = 'BUYER';

-- Make role NOT NULL after populating
ALTER TABLE profiles ALTER COLUMN role SET NOT NULL;
