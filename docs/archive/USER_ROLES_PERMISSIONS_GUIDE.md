# 👥 **User Roles & Permissions Guide**

**Last Updated**: January 15, 2025 - 21:00 UTC  
**Version**: 1.0.0

---

## 🎯 **Overview**

This document explains what each user role can and cannot do in plain English. No technical jargon - just clear explanations of permissions and restrictions.

---

## 👑 **FOUNDER**

### **What FOUNDER Can Do:**
- **Manage All Users**: Promote, demote, or invite any user to any role
- **Direct Actions**: Can directly change user roles without voting
- **Full Access**: Can access all admin features and moderation tools
- **System Control**: Can manage platform settings and configurations
- **Content Moderation**: Can review and moderate all flagged content
- **Role Management**: Can create, modify, or delete role permissions
- **Bulk Operations**: Can process multiple moderation actions at once

### **What FOUNDER Cannot Do:**
- **Self-Demotion**: Cannot demote themselves (system protection)
- **Delete Platform**: Cannot accidentally delete the entire platform
- **Bypass Security**: Cannot bypass security measures (by design)

### **Real-World Example:**
```
Scenario: A user uploads inappropriate content
→ FOUNDER can immediately remove the content
→ FOUNDER can demote the user to BUYER role
→ FOUNDER can ban the user from the platform
→ All actions happen instantly without voting
```

---

## 🛡️ **SUPER_ADMIN**

### **What SUPER_ADMIN Can Do:**
- **Promote Users**: Can promote users to ADMIN or MODERATOR roles
- **Demote Users**: Can demote ADMIN and MODERATOR users to CREATOR or BUYER
- **Vote on Invitations**: Can vote on role change invitations
- **Content Moderation**: Can review and moderate flagged content
- **User Management**: Can view and manage user accounts
- **Bulk Operations**: Can process multiple moderation actions

### **What SUPER_ADMIN Cannot Do:**
- **Promote to SUPER_ADMIN**: Cannot promote users to their own level
- **Promote to FOUNDER**: Cannot promote users to FOUNDER level
- **Direct Role Changes**: Must use invitation system for role changes
- **System Settings**: Cannot change platform-wide settings

### **Real-World Example:**
```
Scenario: A MODERATOR needs to be promoted to ADMIN
→ SUPER_ADMIN sends invitation to promote MODERATOR to ADMIN
→ Other SUPER_ADMINs and FOUNDER vote on the invitation
→ If approved, MODERATOR becomes ADMIN
→ If rejected, MODERATOR stays as MODERATOR
```

---

## 👨‍💼 **ADMIN**

### **What ADMIN Can Do:**
- **Promote Users**: Can promote users to MODERATOR role only
- **Demote Users**: Can demote MODERATOR users to CREATOR or BUYER
- **Vote on Invitations**: Can vote on role change invitations
- **Content Moderation**: Can review and moderate flagged content
- **User Management**: Can view and manage user accounts
- **Bulk Operations**: Can process multiple moderation actions

### **What ADMIN Cannot Do:**
- **Promote to ADMIN**: Cannot promote users to their own level
- **Promote to SUPER_ADMIN**: Cannot promote users to SUPER_ADMIN level
- **Promote to FOUNDER**: Cannot promote users to FOUNDER level
- **Direct Role Changes**: Must use invitation system for role changes
- **System Settings**: Cannot change platform-wide settings

### **Real-World Example:**
```
Scenario: A CREATOR wants to become a MODERATOR
→ ADMIN sends invitation to promote CREATOR to MODERATOR
→ Other ADMINS, SUPER_ADMINs, and FOUNDER vote on the invitation
→ If approved, CREATOR becomes MODERATOR
→ If rejected, CREATOR stays as CREATOR
```

---

## 👮‍♂️ **MODERATOR**

### **What MODERATOR Can Do:**
- **Content Moderation**: Can review and moderate flagged content
- **Flag Content**: Can flag inappropriate content for review
- **User Reports**: Can view and respond to user reports
- **Bulk Operations**: Can process multiple moderation actions
- **Vote on Invitations**: Can vote on role change invitations

### **What MODERATOR Cannot Do:**
- **Promote Users**: Cannot promote users to any role
- **Demote Users**: Cannot demote users from any role
- **Send Invitations**: Cannot send role change invitations
- **User Management**: Cannot directly manage user accounts
- **System Settings**: Cannot change platform-wide settings

### **Real-World Example:**
```
Scenario: A user flags inappropriate content
→ MODERATOR reviews the flagged content
→ MODERATOR can approve, reject, or request changes
→ MODERATOR can add notes explaining their decision
→ Creator gets notified of the decision
```

---

## 🎨 **CREATOR**

### **What CREATOR Can Do:**
- **Upload Models**: Can upload 3D models to the marketplace
- **Sell Models**: Can set prices and sell their models
- **Manage Models**: Can edit, update, or delete their own models
- **Flag Content**: Can flag inappropriate content for review
- **User Reports**: Can report other users for inappropriate behavior
- **Switch to BUYER**: Can switch to BUYER role if they want to stop creating

### **What CREATOR Cannot Do:**
- **Moderate Content**: Cannot moderate other users' content
- **Manage Users**: Cannot manage other user accounts
- **Role Changes**: Cannot promote or demote other users
- **Admin Access**: Cannot access admin features
- **Vote on Invitations**: Cannot vote on role change invitations

