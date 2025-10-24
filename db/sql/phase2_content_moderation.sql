-- Phase 2: Content Moderation Pipeline
-- Database Schema - Zero Risk Implementation
-- Created: January 15, 2025

-- 1. Content Moderation Table
-- Tracks moderation status for each model
CREATE TABLE IF NOT EXISTS content_moderation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL REFERENCES models(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'approved', 'rejected', 'changes_requested')),
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    decision TEXT CHECK (decision IN ('approve', 'reject', 'request_changes')),
    decision_reason TEXT,
    notes TEXT,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Moderation Decisions Table
-- Tracks all moderation decisions for audit trail
CREATE TABLE IF NOT EXISTS moderation_decisions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderation_id UUID NOT NULL REFERENCES content_moderation(id) ON DELETE CASCADE,
    moderator_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    decision_type TEXT NOT NULL CHECK (decision_type IN ('approve', 'reject', 'request_changes')),
    reason TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Content Flags Table
-- Tracks user-reported content issues
CREATE TABLE IF NOT EXISTS content_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_id UUID NOT NULL REFERENCES models(id) ON DELETE CASCADE,
    flag_type TEXT NOT NULL CHECK (flag_type IN ('inappropriate', 'copyright', 'spam', 'low_quality', 'misleading', 'other')),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT,
    flagged_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'resolved', 'dismissed'))
);

-- 4. Moderation Queue Table
-- Manages the moderation queue efficiently
CREATE TABLE IF NOT EXISTS moderation_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moderation_id UUID NOT NULL REFERENCES content_moderation(id) ON DELETE CASCADE,
    queue_position INTEGER NOT NULL,
    priority_score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    assigned_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(queue_position)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_content_moderation_model_id ON content_moderation(model_id);
CREATE INDEX IF NOT EXISTS idx_content_moderation_status ON content_moderation(status);
CREATE INDEX IF NOT EXISTS idx_content_moderation_assigned_to ON content_moderation(assigned_to);
CREATE INDEX IF NOT EXISTS idx_content_moderation_created_at ON content_moderation(created_at);

CREATE INDEX IF NOT EXISTS idx_moderation_decisions_moderation_id ON moderation_decisions(moderation_id);
CREATE INDEX IF NOT EXISTS idx_moderation_decisions_moderator_id ON moderation_decisions(moderator_id);
CREATE INDEX IF NOT EXISTS idx_moderation_decisions_created_at ON moderation_decisions(created_at);

CREATE INDEX IF NOT EXISTS idx_content_flags_model_id ON content_flags(model_id);
CREATE INDEX IF NOT EXISTS idx_content_flags_status ON content_flags(status);
CREATE INDEX IF NOT EXISTS idx_content_flags_flagged_by ON content_flags(flagged_by);
CREATE INDEX IF NOT EXISTS idx_content_flags_created_at ON content_flags(created_at);

CREATE INDEX IF NOT EXISTS idx_moderation_queue_position ON moderation_queue(queue_position);
CREATE INDEX IF NOT EXISTS idx_moderation_queue_priority ON moderation_queue(priority_score);

-- RLS Policies for security
ALTER TABLE content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE moderation_queue ENABLE ROW LEVEL SECURITY;

-- Content Moderation Policies
CREATE POLICY "Moderators can view all content moderation" ON content_moderation
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

CREATE POLICY "Users can view their own model moderation" ON content_moderation
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM models 
            WHERE models.id = content_moderation.model_id 
            AND models.owner_id = auth.uid()
        )
    );

-- Moderation Decisions Policies
CREATE POLICY "Moderators can manage moderation decisions" ON moderation_decisions
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Content Flags Policies
CREATE POLICY "Users can create content flags" ON content_flags
    FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Moderators can view all content flags" ON content_flags
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

CREATE POLICY "Users can view flags they created" ON content_flags
    FOR SELECT USING (flagged_by = auth.uid());

-- Moderation Queue Policies
CREATE POLICY "Moderators can manage moderation queue" ON moderation_queue
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Triggers for automatic updates
CREATE OR REPLACE FUNCTION update_moderation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_content_moderation_updated_at
    BEFORE UPDATE ON content_moderation
    FOR EACH ROW
    EXECUTE FUNCTION update_moderation_updated_at();

-- Function to automatically create moderation record when model is published
CREATE OR REPLACE FUNCTION create_moderation_on_publish()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create moderation record if status changed to LIVE
    IF NEW.status = 'LIVE' AND OLD.status != 'LIVE' THEN
        INSERT INTO content_moderation (model_id, status, created_by)
        VALUES (NEW.id, 'pending', NEW.owner_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically create moderation record
CREATE TRIGGER trigger_create_moderation_on_publish
    AFTER UPDATE ON models
    FOR EACH ROW
    EXECUTE FUNCTION create_moderation_on_publish();

-- Comments for documentation
COMMENT ON TABLE content_moderation IS 'Tracks moderation status for each model';
COMMENT ON TABLE moderation_decisions IS 'Audit trail for all moderation decisions';
COMMENT ON TABLE content_flags IS 'User-reported content issues';
COMMENT ON TABLE moderation_queue IS 'Manages moderation queue efficiently';

COMMENT ON COLUMN content_moderation.status IS 'Current moderation status: pending, under_review, approved, rejected, changes_requested';
COMMENT ON COLUMN content_moderation.priority IS 'Priority level: low, normal, high, urgent';
COMMENT ON COLUMN content_moderation.assigned_to IS 'Moderator assigned to review this content';
COMMENT ON COLUMN moderation_decisions.decision_type IS 'Type of decision: approve, reject, request_changes';
COMMENT ON COLUMN content_flags.flag_type IS 'Type of flag: inappropriate, copyright, spam, low_quality, misleading, other';
