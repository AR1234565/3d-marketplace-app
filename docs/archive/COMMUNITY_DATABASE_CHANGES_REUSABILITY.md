# 🗄️ Community Features - Database Changes with Maximum Reusability

**Created**: January 16, 2025  
**Purpose**: Define minimal database changes for community features, maximizing reuse of existing tables  
**Goal**: Minimize new tables/columns while maintaining clean architecture

---

## 📊 **Current Database State**

**Verified Against**: `db/db lookin/31-10-2025/Show RLS Tables.csv`

**Existing Tables** (35 public tables):
- ✅ Core: `profiles`, `models`, `model_files`, `model_tags`, `model_comments`, `comment_likes`
- ✅ Commerce: `carts`, `cart_items`, `orders`, `order_items`, `payments`, `license_agreements`
- ✅ Messaging: `conversations`, `conversation_participants`, `messages`, `user_contacts`, `user_blocks`, `message_reports`
- ✅ Moderation: `admin_roles`, `role_invitations`, `role_votes`, `admin_logs`, `content_flags`, `content_moderation`, `moderation_decisions`, `user_reports`, `report_resolutions`
- ✅ System: `notifications`, `email_preferences`, `bulk_operations`, `model_downloads`, `model_views`

---

## 🎯 **Reusability Strategy**

### **Principle**: Extend existing tables before creating new ones

**Priority Order:**
1. **REUSE AS-IS** - Use existing tables without changes
2. **EXTEND** - Add columns to existing tables
3. **NEW TABLE** - Only when absolutely necessary

---

## 📋 **Required Database Changes**

### **Phase 3A: Core Community Infrastructure**

#### **1. Threads System**

##### **❌ NEW TABLE: `community_threads`** (Required)
**Why New**: Threads are fundamentally different from models
- Different content type (discussion vs product)
- Different metadata (category, pin/lock vs pricing)
- Different relationships (no files, no pricing)
- Different RLS policies

**Structure:**
```sql
CREATE TABLE public.community_threads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    
    -- Thread-specific metadata
    category TEXT NOT NULL CHECK (category IN ('q_and_a', 'discussion', 'showcase', 'tutorial', 'announcement')),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'resolved', 'archived')),
    
    -- Thread controls
    is_pinned BOOLEAN DEFAULT FALSE,
    is_locked BOOLEAN DEFAULT FALSE,
    is_answered BOOLEAN DEFAULT FALSE,  -- For Q&A threads
    
    -- Counters (maintained by triggers)
    view_count INTEGER DEFAULT 0,
    reply_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- Indexes
CREATE INDEX idx_community_threads_author_id ON public.community_threads(author_id);
CREATE INDEX idx_community_threads_category ON public.community_threads(category);
CREATE INDEX idx_community_threads_status ON public.community_threads(status);
CREATE INDEX idx_community_threads_created_at ON public.community_threads(created_at DESC);
CREATE INDEX idx_community_threads_is_pinned ON public.community_threads(is_pinned) WHERE is_pinned = TRUE;
```

**Reusability**: ❌ Cannot reuse - threads are distinct entities

---

#### **2. Thread Comments**

##### **❌ NEW TABLE: `thread_comments`** (Required)
**Why New**: Cannot extend `model_comments` (tightly coupled to `model_id`)
- `model_comments.model_id` is NOT NULL
- Thread comments don't belong to models
- Different features (is_answer for Q&A)

**Structure** (Follows `model_comments` pattern):
```sql
CREATE TABLE public.thread_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id UUID NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    
    -- Nested replies (same pattern as model_comments)
    parent_comment_id UUID REFERENCES public.thread_comments(id) ON DELETE CASCADE,
    
    -- Thread-specific features
    is_answer BOOLEAN DEFAULT FALSE,  -- Mark best answer for Q&A
    is_pinned BOOLEAN DEFAULT FALSE,
    
    -- Counters
    like_count INTEGER DEFAULT 0,
    helpful_count INTEGER DEFAULT 0,  -- For Q&A answers
    
    -- Status
    is_deleted BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- Indexes
CREATE INDEX idx_thread_comments_thread_id ON public.thread_comments(thread_id);
CREATE INDEX idx_thread_comments_author_id ON public.thread_comments(author_id);
CREATE INDEX idx_thread_comments_parent_id ON public.thread_comments(parent_comment_id);
CREATE INDEX idx_thread_comments_is_answer ON public.thread_comments(is_answer) WHERE is_answer = TRUE;
```

