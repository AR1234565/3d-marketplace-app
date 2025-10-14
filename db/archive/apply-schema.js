const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// You'll need to set these environment variables or replace with your actual values
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // Use service role key for admin operations

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  console.error('');
  console.error('Please set these in your .env.local file or environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function applySchema() {
  try {
    console.log('Reading enterprise features SQL file...');
    const sqlPath = path.join(__dirname, '../db/sql/enterprise_features.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('Applying database schema...');
    const { data, error } = await supabase.rpc('exec_sql', { sql: sqlContent });
    
    if (error) {
      console.error('Error applying schema:', error);
      process.exit(1);
    }
    
    console.log('✅ Database schema applied successfully!');
    console.log('Tables created:');
    console.log('- model_reviews');
    console.log('- model_comments');
    console.log('- comment_likes');
    console.log('- model_views');
    console.log('- Updated models table with new columns');
    console.log('- Updated profiles table with new columns');
    
  } catch (error) {
    console.error('Unexpected error:', error);
    process.exit(1);
  }
}

applySchema();
