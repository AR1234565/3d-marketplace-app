-- ============================================
-- PHASE 3B & 3C: Blogs, Tutorials, Leaderboards
-- Maximum Reusability Approach
-- Based on: db/db lookin/13-11-2025 schema
-- 
-- This script includes:
-- 1. New tables for Blogs, Tutorials, and Leaderboards
-- 2. Moderation tracking additions to existing community_threads and thread_comments
-- 3. User tracking and foreign key enforcement for all community content
-- 4. Auto-moderation triggers for all community content types
-- 
-- MODERATION WORKFLOW: FLAG-BASED (POST-MODERATION)
-- - Content is published IMMEDIATELY when created
-- - Moderation entries are created automatically for review
-- - Content stays LIVE unless moderator rejects it
-- - Only content with moderation_status = 'rejected' is hidden
-- - RLS policies filter out rejected content from public view
-- ============================================

-- ============================================
-- 0. FIX CONTENT_MODERATION TABLE FOR MULTIPLE CONTENT TYPES
-- ============================================
-- Update content_moderation table to support threads, blogs, tutorials, etc.

-- Step 1: Add new columns for flexible content type support
ALTER TABLE public.content_moderation
    ADD COLUMN IF NOT EXISTS content_type TEXT,
    ADD COLUMN IF NOT EXISTS content_id UUID;

-- Step 2: Migrate existing data (model_id -> content_id with content_type = 'model')
-- Only if model_id column exists
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'content_moderation' 
        AND column_name = 'model_id'
    ) THEN
        UPDATE public.content_moderation
        SET content_type = 'model',
            content_id = model_id
        WHERE content_type IS NULL AND model_id IS NOT NULL;
        
        -- Step 3: Make model_id nullable for backward compatibility
        ALTER TABLE public.content_moderation
            ALTER COLUMN model_id DROP NOT NULL;
    END IF;
END $$;

-- Step 4: Add/update check constraint for content_type
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_content_type_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_content_type_check;
    END IF;
END $$;

ALTER TABLE public.content_moderation
    ADD CONSTRAINT content_moderation_content_type_check CHECK (
        content_type IS NULL OR content_type IN (
            'model', 'thread', 'thread_comment', 'blog', 'tutorial'
        )
    );

-- Step 5: Add constraint to ensure content_id is set (or model_id if it exists)
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_content_reference_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_content_reference_check;
    END IF;
END $$;

-- Add constraint based on whether model_id exists
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = 'content_moderation' 
        AND column_name = 'model_id'
    ) THEN
        -- If model_id exists, allow either model_id or content_id
        ALTER TABLE public.content_moderation
            ADD CONSTRAINT content_moderation_content_reference_check CHECK (
                (model_id IS NOT NULL) OR (content_id IS NOT NULL)
            );
    ELSE
        -- If model_id doesn't exist, only require content_id
        ALTER TABLE public.content_moderation
            ADD CONSTRAINT content_moderation_content_reference_check CHECK (
                content_id IS NOT NULL
            );
    END IF;
END $$;

-- Step 6: Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_type ON public.content_moderation(content_type);
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_id ON public.content_moderation(content_id);
CREATE INDEX IF NOT EXISTS idx_content_moderation_content_type_id ON public.content_moderation(content_type, content_id);

-- Step 7: Update status constraint to include 'flagged'
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'content_moderation_status_check' 
        AND conrelid = 'public.content_moderation'::regclass
    ) THEN
        ALTER TABLE public.content_moderation DROP CONSTRAINT content_moderation_status_check;
    END IF;
END $$;

ALTER TABLE public.content_moderation
    ADD CONSTRAINT content_moderation_status_check CHECK (
        status IN ('pending', 'under_review', 'approved', 'rejected', 'changes_requested', 'flagged')
    );

-- ============================================
-- 1. BLOGS SYSTEM
-- ============================================

