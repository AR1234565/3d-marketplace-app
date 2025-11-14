# Community Features Testing Guide

This guide provides step-by-step instructions for testing all community features, including moderation capabilities, notifications, search, and user interactions.

---

## 📋 **Prerequisites**

1. **Database Setup**
   - Run `db/sql/add_community_notification_types.sql` to add notification types
   - Ensure all community tables are created (from `phase3b_blogs_tutorials_leaderboard.sql`)

2. **User Accounts Needed**
   - **FOUNDER** account (highest authority)
   - **SUPER_ADMIN** account
   - **ADMIN** account
   - **MODERATOR** account
   - **CREATOR** account (regular user)
   - **BUYER** account (regular user)

3. **Test Data**
   - Create at least 5-10 test threads
   - Create 2-3 test blogs
   - Create 2-3 test tutorials
   - Create some comments on threads

---

## 🧪 **Testing Phases**

### **Phase 1: Basic Content Creation & Viewing**

#### **1.1 Thread Creation**
1. **Login** as a BUYER or CREATOR
2. Navigate to `/community`
3. Click **"New Post"** button
4. Fill in:
   - Title: "Test Thread - [Your Name]"
   - Content: "This is a test thread for community testing"
   - Category: Select "Discussion"
   - Tags: Add 2-3 tags
5. Click **"Create Thread"**
6. **Verify:**
   - Thread appears in community listing
   - Thread is immediately visible (flag-based moderation)
   - You can view the thread detail page
   - Thread shows your name as author

#### **1.2 Blog Creation**
1. Navigate to `/community/blogs/new`
2. Fill in blog details:
   - Title: "Test Blog Post"
   - Excerpt: "This is a test blog excerpt"
   - Content: "Full blog content here..."
   - Category: Select a category
   - Tags: Add tags
3. Click **"Publish"**
4. **Verify:**
   - Blog appears in blogs listing
   - Blog is immediately visible
   - Blog shows correct metadata

#### **1.3 Tutorial Creation**
1. Navigate to `/community/tutorials/new`
2. Fill in tutorial details:
   - Title: "Test Tutorial"
   - Description: "This is a test tutorial"
   - Add at least 2 steps
3. Click **"Publish"**
4. **Verify:**
   - Tutorial appears in tutorials listing
   - Tutorial is immediately visible
   - Steps are displayed correctly

---

### **Phase 2: User Interactions**

#### **2.1 Commenting on Threads**
1. **Login** as User A (BUYER)
2. Navigate to a thread created by User B
3. Scroll to comments section
4. Type a comment: "This is a test comment"
5. Click **"Post Comment"**
6. **Verify:**
   - Comment appears immediately
   - Comment shows your name
   - User B receives a notification (check notification bell)

#### **2.2 Replying to Comments**
1. On the same thread, find a comment
2. Click **"Reply"** button
3. Type: "This is a reply to your comment"
4. Click **"Post Reply"**
5. **Verify:**
   - Reply appears nested under the comment
   - Comment author receives a notification
   - Reply is properly indented

#### **2.3 Liking Content**
1. **Login** as User A
2. Navigate to a thread/blog/tutorial created by User B
3. Click the **"Like"** button (heart icon)
4. **Verify:**
   - Like count increases
   - Button shows as "liked"
   - User B receives a notification
5. Click **"Like"** again to unlike
6. **Verify:**
   - Like count decreases
   - Button shows as "not liked"
   - No additional notification sent

#### **2.4 Bookmarking Threads**
1. Navigate to a thread
2. Click **"Bookmark"** button
3. Navigate to `/community/bookmarks` (if implemented)
4. **Verify:**
   - Thread appears in bookmarks list

---

### **Phase 3: Reporting System**

#### **3.1 Report a Thread**
1. **Login** as any user
2. Navigate to a thread
3. Click **"Report"** button (flag icon)
4. Select report type: "Spam"
5. Add description: "This appears to be spam content"
6. Click **"Submit Report"**
7. **Verify:**
   - Success message appears
   - Report is submitted (check moderation queue)

#### **3.2 Report a Comment**
1. Find a comment on a thread
2. Click **"Report"** button next to the comment
3. Select report type: "Inappropriate Content"
4. Submit the report
5. **Verify:**
   - Report is submitted successfully
   - Report appears in moderation queue

