-- Fix the database trigger to properly handle admin-promoted role changes
-- This fixes the issue where FOUNDER promoting another user was incorrectly blocked

-- Drop the existing trigger and function
DROP TRIGGER IF EXISTS prevent_self_role_change_trigger ON profiles;
DROP FUNCTION IF EXISTS prevent_self_role_change();

-- Create the corrected function
CREATE OR REPLACE FUNCTION prevent_self_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if this is a self-promotion (user changing their own role)
  -- Only block if the user is trying to change their own role AND role_granted_by is NULL or same as their ID
  IF OLD.id = NEW.id AND (NEW.role_granted_by IS NULL OR NEW.role_granted_by = OLD.id) THEN
    -- Allow self-switching only between BUYER and CREATOR
    IF (OLD.role = 'BUYER' AND NEW.role = 'CREATOR') OR 
       (OLD.role = 'CREATOR' AND NEW.role = 'BUYER') THEN
      -- Allow BUYER ↔ CREATOR switching
      RETURN NEW;
    ELSE
      -- Block all other self-role changes
      RAISE EXCEPTION 'Self-promotion/demotion is not allowed. Only BUYER ↔ CREATOR switching is permitted.';
    END IF;
  END IF;
  
  -- For role changes by others (admin-promoted), ensure role_granted_by is set
  IF OLD.role != NEW.role AND NEW.role_granted_by IS NULL THEN
    RAISE EXCEPTION 'role_granted_by must be set when changing roles';
  END IF;
  
  -- If role_granted_by is set and different from the user being changed, allow it
  -- This covers admin-promoted role changes
  IF OLD.role != NEW.role AND NEW.role_granted_by IS NOT NULL AND NEW.role_granted_by != OLD.id THEN
    RETURN NEW;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
CREATE TRIGGER prevent_self_role_change_trigger
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION prevent_self_role_change();