-- 1.1 Community Blogs Table
CREATE TABLE IF NOT EXISTS public.community_blogs (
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
    
    -- Moderation tracking (flag-based: content is live by default, only hidden if rejected)
    moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
    moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- 1.2 Blog Tags (reuse thread_tags pattern)
CREATE TABLE IF NOT EXISTS public.blog_tags (
    blog_id UUID NOT NULL REFERENCES public.community_blogs(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    PRIMARY KEY (blog_id, tag)
);

-- 1.3 Blog Bookmarks (reuse thread_bookmarks pattern)
CREATE TABLE IF NOT EXISTS public.blog_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    blog_id UUID NOT NULL REFERENCES public.community_blogs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_blog_bookmark UNIQUE (blog_id, user_id)
);

-- ============================================
-- 2. TUTORIALS SYSTEM
-- ============================================

-- 2.1 Tutorials Table
CREATE TABLE IF NOT EXISTS public.tutorials (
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
    like_count INTEGER DEFAULT 0,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    
    -- Moderation tracking (flag-based: content is live by default, only hidden if rejected)
    moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
    moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- 2.2 Tutorial Steps
CREATE TABLE IF NOT EXISTS public.tutorial_steps (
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

-- 2.3 Tutorial Completions
CREATE TABLE IF NOT EXISTS public.tutorial_completions (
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

-- 2.4 Tutorial Tags (reuse pattern)
CREATE TABLE IF NOT EXISTS public.tutorial_tags (
    tutorial_id UUID NOT NULL REFERENCES public.tutorials(id) ON DELETE CASCADE,
    tag TEXT NOT NULL,
    PRIMARY KEY (tutorial_id, tag)
);

-- ============================================
-- 3. LEADERBOARDS & GAMIFICATION
-- ============================================

-- 3.1 Leaderboards (calculated/denormalized data)
CREATE TABLE IF NOT EXISTS public.leaderboards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    leaderboard_type TEXT NOT NULL CHECK (leaderboard_type IN (
        'top_sellers', 'top_earners', 'most_tournaments_won', 
        'tutorial_views', 'most_liked', 'top_contributors',
        'thread_contributors', 'blog_authors'
    )),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0,
    rank INTEGER,
    period TEXT CHECK (period IN ('weekly', 'monthly', 'all_time')),
    
    -- Timestamps
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_leaderboard_entry UNIQUE (leaderboard_type, user_id, period)
);

-- 3.2 Tournaments
CREATE TABLE IF NOT EXISTS public.tournaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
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
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- 3.3 Tournament Entries
CREATE TABLE IF NOT EXISTS public.tournament_entries (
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

-- 3.4 Achievements
CREATE TABLE IF NOT EXISTS public.achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    achievement_type TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    icon_url TEXT,
    points INTEGER DEFAULT 0,
    
    -- Requirements
    requirements JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- 3.5 User Achievements
CREATE TABLE IF NOT EXISTS public.user_achievements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    achievement_id UUID NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
    earned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_achievement UNIQUE (user_id, achievement_id)
);

-- ============================================
-- 4. EXTEND EXISTING COMMUNITY TABLES FOR TRACKING & MODERATION
-- ============================================

-- 4.0 Add moderation tracking to existing community_threads table
-- Flag-based moderation: content is live by default, only hidden if rejected
ALTER TABLE public.community_threads
    ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
    ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMP WITH TIME ZONE;

-- Create indexes for moderation tracking on threads
CREATE INDEX IF NOT EXISTS idx_community_threads_moderation_status ON public.community_threads(moderation_status);
CREATE INDEX IF NOT EXISTS idx_community_threads_moderated_by ON public.community_threads(moderated_by);

-- 4.0.1 Add moderation tracking to existing thread_comments table
-- Flag-based moderation: content is live by default, only hidden if rejected
ALTER TABLE public.thread_comments
    ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'flagged')),
    ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMP WITH TIME ZONE;

-- Create indexes for moderation tracking on comments
CREATE INDEX IF NOT EXISTS idx_thread_comments_moderation_status ON public.thread_comments(moderation_status);
CREATE INDEX IF NOT EXISTS idx_thread_comments_moderated_by ON public.thread_comments(moderated_by);

-- 4.0.2 Ensure author_id foreign keys exist and reference profiles
-- Check if foreign key exists by checking constraint on the column, if not add it
DO $$ 
BEGIN
    -- Check and add FK for community_threads.author_id if missing
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
        WHERE t.relname = 'community_threads'
        AND t.relnamespace = 'public'::regnamespace
        AND a.attname = 'author_id'
        AND c.contype = 'f'
        AND c.confrelid = 'public.profiles'::regclass
    ) THEN
        ALTER TABLE public.community_threads
            ADD CONSTRAINT community_threads_author_id_fkey 
            FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
    
    -- Check and add FK for thread_comments.author_id if missing
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
        WHERE t.relname = 'thread_comments'
        AND t.relnamespace = 'public'::regnamespace
        AND a.attname = 'author_id'
        AND c.contype = 'f'
        AND c.confrelid = 'public.profiles'::regclass
    ) THEN
        ALTER TABLE public.thread_comments
            ADD CONSTRAINT thread_comments_author_id_fkey 
            FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 4.0.3 Add triggers to auto-create content_moderation entries for threads
