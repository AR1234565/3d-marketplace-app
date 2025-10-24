-- ==============================================
-- PHASE 2 DATABASE VERIFICATION
-- ==============================================
-- Run this to verify all Phase 2 tables are properly set up
-- ==============================================

-- Check if all Phase 2 tables exist
SELECT 
    'PHASE 2 TABLES CHECK' as check_type,
    table_name,
    CASE 
        WHEN table_name IN ('content_moderation', 'moderation_decisions', 'content_flags') 
        THEN '✅ EXISTS' 
        ELSE '❌ MISSING' 
    END as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('content_moderation', 'moderation_decisions', 'content_flags')
ORDER BY table_name;

-- Check content_moderation table structure
SELECT 
    'CONTENT_MODERATION COLUMNS' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'content_moderation'
ORDER BY ordinal_position;

-- Check moderation_decisions table structure
SELECT 
    'MODERATION_DECISIONS COLUMNS' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'moderation_decisions'
ORDER BY ordinal_position;

-- Check content_flags table structure
SELECT 
    'CONTENT_FLAGS COLUMNS' as check_type,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
AND table_name = 'content_flags'
ORDER BY ordinal_position;

-- Check if triggers exist
SELECT 
    'PHASE 2 TRIGGERS' as check_type,
    trigger_name,
    event_object_table,
    action_timing,
    event_manipulation
FROM information_schema.triggers 
WHERE trigger_schema = 'public' 
AND trigger_name IN ('trigger_content_moderation_updated_at', 'on_model_status_update_for_moderation')
ORDER BY trigger_name;

-- Check if RLS policies exist
SELECT 
    'PHASE 2 RLS POLICIES' as check_type,
    tablename,
    policyname,
    permissive,
    roles
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('content_moderation', 'moderation_decisions', 'content_flags')
ORDER BY tablename, policyname;
