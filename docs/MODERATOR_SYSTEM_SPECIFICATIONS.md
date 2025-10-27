# 🛡️ Enhanced Moderator System - Technical Specifications

**Last Updated**: January 15, 2025 - 20:30 UTC  
**Status**: Phase 1 Complete ✅ | Phase 2 60% Complete 🟡 | UX Enhancements ✅  
**Version**: 1.2.0

## 📋 **Database Schema Specifications**

### **Core Tables**

#### **admin_roles**
```sql
CREATE TABLE admin_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL CHECK (name IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')),
  display_name TEXT NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '{}',
  hierarchy_level INTEGER NOT NULL CHECK (hierarchy_level >= 0 AND hierarchy_level <= 4),
  can_promote_to TEXT[] DEFAULT '{}',
  can_demote_from TEXT[] DEFAULT '{}',
  is_immutable BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default roles
INSERT INTO admin_roles (name, display_name, description, permissions, hierarchy_level, can_promote_to, can_demote_from, is_immutable) VALUES
('FOUNDER', 'Founder', 'Platform founder with full access', '{"all": true}', 4, '{"SUPER_ADMIN", "ADMIN", "MODERATOR"}', '{"SUPER_ADMIN", "ADMIN", "MODERATOR"}', true),
('SUPER_ADMIN', 'Super Admin', 'Full administrative access', '{"admin": true, "moderation": true, "users": true, "content": true}', 3, '{"ADMIN", "MODERATOR"}', '{"ADMIN", "MODERATOR"}', false),
('ADMIN', 'Administrator', 'Administrative access with user management', '{"moderation": true, "users": true, "content": true}', 2, '{"MODERATOR"}', '{"MODERATOR"}', false),
('MODERATOR', 'Moderator', 'Content moderation access', '{"moderation": true, "content": true}', 1, '{}', '{}', false);
```

#### **role_invitations**
```sql
CREATE TABLE role_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  target_role TEXT NOT NULL REFERENCES admin_roles(name),
  invited_by UUID NOT NULL REFERENCES profiles(id),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired')),
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Policies
ALTER TABLE role_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view invitations they created" ON role_invitations
  FOR SELECT USING (invited_by = auth.uid());

CREATE POLICY "SUPER_ADMIN+ can view all invitations" ON role_invitations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('SUPER_ADMIN', 'FOUNDER')
    )
  );
```

#### **role_votes**
```sql
CREATE TABLE role_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id UUID NOT NULL REFERENCES role_invitations(id) ON DELETE CASCADE,
  voter_id UUID NOT NULL REFERENCES profiles(id),
  vote TEXT NOT NULL CHECK (vote IN ('approve', 'reject')),
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(invitation_id, voter_id)
);

-- RLS Policies
ALTER TABLE role_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Voters can view their own votes" ON role_votes
  FOR SELECT USING (voter_id = auth.uid());

CREATE POLICY "SUPER_ADMIN+ can view all votes" ON role_votes
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE id = auth.uid() 
      AND role IN ('SUPER_ADMIN', 'FOUNDER')
    )
  );
```

#### **content_moderation** ✅ **IMPLEMENTED**
```sql
CREATE TABLE content_moderation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type TEXT NOT NULL CHECK (content_type IN ('model', 'comment', 'review', 'user')),
  content_id UUID NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'approved', 'rejected', 'flagged')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to UUID REFERENCES profiles(id),
  assigned_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance ✅ IMPLEMENTED
CREATE INDEX idx_content_moderation_status ON content_moderation(status);
CREATE INDEX idx_content_moderation_assigned ON content_moderation(assigned_to);
CREATE INDEX idx_content_moderation_priority ON content_moderation(priority);
```