-- Flag-based: Content is published immediately, moderation entry created for review
CREATE OR REPLACE FUNCTION handle_thread_create_for_moderation()
RETURNS TRIGGER AS $$
BEGIN
    -- When thread is created, create moderation entry for review (content is already live)
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'thread' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'thread',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for thread moderation (on insert - content is immediately live)
DROP TRIGGER IF EXISTS on_thread_create_for_moderation ON public.community_threads;
CREATE TRIGGER on_thread_create_for_moderation
    AFTER INSERT ON public.community_threads
    FOR EACH ROW EXECUTE FUNCTION handle_thread_create_for_moderation();

-- 4.0.4 Add triggers to auto-create content_moderation entries for thread comments
-- Flag-based: Content is published immediately, moderation entry created for review
CREATE OR REPLACE FUNCTION handle_thread_comment_for_moderation()
RETURNS TRIGGER AS $$
BEGIN
    -- When comment is created, create moderation entry for review (content is already live)
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'thread_comment' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'thread_comment',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for thread comment moderation (on insert - content is immediately live)
DROP TRIGGER IF EXISTS on_thread_comment_create_for_moderation ON public.thread_comments;
CREATE TRIGGER on_thread_comment_create_for_moderation
    AFTER INSERT ON public.thread_comments
    FOR EACH ROW EXECUTE FUNCTION handle_thread_comment_for_moderation();

-- ============================================
-- 4.1 EXTEND EXISTING TABLES FOR REUSABILITY (Blogs/Tutorials)
-- ============================================

-- 4.1 Extend comment_likes for blogs and tutorials
ALTER TABLE public.comment_likes
    ADD COLUMN IF NOT EXISTS blog_id UUID REFERENCES public.community_blogs(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS tutorial_id UUID REFERENCES public.tutorials(id) ON DELETE CASCADE;

-- Update constraint to allow blogs and tutorials
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'check_single_target' 
        AND conrelid = 'public.comment_likes'::regclass
    ) THEN
        ALTER TABLE public.comment_likes DROP CONSTRAINT check_single_target;
    END IF;
END $$;

ALTER TABLE public.comment_likes
    ADD CONSTRAINT check_single_target CHECK (
        (comment_id IS NOT NULL)::int + 
        (model_id IS NOT NULL)::int + 
        (thread_id IS NOT NULL)::int + 
        (thread_comment_id IS NOT NULL)::int +
        (blog_id IS NOT NULL)::int +
        (tutorial_id IS NOT NULL)::int = 1
    );

-- 4.2 Extend user_reports for blogs and tutorials
ALTER TABLE public.user_reports
    ADD COLUMN IF NOT EXISTS blog_id UUID REFERENCES public.community_blogs(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS tutorial_id UUID REFERENCES public.tutorials(id) ON DELETE CASCADE;

-- Update content_type constraint
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'user_reports_content_type_check' 
        AND conrelid = 'public.user_reports'::regclass
    ) THEN
        ALTER TABLE public.user_reports DROP CONSTRAINT user_reports_content_type_check;
    END IF;
END $$;

ALTER TABLE public.user_reports
    ADD CONSTRAINT user_reports_content_type_check CHECK (
        content_type IS NULL OR content_type IN (
            'message', 'thread', 'thread_comment', 'blog', 'tutorial', 'user', 'model', 'model_comment'
        )
    );

-- Update content identification constraint
-- NOTE: user_reports does NOT have conversation_id or message_id (those are in message_reports)
DO $$ 
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'check_content_identification' 
        AND conrelid = 'public.user_reports'::regclass
    ) THEN
        ALTER TABLE public.user_reports DROP CONSTRAINT check_content_identification;
    END IF;
END $$;

ALTER TABLE public.user_reports
    ADD CONSTRAINT check_content_identification CHECK (
        -- For threads
        (content_type = 'thread' AND thread_id IS NOT NULL)
        OR
        -- For thread comments
        (content_type = 'thread_comment' AND thread_comment_id IS NOT NULL)
        OR
        -- For blogs
        (content_type = 'blog' AND blog_id IS NOT NULL)
        OR
        -- For tutorials
        (content_type = 'tutorial' AND tutorial_id IS NOT NULL)
        OR
        -- For other content types (use content_id)
        (content_type IN ('user', 'model', 'model_comment', 'message') AND content_id IS NOT NULL)
        OR
        -- Allow NULL for backward compatibility
        (content_type IS NULL)
    );

