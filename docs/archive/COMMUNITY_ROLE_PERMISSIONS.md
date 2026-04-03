# Community Features - Role Permissions & Authority Guide

This document outlines the permissions and authorities for each user role in the community system, specifically focusing on moderation capabilities.

---

## 👥 **User Roles Hierarchy**

```
FOUNDER (Highest Authority)
    ↓
SUPER_ADMIN
    ↓
ADMIN
    ↓
MODERATOR
    ↓
CREATOR
    ↓
BUYER (Lowest Authority)
```

---

## 🔐 **Detailed Role Permissions**

### **1. BUYER** (Regular User)
**Role Code:** `BUYER`

#### **Content Creation:**
- ✅ Create threads
- ✅ Create blogs
- ✅ Create tutorials
- ✅ Edit own content
- ✅ Delete own content
- ✅ Comment on threads
- ✅ Reply to comments

#### **Interactions:**
- ✅ Like threads, comments, blogs, tutorials
- ✅ Bookmark threads
- ✅ Report content (threads, comments, blogs, tutorials)
- ✅ Follow/unfollow users
- ✅ View user profiles

#### **Moderation:**
- ❌ Cannot access moderation queue
- ❌ Cannot see moderation actions menu
- ❌ Cannot pin/lock/delete any content
- ❌ Cannot approve/reject content
- ❌ Cannot view reports (except own)
- ❌ Cannot moderate any content

#### **Access:**
- ✅ `/community` - View community
- ✅ `/community/threads/new` - Create thread
- ✅ `/community/blogs/new` - Create blog
- ✅ `/community/tutorials/new` - Create tutorial
- ✅ `/community/search` - Search content
- ✅ `/users/[userId]` - View user profiles
- ❌ `/admin/moderation` - **BLOCKED**

---

### **2. CREATOR** (Content Creator)
**Role Code:** `CREATOR`

#### **Content Creation:**
- ✅ All BUYER permissions
- ✅ Create and manage own content
- ✅ Publish/unpublish own content

#### **Interactions:**
- ✅ All BUYER interaction permissions

#### **Moderation:**
- ❌ Same restrictions as BUYER
- ❌ Cannot moderate any content

#### **Access:**
- ✅ All BUYER access permissions
- ❌ `/admin/moderation` - **BLOCKED**

---

### **3. MODERATOR** (Community Moderator)
**Role Code:** `MODERATOR`

#### **Content Creation:**
- ✅ All CREATOR permissions

#### **Interactions:**
- ✅ All CREATOR interaction permissions

#### **Moderation Actions:**
- ✅ **Access Moderation Queue** (`/admin/moderation`)
- ✅ **View All Reports** (pending, investigating, resolved)
- ✅ **Pin/Unpin Threads**
- ✅ **Lock/Unlock Threads**
- ✅ **Delete Threads** (with reason)
- ✅ **Hide/Unhide Comments**
- ✅ **Delete Comments** (with reason)
- ✅ **Approve Content** (threads, comments, blogs, tutorials)
- ✅ **Reject Content** (threads, comments, blogs, tutorials)
- ✅ **View Moderation Logs** (own actions)
- ✅ **Assign Reports** to other moderators (if implemented)

#### **Restrictions:**
- ❌ **Cannot moderate own content** (self-moderation prevention)
- ❌ Cannot change user roles
- ❌ Cannot access admin dashboard (full)
- ❌ Cannot manage system settings
- ❌ Cannot delete user accounts

#### **Access:**
- ✅ All CREATOR access permissions
- ✅ `/admin/moderation` - **ALLOWED**
- ✅ Moderation actions menu on all content
- ❌ `/dashboard` (admin section) - **BLOCKED**

#### **Moderation Queue Features:**
- ✅ View pending reports
- ✅ Filter by status (pending, investigating, resolved, dismissed)
- ✅ Filter by priority (urgent, high, normal, low)
- ✅ Filter by content type (thread, comment, blog, tutorial)
- ✅ View report details
- ✅ View reported content
- ✅ Take moderation actions
- ✅ Add moderation notes/reasons

---

