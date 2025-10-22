-- Audit script to check current user roles and security
-- Run this in your database to see who has admin access

-- 1. Check all users with admin roles
SELECT 
  id,
  email,
  first_name,
  last_name,
  role,
  role_granted_by,
  role_granted_at,
  created_at,
  is_active
FROM profiles 
WHERE role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPER')
ORDER BY 
  CASE role 
    WHEN 'FOUNDER' THEN 5
    WHEN 'SUPER_ADMIN' THEN 4
    WHEN 'ADMIN' THEN 3
    WHEN 'MODERATOR' THEN 2
    WHEN 'SUPER' THEN 1
    ELSE 0
  END DESC,
  role_granted_at DESC;

-- 2. Count users by role
SELECT 
  role,
  COUNT(*) as user_count
FROM profiles 
GROUP BY role
ORDER BY 
  CASE role 
    WHEN 'FOUNDER' THEN 5
    WHEN 'SUPER_ADMIN' THEN 4
    WHEN 'ADMIN' THEN 3
    WHEN 'MODERATOR' THEN 2
    WHEN 'SUPER' THEN 1
    WHEN 'CREATOR' THEN 0
    WHEN 'BUYER' THEN -1
    ELSE -2
  END DESC;

-- 3. Check for any users who might have been self-promoted
-- (users with admin roles but no role_granted_by or role_granted_at)
SELECT 
  id,
  email,
  first_name,
  last_name,
  role,
  role_granted_by,
  role_granted_at,
  'POTENTIAL SELF-PROMOTION' as security_flag
FROM profiles 
WHERE role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPER')
  AND (role_granted_by IS NULL OR role_granted_at IS NULL);

-- 4. Check recent role changes
SELECT 
  p.id,
  p.email,
  p.first_name,
  p.last_name,
  p.role,
  p.role_granted_by,
  p.role_granted_at,
  granter.email as granted_by_email
FROM profiles p
LEFT JOIN profiles granter ON p.role_granted_by = granter.id
WHERE p.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR', 'SUPER')
  AND p.role_granted_at IS NOT NULL
ORDER BY p.role_granted_at DESC
LIMIT 10;