#### **moderation_decisions** ✅ **IMPLEMENTED**
```sql
CREATE TABLE moderation_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  moderation_id UUID NOT NULL REFERENCES content_moderation(id) ON DELETE CASCADE,
  moderator_id UUID NOT NULL REFERENCES profiles(id),
  decision TEXT NOT NULL CHECK (decision IN ('approve', 'reject', 'request_changes', 'escalate')),
  reason TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### **content_flags** ✅ **IMPLEMENTED** (January 15, 2025 - 21:30 UTC)
```sql
CREATE TABLE public.content_flags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_id UUID NOT NULL, -- Generic content ID (model, comment, profile, tag)
    content_type TEXT NOT NULL CHECK (content_type IN ('model', 'comment', 'profile', 'tag')),
    flag_type TEXT NOT NULL CHECK (flag_type IN ('inappropriate_content', 'copyright_violation', 'spam', 'misleading_description', 'low_quality', 'harassment', 'inappropriate_language', 'fake_review', 'inappropriate_avatar', 'fake_profile', 'inappropriate_tag', 'spam_tag', 'irrelevant_tag', 'other')),
    severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high')),
    description TEXT,
    flagged_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    resolution_notes TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'resolved', 'dismissed'))
);

-- Performance Indexes ✅ IMPLEMENTED
CREATE INDEX idx_content_flags_content_id ON public.content_flags(content_id);
CREATE INDEX idx_content_flags_content_type ON public.content_flags(content_type);
CREATE INDEX idx_content_flags_status ON public.content_flags(status);
CREATE INDEX idx_content_flags_severity ON public.content_flags(severity);
CREATE INDEX idx_content_flags_flagged_by ON public.content_flags(flagged_by);
CREATE INDEX idx_content_flags_created_at ON public.content_flags(created_at);

-- RLS Policies ✅ IMPLEMENTED
ALTER TABLE public.content_flags ENABLE ROW LEVEL SECURITY;

-- Policy: Users can create flags
CREATE POLICY "Users can create content flags" ON public.content_flags
    FOR INSERT WITH CHECK (auth.uid() = flagged_by);

-- Policy: Users can view their own flags
CREATE POLICY "Users can view their own flags" ON public.content_flags
    FOR SELECT USING (auth.uid() = flagged_by);

-- Policy: Moderators can view all flags
CREATE POLICY "Moderators can view all flags" ON public.content_flags
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Moderators can update flags
CREATE POLICY "Moderators can update flags" ON public.content_flags
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );

-- Policy: Moderators can delete flags
CREATE POLICY "Moderators can delete flags" ON public.content_flags
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() 
            AND role IN ('FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')
        )
    );
```

#### **user_reports**
```sql
CREATE TABLE user_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES profiles(id),
  content_type TEXT NOT NULL CHECK (content_type IN ('model', 'comment', 'review', 'user', 'message')),
  content_id UUID NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('spam', 'inappropriate', 'copyright', 'harassment', 'fake', 'technical')),
  description TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'in_review', 'resolved', 'dismissed')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  assigned_to UUID REFERENCES profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### **report_resolutions**
```sql
CREATE TABLE report_resolutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES user_reports(id) ON DELETE CASCADE,
  moderator_id UUID NOT NULL REFERENCES profiles(id),
  resolution TEXT NOT NULL CHECK (resolution IN ('action_taken', 'no_violation', 'dismissed', 'escalated')),
  action_taken TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### **admin_logs**
```sql
CREATE TABLE admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  performed_by UUID NOT NULL REFERENCES profiles(id),
  target_type TEXT,
  target_id UUID,
  details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_admin_logs_action ON admin_logs(action);
