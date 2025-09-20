# Database Schema Fix Documentation

## Overview
This document outlines the comprehensive fix applied to resolve console errors and merge review functionality into the comments system.

## Problem Summary
- **500 Internal Server Error** for `/api/models/[id]/reviews` and `/api/models/[id]/comments`
- **404 Not Found** for `/api/models/[id]/download`
- **"Model not found"** errors in download tracking
- **Schema mismatches** between API expectations and database structure

## Root Causes Identified
1. **Multiple conflicting SQL migrations** applied at different times
2. **Foreign key constraints** referencing wrong tables
3. **Missing database tables** and columns
4. **Inconsistent column naming** between migrations
5. **Models not set to LIVE by default**

## Solution Applied

### 1. Merged Reviews into Comments
- **Kept**: `model_comments` table as the main table
- **Added**: Review-specific columns (`rating`, `title`, `is_verified_purchase`, `helpful_votes`)
- **Dropped**: `model_reviews` table entirely
- **Result**: Single table handling both reviews and comments

### 2. Fixed Models Table
- **Added**: `status` column with default 'LIVE'
- **Added**: `owner_id` column with proper foreign key
- **Updated**: All existing models to 'LIVE' status
- **Result**: Models are now live by default

### 3. Created Required Functions
- **`is_model_published()`**: Checks if model status is 'LIVE'
- **`increment_model_downloads()`**: Tracks download counts
- **Result**: Proper model publishing and download tracking

### 4. Fixed RLS Policies
- **Cleaned**: Conflicting Row Level Security policies
- **Created**: Clean, non-conflicting policies for `model_comments`
- **Result**: Proper security without conflicts

## Final Schema Structure

### `model_comments` Table
```sql
- id (uuid, primary key)
- model_id (uuid, foreign key to models.id)
- user_id (uuid, foreign key to profiles.id)
- parent_comment_id (uuid, nullable, for threading)
- content (text, required)
- rating (integer, nullable, 1-5 for reviews)
- title (text, nullable, for reviews)
- is_verified_purchase (boolean, nullable, for reviews)
- helpful_votes (integer, nullable, for reviews)
- is_pinned (boolean, default false)
- is_deleted (boolean, default false)
- likes_count (integer, default 0)
- created_at (timestamp, default now())
- updated_at (timestamp, default now())
```

### `models` Table
```sql
- id (uuid, primary key)
- title (text, required)
- description (text, nullable)
- price_cents (integer, nullable)
- status (text, default 'LIVE', check constraint)
- owner_id (uuid, foreign key to profiles.id)
- downloads (integer, default 0)
- polygon_count (integer, default 0)
- currency (text, default 'USD')
- price (numeric, computed from price_cents)
- average_rating (numeric, default 0)
- total_ratings (integer, default 0)
- total_comments (integer, default 0)
- view_count (integer, default 0)
- last_updated (timestamp, default now())
- created_at (timestamp, default now())
```

## Frontend Implementation Logic

### Distinguishing Reviews vs Comments
```typescript
interface ModelComment {
  id: string;
  content: string;
  rating?: number; // 1-5 for reviews, undefined for comments
  title?: string; // For reviews only
  is_verified_purchase?: boolean; // For reviews only
  helpful_votes?: number; // For reviews only
  parent_comment_id?: string; // For threaded discussions
  // ... other fields
}

// Frontend logic
const isReview = (comment: ModelComment) => 
  comment.rating !== null && comment.rating !== undefined;

const isComment = (comment: ModelComment) => 
  comment.rating === null || comment.rating === undefined;
```

### API Endpoints
- **GET** `/api/models/[id]/reviews` - Returns only reviews (comments with ratings)
- **POST** `/api/models/[id]/reviews` - Creates a review (with rating)
- **GET** `/api/models/[id]/comments` - Returns only comments (no ratings)
- **POST** `/api/models/[id]/comments` - Creates a comment (no rating)
- **GET** `/api/models/[id]/interactions` - Returns both reviews and comments (unified endpoint)
- **POST** `/api/models/[id]/interactions` - Creates review or comment (unified endpoint)
- **GET** `/api/models/[id]/download` - Downloads model files
- **POST** `/api/models/[id]/download` - Tracks download with analytics

## Verification Results

### ✅ All Tests Passed
1. **`model_comments` table**: Has all required columns including review-specific ones
2. **`model_reviews` table**: Successfully dropped (exists = false)
3. **`models` table**: Has all required columns (`status`, `owner_id`, `downloads`, `last_updated`)
4. **All models**: Set to 'LIVE' status by default (9/9 models verified)

## Files Modified

### Database Files
- **Created**: `db/sql/merge_reviews_into_comments.sql` - Final migration
- **Deleted**: `db/sql/fix_foreign_key_issues.sql` - Conflicting file
- **Deleted**: `db/sql/enterprise_features.sql` - Conflicting file
- **Deleted**: `db/sql/add_missing_columns.sql` - Conflicting file

### API Files
- **Modified**: `app/api/models/[id]/reviews/route.ts` - Updated to use `model_comments` table, fixed column names
- **Modified**: `app/api/models/[id]/comments/route.ts` - Added model existence check
- **Modified**: `app/api/models/[id]/download/route.ts` - Improved error handling
- **Created**: `app/api/models/[id]/interactions/route.ts` - Unified endpoint for reviews and comments
- **Modified**: `components/model-reviews.tsx` - Updated to use `content` instead of `comment`
- **Modified**: `lib/types.ts` - Updated `ModelReview` type to use `content` field

## Expected Results

After applying this fix:
- ✅ No more 500 errors for reviews/comments
- ✅ No more 404 errors for downloads
- ✅ No more "Model not found" errors
- ✅ Download tracking works correctly
- ✅ Models are live by default
- ✅ Single table for reviews and comments
- ✅ Threaded comment support
- ✅ Industry-standard review system

## Testing Checklist

- [ ] Model page loads without console errors
- [ ] Reviews section displays correctly
- [ ] Comments section displays correctly
- [ ] Download button works without errors
- [ ] New models are created with 'LIVE' status
- [ ] Review submission works (with rating)
- [ ] Comment submission works (without rating)
- [ ] Threaded replies work
- [ ] Download tracking increments correctly

## Future Considerations

1. **Review Moderation**: Consider adding approval workflows for reviews
2. **Analytics**: Enhanced download and view tracking
3. **Performance**: Index optimization for large datasets
4. **Compliance**: GDPR/CCPA compliance for user data
5. **Scaling**: Consider read replicas for high traffic

## Troubleshooting

If issues persist:
1. Check browser console for remaining errors
2. Verify database connection and credentials
3. Ensure all RLS policies are correctly applied
4. Test with different model IDs
5. Check server logs for specific error messages

## Support

For any issues or questions regarding this database schema fix, refer to:
- This documentation
- The migration file: `db/sql/merge_reviews_into_comments.sql`
- The verification queries in the migration file
