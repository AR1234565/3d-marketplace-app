#!/usr/bin/env node

/**
 * Apply Database Fixes Script
 * This script applies the necessary database schema fixes to resolve the console errors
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

async function applyDatabaseFixes() {
  console.log('🔧 Applying database fixes...');
  
  try {
    // Read the SQL fix file
    const sqlPath = path.join(__dirname, '..', 'db', 'sql', 'fix_foreign_key_issues.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      console.error('❌ Error applying database fixes:', error);
      process.exit(1);
    }
    
    console.log('✅ Database fixes applied successfully!');
    
    // Verify the fixes
    await verifyFixes();
    
  } catch (err) {
    console.error('❌ Failed to apply database fixes:', err.message);
    process.exit(1);
  }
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
  applyDatabaseFixes()
    .then(() => {
      console.log('🚀 Database fixes completed successfully!');
      process.exit(0);
    })
    .catch((err) => {
      console.error('💥 Script failed:', err.message);
      process.exit(1);
    });
}

module.exports = { applyDatabaseFixes, verifyFixes };