CREATE INDEX idx_admin_logs_performed_by ON admin_logs(performed_by);
CREATE INDEX idx_admin_logs_created_at ON admin_logs(created_at);
```

### **Updated Profiles Table**
```sql
-- Add new columns to existing profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role TEXT CHECK (role IN ('BUYER', 'CREATOR', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR')) DEFAULT 'BUYER';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_by UUID REFERENCES profiles(id);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role_granted_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing role constraints
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('BUYER', 'CREATOR', 'FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'));
```

---

## 🔧 **API Endpoint Specifications**

### **Phase 1 APIs** ✅ **IMPLEMENTED**
- ✅ `POST /api/admin/roles/invite` - Send role invitation
- ✅ `POST /api/admin/roles/vote` - Vote on invitation  
- ✅ `GET /api/admin/roles/pending` - Get pending invitations
- ✅ `POST /api/admin/roles/promote` - Promote user
- ✅ `POST /api/admin/roles/demote` - Demote user

### **Phase 2 APIs** ✅ **IMPLEMENTED**
- ✅ `GET /api/admin/moderation/queue` - Get moderation queue
- ✅ `POST /api/admin/moderation/queue` - Assign moderation items
- ✅ `POST /api/admin/moderation/decisions` - Submit review decision
- ✅ `GET /api/admin/moderation/decisions` - Get decision history
- ✅ `POST /api/admin/moderation/bulk` - Bulk operations

### **Role Management APIs** ✅ **IMPLEMENTED**

#### **POST /api/admin/roles/invite**
```typescript
interface InviteRoleRequest {
  email: string;
  targetRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR';
  reason?: string;
}

interface InviteRoleResponse {
  success: boolean;
  invitationId: string;
  message: string;
}
```

#### **POST /api/admin/roles/vote**
```typescript
interface VoteRequest {
  invitationId: string;
  vote: 'approve' | 'reject';
  reason?: string;
}

interface VoteResponse {
  success: boolean;
  message: string;
  invitationStatus?: 'pending' | 'approved' | 'rejected';
}
```

#### **GET /api/admin/roles/pending**
```typescript
interface PendingInvitation {
  id: string;
  email: string;
  targetRole: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
  status: string;
  votes: {
    voter: string;
    vote: string;
    reason?: string;
  }[];
  createdAt: string;
  expiresAt: string;
}

interface PendingInvitationsResponse {
  invitations: PendingInvitation[];
  total: number;
}
```

#### **POST /api/admin/roles/promote**
```typescript
interface PromoteRequest {
  userId: string;
  newRole: 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR';
  reason: string;
}

interface PromoteResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}
```

#### **POST /api/admin/roles/demote**
```typescript
interface DemoteRequest {
  userId: string;
  newRole: 'BUYER' | 'CREATOR';
  reason: string;
}

interface DemoteResponse {
  success: boolean;
  message: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}
```

### **Content Moderation APIs**

#### **GET /api/moderation/queue**
```typescript
interface ModerationItem {
  id: string;
  contentType: string;
  contentId: string;
  status: string;
  priority: string;
  assignedTo?: string;
  createdAt: string;
  content: {
    title: string;
    description: string;
    author: string;
    thumbnail?: string;
  };
}

interface ModerationQueueResponse {
  items: ModerationItem[];
  total: number;
  filters: {
    status: string[];
    priority: string[];
    contentType: string[];
  };
}
```

#### **POST /api/moderation/review**
```typescript
interface ReviewRequest {
  moderationId: string;
  decision: 'approve' | 'reject' | 'request_changes' | 'escalate';
  reason: string;
  notes?: string;
}

interface ReviewResponse {
  success: boolean;
  message: string;
  decision: {
    id: string;
    decision: string;
    reason: string;
    createdAt: string;
  };
}
```

### **Community Reporting APIs**

#### **POST /api/reports/submit**
```typescript
interface ReportRequest {
  contentType: 'model' | 'comment' | 'review' | 'user' | 'message';
  contentId: string;
  category: 'spam' | 'inappropriate' | 'copyright' | 'harassment' | 'fake' | 'technical';
  description: string;
}

interface ReportResponse {
  success: boolean;
  reportId: string;
  message: string;
}
```

#### **GET /api/reports/queue**
```typescript
interface ReportItem {
  id: string;
  contentType: string;
  contentId: string;
  category: string;
  description: string;
  status: string;
  priority: string;
  reporter: {
    id: string;
    name: string;
  };
  assignedTo?: string;
  createdAt: string;
}

