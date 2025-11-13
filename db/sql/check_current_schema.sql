-- ==============================================
-- Database Schema Discovery Query
-- Run this in Supabase SQL Editor to get current state
-- ==============================================

-- 1. List all tables
SELECT 
    'Tables' as category,
    table_name,
    'public' as schema_name
FROM information_schema.tables 
WHERE table_schema = 'public' 
    AND table_type = 'BASE TABLE'
ORDER BY table_name;

-- 2. List all RLS policies
SELECT 
    'RLS Policies' as category,
    tablename,
    policyname,
    cmd as operation,
    permissive,
    roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 3. Check constraints (including CHECK constraints with allowed values)
SELECT 
    'Constraints' as category,
    table_name,
    constraint_name,
    constraint_type
FROM information_schema.table_constraints
WHERE table_schema = 'public'
ORDER BY table_name, constraint_type;

-- 4. List all indexes
SELECT 
    'Indexes' as category,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
    AND indexname NOT LIKE 'pg_toast%'
ORDER BY tablename, indexname;

-- 5. Check notification table types (if exists)
SELECT 
    'Notification Types' as category,
    conname as constraint_name,
    pg_get_constraintdef(oid) as constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.notifications'::regclass
    AND conname = 'notifications_type_check';