-- ============================================
-- 5. CREATE INDEXES
-- ============================================

-- Blogs Indexes
CREATE INDEX IF NOT EXISTS idx_community_blogs_author_id ON public.community_blogs(author_id);
CREATE INDEX IF NOT EXISTS idx_community_blogs_category ON public.community_blogs(category);
CREATE INDEX IF NOT EXISTS idx_community_blogs_status ON public.community_blogs(status);
CREATE INDEX IF NOT EXISTS idx_community_blogs_published_at ON public.community_blogs(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_blogs_created_at ON public.community_blogs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_blogs_moderation_status ON public.community_blogs(moderation_status);
CREATE INDEX IF NOT EXISTS idx_community_blogs_moderated_by ON public.community_blogs(moderated_by);

-- Blog Tags Indexes
CREATE INDEX IF NOT EXISTS idx_blog_tags_tag ON public.blog_tags(tag);
CREATE INDEX IF NOT EXISTS idx_blog_tags_blog_id ON public.blog_tags(blog_id);

-- Blog Bookmarks Indexes
CREATE INDEX IF NOT EXISTS idx_blog_bookmarks_user_id ON public.blog_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_blog_bookmarks_blog_id ON public.blog_bookmarks(blog_id);

-- Tutorials Indexes
CREATE INDEX IF NOT EXISTS idx_tutorials_author_id ON public.tutorials(author_id);
CREATE INDEX IF NOT EXISTS idx_tutorials_tutorial_type ON public.tutorials(tutorial_type);
CREATE INDEX IF NOT EXISTS idx_tutorials_difficulty ON public.tutorials(difficulty);
CREATE INDEX IF NOT EXISTS idx_tutorials_status ON public.tutorials(status);
CREATE INDEX IF NOT EXISTS idx_tutorials_created_at ON public.tutorials(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tutorials_moderation_status ON public.tutorials(moderation_status);
CREATE INDEX IF NOT EXISTS idx_tutorials_moderated_by ON public.tutorials(moderated_by);

-- Tutorial Steps Indexes
CREATE INDEX IF NOT EXISTS idx_tutorial_steps_tutorial_id ON public.tutorial_steps(tutorial_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_steps_step_number ON public.tutorial_steps(tutorial_id, step_number);

-- Tutorial Completions Indexes
CREATE INDEX IF NOT EXISTS idx_tutorial_completions_user_id ON public.tutorial_completions(user_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_completions_tutorial_id ON public.tutorial_completions(tutorial_id);
CREATE INDEX IF NOT EXISTS idx_tutorial_completions_step_id ON public.tutorial_completions(step_id);

-- Tutorial Tags Indexes
CREATE INDEX IF NOT EXISTS idx_tutorial_tags_tag ON public.tutorial_tags(tag);
CREATE INDEX IF NOT EXISTS idx_tutorial_tags_tutorial_id ON public.tutorial_tags(tutorial_id);

-- Leaderboards Indexes
CREATE INDEX IF NOT EXISTS idx_leaderboards_type_period ON public.leaderboards(leaderboard_type, period);
CREATE INDEX IF NOT EXISTS idx_leaderboards_user_id ON public.leaderboards(user_id);
CREATE INDEX IF NOT EXISTS idx_leaderboards_score ON public.leaderboards(leaderboard_type, period, score DESC);

-- Tournaments Indexes
CREATE INDEX IF NOT EXISTS idx_tournaments_status ON public.tournaments(status);
CREATE INDEX IF NOT EXISTS idx_tournaments_dates ON public.tournaments(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_tournaments_created_by ON public.tournaments(created_by);

-- Tournament Entries Indexes
CREATE INDEX IF NOT EXISTS idx_tournament_entries_tournament_id ON public.tournament_entries(tournament_id);
CREATE INDEX IF NOT EXISTS idx_tournament_entries_user_id ON public.tournament_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_tournament_entries_score ON public.tournament_entries(tournament_id, score DESC);

-- Achievements Indexes
CREATE INDEX IF NOT EXISTS idx_achievements_type ON public.achievements(achievement_type);

-- User Achievements Indexes
CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON public.user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_user_achievements_achievement_id ON public.user_achievements(achievement_id);

-- Extended comment_likes Indexes
CREATE INDEX IF NOT EXISTS idx_comment_likes_blog_id ON public.comment_likes(blog_id);
CREATE INDEX IF NOT EXISTS idx_comment_likes_tutorial_id ON public.comment_likes(tutorial_id);

-- Extended user_reports Indexes
CREATE INDEX IF NOT EXISTS idx_user_reports_blog_id ON public.user_reports(blog_id);
CREATE INDEX IF NOT EXISTS idx_user_reports_tutorial_id ON public.user_reports(tutorial_id);

-- ============================================
-- 6. CREATE TRIGGERS AND FUNCTIONS
-- ============================================

-- 6.1 Function to update blog like count
CREATE OR REPLACE FUNCTION update_blog_like_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.blog_id IS NOT NULL THEN
        UPDATE public.community_blogs
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE blog_id = NEW.blog_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.blog_id IS NOT NULL THEN
        UPDATE public.community_blogs
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE blog_id = OLD.blog_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for blog like count
DROP TRIGGER IF EXISTS trg_comment_likes_blog_count ON public.comment_likes;
CREATE TRIGGER trg_comment_likes_blog_count
    AFTER INSERT OR DELETE ON public.comment_likes
    FOR EACH ROW EXECUTE FUNCTION update_blog_like_count();

-- 6.2 Function to update tutorial like count
CREATE OR REPLACE FUNCTION update_tutorial_like_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.tutorial_id IS NOT NULL THEN
        UPDATE public.tutorials
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE tutorial_id = NEW.tutorial_id AND reaction_type = 'like'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' AND OLD.tutorial_id IS NOT NULL THEN
        UPDATE public.tutorials
        SET like_count = (
            SELECT COUNT(*) FROM public.comment_likes
            WHERE tutorial_id = OLD.tutorial_id AND reaction_type = 'like'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for tutorial like count
DROP TRIGGER IF EXISTS trg_comment_likes_tutorial_count ON public.comment_likes;
CREATE TRIGGER trg_comment_likes_tutorial_count
    AFTER INSERT OR DELETE ON public.comment_likes
    FOR EACH ROW EXECUTE FUNCTION update_tutorial_like_count();

-- 6.3 Function to update blog updated_at
CREATE OR REPLACE FUNCTION update_blog_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for blog updated_at
DROP TRIGGER IF EXISTS trg_community_blogs_updated_at ON public.community_blogs;
CREATE TRIGGER trg_community_blogs_updated_at
    BEFORE UPDATE ON public.community_blogs
    FOR EACH ROW EXECUTE FUNCTION update_blog_updated_at();

-- 6.4 Function to update tutorial updated_at
CREATE OR REPLACE FUNCTION update_tutorial_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for tutorial updated_at
DROP TRIGGER IF EXISTS trg_tutorials_updated_at ON public.tutorials;
CREATE TRIGGER trg_tutorials_updated_at
    BEFORE UPDATE ON public.tutorials
    FOR EACH ROW EXECUTE FUNCTION update_tutorial_updated_at();

-- 6.5 Function to normalize blog tags (reuse existing function)
DROP TRIGGER IF EXISTS blog_tags_normalize ON public.blog_tags;
CREATE TRIGGER blog_tags_normalize 
    BEFORE INSERT OR UPDATE ON public.blog_tags
    FOR EACH ROW EXECUTE FUNCTION public.normalize_tag();

-- 6.6 Function to normalize tutorial tags (reuse existing function)
DROP TRIGGER IF EXISTS tutorial_tags_normalize ON public.tutorial_tags;
CREATE TRIGGER tutorial_tags_normalize 
    BEFORE INSERT OR UPDATE ON public.tutorial_tags
    FOR EACH ROW EXECUTE FUNCTION public.normalize_tag();

-- 6.7 Function to auto-create content_moderation entry for blogs
-- Flag-based: Content is published immediately, moderation entry created for review
CREATE OR REPLACE FUNCTION handle_blog_create_for_moderation()
RETURNS TRIGGER AS $$
BEGIN
    -- When blog is created, create moderation entry for review (content is already live if status = 'published')
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'blog' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'blog',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for blog moderation (on insert - content is immediately live if published)
DROP TRIGGER IF EXISTS on_blog_create_for_moderation ON public.community_blogs;
DROP TRIGGER IF EXISTS on_blog_status_update_for_moderation ON public.community_blogs;
CREATE TRIGGER on_blog_create_for_moderation
    AFTER INSERT ON public.community_blogs
    FOR EACH ROW EXECUTE FUNCTION handle_blog_create_for_moderation();

-- 6.8 Function to auto-create content_moderation entry for tutorials
-- Flag-based: Content is published immediately, moderation entry created for review
CREATE OR REPLACE FUNCTION handle_tutorial_create_for_moderation()
RETURNS TRIGGER AS $$
BEGIN
    -- When tutorial is created, create moderation entry for review (content is already live if status = 'published')
    -- Content stays visible unless moderator rejects it
    IF NOT EXISTS (
        SELECT 1 FROM public.content_moderation
        WHERE content_type = 'tutorial' AND content_id = NEW.id
    ) THEN
        INSERT INTO public.content_moderation (
            content_type,
            content_id,
            status,
            priority,
            created_by
        ) VALUES (
            'tutorial',
            NEW.id,
            'pending',  -- Moderation queue status (not content visibility)
            'normal',
            NEW.author_id
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for tutorial moderation (on insert - content is immediately live if published)
DROP TRIGGER IF EXISTS on_tutorial_create_for_moderation ON public.tutorials;
DROP TRIGGER IF EXISTS on_tutorial_status_update_for_moderation ON public.tutorials;
CREATE TRIGGER on_tutorial_create_for_moderation
    AFTER INSERT ON public.tutorials
    FOR EACH ROW EXECUTE FUNCTION handle_tutorial_create_for_moderation();

-- ============================================
-- 7. ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.community_blogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutorials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutorial_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutorial_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutorial_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 8. CREATE RLS POLICIES
-- ============================================

-- 8.1 Community Blogs RLS Policies
-- Flag-based moderation: Content is live by default, only hide if rejected
DROP POLICY IF EXISTS "Public can read published blogs" ON public.community_blogs;
CREATE POLICY "Public can read published blogs"
    ON public.community_blogs FOR SELECT
    USING (
        (status = 'published' AND moderation_status != 'rejected')
        OR author_id = auth.uid()  -- Authors can always see their own content
    );

DROP POLICY IF EXISTS "Authenticated users can create blogs" ON public.community_blogs;
CREATE POLICY "Authenticated users can create blogs"
    ON public.community_blogs FOR INSERT
    TO authenticated
    WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own blogs" ON public.community_blogs;
CREATE POLICY "Users can update their own blogs"
    ON public.community_blogs FOR UPDATE
    USING (author_id = auth.uid())
    WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own blogs" ON public.community_blogs;
CREATE POLICY "Users can delete their own blogs"
    ON public.community_blogs FOR DELETE
    USING (author_id = auth.uid());

DROP POLICY IF EXISTS "Moderators can manage all blogs" ON public.community_blogs;
CREATE POLICY "Moderators can manage all blogs"
    ON public.community_blogs FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- 8.2 Blog Tags RLS Policies
DROP POLICY IF EXISTS "Public can read blog tags" ON public.blog_tags;
CREATE POLICY "Public can read blog tags"
    ON public.blog_tags FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Users can add tags to their blogs" ON public.blog_tags;
CREATE POLICY "Users can add tags to their blogs"
    ON public.blog_tags FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.community_blogs
            WHERE community_blogs.id = blog_tags.blog_id
            AND community_blogs.author_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete tags from their blogs" ON public.blog_tags;
CREATE POLICY "Users can delete tags from their blogs"
    ON public.blog_tags FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.community_blogs
            WHERE community_blogs.id = blog_tags.blog_id
            AND community_blogs.author_id = auth.uid()
        )
    );

-- 8.3 Blog Bookmarks RLS Policies
DROP POLICY IF EXISTS "Users can view their own blog bookmarks" ON public.blog_bookmarks;
CREATE POLICY "Users can view their own blog bookmarks"
    ON public.blog_bookmarks FOR SELECT
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create their own blog bookmarks" ON public.blog_bookmarks;
CREATE POLICY "Users can create their own blog bookmarks"
    ON public.blog_bookmarks FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own blog bookmarks" ON public.blog_bookmarks;
CREATE POLICY "Users can delete their own blog bookmarks"
    ON public.blog_bookmarks FOR DELETE
    USING (user_id = auth.uid());

-- 8.4 Tutorials RLS Policies
-- Flag-based moderation: Content is live by default, only hide if rejected
DROP POLICY IF EXISTS "Public can read published tutorials" ON public.tutorials;
CREATE POLICY "Public can read published tutorials"
    ON public.tutorials FOR SELECT
    USING (
        (status = 'published' AND moderation_status != 'rejected')
        OR author_id = auth.uid()  -- Authors can always see their own content
    );

DROP POLICY IF EXISTS "Authenticated users can create tutorials" ON public.tutorials;
CREATE POLICY "Authenticated users can create tutorials"
    ON public.tutorials FOR INSERT
    TO authenticated
    WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own tutorials" ON public.tutorials;
CREATE POLICY "Users can update their own tutorials"
    ON public.tutorials FOR UPDATE
    USING (author_id = auth.uid())
    WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete their own tutorials" ON public.tutorials;
CREATE POLICY "Users can delete their own tutorials"
    ON public.tutorials FOR DELETE
    USING (author_id = auth.uid());

DROP POLICY IF EXISTS "Moderators can manage all tutorials" ON public.tutorials;
CREATE POLICY "Moderators can manage all tutorials"
    ON public.tutorials FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- 8.5 Tutorial Steps RLS Policies
DROP POLICY IF EXISTS "Public can read tutorial steps" ON public.tutorial_steps;
CREATE POLICY "Public can read tutorial steps"
    ON public.tutorial_steps FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.tutorials
            WHERE tutorials.id = tutorial_steps.tutorial_id
            AND (tutorials.status = 'published' OR tutorials.author_id = auth.uid())
        )
    );

DROP POLICY IF EXISTS "Users can manage steps for their tutorials" ON public.tutorial_steps;
CREATE POLICY "Users can manage steps for their tutorials"
    ON public.tutorial_steps FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.tutorials
            WHERE tutorials.id = tutorial_steps.tutorial_id
            AND tutorials.author_id = auth.uid()
        )
    );

-- 8.6 Tutorial Completions RLS Policies
DROP POLICY IF EXISTS "Users can view their own completions" ON public.tutorial_completions;
CREATE POLICY "Users can view their own completions"
    ON public.tutorial_completions FOR SELECT
    USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can create their own completions" ON public.tutorial_completions;
CREATE POLICY "Users can create their own completions"
    ON public.tutorial_completions FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own completions" ON public.tutorial_completions;
CREATE POLICY "Users can update their own completions"
    ON public.tutorial_completions FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());