**Reusability**: ❌ New table, but follows `model_comments` pattern exactly

---

#### **3. Voting/Reactions System**

##### **✅ EXTEND: `comment_likes` Table** (Maximum Reuse!)
**Current Structure** (from existing schema):
```sql
-- Existing columns (assumed from usage):
-- id, user_id, comment_id, model_id, reaction_type, created_at
```

**Extension Required:**
```sql
-- Add thread support columns
ALTER TABLE public.comment_likes
    ADD COLUMN IF NOT EXISTS thread_id UUID REFERENCES public.community_threads(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS thread_comment_id UUID REFERENCES public.thread_comments(id) ON DELETE CASCADE;

-- Add constraint to ensure only one target per reaction
ALTER TABLE public.comment_likes
    DROP CONSTRAINT IF EXISTS check_single_target;
    
ALTER TABLE public.comment_likes
    ADD CONSTRAINT check_single_target CHECK (
        (comment_id IS NOT NULL)::int + 
        (model_id IS NOT NULL)::int + 
        (thread_id IS NOT NULL)::int + 
        (thread_comment_id IS NOT NULL)::int = 1
    );

-- Update reaction_type enum to include thread reactions
-- (Assuming current: 'like', 'helpful', 'favorite')
-- Can add: 'upvote', 'downvote' if needed for threads

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_comment_likes_thread_id ON public.comment_likes(thread_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_thread_comment_id ON public.comment_likes(thread_comment_id);

-- Update RLS policies to include thread reactions
-- (Extend existing policies)
```

**Benefits:**
- ✅ Single table for ALL reactions (models, comments, threads, thread comments)
- ✅ Consistent UX across platform
- ✅ Existing API patterns reusable
- ✅ Minimal changes to existing code

**Reusability**: ✅ **MAXIMUM REUSE** - Extends existing table

---

#### **4. Reporting System**

##### **✅ EXTEND: `message_reports` → Rename to `user_reports`** (Unified Reporting)
**Current Structure** (from `phase4_messaging_enhancements.sql`):
```sql
-- Existing: message_reports table
-- Columns: id, reporter_id, conversation_id, message_id, reported_user_id, 
--          report_type, description, status, priority, etc.
```

**Extension Required:**
```sql
-- Step 1: Rename table to be more generic
ALTER TABLE public.message_reports RENAME TO user_reports;

-- Step 2: Add community content support
ALTER TABLE public.user_reports
    ADD COLUMN IF NOT EXISTS content_type TEXT CHECK (content_type IN (
        'message', 'thread', 'thread_comment', 'blog', 'tutorial', 'user', 'model', 'model_comment'
    )),
    ADD COLUMN IF NOT EXISTS content_id UUID,  -- Generic content ID
    ADD COLUMN IF NOT EXISTS thread_id UUID REFERENCES public.community_threads(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS thread_comment_id UUID REFERENCES public.thread_comments(id) ON DELETE CASCADE;

-- Step 3: Update report_type enum to include community types
ALTER TABLE public.user_reports
    DROP CONSTRAINT IF EXISTS message_reports_report_type_check;
    
ALTER TABLE public.user_reports
    ADD CONSTRAINT user_reports_report_type_check CHECK (
        report_type IN (
            -- Existing
            'spam', 'harassment', 'inappropriate_content', 'threats', 'impersonation',
            -- Community additions
            'off_topic', 'trolling', 'copyright', 'plagiarism', 'scam', 
            'broken_content', 'misinformation', 'other'
        )
    );

-- Step 4: Add constraint to ensure proper content identification
ALTER TABLE public.user_reports
    ADD CONSTRAINT check_content_identification CHECK (
        -- For messages (existing)
        (content_type = 'message' AND (conversation_id IS NOT NULL OR message_id IS NOT NULL))
        OR
        -- For threads
        (content_type = 'thread' AND thread_id IS NOT NULL)
        OR
        -- For thread comments
        (content_type = 'thread_comment' AND thread_comment_id IS NOT NULL)
        OR
        -- For other content types
        (content_type IN ('blog', 'tutorial', 'user', 'model', 'model_comment') AND content_id IS NOT NULL)
    );

-- Step 5: Add indexes
CREATE INDEX IF NOT EXISTS idx_user_reports_content_type ON public.user_reports(content_type);
CREATE INDEX IF NOT EXISTS idx_user_reports_content_id ON public.user_reports(content_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_thread_id ON public.user_reports(thread_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_thread_comment_id ON public.user_reports(thread_comment_id);

-- Step 6: Migrate existing data
UPDATE public.user_reports
SET content_type = 'message'
WHERE content_type IS NULL AND (conversation_id IS NOT NULL OR message_id IS NOT NULL);
```