### **4. ADMIN** (Administrator)
**Role Code:** `ADMIN`

#### **Content Creation:**
- ✅ All MODERATOR permissions

#### **Interactions:**
- ✅ All MODERATOR interaction permissions

#### **Moderation Actions:**
- ✅ **All MODERATOR permissions**
- ✅ **Override Moderation Decisions** (if implemented)
- ✅ **Bulk Moderation Actions** (if implemented)
- ✅ **View All Moderation Logs** (all moderators)
- ✅ **Manage Moderator Assignments**
- ✅ **Access Admin Dashboard**

#### **Additional Permissions:**
- ✅ Manage user roles (promote/demote)
- ✅ View system analytics
- ✅ Manage system settings (limited)
- ✅ View all admin logs

#### **Access:**
- ✅ All MODERATOR access permissions
- ✅ `/dashboard` (admin section) - **ALLOWED**
- ✅ `/admin/moderation` - **ALLOWED**
- ✅ Admin dashboard tabs

---

### **5. SUPER_ADMIN** (Super Administrator)
**Role Code:** `SUPER_ADMIN`

#### **Content Creation:**
- ✅ All ADMIN permissions

#### **Interactions:**
- ✅ All ADMIN interaction permissions

#### **Moderation Actions:**
- ✅ **All ADMIN permissions**
- ✅ **Full System Access**
- ✅ **Manage All Users**
- ✅ **System Configuration**

#### **Additional Permissions:**
- ✅ All ADMIN permissions
- ✅ Full admin dashboard access
- ✅ System-wide settings
- ✅ Database access (if configured)
- ✅ All analytics and reports

#### **Access:**
- ✅ All ADMIN access permissions
- ✅ Full system access

---

### **6. FOUNDER** (Platform Founder)
**Role Code:** `FOUNDER`

#### **Content Creation:**
- ✅ All SUPER_ADMIN permissions

#### **Interactions:**
- ✅ All SUPER_ADMIN interaction permissions

#### **Moderation Actions:**
- ✅ **All SUPER_ADMIN permissions**
- ✅ **Highest Authority**
- ✅ **Cannot be demoted** (system protection)
- ✅ **Full Platform Control**

#### **Additional Permissions:**
- ✅ All SUPER_ADMIN permissions
- ✅ Cannot be restricted
- ✅ Ultimate authority on all decisions

#### **Access:**
- ✅ Complete system access
- ✅ No restrictions

---

## 🛡️ **Moderation Action Details**

### **Thread Moderation Actions**

| Action | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|--------|-----------|-------|-------------|---------|
| Pin Thread | ✅ | ✅ | ✅ | ✅ |
| Unpin Thread | ✅ | ✅ | ✅ | ✅ |
| Lock Thread | ✅ | ✅ | ✅ | ✅ |
| Unlock Thread | ✅ | ✅ | ✅ | ✅ |
| Delete Thread | ✅ | ✅ | ✅ | ✅ |
| Approve Thread | ✅ | ✅ | ✅ | ✅ |
| Reject Thread | ✅ | ✅ | ✅ | ✅ |

### **Comment Moderation Actions**

| Action | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|--------|-----------|-------|-------------|---------|
| Hide Comment | ✅ | ✅ | ✅ | ✅ |
| Unhide Comment | ✅ | ✅ | ✅ | ✅ |
| Pin Comment | ✅ | ✅ | ✅ | ✅ |
| Unpin Comment | ✅ | ✅ | ✅ | ✅ |
| Delete Comment | ✅ | ✅ | ✅ | ✅ |
| Approve Comment | ✅ | ✅ | ✅ | ✅ |
| Reject Comment | ✅ | ✅ | ✅ | ✅ |

### **Blog/Tutorial Moderation Actions**

| Action | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|--------|-----------|-------|-------------|---------|
| Approve Blog | ✅ | ✅ | ✅ | ✅ |
| Reject Blog | ✅ | ✅ | ✅ | ✅ |
| Approve Tutorial | ✅ | ✅ | ✅ | ✅ |
| Reject Tutorial | ✅ | ✅ | ✅ | ✅ |

### **Report Management**