-- 8.7 Tutorial Tags RLS Policies
DROP POLICY IF EXISTS "Public can read tutorial tags" ON public.tutorial_tags;
CREATE POLICY "Public can read tutorial tags"
    ON public.tutorial_tags FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Users can manage tags for their tutorials" ON public.tutorial_tags;
CREATE POLICY "Users can manage tags for their tutorials"
    ON public.tutorial_tags FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.tutorials
            WHERE tutorials.id = tutorial_tags.tutorial_id
            AND tutorials.author_id = auth.uid()
        )
    );

-- 8.8 Leaderboards RLS Policies
DROP POLICY IF EXISTS "Public can read leaderboards" ON public.leaderboards;
CREATE POLICY "Public can read leaderboards"
    ON public.leaderboards FOR SELECT
    USING (true);

-- 8.9 Tournaments RLS Policies
DROP POLICY IF EXISTS "Public can read tournaments" ON public.tournaments;
CREATE POLICY "Public can read tournaments"
    ON public.tournaments FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Moderators can create tournaments" ON public.tournaments;
CREATE POLICY "Moderators can create tournaments"
    ON public.tournaments FOR INSERT
    TO authenticated
    WITH CHECK (
        created_by = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

DROP POLICY IF EXISTS "Moderators can manage tournaments" ON public.tournaments;
CREATE POLICY "Moderators can manage tournaments"
    ON public.tournaments FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- 8.10 Tournament Entries RLS Policies
DROP POLICY IF EXISTS "Public can read tournament entries" ON public.tournament_entries;
CREATE POLICY "Public can read tournament entries"
    ON public.tournament_entries FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Users can create their own entries" ON public.tournament_entries;
CREATE POLICY "Users can create their own entries"
    ON public.tournament_entries FOR INSERT
    TO authenticated
    WITH CHECK (user_id = auth.uid());

-- 8.11 Achievements RLS Policies
DROP POLICY IF EXISTS "Public can read achievements" ON public.achievements;
CREATE POLICY "Public can read achievements"
    ON public.achievements FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Moderators can manage achievements" ON public.achievements;
CREATE POLICY "Moderators can manage achievements"
    ON public.achievements FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE profiles.id = auth.uid()
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- 8.12 User Achievements RLS Policies
DROP POLICY IF EXISTS "Users can view their own achievements" ON public.user_achievements;
CREATE POLICY "Users can view their own achievements"
    ON public.user_achievements FOR SELECT
    USING (user_id = auth.uid() OR true); -- Public read for leaderboards

-- 8.13 Extended comment_likes RLS for blogs and tutorials
DROP POLICY IF EXISTS "Users can like blogs" ON public.comment_likes;
CREATE POLICY "Users can like blogs"
    ON public.comment_likes FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND blog_id IS NOT NULL
    );