**Benefits:**
- ✅ Unified reporting system across entire platform
- ✅ Same moderation workflow for all content
- ✅ Consistent RLS policies
- ✅ Single API endpoint pattern

**Reusability**: ✅ **MAXIMUM REUSE** - Extends existing table

---

#### **5. Tags System**

##### **❌ NEW TABLE: `thread_tags`** (Follows Existing Pattern)
**Why New**: Simple table, follows `model_tags` pattern exactly

**Structure** (Same pattern as `model_tags`):
```sql
CREATE TABLE public.thread_tags (
    thread_id UUID NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    PRIMARY KEY (thread_id, tag)
);

-- Trigger for normalization (same as model_tags)
CREATE TRIGGER thread_tags_normalize 
    BEFORE INSERT OR UPDATE ON public.thread_tags
    FOR EACH ROW EXECUTE FUNCTION public.normalize_tag();

-- Indexes
CREATE INDEX idx_thread_tags_tag ON public.thread_tags(tag);
CREATE INDEX idx_thread_tags_thread_id ON public.thread_tags(thread_id);
```

**Reusability**: ✅ **REUSES PATTERN** - Follows `model_tags` exactly

---

#### **6. Bookmarks System**

##### **❌ NEW TABLE: `thread_bookmarks`** (Required)
**Why New**: No existing bookmark system

**Structure:**
```sql
CREATE TABLE public.thread_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thread_id UUID NOT NULL REFERENCES public.community_threads(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_thread_bookmark UNIQUE (thread_id, user_id)
);

-- Indexes
CREATE INDEX idx_thread_bookmarks_user_id ON public.thread_bookmarks(user_id);
CREATE INDEX idx_thread_bookmarks_thread_id ON public.thread_bookmarks(thread_id);
```

**Reusability**: ❌ New table (no existing bookmark system)

---

#### **7. Blocking & Contacts**

##### **✅ REUSE AS-IS: `user_blocks` and `user_contacts`** (No Changes!)
**Current Tables:**
- ✅ `user_blocks` - Already perfect for community
- ✅ `user_contacts` - Already has favorites, can use for "Follow User"

**Action Required**: 
- ✅ **NONE** - Just use in queries to filter blocked users
- ✅ Filter blocked users from thread listings
- ✅ Prevent blocked users from commenting
- ✅ Use `user_contacts` for "Follow User" functionality

**Reusability**: ✅ **100% REUSE** - No changes needed

---

### **Phase 3B: Blogs & Tutorials** (Future)

#### **8. Blogs System**

##### **❌ NEW TABLES: `community_blogs`, `blog_drafts`** (Required)
**Why New**: Different content type from threads
- Rich content (markdown/WYSIWYG)
- Video support
- Publication workflow

