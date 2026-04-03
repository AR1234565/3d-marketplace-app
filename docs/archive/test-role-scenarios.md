# 🧪 Role Management Test Scenarios

## **Test Plan for Role Promotion/Demotion System**

### **📋 Test Scenarios**

#### **1. FOUNDER Tests**
- ✅ **Direct Promotion**: CREATOR → SUPER_ADMIN
- ✅ **Direct Promotion**: CREATOR → ADMIN  
- ✅ **Direct Promotion**: CREATOR → MODERATOR
- ✅ **Direct Demotion**: SUPER_ADMIN → CREATOR
- ✅ **Direct Demotion**: ADMIN → CREATOR
- ✅ **Direct Demotion**: MODERATOR → CREATOR
- ✅ **Invitation Promotion**: CREATOR → SUPER_ADMIN (voting)
- ✅ **Invitation Demotion**: SUPER_ADMIN → CREATOR (voting)

#### **2. SUPER_ADMIN Tests**
- ✅ **Direct Promotion**: CREATOR → ADMIN
- ✅ **Direct Promotion**: CREATOR → MODERATOR
- ❌ **Direct Promotion**: CREATOR → SUPER_ADMIN (should fail)
- ❌ **Direct Demotion**: SUPER_ADMIN → CREATOR (should fail - use invitation)
- ✅ **Invitation Demotion**: ADMIN → CREATOR (voting)
- ✅ **Invitation Demotion**: MODERATOR → CREATOR (voting)
- ❌ **Invitation Demotion**: SUPER_ADMIN → CREATOR (should fail)

#### **3. ADMIN Tests**
- ✅ **Direct Promotion**: CREATOR → MODERATOR
- ❌ **Direct Promotion**: CREATOR → ADMIN (should fail)
- ❌ **Direct Promotion**: CREATOR → SUPER_ADMIN (should fail)
- ❌ **Direct Demotion**: MODERATOR → CREATOR (should fail - use invitation)
- ✅ **Invitation Demotion**: MODERATOR → CREATOR (voting)
- ❌ **Invitation Demotion**: ADMIN → CREATOR (should fail)

#### **4. MODERATOR Tests**
- ❌ **No Promotion/Demotion Access** (should fail)

#### **5. CREATOR/BUYER Tests**
- ❌ **No Promotion/Demotion Access** (should fail)

### **🎯 Expected Results**

#### **API Responses**
- **200**: Success
- **400**: Bad Request (missing parameters)
- **401**: Unauthorized (not logged in)
- **403**: Forbidden (insufficient permissions)
- **409**: Conflict (same role level, user already has role)

#### **UI Behavior**
- **FOUNDER**: Sees all roles in dropdown
- **SUPER_ADMIN**: Sees only ADMIN and MODERATOR roles
- **ADMIN**: Sees only MODERATOR role
- **Others**: No role management options

### **🔍 Test Commands**

```bash
# Test FOUNDER promotion
curl -X POST http://localhost:3001/api/admin/roles/promote \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <founder-token>" \
  -d '{"userId":"<user-id>","newRole":"SUPER_ADMIN","reason":"Test promotion"}'

# Test SUPER_ADMIN demotion invitation
curl -X POST http://localhost:3001/api/admin/roles/invite \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <super-admin-token>" \
  -d '{"email":"user@example.com","targetRole":"CREATOR","reason":"Test demotion"}'
```

### **✅ Success Criteria**
1. All role hierarchy rules are enforced
2. Error messages are clear and helpful
3. UI only shows allowed roles for each user level
4. Voting system works for invitations
5. Direct promotions/demotions work for authorized users
6. No existing functionality is broken
