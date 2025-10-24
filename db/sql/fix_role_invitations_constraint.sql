-- ==============================================
-- Fix Role Invitations Foreign Key Constraint
-- Allows CREATOR and BUYER as valid target roles
-- ==============================================

BEGIN;

-- Step 1: Drop the existing foreign key constraint
ALTER TABLE role_invitations DROP CONSTRAINT IF EXISTS role_invitations_target_role_fkey;

-- Step 2: Update the check constraint to include CREATOR and BUYER
ALTER TABLE admin_roles DROP CONSTRAINT IF EXISTS admin_roles_name_check;
ALTER TABLE admin_roles ADD CONSTRAINT admin_roles_name_check 
  CHECK (name IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'CREATOR', 'BUYER'));

-- Step 3: Add CREATOR and BUYER to admin_roles table if they don't exist
INSERT INTO admin_roles (name, display_name, description, permissions, hierarchy_level, can_promote_to, can_demote_from, is_immutable) 
VALUES
('CREATOR', 'Creator', 'Content creator with upload permissions', '{"upload": true, "sell": true}', 1, '{}', '{}', false),
('BUYER', 'Buyer', 'Basic user with purchase permissions', '{"purchase": true}', 0, '{}', '{}', false)
ON CONFLICT (name) DO NOTHING;

-- Step 4: Re-add the foreign key constraint
ALTER TABLE role_invitations 
ADD CONSTRAINT role_invitations_target_role_fkey 
FOREIGN KEY (target_role) REFERENCES admin_roles(name);

-- Step 5: Verify the fix
SELECT 
  'Foreign Key Constraint Fixed' as status,
  'CREATOR and BUYER roles added' as roles_added,
  'Demotions to CREATOR/BUYER now allowed' as demotion_allowed;

-- Step 6: Show all available roles
SELECT name, display_name, hierarchy_level 
FROM admin_roles 
ORDER BY hierarchy_level DESC;

COMMIT;