DROP POLICY IF EXISTS "Users can unlike blogs" ON public.comment_likes;
CREATE POLICY "Users can unlike blogs"
    ON public.comment_likes FOR DELETE
    USING (
        user_id = auth.uid()
        AND blog_id IS NOT NULL
    );

DROP POLICY IF EXISTS "Public can read blog likes" ON public.comment_likes;
CREATE POLICY "Public can read blog likes"
    ON public.comment_likes FOR SELECT
    USING (blog_id IS NOT NULL);

DROP POLICY IF EXISTS "Users can like tutorials" ON public.comment_likes;
CREATE POLICY "Users can like tutorials"
    ON public.comment_likes FOR INSERT
    TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND tutorial_id IS NOT NULL
    );

DROP POLICY IF EXISTS "Users can unlike tutorials" ON public.comment_likes;
CREATE POLICY "Users can unlike tutorials"
    ON public.comment_likes FOR DELETE
    USING (
        user_id = auth.uid()
        AND tutorial_id IS NOT NULL
    );

DROP POLICY IF EXISTS "Public can read tutorial likes" ON public.comment_likes;
CREATE POLICY "Public can read tutorial likes"
    ON public.comment_likes FOR SELECT
    USING (tutorial_id IS NOT NULL);

-- 8.14 Extended user_reports RLS for blogs and tutorials
DROP POLICY IF EXISTS "Users can report blogs" ON public.user_reports;
CREATE POLICY "Users can report blogs"
    ON public.user_reports FOR INSERT
    TO authenticated
    WITH CHECK (
        reporter_id = auth.uid()
        AND content_type = 'blog'
    );