#### **3.3 Rate Limiting on Reports**
1. Try to submit 11 reports in quick succession
2. **Verify:**
   - After 10 reports, you get a rate limit error
   - Error message: "Too many reports. Try again in X minutes"

---

### **Phase 4: Moderation Actions**

#### **4.1 Access Moderation Queue**
1. **Login** as MODERATOR (or higher)
2. Navigate to `/admin/moderation`
3. **Verify:**
   - You can see the moderation queue
   - Reports are listed
   - Stats cards show pending/urgent counts

#### **4.2 Pin a Thread**
1. In moderation queue or on thread detail page
2. Click **"Moderation Actions"** (three dots menu)
3. Select **"Pin Thread"**
4. Confirm the action
5. **Verify:**
   - Thread appears at top of community listing
   - Thread author receives notification
   - Thread shows pinned indicator

#### **4.3 Lock a Thread**
1. On a thread detail page (as moderator)
2. Click **"Moderation Actions"**
3. Select **"Lock Thread"**
4. Confirm the action
5. **Verify:**
   - Thread shows "Locked" indicator
   - Comment form is disabled
   - Thread author receives notification
6. Try to comment (as regular user)
7. **Verify:**
   - You cannot post comments
   - Error message: "Thread is locked"

#### **4.4 Hide/Delete a Comment**
1. Find a comment on a thread
2. As moderator, click **"Moderation Actions"** on the comment
3. Select **"Hide Comment"** or **"Delete Comment"**
4. Add reason (optional): "Inappropriate content"
5. Confirm the action
6. **Verify:**
   - Comment is hidden/deleted
   - Comment author receives notification
   - Comment no longer visible to regular users

#### **4.5 Approve Content**
1. In moderation queue, find a pending report
2. Click **"View Content"** to see the reported content
3. Click **"Approve"** button
4. **Verify:**
   - Content remains visible
   - Report status changes to "resolved"
   - Content author receives approval notification

#### **4.6 Reject Content**
1. In moderation queue, find a pending report
2. Click **"Reject"** button
3. Add reason: "Violates community guidelines"
4. Confirm the action
5. **Verify:**
   - Content is hidden from public view
   - Content author receives rejection notification
   - Content no longer appears in listings
   - Report status changes to "resolved"

#### **4.7 Self-Moderation Prevention**
1. **Login** as MODERATOR
2. Create a thread as that moderator
3. Try to moderate your own thread
4. **Verify:**
   - You cannot moderate your own content
   - Error message: "Cannot moderate your own content"

---

### **Phase 5: Notifications**

#### **5.1 Check Notification Center**
1. **Login** as any user
2. Click the **notification bell** icon in navigation
3. **Verify:**
   - Unread count badge appears
   - Notifications are listed
   - Notifications show correct type icons

#### **5.2 Notification Types Testing**

**Thread Reply Notification:**
1. User A creates a thread
2. User B replies to the thread
3. **Verify:** User A receives "New reply to [thread title]" notification

**Comment Reply Notification:**
1. User A comments on a thread
2. User B replies to User A's comment
3. **Verify:** User A receives "User B replied to your comment" notification

**Like Notifications:**
1. User A creates content (thread/blog/tutorial)
2. User B likes the content
3. **Verify:** User A receives "User B liked your [content type]" notification
4. User B likes their own content
5. **Verify:** No notification sent (self-like prevention)

**Moderation Notifications:**
1. Moderator pins a thread
2. **Verify:** Thread author receives "Your thread was pinned" notification
3. Moderator locks a thread
4. **Verify:** Thread author receives "Your thread was locked" notification
5. Moderator deletes a comment
6. **Verify:** Comment author receives "Your comment was deleted" notification

#### **5.3 Mark Notifications as Read**
1. Click on a notification
2. **Verify:**
   - Notification is marked as read
   - Unread count decreases
   - Notification link navigates to correct content

#### **5.4 Mark All as Read**
1. Click **"Mark all as read"** button
2. **Verify:**
   - All notifications marked as read
   - Unread count becomes 0

---

### **Phase 6: Search & Discovery**

#### **6.1 Basic Search**
1. Navigate to `/community/search`
2. Enter search query: "test"
3. Click **"Search"**
4. **Verify:**
   - Results show threads, blogs, and tutorials containing "test"
   - Results are grouped by type
   - Each result shows title, excerpt, author, stats