interface ReportQueueResponse {
  reports: ReportItem[];
  total: number;
  filters: {
    status: string[];
    category: string[];
    priority: string[];
  };
}
```

---

## 🎨 **UI Component Specifications**

### **Phase 1 Components** ✅ **IMPLEMENTED**
- ✅ `RoleManagementPanel` - Manage user roles
- ✅ `InvitationModal` - Send role invitations
- ✅ `VotingInterface` - Vote on invitations
- ✅ `EnhancedRoleSwitcher` - Switch between roles
- ✅ `EnhancedAdminDashboard` - Main admin interface

### **Phase 2 Components** ✅ **IMPLEMENTED**
- ✅ `ModerationDashboard` - Content moderation interface
- ✅ Stats cards for pending, under review, flags, approved counts
- ✅ Filtering system (status, priority, search)
- ✅ Decision actions (approve, reject, request changes)
- ✅ Content flags management interface

### **UX Enhancement Components** ✅ **IMPLEMENTED** (January 15, 2025 - 20:30 UTC)
- ✅ **Vote Status Display** - Friendly "Vote Cast!" message after user votes
- ✅ **Dynamic Vote Buttons** - Buttons hide after voting to prevent confusion
- ✅ **Visual Vote Confirmation** - Clear display of user's vote choice with reason
- ✅ **Enhanced Button Styling** - Improved hover effects and icons for better UX
- ✅ **User Vote Tracking** - Real-time detection of user's vote status per invitation

### **Role Management Components** ✅ **IMPLEMENTED**

#### **RoleManagementPanel**
```typescript
interface RoleManagementPanelProps {
  currentUser: User;
  onRoleChange: (userId: string, newRole: string) => void;
  onInviteUser: (email: string, role: string) => void;
}

// Features:
// - User list with current roles
// - Role change dropdowns
// - Invite user button
// - Bulk operations
// - Search and filter
```

#### **InvitationModal**
```typescript
interface InvitationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvite: (email: string, role: string, reason: string) => void;
  availableRoles: string[];
}

// Features:
// - Email input with validation
// - Role selection dropdown
// - Reason textarea
// - Send invitation button
// - Form validation
```

#### **VotingInterface**
```typescript
interface VotingInterfaceProps {
  invitation: PendingInvitation;
  onVote: (invitationId: string, vote: string, reason: string) => void;
  currentUser: User;
}

// Features:
// - Invitation details display
// - Vote buttons (approve/reject)
// - Reason input
// - Current votes display
// - Vote submission
```

### **Moderation Components**

#### **ModerationDashboard**
```typescript
interface ModerationDashboardProps {
  currentUser: User;
  onReviewItem: (itemId: string, decision: string, reason: string) => void;
  onAssignItem: (itemId: string, userId: string) => void;
}

// Features:
// - Moderation queue display
// - Filter and search
// - Bulk operations
// - Statistics overview
// - Quick actions
```

#### **ContentReviewCard**
```typescript
interface ContentReviewCardProps {
  item: ModerationItem;
  onApprove: (itemId: string, reason: string) => void;
  onReject: (itemId: string, reason: string) => void;
  onRequestChanges: (itemId: string, reason: string) => void;
  onEscalate: (itemId: string, reason: string) => void;
}

// Features:
// - Content preview
// - Author information
// - Decision buttons
// - Reason input
// - History display
// - Quick actions
```

### **Reporting Components**

#### **ReportButton**
```typescript
interface ReportButtonProps {
  contentType: string;
  contentId: string;
  onReport: (report: ReportRequest) => void;
  variant?: 'button' | 'icon' | 'text';
}

// Features:
// - Report button/icon
// - Click handler
// - Accessibility support
// - Loading state
```

#### **ReportForm**
```typescript
interface ReportFormProps {
  contentType: string;
  contentId: string;
  onSubmit: (report: ReportRequest) => void;
  onCancel: () => void;
}

