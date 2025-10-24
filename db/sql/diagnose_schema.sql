-- ==============================================
-- DATABASE SCHEMA DIAGNOSTIC SCRIPT
-- ==============================================
-- This script will check the actual structure of your database
-- to identify any schema mismatches
-- ==============================================

-- Check if models table exists and its structure
SELECT 
    'MODELS TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'models'
ORDER BY ordinal_position;

-- Check if profiles table exists and its structure
SELECT 
    'PROFILES TABLE STRUCTURE' as check_type,
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Check existing foreign key constraints
SELECT 
    'EXISTING FOREIGN KEYS' as check_type,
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
ORDER BY tc.table_name, kcu.column_name;

-- Check if content_moderation table already exists
SELECT 
    'CONTENT_MODERATION EXISTS' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'content_moderation'
        ) THEN 'YES' 
        ELSE 'NO' 
    END as table_exists;

-- Check if moderation_decisions table already exists
SELECT 
    'MODERATION_DECISIONS EXISTS' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'moderation_decisions'
        ) THEN 'YES' 
        ELSE 'NO' 
    END as table_exists;

-- Check if content_flags table already exists
SELECT 
    'CONTENT_FLAGS EXISTS' as check_type,
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'content_flags'
        ) THEN 'YES' 
        ELSE 'NO' 
    END as table_exists;
