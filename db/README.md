# Database Schema Documentation

## Current Schema Files

The following SQL files in `db/sql/` represent the current database schema:

### 1. `phase_a_v3_additive.sql`
- Initial database schema setup
- Defines `model_file_type` enum
- Adds columns to `model_files` and `models` tables
- Creates indexes for performance
- Sets up triggers for `model_tags`

### 2. `merge_reviews_into_comments.sql`
- **Critical schema fix** - merges reviews into comments
- Drops `model_reviews` table
- Adds review-specific columns to `model_comments`
- Adds `status` and `owner_id` to `models` table
- Creates `is_model_published` and `increment_model_downloads` functions
- Establishes RLS policies for `model_comments`

### 3. `phase1_rls_policies.sql`
- Creates RLS policies for `comment_likes` table
- Ensures users can only manage their own reaction rows
- Enables public read access for likes data

## Archived Files

The following files have been archived in `db/archive/` as they are no longer needed:

- `fix_all_issues.sql` - Old comprehensive fix file
- `fix_foreign_keys_properly.sql` - Old foreign key fixes
- `fix_models_rls.sql` - Old RLS fixes
- `fix_rls_security.sql` - Old security fixes
- `incremental_downloads.sql` - Old incremental download tracking
- `add_missing_user_fkeys.sql` - Old foreign key additions
- `apply-database-fixes.js` - One-time fix script
- `apply-schema.js` - One-time schema script
- `fix-console-errors.js` - One-time error fix script

## Database Tables

### Core Tables
- **`profiles`** - User profiles and settings
- **`models`** - 3D model metadata and status
- **`model_files`** - Model file storage references
- **`model_comments`** - Comments and reviews (merged table)
- **`comment_likes`** - Polymorphic reactions (likes, helpful, favorites)
- **`model_downloads`** - Download tracking and analytics
- **`model_views`** - View analytics

### Key Features
- **Polymorphic Reactions**: `comment_likes` table handles multiple reaction types
- **Row Level Security**: RLS policies protect user data
- **Automatic Counters**: Triggers maintain favorite counts and metrics
- **File Management**: Secure file storage with signed URLs

## Migration Order

When setting up a new database, run the SQL files in this order:

1. `phase_a_v3_additive.sql`
2. `merge_reviews_into_comments.sql`
3. `phase1_rls_policies.sql`

## Security

- All tables have appropriate RLS policies
- Users can only access their own data
- Public read access where appropriate
- Secure file access through signed URLs

## Maintenance

- Archived files preserve migration history
- Current schema files represent production state
- All fixes have been consolidated into current schema
- No additional migrations needed for current functionality