| Action | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|--------|-----------|-------|-------------|---------|
| View Reports | ✅ | ✅ | ✅ | ✅ |
| Resolve Reports | ✅ | ✅ | ✅ | ✅ |
| Dismiss Reports | ✅ | ✅ | ✅ | ✅ |
| Assign Reports | ✅ | ✅ | ✅ | ✅ |
| View Report History | ✅ | ✅ | ✅ | ✅ |

---

## 🔒 **Security Rules**

### **Self-Moderation Prevention**
- **Rule:** Users cannot moderate their own content
- **Applies to:** All roles (MODERATOR, ADMIN, SUPER_ADMIN, FOUNDER)
- **Implementation:** Server-side check in moderation APIs
- **Error Message:** "Cannot moderate your own content"

### **Content Visibility Rules**
- **Approved Content:** Visible to all users
- **Pending Content:** Visible to all users (flag-based moderation)
- **Rejected Content:** Hidden from public, visible to author and moderators
- **Deleted Content:** Hidden from all users (soft delete)

### **RLS (Row Level Security) Policies**
- **Content Access:** Users can only see non-rejected content
- **Own Content:** Users can always see their own content (even if rejected)
- **Moderator Access:** MODERATOR+ can see all content (including rejected)
- **Reports:** Users can only see their own reports; MODERATOR+ can see all

---

## 📝 **Moderation Workflow**

### **Flag-Based Moderation Flow:**
```
1. User creates content → Content is LIVE immediately (status: 'approved')
2. Trigger creates moderation entry (status: 'pending')
3. Content remains visible to all users
4. If reported → Report added to queue
5. Moderator reviews → Takes action:
   - Approve → Content stays live, moderation entry: 'resolved'
   - Reject → Content hidden, moderation_status: 'rejected'
6. Author receives notification
```

### **Report Resolution Flow:**
```
1. User reports content → Report created (status: 'open')
2. Report appears in moderation queue
3. Moderator views report and content
4. Moderator takes action:
   - Approve → Report status: 'resolved'
   - Reject → Report status: 'resolved', content hidden
   - Dismiss → Report status: 'dismissed'
5. Reporter receives notification (if implemented)
```

---

## 🚫 **Permission Denials**

### **What Happens When Permission Denied:**

1. **API Endpoints:**
   - Returns `403 Forbidden`
   - Error message: "Insufficient permissions"

2. **UI Elements:**
   - Moderation buttons not visible
   - Moderation menu not shown
   - Access to `/admin/moderation` redirects to dashboard

3. **Self-Moderation:**
   - Returns `403 Forbidden`
   - Error message: "Cannot moderate your own content"

---

## 📊 **Permission Matrix Summary**

| Feature | BUYER | CREATOR | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|---------|-------|---------|-----------|-------|-------------|---------|
| Create Content | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Edit Own Content | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Delete Own Content | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Like/Bookmark | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Report Content | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Follow Users | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| View Moderation Queue | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Pin/Lock Threads | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Delete Any Content | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Approve/Reject | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| Manage User Roles | ❌ | ❌ | ❌ | ✅ | ✅ | ✅ |
| System Settings | ❌ | ❌ | ❌ | ⚠️ | ✅ | ✅ |

**Legend:**
- ✅ = Allowed
- ❌ = Not Allowed
- ⚠️ = Limited Access

---

## 🔍 **Checking User Permissions**

### **In Code:**
```typescript
import { checkAccess } from '@/lib/permissions';

const accessCheck = await checkAccess(userId, {
  requiredPermissions: ['moderateContent']
});

if (accessCheck.hasAccess) {
  // User can moderate
}
```

### **In Frontend:**
```typescript
const isModerator = user && ['FOUNDER', 'SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(user.role);

if (isModerator) {
  // Show moderation UI
}
```

---

## 📚 **Related Documentation**

- `COMMUNITY_TESTING_GUIDE.md` - Step-by-step testing instructions
- `COMMUNITY_PAGE_DEVELOPMENT_PROGRESS.md` - Development status
- `lib/permissions.ts` - Permission system implementation

---

**Last Updated:** [Current Date]
**Version:** 1.0.0

