-- ==============================================
-- DIAGNOSE EXISTING MODERATION TABLES
-- ==============================================
-- This script will check what moderation tables already exist
-- and their exact structure
-- ==============================================

-- Check if moderation_decisions table exists and its structure
SELECT 
    'MODERATION_DECISIONS TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'moderation_decisions'
ORDER BY ordinal_position;

-- Check if content_moderation table exists and its structure
SELECT 
    'CONTENT_MODERATION TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'content_moderation'
ORDER BY ordinal_position;

-- Check if content_flags table exists and its structure
SELECT 
    'CONTENT_FLAGS TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'content_flags'
ORDER BY ordinal_position;

-- Check existing foreign key constraints for moderation tables
SELECT 
    'EXISTING MODERATION FOREIGN KEYS' as check_type,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
AND tc.table_schema = 'public'
AND tc.table_name IN ('content_moderation', 'moderation_decisions', 'content_flags')
ORDER BY tc.table_name, kcu.column_name;
