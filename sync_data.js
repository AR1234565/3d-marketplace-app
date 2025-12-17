// Node.js script to sync data from live Supabase to local
// Usage: node sync_data.js
// 
// Setup:
// 1. Get your live Supabase service role key from Dashboard → Settings → API
// 2. Set environment variables or update the values below
// 3. Make sure local Supabase is running (Docker containers)

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Try to load .env file if dotenv is installed
try {
  require('dotenv').config();
} catch (e) {
  // dotenv not installed, that's okay
}

// Configuration - UPDATE THESE VALUES or set as environment variables
const LIVE_SUPABASE_URL = process.env.LIVE_SUPABASE_URL || 'https://abwoinsnezjckwwndwld.supabase.co';
const LIVE_SUPABASE_KEY = process.env.LIVE_SUPABASE_KEY || 'YOUR_LIVE_SERVICE_ROLE_KEY_HERE';
const LOCAL_SUPABASE_URL = process.env.LOCAL_SUPABASE_URL || 'http://localhost:54321';
const LOCAL_SUPABASE_KEY = process.env.LOCAL_SUPABASE_KEY || 'YOUR_LOCAL_SERVICE_ROLE_KEY_HERE';

const liveClient = createClient(LIVE_SUPABASE_URL, LIVE_SUPABASE_KEY);
const localClient = createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_KEY);

// List of tables to sync (add more as needed)
const TABLES_TO_SYNC = [
  'profiles',
  'models',
  'model_files',
  'model_comments',
  'comment_likes',
  'model_downloads',
  'model_views',
  'model_tags',
  // Add other tables here
];

async function syncTable(tableName) {
  console.log(`\n📥 Syncing ${tableName}...`);
  
  try {
    // Fetch all data from live
    const { data: liveData, error: fetchError } = await liveClient
      .from(tableName)
      .select('*');
    
    if (fetchError) {
      console.error(`❌ Error fetching ${tableName}:`, fetchError.message);
      return;
    }
    
    if (!liveData || liveData.length === 0) {
      console.log(`   ⚠️  No data in ${tableName}`);
      return;
    }
    
    console.log(`   Found ${liveData.length} rows`);
    
    // Delete existing data in local (optional - comment out if you want to keep local data)
    // await localClient.from(tableName).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    
    // Insert data into local
    // Insert in batches to avoid timeouts
    const batchSize = 100;
    for (let i = 0; i < liveData.length; i += batchSize) {
      const batch = liveData.slice(i, i + batchSize);
      const { error: insertError } = await localClient
        .from(tableName)
        .upsert(batch, { onConflict: 'id' });
      
      if (insertError) {
        console.error(`   ❌ Error inserting batch ${i / batchSize + 1}:`, insertError.message);
      } else {
        console.log(`   ✅ Inserted batch ${i / batchSize + 1} (${batch.length} rows)`);
      }
    }
    
    console.log(`   ✨ ${tableName} sync complete!`);
    
  } catch (error) {
    console.error(`   ❌ Error syncing ${tableName}:`, error.message);
  }
}

async function syncAll() {
  console.log('🔄 Starting data sync from live to local Supabase...\n');
  console.log(`Live: ${LIVE_SUPABASE_URL}`);
  console.log(`Local: ${LOCAL_SUPABASE_URL}\n`);
  
  // Check connections
  console.log('🔍 Checking connections...');
  
  const { data: liveTables, error: liveError } = await liveClient
    .from('profiles')
    .select('count')
    .limit(1);
  
  if (liveError && !liveError.message.includes('relation')) {
    console.error('❌ Cannot connect to live Supabase:', liveError.message);
    console.log('\n💡 Make sure you have:');
    console.log('   - LIVE_SUPABASE_URL set correctly');
    console.log('   - LIVE_SUPABASE_KEY (service role key) set correctly');
    return;
  }
  
  const { data: localTables, error: localError } = await localClient
    .from('profiles')
    .select('count')
    .limit(1);
  
  if (localError && !localError.message.includes('relation')) {
    console.error('❌ Cannot connect to local Supabase:', localError.message);
    console.log('\n💡 Make sure your local Supabase is running:');
    console.log('   - Docker containers are up');
    console.log('   - Database is accessible on port 54322');
    return;
  }
  
  console.log('✅ Connections OK\n');
  
  // Sync each table
  for (const table of TABLES_TO_SYNC) {
    await syncTable(table);
  }
  
  console.log('\n✨ Sync complete!');
  console.log('\n📝 Note: This script only syncs data, not schema.');
  console.log('   Run setup_local_database.sql first to create tables.');
}

// Run sync
syncAll().catch(console.error);

