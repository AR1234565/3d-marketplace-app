-- SECURE ROLE MANAGEMENT SETUP
-- This script ensures proper role management security and upgrades you to FOUNDER
-- Run this in your Supabase SQL Editor

-- Step 1: Upgrade yourself to FOUNDER (replace 'your-email@example.com' with your actual email)
UPDATE profiles 
SET 
  role = 'FOUNDER',
  role_granted_by = id, -- Self-granted for the initial founder
  role_granted_at = NOW(),
  is_active = TRUE,
  last_active_at = NOW()
WHERE email = 'your-email@example.com' -- REPLACE WITH YOUR ACTUAL EMAIL
  AND role != 'FOUNDER';

-- Step 2: Ensure all Enhanced Moderator System columns exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_by UUID REFERENCES profiles(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Step 3: Update role constraint to include all Enhanced Moderator System roles
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role IN ('BUYER', 'CREATOR', 'SUPER', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'));

-- Step 4: Set all existing users as active
UPDATE profiles SET is_active = TRUE WHERE is_active IS NULL;
UPDATE profiles SET last_active_at = NOW() WHERE last_active_at IS NULL;

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active ON profiles(last_active_at);
CREATE INDEX IF NOT EXISTS idx_profiles_role_granted_by ON profiles(role_granted_by);

-- Step 6: Create a function to prevent self-promotion/demotion
CREATE OR REPLACE FUNCTION prevent_self_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Allow self-switching only between BUYER and CREATOR
  IF OLD.id = NEW.id THEN
    IF (OLD.role = 'BUYER' AND NEW.role = 'CREATOR') OR 
       (OLD.role = 'CREATOR' AND NEW.role = 'BUYER') THEN
      -- Allow BUYER ↔ CREATOR switching
      RETURN NEW;
    ELSE
      -- Block all other self-role changes
      RAISE EXCEPTION 'Self-promotion/demotion is not allowed. Only BUYER ↔ CREATOR switching is permitted.';
    END IF;
  END IF;
  
  -- For role changes by others, ensure role_granted_by is set
  IF OLD.role != NEW.role AND NEW.role_granted_by IS NULL THEN
    RAISE EXCEPTION 'role_granted_by must be set when changing roles';
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 7: Create trigger to enforce role change security
DROP TRIGGER IF EXISTS prevent_self_role_change_trigger ON profiles;
CREATE TRIGGER prevent_self_role_change_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION prevent_self_role_change();

-- Step 8: Create a function to log role changes
CREATE OR REPLACE FUNCTION log_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if role actually changed
  IF OLD.role != NEW.role THEN
    INSERT INTO admin_logs (
      action,
      performed_by,
      target_type,
      target_id,
      details
    ) VALUES (
      'role_changed',
      NEW.role_granted_by,
      'user',
      NEW.id,
      jsonb_build_object(
        'previous_role', OLD.role,
        'new_role', NEW.role,
        'changed_at', NOW()
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 9: Create trigger to log role changes
DROP TRIGGER IF EXISTS log_role_change_trigger ON profiles;
CREATE TRIGGER log_role_change_trigger
  AFTER UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION log_role_change();

-- Step 10: Create admin_logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS admin_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action TEXT NOT NULL,
  performed_by UUID REFERENCES profiles(id),
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 11: Create indexes for admin_logs
CREATE INDEX IF NOT EXISTS idx_admin_logs_action ON admin_logs(action);
CREATE INDEX IF NOT EXISTS idx_admin_logs_performed_by ON admin_logs(performed_by);
CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at ON admin_logs(created_at);

-- Step 12: Verify your FOUNDER status
SELECT 
  id,
  email,
  role,
  role_granted_by,
  role_granted_at,
  is_active,
  last_active_at
FROM profiles 
WHERE email = 'your-email@example.com' -- REPLACE WITH YOUR ACTUAL EMAIL
ORDER BY created_at DESC;

-- Step 13: Show all users and their roles
SELECT 
  id,
  email,
  role,
  role_granted_by,
  role_granted_at,
  is_active,
  created_at
FROM profiles 
ORDER BY 
  CASE role 
    WHEN 'FOUNDER' THEN 1
    WHEN 'SUPER_ADMIN' THEN 2
    WHEN 'ADMIN' THEN 3
    WHEN 'MODERATOR' THEN 4
    WHEN 'CREATOR' THEN 5
    WHEN 'BUYER' THEN 6
    ELSE 7
  END,
  created_at DESC;

-- Step 14: Test the security (this should fail)
-- UPDATE profiles SET role = 'ADMIN' WHERE email = 'your-email@example.com';
-- This will raise an exception: "Self-promotion/demotion is not allowed"

COMMIT;