### **Real-World Example:**
```
Scenario: CREATOR uploads a new 3D model
→ Model goes live immediately (no approval needed)
→ Other users can buy and download the model
→ If someone flags the model, moderators will review it
→ CREATOR can edit or delete their own models anytime
```

---

## 🛒 **BUYER**

### **What BUYER Can Do:**
- **Browse Models**: Can view and search all available models
- **Purchase Models**: Can buy and download models
- **Leave Reviews**: Can review models they've purchased
- **Flag Content**: Can flag inappropriate content for review
- **User Reports**: Can report other users for inappropriate behavior
- **Switch to CREATOR**: Can switch to CREATOR role if they want to start creating

### **What BUYER Cannot Do:**
- **Upload Models**: Cannot upload or sell models
- **Moderate Content**: Cannot moderate other users' content
- **Manage Users**: Cannot manage other user accounts
- **Role Changes**: Cannot promote or demote other users
- **Admin Access**: Cannot access admin features
- **Vote on Invitations**: Cannot vote on role change invitations

### **Real-World Example:**
```
Scenario: BUYER finds inappropriate content
→ BUYER clicks "Flag Content" button
→ BUYER selects reason (inappropriate, copyright, etc.)
→ BUYER adds explanation of why it's inappropriate
→ Moderators review the flag and take action
→ BUYER gets notified of the decision
```

---

## 🔄 **Role Switching Rules**

### **Automatic Switching (No Approval Needed):**
- **BUYER ↔ CREATOR**: Users can switch between these roles freely
- **Reason**: These are basic user roles, not administrative roles

### **Invitation Required (Voting Needed):**
- **CREATOR → MODERATOR**: Requires invitation and voting
- **MODERATOR → ADMIN**: Requires invitation and voting
- **ADMIN → SUPER_ADMIN**: Requires invitation and voting
- **Any Role → FOUNDER**: Requires invitation and voting

### **Why Voting is Required:**
- **Security**: Prevents unauthorized role changes
- **Accountability**: Multiple people must agree on role changes
- **Transparency**: All role changes are logged and tracked
- **Quality Control**: Ensures only qualified people get administrative roles

---

## 🚩 **Content Flagging System**

### **Who Can Flag Content:**
- **All Users**: BUYER, CREATOR, MODERATOR, ADMIN, SUPER_ADMIN, FOUNDER
- **Reason**: Everyone should be able to report inappropriate content

### **What Can Be Flagged:**
- **3D Models**: Inappropriate, copyright violations, spam, low quality
- **Comments**: Harassment, spam, inappropriate language
- **Reviews**: Fake reviews, inappropriate content
- **Users**: Harassment, spam accounts, fake profiles

### **Flagging Process:**
1. **User flags content** → Content goes to moderation queue
2. **Moderator reviews** → Makes decision (approve/reject/request changes)
3. **Users notified** → Creator and flagger get notified of decision
4. **Action taken** → Content removed, approved, or changes requested

---

## 📊 **Permission Summary Table**

| Action | BUYER | CREATOR | MODERATOR | ADMIN | SUPER_ADMIN | FOUNDER |
|--------|-------|---------|-----------|-------|-------------|---------|
| **Upload Models** | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Sell Models** | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Flag Content** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Moderate Content** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Promote Users** | ❌ | ❌ | ❌ | MODERATOR only | ADMIN/MODERATOR | All |
| **Demote Users** | ❌ | ❌ | ❌ | MODERATOR only | ADMIN/MODERATOR | All |
| **Vote on Invitations** | ❌ | ❌ | ✅ | ✅ | ✅ | ✅ |
| **Send Invitations** | ❌ | ❌ | ❌ | MODERATOR only | ADMIN/MODERATOR | All |
| **Direct Role Changes** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **System Settings** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 🔒 **Security Notes**

### **Self-Protection Rules:**
- **No Self-Promotion**: Users cannot promote themselves to higher roles
- **No Self-Demotion**: Users cannot demote themselves (except BUYER ↔ CREATOR)
- **Voting Required**: All role changes require approval from other users
- **Audit Trail**: All actions are logged and tracked

### **Emergency Procedures:**
- **FOUNDER Override**: FOUNDER can take immediate action in emergencies
- **Bulk Operations**: Administrators can process multiple issues at once
- **Escalation**: Complex issues can be escalated to higher-level moderators

---

## 📞 **Getting Help**

### **If You Need a Role Change:**
1. **Contact an ADMIN** or **SUPER_ADMIN** to request an invitation
2. **Explain why** you need the role change
3. **Wait for voting** - other administrators will review your request
4. **Get notified** of the decision

### **If You See Inappropriate Content:**
1. **Click "Flag Content"** on the content
2. **Select the reason** (inappropriate, copyright, spam, etc.)
3. **Add explanation** of why it's inappropriate
4. **Submit the flag** - moderators will review it

### **If You Have Questions:**
- **Check this document** for role permissions
- **Contact support** for technical issues
- **Ask administrators** for role-related questions

---

*This document is updated whenever role permissions change. Last updated: January 15, 2025 - 21:00 UTC*