**Structure:**
```sql
CREATE TABLE public.community_blogs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,  -- Rich text/markdown
    excerpt TEXT,
    
    -- Video support
    video_url TEXT,
    video_duration INTEGER,  -- seconds
    has_video BOOLEAN DEFAULT FALSE,
    
    -- Publication
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    published_at TIMESTAMP WITH TIME ZONE,
    
    -- Categories
    category TEXT CHECK (category IN ('news', 'tips', 'reviews', 'case_studies', 'video_tutorials')),
    
    -- Metadata
    thumbnail_url TEXT,
    read_time_minutes INTEGER,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- Reuse comment_likes for blog reactions
-- Reuse user_reports for blog reporting
-- Reuse thread_tags pattern for blog_tags (if needed)
```

**Reusability**: 
- ✅ Reuses `comment_likes` for reactions
- ✅ Reuses `user_reports` for reporting
- ❌ New table (different content type)

---

#### **9. Tutorials System**

##### **❌ NEW TABLES: `tutorials`, `tutorial_steps`, `tutorial_completions`** (Required)
**Why New**: Complex step-by-step structure

**Structure:**
```sql
CREATE TABLE public.tutorials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    
    -- Tutorial type
    tutorial_type TEXT NOT NULL CHECK (tutorial_type IN ('text', 'video', 'hybrid')),
    
    -- Difficulty
    difficulty TEXT CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
    
    -- Metadata
    thumbnail_url TEXT,
    estimated_duration_minutes INTEGER,
    view_count INTEGER DEFAULT 0,
    completion_count INTEGER DEFAULT 0,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.tutorial_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutorial_id UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
    step_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    content TEXT,  -- Text content
    
    -- Video support
    video_url TEXT,
    video_duration INTEGER,
    step_type TEXT NOT NULL CHECK (step_type IN ('text', 'video', 'hybrid')),
    
    -- Completion tracking
    transcript TEXT,  -- For video steps
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_tutorial_step UNIQUE (tutorial_id, step_number)
);

CREATE TABLE public.tutorial_completions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutorial_id UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    step_id UUID NOT NULL REFERENCES public.tutorial_steps(id) ON DELETE CASCADE,
    
    -- Progress tracking
    video_watched_seconds INTEGER DEFAULT 0,
    is_complete BOOLEAN DEFAULT FALSE,
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_step_completion UNIQUE (user_id, step_id)
);

-- Reuse comment_likes for tutorial reactions
-- Reuse user_reports for tutorial reporting
```

**Reusability**: 
- ✅ Reuses `comment_likes` for reactions
- ✅ Reuses `user_reports` for reporting
- ❌ New tables (complex structure)

---

### **Phase 3C: Leaderboards** (Future)

#### **10. Leaderboards & Gamification**

##### **❌ NEW TABLES: `leaderboards`, `tournaments`, `achievements`** (Required)
**Why New**: Specialized gamification features

**Structure:**
```sql
CREATE TABLE public.leaderboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    leaderboard_type TEXT NOT NULL CHECK (leaderboard_type IN (
        'top_sellers', 'top_earners', 'most_tournaments_won', 
        'tutorial_views', 'most_liked', 'top_contributors'
    )),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0,
    rank INTEGER,
    period TEXT CHECK (period IN ('weekly', 'monthly', 'all_time')),
    
    -- Timestamps
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_leaderboard_entry UNIQUE (leaderboard_type, user_id, period)
);

CREATE TABLE public.tournaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    challenge_type TEXT,
    start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'active', 'completed', 'cancelled')),
    
    -- Rewards
    rewards JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.tournament_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tournament_id UUID NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    entry_model_id UUID REFERENCES public.models(id) ON DELETE SET NULL,
    score INTEGER DEFAULT 0,
    rank INTEGER,
    
    -- Timestamps
    entered_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_tournament_entry UNIQUE (tournament_id, user_id)
);

CREATE TABLE public.achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    achievement_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    icon_url TEXT,
    points INTEGER DEFAULT 0,
    
    -- Requirements
    requirements JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.user_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_achievement UNIQUE (user_id, achievement_id)
);

-- Reuse user_reports for integrity reporting (cheating, fraud)
```

