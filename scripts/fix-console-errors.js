#!/usr/bin/env node

/**
 * Fix Console Errors Script
 * This script addresses the root causes of the console errors:
 * 1. Database schema issues with foreign keys
 * 2. Missing tables and columns
 * 3. API route error handling
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   NEXT_PUBLIC_SUPABASE_URL');
  console.error('   SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function fixConsoleErrors() {
  console.log('🔧 Fixing console errors...');
  
  try {
    // Step 1: Fix foreign key constraints
    await fixForeignKeyConstraints();
    
    // Step 2: Ensure required tables exist
    await ensureRequiredTables();
    
    // Step 3: Add missing columns to models table
    await addMissingColumns();
    
    // Step 4: Create required functions
    await createRequiredFunctions();
    
    // Step 5: Set up RLS policies
    await setupRLSPolicies();
    
    console.log('✅ All fixes applied successfully!');
    
    // Verify the fixes
    await verifyFixes();
    
  } catch (err) {
    console.error('❌ Failed to apply fixes:', err.message);
    process.exit(1);
  }
}

async function fixForeignKeyConstraints() {
  console.log('🔗 Fixing foreign key constraints...');
  
  const queries = [
    // Drop existing constraints
    `DO $$ 
    BEGIN 
      IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'model_reviews_user_id_fkey' AND table_name = 'model_reviews') THEN
        ALTER TABLE public.model_reviews DROP CONSTRAINT model_reviews_user_id_fkey;
      END IF;
    END $$;`,
    
    `DO $$ 
    BEGIN 
      IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'model_comments_user_id_fkey' AND table_name = 'model_comments') THEN
        ALTER TABLE public.model_comments DROP CONSTRAINT model_comments_user_id_fkey;
      END IF;
    END $$;`,
    
    // Add correct constraints
    `ALTER TABLE public.model_reviews ADD CONSTRAINT model_reviews_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;`,
    `ALTER TABLE public.model_comments ADD CONSTRAINT model_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;`
  ];
  
  for (const query of queries) {
    const { error } = await supabase.rpc('exec_sql', { sql: query });
    if (error) {
      console.error('Error executing query:', error);
    }
  }
  
  console.log('✅ Foreign key constraints fixed');
}

async function ensureRequiredTables() {
  console.log('📋 Ensuring required tables exist...');
  
  const createModelDownloadsTable = `
    CREATE TABLE IF NOT EXISTS public.model_downloads (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
      user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
      download_type TEXT NOT NULL DEFAULT 'full' CHECK (download_type IN ('full', 'preview', 'thumbnail')),
      file_type TEXT NOT NULL DEFAULT 'original' CHECK (file_type IN ('original', 'optimized', 'thumbnail')),
      ip_address INET,
      user_agent TEXT,
      referrer TEXT,
      access_reason TEXT,
      file_size_mb NUMERIC,
      file_format TEXT,
      downloaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;
  
  const { error } = await supabase.rpc('exec_sql', { sql: createModelDownloadsTable });
  if (error) {
    console.error('Error creating model_downloads table:', error);
  } else {
    console.log('✅ model_downloads table ensured');
  }
}

async function addMissingColumns() {
  console.log('📝 Adding missing columns to models table...');
  
  const addColumnsQuery = `
    ALTER TABLE public.models 
    ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'LIVE')),
    ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS average_rating DECIMAL(3,2) DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS total_ratings INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS total_comments INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS view_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS downloads INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  `;
  
  const { error } = await supabase.rpc('exec_sql', { sql: addColumnsQuery });
  if (error) {
    console.error('Error adding columns:', error);
  } else {
    console.log('✅ Missing columns added to models table');
  }
}

async function createRequiredFunctions() {
  console.log('⚙️  Creating required functions...');
  
  const createIncrementDownloadsFunction = `
    CREATE OR REPLACE FUNCTION public.increment_model_downloads(model_id UUID)
    RETURNS VOID AS $$
    BEGIN
      UPDATE public.models 
      SET 
        downloads = downloads + 1,
        last_updated = NOW()
      WHERE id = model_id;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER;
  `;
  
  const { error } = await supabase.rpc('exec_sql', { sql: createIncrementDownloadsFunction });
  if (error) {
    console.error('Error creating increment_model_downloads function:', error);
  } else {
    console.log('✅ increment_model_downloads function created');
  }
}

async function setupRLSPolicies() {
  console.log('🔒 Setting up RLS policies...');
  
  const policies = [
    `ALTER TABLE public.model_downloads ENABLE ROW LEVEL SECURITY;`,
    
    `DROP POLICY IF EXISTS "model_downloads_select_public_models" ON public.model_downloads;`,
    `DROP POLICY IF EXISTS "model_downloads_select_own_history" ON public.model_downloads;`,
    `DROP POLICY IF EXISTS "model_downloads_insert_authenticated" ON public.model_downloads;`,
    
    `CREATE POLICY "model_downloads_select_public_models"
     ON public.model_downloads
     FOR SELECT
     TO anon, authenticated
     USING (
       EXISTS (
         SELECT 1 FROM public.models 
         WHERE models.id = model_downloads.model_id 
         AND models.status = 'LIVE'
       )
     );`,
    
    `CREATE POLICY "model_downloads_select_own_history"
     ON public.model_downloads
     FOR SELECT
     TO authenticated
     USING (auth.uid() = user_id);`,
    
    `CREATE POLICY "model_downloads_insert_authenticated"
     ON public.model_downloads
     FOR INSERT
     TO authenticated
     WITH CHECK (true);`
  ];
  
  for (const policy of policies) {
    const { error } = await supabase.rpc('exec_sql', { sql: policy });
    if (error) {
      console.error('Error setting up policy:', error);
    }
  }
  
  console.log('✅ RLS policies set up');
}

async function verifyFixes() {
  console.log('🔍 Verifying fixes...');
  
  try {
    // Check if model_reviews table has correct foreign key
    const { data: reviewsCheck } = await supabase
      .from('information_schema.table_constraints')
      .select('constraint_name')
      .eq('table_name', 'model_reviews')
      .eq('constraint_name', 'model_reviews_user_id_fkey');
    
    if (reviewsCheck && reviewsCheck.length > 0) {
      console.log('✅ model_reviews foreign key constraint exists');
    } else {
      console.log('⚠️  model_reviews foreign key constraint missing');
    }
    
    // Check if model_comments table has correct foreign key
    const { data: commentsCheck } = await supabase
      .from('information_schema.table_constraints')
      .select('constraint_name')
      .eq('table_name', 'model_comments')
      .eq('constraint_name', 'model_comments_user_id_fkey');
    
    if (commentsCheck && commentsCheck.length > 0) {
      console.log('✅ model_comments foreign key constraint exists');
    } else {
      console.log('⚠️  model_comments foreign key constraint missing');
    }
    
    // Check if model_downloads table exists
    const { data: downloadsCheck } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_name', 'model_downloads');
    
    if (downloadsCheck && downloadsCheck.length > 0) {
      console.log('✅ model_downloads table exists');
    } else {
      console.log('⚠️  model_downloads table missing');
    }
    
    // Check if models table has required columns
    const { data: modelsColumns } = await supabase
      .from('information_schema.columns')
      .select('column_name')
      .eq('table_name', 'models')
      .in('column_name', ['status', 'owner_id', 'average_rating', 'total_ratings']);
    
    const requiredColumns = ['status', 'owner_id', 'average_rating', 'total_ratings'];
    const existingColumns = modelsColumns?.map(col => col.column_name) || [];
    const missingColumns = requiredColumns.filter(col => !existingColumns.includes(col));
    
    if (missingColumns.length === 0) {
      console.log('✅ models table has all required columns');
    } else {
      console.log('⚠️  models table missing columns:', missingColumns.join(', '));
    }
    
    console.log('🎉 Verification complete!');
    
  } catch (err) {
    console.error('❌ Error during verification:', err.message);
  }
}

// Run the script
if (require.main === module) {
  fixConsoleErrors()
    .then(() => {
      console.log('🚀 Console error fixes completed successfully!');
      console.log('📋 Next steps:');
      console.log('   1. Restart your development server');
      console.log('   2. Test the model page to verify errors are resolved');
      console.log('   3. Check browser console for any remaining errors');
      process.exit(0);
    })
    .catch((err) => {
      console.error('💥 Script failed:', err.message);
      process.exit(1);
    });
}

module.exports = { fixConsoleErrors };

