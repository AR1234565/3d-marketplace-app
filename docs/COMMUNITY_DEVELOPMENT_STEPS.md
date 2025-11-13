# 🚀 Community Page Development - Step-by-Step Plan

**Created**: October 30, 2025  
**Status**: 📋 Ready to Start Development  
**Starting Phase**: Phase 3A - Core Community Infrastructure

---

## ✅ **What We Have (Prerequisites)**

### **✅ Already Complete:**
1. ✅ UI Pages exist (community listing, thread detail) - using mock data
2. ✅ Messaging system with report dialog component
3. ✅ Contacts/Blocks system
4. ✅ User authentication and profiles
5. ✅ Notification system
6. ✅ Commerce system (for future tutorials/courses payments)

### **❌ What's Missing:**
1. ❌ Database tables for threads, comments, votes, bookmarks
2. ❌ API routes for thread CRUD operations
3. ❌ API routes for comments/replies
4. ❌ Integration of report dialog for threads/comments
5. ❌ "New Thread" creation page
6. ❌ Real data fetching replacing mock data

---

## 📋 **Step-by-Step Implementation Plan**

### **STEP 1: Database Setup (Day 1)**

**File to Create**: `db/sql/phase3a_community_threads_setup.sql`

**Tables to Create:**
1. `community_threads`
   - id, title, content, author_id, category, status, is_pinned, is_locked, is_answered
   - view_count, reply_count, like_count
   - created_at, updated_at

2. `thread_comments`
   - id, thread_id, author_id, content, parent_comment_id (for replies)
   - is_answer (mark best answer)
   - like_count, created_at, updated_at

3. `thread_votes`
   - id, thread_id OR comment_id, user_id, vote_type ('up' | 'down')
   - created_at

4. `thread_bookmarks`
   - id, thread_id, user_id, created_at

5. `thread_tags`
   - id, thread_id, tag_name

**RLS Policies Needed:**
- Users can read all public threads
- Users can create threads (own content)
- Users can edit/delete own threads
- Moderators can pin/lock/delete any thread
- Comments: similar permissions
- Votes: users can vote, prevent duplicate votes

**Indexes Needed:**
- thread_id on comments
- author_id on threads/comments
- category, status on threads
- tag_name on thread_tags
- user_id + thread_id on bookmarks (unique)

**Triggers Needed:**
- Auto-update thread reply_count on comment insert/delete
- Auto-update thread like_count on vote insert/delete
- Auto-update comment like_count on vote insert/delete

---

### **STEP 2: API Routes - Threads (Day 2)**

**Files to Create:**

1. `app/api/community/threads/route.ts`
   - `GET` - List threads (with filters: category, search, status)
   - `POST` - Create new thread

2. `app/api/community/threads/[id]/route.ts`
   - `GET` - Get thread details with comments
   - `PUT` - Update thread (own or moderator)
   - `DELETE` - Delete thread (own or moderator)

3. `app/api/community/threads/[id]/pin/route.ts`
   - `POST` - Pin thread (moderators only)

4. `app/api/community/threads/[id]/lock/route.ts`
   - `POST` - Lock thread (moderators only)

---

### **STEP 3: API Routes - Comments (Day 2-3)**

**Files to Create:**

1. `app/api/community/threads/[id]/comments/route.ts`
   - `GET` - Get comments for thread (with nested replies)
   - `POST` - Create comment/reply

2. `app/api/community/comments/[id]/route.ts`
   - `PUT` - Update comment (own)
   - `DELETE` - Delete comment (own or moderator)

3. `app/api/community/comments/[id]/answer/route.ts`
   - `POST` - Mark comment as best answer (thread author or moderator)

---

### **STEP 4: API Routes - Votes & Bookmarks (Day 3)**

**Files to Create:**

1. `app/api/community/threads/[id]/vote/route.ts`
   - `POST` - Vote on thread (upvote/downvote)
   - `DELETE` - Remove vote

2. `app/api/community/comments/[id]/vote/route.ts`
   - `POST` - Vote on comment
   - `DELETE` - Remove vote

3. `app/api/community/threads/[id]/bookmark/route.ts`
   - `POST` - Bookmark thread
   - `DELETE` - Remove bookmark

---

### **STEP 5: Report Integration (Day 3)**

**Reuse Existing:**
- `components/ui/report-message-dialog.tsx` - Already exists!

**Files to Create:**

1. `app/api/community/reports/route.ts`
   - `POST` - Report thread/comment (reuse message_reports table OR create community_reports)
   - `GET` - Get reports (moderators only)