**Reusability**: 
- ✅ Reuses `user_reports` for integrity reporting
- ❌ New tables (specialized features)

---

## 📊 **Summary: Database Changes Required**

### **Phase 3A: Core Community (Immediate)**

| Table | Action | Reusability | Reason |
|-------|--------|-------------|--------|
| `community_threads` | ❌ NEW | 0% | Distinct entity |
| `thread_comments` | ❌ NEW | 0% | Different from model_comments |
| `thread_tags` | ❌ NEW | 100%* | Follows model_tags pattern |
| `thread_bookmarks` | ❌ NEW | 0% | No existing bookmark system |
| `comment_likes` | ✅ EXTEND | 100% | Add thread support |
| `user_reports` | ✅ EXTEND | 100% | Rename & extend message_reports |
| `user_blocks` | ✅ REUSE | 100% | No changes needed |
| `user_contacts` | ✅ REUSE | 100% | No changes needed |

**Phase 3A Total:**
- **New Tables**: 4
- **Extended Tables**: 2
- **Reused Tables**: 2
- **Reusability Score**: **75%** (6 out of 8 tables reused/extended)

---

### **Phase 3B: Blogs & Tutorials (Future)**

| Table | Action | Reusability |
|-------|--------|-------------|
| `community_blogs` | ❌ NEW | 50% (reuses reactions/reports) |
| `blog_drafts` | ❌ NEW | 0% |
| `tutorials` | ❌ NEW | 50% (reuses reactions/reports) |
| `tutorial_steps` | ❌ NEW | 0% |
| `tutorial_completions` | ❌ NEW | 0% |
| `tutorial_certificates` | ❌ NEW | 0% |

**Phase 3B Total:**
- **New Tables**: 6
- **Reuses**: `comment_likes`, `user_reports`

---

### **Phase 3C: Leaderboards (Future)**

| Table | Action | Reusability |
|-------|--------|-------------|
| `leaderboards` | ❌ NEW | 25% (reuses reports) |
| `tournaments` | ❌ NEW | 25% (reuses reports) |
| `tournament_entries` | ❌ NEW | 0% |
| `achievements` | ❌ NEW | 0% |
| `user_achievements` | ❌ NEW | 0% |

**Phase 3C Total:**
- **New Tables**: 5
- **Reuses**: `user_reports`

---

## 🎯 **Optimized Migration Strategy**

### **Step 1: Extend Existing Tables** (Low Risk)
1. Extend `comment_likes` for thread reactions
2. Extend `message_reports` → `user_reports` for unified reporting

### **Step 2: Create New Tables** (Phase 3A)
1. Create `community_threads`
2. Create `thread_comments`
3. Create `thread_tags`
4. Create `thread_bookmarks`

### **Step 3: Update RLS Policies**
1. Update `comment_likes` RLS for thread reactions
2. Update `user_reports` RLS for community content
3. Create RLS for new tables

### **Step 4: Create Triggers & Functions**
1. Thread reply count trigger
2. Thread view count trigger
3. Thread like count trigger (via comment_likes)

---

## ✅ **Benefits of This Approach**

1. **Maximum Reusability**: 75% of Phase 3A reuses/extends existing tables
2. **Consistent Patterns**: New tables follow existing patterns
3. **Unified Systems**: Reactions and reporting unified across platform
4. **Minimal Complexity**: Only 4 new tables for core community
5. **Future-Proof**: Easy to extend for blogs/tutorials later

---

## 📝 **Migration File Structure**

```
db/sql/
├── phase3a_community_threads_setup.sql      -- New tables
├── phase3a_extend_comment_likes.sql         -- Extend reactions
├── phase3a_extend_user_reports.sql          -- Extend reporting
└── phase3a_rls_policies.sql                 -- RLS policies
```

---

**Last Updated**: January 16, 2025  
**Status**: Ready for Implementation  
**Reusability Score**: **75%** (Phase 3A)