#### **6.2 Filter by Content Type**
1. In search page, select **"Content Type: Threads"**
2. Enter search query
3. Click **"Search"**
4. **Verify:**
   - Only threads are shown in results
   - Blogs and tutorials are filtered out

#### **6.3 Filter by Category**
1. Select **"Category: Q&A"**
2. Enter search query
3. Click **"Search"**
4. **Verify:**
   - Only Q&A category content is shown

#### **6.4 Sort Results**
1. Search for content
2. Change **"Sort By"** to "Newest First"
3. **Verify:**
   - Results are sorted by creation date (newest first)
4. Change to **"Most Popular"**
5. **Verify:**
   - Results are sorted by like/view counts

#### **6.5 Search Rate Limiting**
1. Perform 101 searches in quick succession
2. **Verify:**
   - After 100 searches, you get rate limit error
   - Error message: "Too many searches. Please try again later."

---

### **Phase 7: User Profiles & Following**

#### **7.1 View User Profile**
1. Click on any user's name/avatar in a thread or comment
2. Navigate to `/users/[userId]`
3. **Verify:**
   - User profile shows:
     - Avatar
     - Display name
     - Role badge
     - Stats (threads, blogs, tutorials count)
     - Tabs for Threads, Blogs, Tutorials

#### **7.2 View User's Content**
1. On user profile page, click **"Threads"** tab
2. **Verify:**
   - User's threads are listed
   - Each thread shows title, stats, date
3. Click **"Blogs"** tab
4. **Verify:**
   - User's blogs are listed
5. Click **"Tutorials"** tab
6. **Verify:**
   - User's tutorials are listed

#### **7.3 Follow a User**
1. Navigate to another user's profile
2. Click **"Follow"** button
3. **Verify:**
   - Button changes to "Unfollow"
   - User is added to your contacts
4. Navigate to `/contacts` (if implemented)
5. **Verify:**
   - Followed user appears in contacts list

#### **7.4 Unfollow a User**
1. On a followed user's profile
2. Click **"Unfollow"** button
3. **Verify:**
   - Button changes to "Follow"
   - User is removed from contacts

---

### **Phase 8: Role-Based Access Control**

#### **8.1 BUYER Permissions**
1. **Login** as BUYER
2. **Verify:**
   - ✅ Can create threads, blogs, tutorials
   - ✅ Can comment, like, bookmark
   - ✅ Can report content
   - ❌ Cannot access `/admin/moderation`
   - ❌ Cannot see moderation actions on content
   - ❌ Cannot pin/lock/delete content

#### **8.2 CREATOR Permissions**
1. **Login** as CREATOR
2. **Verify:**
   - ✅ Same permissions as BUYER
   - ✅ Can create and manage own content
   - ❌ Cannot moderate other users' content

#### **8.3 MODERATOR Permissions**
1. **Login** as MODERATOR
2. **Verify:**
   - ✅ All BUYER permissions
   - ✅ Can access `/admin/moderation`
   - ✅ Can see moderation actions on all content
   - ✅ Can pin, lock, delete threads
   - ✅ Can hide, delete comments
   - ✅ Can approve/reject content
   - ✅ Can view all reports
   - ❌ Cannot moderate own content
   - ❌ Cannot change user roles

#### **8.4 ADMIN Permissions**
1. **Login** as ADMIN
2. **Verify:**
   - ✅ All MODERATOR permissions
   - ✅ Can access admin dashboard
   - ✅ Can manage user roles (if implemented)
   - ✅ Can view all admin logs

#### **8.5 SUPER_ADMIN Permissions**
1. **Login** as SUPER_ADMIN
2. **Verify:**
   - ✅ All ADMIN permissions
   - ✅ Full system access

#### **8.6 FOUNDER Permissions**
1. **Login** as FOUNDER
2. **Verify:**
   - ✅ All SUPER_ADMIN permissions
   - ✅ Highest level access

---

### **Phase 9: Edge Cases & Error Handling**

#### **9.1 Empty States**
1. Navigate to empty category
2. **Verify:**
   - Shows "No threads found" message
   - Suggests creating new content