**Integration:**
- Add report button to thread detail page
- Add report button to each comment
- Wire up to existing report dialog component

---

### **STEP 6: UI Updates - Community Listing (Day 4)**

**File to Update**: `app/community/page.tsx`

**Changes:**
1. Remove mock data
2. Add `useEffect` to fetch threads from `/api/community/threads`
3. Wire up search input (debounced API call)
4. Wire up category filter buttons
5. Wire up "New Post" button → link to `/community/new`
6. Update thread cards to use real data
7. Add loading states
8. Add empty states

---

### **STEP 7: Create New Thread Page (Day 4)**

**File to Create**: `app/community/new/page.tsx`

**Features:**
- Title input
- Rich text editor (or markdown editor) for content
- Category selector
- Tags input (multi-select or comma-separated)
- Submit button
- Form validation
- Redirect to new thread after creation

**Components Needed:**
- Textarea or rich text editor component
- Tag input component (or use existing)

---

### **STEP 8: UI Updates - Thread Detail (Day 5)**

**File to Update**: `app/community/thread/[id]/page.tsx`

**Changes:**
1. Remove mock data
2. Fetch thread from `/api/community/threads/[id]`
3. Fetch comments from API
4. Wire up "Like" button → call vote API
5. Wire up "Reply" buttons → show reply form
6. Wire up "Post Reply" → submit to API
7. Wire up "Edit" button (only for own thread) → edit modal/page
8. Wire up "Pin/Lock/Delete" (moderators only)
9. Wire up "Report" button → open report dialog
10. Wire up "Share" button → copy link or share modal
11. Display nested replies properly
12. Show "Best Answer" badge
13. Mark as "Answered" if best answer selected

---

### **STEP 9: Block Integration (Day 5)**

**Reuse Existing:**
- User blocks system already exists
- `user_blocks` table exists

**Integration:**
- Filter out blocked users' threads from listings
- Filter out blocked users' comments from threads
- Prevent blocked users from commenting on your threads
- Show "Blocked User" message in UI if needed

---

### **STEP 10: Testing & Polish (Day 6)**

**Tasks:**
1. Test all CRUD operations
2. Test permissions (own vs others vs moderators)
3. Test RLS policies
4. Test search and filters
5. Test nested replies
6. Test voting system
7. Test bookmarking
8. Test reporting
9. Test block integration
10. Fix any bugs
11. Add error handling
12. Add loading states everywhere
13. Add empty states
14. Mobile responsiveness check

---

## 🎯 **Quick Start Checklist**

Before you start coding, make sure:

- [ ] Database access ready (Supabase credentials)
- [ ] Can run SQL migrations
- [ ] Testing environment ready
- [ ] Review existing report dialog component
- [ ] Review existing blocks/contacts system
- [ ] Understand RLS policy patterns from existing code

---

## 📊 **Development Timeline**

| Step | Duration | Priority | Dependencies |
|------|----------|----------|--------------|
| 1. Database Setup | 2-3 hours | Critical | None |
| 2. Thread APIs | 3-4 hours | Critical | Step 1 |
| 3. Comment APIs | 3-4 hours | Critical | Step 1 |
| 4. Votes & Bookmarks | 2-3 hours | High | Step 1 |
| 5. Report Integration | 2 hours | High | Step 2, 3 |
| 6. Listing UI | 3-4 hours | Critical | Step 2 |
| 7. New Thread Page | 3-4 hours | Critical | Step 2 |
| 8. Thread Detail UI | 4-5 hours | Critical | Step 2, 3, 4 |
| 9. Block Integration | 1-2 hours | Medium | Step 6, 8 |
| 10. Testing & Polish | 4-6 hours | Critical | All steps |

**Total Estimated Time**: 3-4 days of focused development

---

## 🚀 **Recommended Approach**

### **Option A: Incremental (Recommended)**
1. Do Steps 1-2 first (database + thread APIs)
2. Wire up basic listing and detail pages
3. Test with real data
4. Then add comments, votes, etc.

### **Option B: All-at-Once**
1. Complete Steps 1-9 first
2. Then test everything together

**I recommend Option A** - it's easier to debug and test incrementally.

---

## 📝 **Next Steps After Phase 3A**

Once threads are working:
- Phase 3B: Blogs & Tutorials (with video support)
- Phase 3C: Leaderboards & Gamification
- Phase 3D: Advanced Features (search, recommendations)

---

**Ready to start?** Let's begin with Step 1 - Database Setup! 🎉