// Features:
// - Category selection
// - Description input
// - Form validation
// - Submit/cancel buttons
// - Success feedback
```

---

## 🔒 **Security Specifications**

### **Permission Matrix**
```typescript
interface Permissions {
  // Content Moderation
  moderateContent: boolean;
  approveContent: boolean;
  rejectContent: boolean;
  escalateContent: boolean;
  
  // User Management
  viewUsers: boolean;
  promoteUsers: boolean;
  demoteUsers: boolean;
  banUsers: boolean;
  
  // System Administration
  viewAnalytics: boolean;
  manageSettings: boolean;
  accessLogs: boolean;
  purgeData: boolean;
  
  // Role Management
  inviteUsers: boolean;
  voteOnInvitations: boolean;
  manageRoles: boolean;
}

const ROLE_PERMISSIONS: Record<string, Permissions> = {
  FOUNDER: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: true,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: true,
    accessLogs: true,
    purgeData: true,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: true,
  },
  SUPER_ADMIN: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: true,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: true,
    accessLogs: true,
    purgeData: true,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: true,
  },
  ADMIN: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: true,
    promoteUsers: true,
    demoteUsers: false,
    banUsers: true,
    viewAnalytics: true,
    manageSettings: false,
    accessLogs: true,
    purgeData: false,
    inviteUsers: true,
    voteOnInvitations: true,
    manageRoles: false,
  },
  MODERATOR: {
    moderateContent: true,
    approveContent: true,
    rejectContent: true,
    escalateContent: true,
    viewUsers: false,
    promoteUsers: false,
    demoteUsers: false,
    banUsers: false,
    viewAnalytics: false,
    manageSettings: false,
    accessLogs: false,
    purgeData: false,
    inviteUsers: false,
    voteOnInvitations: false,
    manageRoles: false,
  },
};
```

### **Access Control Middleware**
```typescript
interface AccessControlOptions {
  requiredRole?: string;
  requiredPermissions?: string[];
  allowSelf?: boolean;
  allowHigher?: boolean;
}

function checkAccess(
  user: User,
  options: AccessControlOptions
): boolean {
  // Implementation details
}
```

---

## 📊 **Performance Specifications**

### **Database Indexes**
```sql
-- Performance indexes for common queries
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_active ON profiles(is_active);
CREATE INDEX idx_role_invitations_status ON role_invitations(status);
CREATE INDEX idx_role_invitations_expires ON role_invitations(expires_at);
CREATE INDEX idx_content_moderation_status_priority ON content_moderation(status, priority);
CREATE INDEX idx_user_reports_status_priority ON user_reports(status, priority);
CREATE INDEX idx_admin_logs_action_date ON admin_logs(action, created_at);
```

### **Caching Strategy**
```typescript
interface CacheConfig {
  // Role permissions cache
  rolePermissions: {
    ttl: 3600; // 1 hour
    key: 'role_permissions';
  };
  
  // User permissions cache
  userPermissions: {
    ttl: 1800; // 30 minutes
    key: 'user_permissions';
  };
  
  // Moderation queue cache
  moderationQueue: {
    ttl: 300; // 5 minutes
    key: 'moderation_queue';
  };
}
```

### **Rate Limiting**
```typescript
interface RateLimitConfig {
  // API endpoints
  inviteUser: {
    limit: 10;
    window: 3600; // 1 hour
  };
  
  submitReport: {
    limit: 20;
    window: 3600; // 1 hour
  };
  
  moderationAction: {
    limit: 100;
    window: 3600; // 1 hour
  };
}
```

---

## 🧪 **Testing Specifications**

### **Unit Tests**
- Role permission checking
- API endpoint validation
- Database operations
- UI component rendering

### **Integration Tests**
- Role management workflow
- Moderation pipeline
- Reporting system
- Authentication flow

### **End-to-End Tests**
- Complete user journey
- Admin workflows
- Error handling
- Performance testing

---

*This document contains the complete technical specifications for the Enhanced Moderator System. Last updated: January 15, 2025*