#### **9.2 Invalid Content Access**
1. Try to access a deleted/rejected thread
2. **Verify:**
   - Shows 404 or "Content not found" error
   - Content doesn't appear in listings

#### **9.3 Concurrent Actions**
1. Open two browser tabs
2. Like content in tab 1
3. Like same content in tab 2
4. **Verify:**
   - Both actions are handled correctly
   - Like count is accurate

#### **9.4 Long Content**
1. Create thread with very long title (200+ chars)
2. **Verify:**
   - Validation prevents submission
   - Error message shown

#### **9.5 Special Characters**
1. Create content with special characters: `<>{}[]()&*%$#@!`
2. **Verify:**
   - Content is sanitized
   - No XSS vulnerabilities
   - Content displays correctly

---

## ✅ **Testing Checklist**

### **Content Management**
- [ ] Create thread
- [ ] Create blog
- [ ] Create tutorial
- [ ] Edit own content
- [ ] Delete own content
- [ ] View content detail pages

### **Interactions**
- [ ] Comment on thread
- [ ] Reply to comment
- [ ] Like thread
- [ ] Like comment
- [ ] Like blog
- [ ] Like tutorial
- [ ] Bookmark thread

### **Reporting**
- [ ] Report thread
- [ ] Report comment
- [ ] Report blog
- [ ] Report tutorial
- [ ] Rate limiting works

### **Moderation**
- [ ] Access moderation queue
- [ ] Pin thread
- [ ] Unpin thread
- [ ] Lock thread
- [ ] Unlock thread
- [ ] Hide comment
- [ ] Delete comment
- [ ] Approve content
- [ ] Reject content
- [ ] Self-moderation prevention

### **Notifications**
- [ ] Receive thread reply notification
- [ ] Receive comment reply notification
- [ ] Receive like notifications
- [ ] Receive moderation notifications
- [ ] Mark notification as read
- [ ] Mark all as read
- [ ] Click notification links

### **Search**
- [ ] Basic search works
- [ ] Filter by content type
- [ ] Filter by category
- [ ] Sort by relevance
- [ ] Sort by date
- [ ] Sort by popularity
- [ ] Rate limiting works

### **User Profiles**
- [ ] View user profile
- [ ] View user's threads
- [ ] View user's blogs
- [ ] View user's tutorials
- [ ] Follow user
- [ ] Unfollow user

### **Security**
- [ ] RLS policies enforced
- [ ] Rate limiting works
- [ ] XSS prevention
- [ ] SQL injection prevention
- [ ] Role-based access control
- [ ] Self-moderation prevention

---

## 🐛 **Common Issues & Solutions**

### **Issue: Notifications not appearing**
- **Solution:** Check browser console for errors
- **Solution:** Verify notification types are added to database
- **Solution:** Check user is not blocking notifications

### **Issue: Moderation actions not working**
- **Solution:** Verify user has MODERATOR+ role
- **Solution:** Check browser console for permission errors
- **Solution:** Verify RLS policies are enabled

### **Issue: Search returning no results**
- **Solution:** Verify content exists and is not rejected
- **Solution:** Check search query is not too restrictive
- **Solution:** Verify database indexes are created

### **Issue: Follow button not working**
- **Solution:** Verify user is logged in
- **Solution:** Check user_contacts table exists
- **Solution:** Verify RLS policies allow contact creation

---

## 📊 **Performance Testing**

1. **Load Testing:**
   - Create 100+ threads
   - Test pagination performance
   - Test search with large dataset

2. **Concurrent Users:**
   - Multiple users liking same content
   - Multiple users commenting simultaneously
   - Multiple moderators acting on same content

3. **Database Performance:**
   - Check query execution times
   - Verify indexes are being used
   - Monitor RLS policy performance

---

## 🎯 **Success Criteria**

All features are working correctly if:
- ✅ Users can create and view content
- ✅ Interactions (like, comment, bookmark) work
- ✅ Reporting system functions properly
- ✅ Moderation actions work for authorized users
- ✅ Notifications are sent and received correctly
- ✅ Search returns relevant results
- ✅ User profiles display correctly
- ✅ Following system works
- ✅ Role-based access is enforced
- ✅ Rate limiting prevents abuse
- ✅ No security vulnerabilities

---

**Last Updated:** [Current Date]
**Version:** 1.0.0