DROP POLICY IF EXISTS "Users can report tutorials" ON public.user_reports;
CREATE POLICY "Users can report tutorials"
    ON public.user_reports FOR INSERT
    TO authenticated
    WITH CHECK (
        reporter_id = auth.uid()
        AND content_type = 'tutorial'
    );

-- ============================================
-- COMPLETE
-- ============================================

-- ============================================
-- 8.15 Update RLS Policies for Threads/Comments (Flag-based Moderation)
-- ============================================
-- 
-- Update existing RLS policies to filter out rejected content
-- Content is live by default, only hidden if moderation_status = 'rejected'

-- Update community_threads SELECT policy to hide rejected content
DO $$ 
BEGIN
    -- Drop existing public read policy if it exists (name may vary)
    DROP POLICY IF EXISTS "Public can read threads" ON public.community_threads;
    DROP POLICY IF EXISTS "Users can view threads" ON public.community_threads;
    DROP POLICY IF EXISTS "Public read threads" ON public.community_threads;
END $$;

-- Create new policy that filters out rejected content
CREATE POLICY "Public can read threads (flag-based moderation)"
    ON public.community_threads FOR SELECT
    USING (
        (moderation_status != 'rejected')
        OR author_id = auth.uid()  -- Authors can always see their own content
    );

-- Update thread_comments SELECT policy to hide rejected content
DO $$ 
BEGIN
    -- Drop existing public read policy if it exists (name may vary)
    DROP POLICY IF EXISTS "Public can read thread comments" ON public.thread_comments;
    DROP POLICY IF EXISTS "Users can view thread comments" ON public.thread_comments;
    DROP POLICY IF EXISTS "Public read thread comments" ON public.thread_comments;
END $$;

-- Create new policy that filters out rejected content
CREATE POLICY "Public can read thread comments (flag-based moderation)"
    ON public.thread_comments FOR SELECT
    USING (
        (moderation_status != 'rejected' AND is_deleted = false)
        OR author_id = auth.uid()  -- Authors can always see their own content
    );

-- ============================================

