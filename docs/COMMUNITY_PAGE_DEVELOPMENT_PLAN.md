# 🌐 Community Page Development Plan

**Created**: January 16, 2025  
**Status**: 📝 **PLANNED** - Awaiting Development  
**Version**: 1.0.0  
**Estimated Duration**: 6-10 weeks total

---

## 📋 **Executive Summary**

This document outlines the complete development plan for the Community section of the 3D Marketplace, including threads, blogs, tutorials, courses, leaderboards, and an integrated reporting system. The plan is designed to scale the Phase 3 Reporting System to serve both content moderation and community safety.

---

## 🎯 **Core Vision**

Transform the Community page from a static UI into a fully functional discussion platform where creators can:
- Share knowledge through threads, tutorials, and courses
- Build reputation through participation
- Earn recognition via leaderboards
- Report issues through integrated moderation system

---

## 📊 **Development Phases**

### **Phase 3A: Core Community Infrastructure** 
**Duration**: 1-2 weeks | **Priority**: High | **Status**: 📝 Planned

#### **Objectives**
- Build thread system with full CRUD operations
- Implement comment/reply system with voting
- Create user profile visibility
- Integrate Phase 3 Reporting System

#### **Key Features**

**1. Thread System**
- Create/Edit/Delete threads
- Rich text editor (markdown support)
- Categories: Q&A, Discussion, Showcase, Tutorial, Announcement
- Tags: Custom user tags (#modeling, #texturing, #animation)
- Search by title/content/author/tags
- Filter by category/status (open/closed/resolved)
- **Report button** - Users can report inappropriate threads/content
- **Block integration** - Blocked users cannot interact with your threads

**2. Comment System**
- Nested replies (unlimited depth)
- Upvote/Downvote system
- Comment threading visualization
- Mark as "Best Answer" (for Q&A)
- Edit/Delete own comments
- Report button on every comment

**3. User Interaction**
- Follow user functionality
- Bookmark threads (save for later)
- View user's threads/comments/bookmarks
- User badges (contributor, expert, newcomer)
- Activity timeline

**4. Phase 3 Reporting Integration**
- Report button on threads, comments, users, messages, blogs, tutorials
- Categories: Harassment, Spam, Off-Topic, Trolling, Impersonation, Copyright, Inappropriate Content, Threats
- **Message Reporting** - Report inappropriate messages in conversations
- Quick action buttons (Hide, Block User)
- Pattern detection (multiple reports against same user)
- Auto-priority assignment
- **Integrated with messaging reports** - Same system handles all report types

**Deliverables**
- ✅ Thread CRUD operations
- ✅ Comment/reply system
- ✅ Voting system
- ✅ Search & filters
- ✅ User profiles
- ✅ Report submission interface
- ✅ Report queue for moderators
- ✅ Resolution workflow

**Database Tables Needed**
- `community_threads` - Thread metadata
- `thread_comments` - Comments and replies
- `thread_votes` - Upvote/downvote tracking
- `thread_bookmarks` - User bookmarks
- `user_reports` - Report submissions
- `report_resolutions` - Moderator decisions

**APIs Needed**
- `POST /api/community/threads` - Create thread
- `GET /api/community/threads` - List threads
- `GET /api/community/threads/[id]` - Get thread details
- `PUT /api/community/threads/[id]` - Update thread
- `DELETE /api/community/threads/[id]` - Delete thread
- `POST /api/community/threads/[id]/comments` - Add comment
- `POST /api/community/reports` - Submit report
- `GET /api/community/reports` - Get report queue

---

### **Phase 3B: Blog & Tutorial System**
**Duration**: 2-3 weeks | **Priority**: High | **Status**: 📝 Planned

#### **Objectives**
- Build blog publishing platform
- Create tutorial creation system
- Implement rich content editing
- Add file attachments and media embedding

#### **Key Features**

**1. Blog System**
- Markdown editor OR WYSIWYG editor
- **Video Support**:
  - Video embeds (YouTube, Vimeo, direct upload)
  - Video upload to storage (with transcoding/compression)
  - Video player with controls (play, pause, seek, quality)
  - Thumbnail generation from video
  - Video captions/subtitles support
  - Video duration display
- Rich text content (text, images, code blocks, quotes)
- Draft management (save as draft, auto-save)
- Publication scheduling
- Featured blog carousel on community homepage
- Categories: News, Tips, Reviews, Case Studies, Video Tutorials
- Social sharing (with video preview)
- Reading/watching time estimation
- View/like/comment tracking

**2. Tutorial System**
- Step-by-step tutorial creator
- **Video Tutorial Support**:
  - Video-based tutorials (full video steps)
  - Hybrid tutorials (mix of video and text steps)
  - Video upload per step with progress tracking
  - Video playback controls (speed, quality, playback position)
  - Video transcript generation (optional AI)
  - Step completion tracking (must watch video to complete)
  - Video duration tracking and display
- Text-based tutorials (step title, description, images, attachments)
- Rich content per step (text, images, videos, code snippets, attachments)
- Difficulty levels (Beginner, Intermediate, Advanced)
- Required tools/skills listing
- Completion tracking for learners (text read + video watched)
- Certificate generation
- Tutorial marketplace integration

**3. Enhanced Reporting for Blogs/Tutorials**
- Report categories: Plagiarism, Misinformation, Scam, Broken Content
- Evidence attachment (screenshots)
- Link to plagiarized source
- Fraud detection for paid content
- Quality assurance workflow

**Deliverables**
- ✅ Blog creation/editing UI (with video upload/embed)
- ✅ Video player component for blogs
- ✅ Tutorial builder interface (text + video steps)
- ✅ Video upload and transcoding system
- ✅ Video player with progress tracking for tutorials
- ✅ File upload system (images, videos, documents)
- ✅ Media embedding (YouTube, Vimeo, direct videos)
- ✅ Completion tracking (text + video completion)
- ✅ Payment integration for premium tutorials
- ✅ Report system integration
- ✅ Editorial review workflow
- ✅ Video thumbnail generation
- ✅ Video transcription support (optional)

**Database Tables Needed**
- `community_blogs` - Blog posts (with video_url, video_duration, has_video fields)
- `blog_drafts` - Unsaved drafts (with video metadata)
- `tutorials` - Tutorial data (tutorial_type: 'text' | 'video' | 'hybrid')
- `tutorial_steps` - Individual steps (with video_url, video_duration, step_type, transcript)
- `tutorial_completions` - User progress tracking (with video_watched_seconds, is_complete)
- `tutorial_certificates` - Completion certificates
- `media_attachments` - Files/uploads (supports video files with metadata)
- `video_transcriptions` - Video transcript/caption storage (optional)

**APIs Needed**
- `POST /api/community/blogs` - Create blog (with video upload)
- `GET /api/community/blogs` - List blogs (filter by has_video)
- `POST /api/community/blogs/[id]/video` - Upload/update video for blog
- `POST /api/community/tutorials` - Create tutorial (with video steps)
- `GET /api/community/tutorials` - List tutorials (filter by type: text/video/hybrid)
- `POST /api/community/tutorials/[id]/steps` - Add step (text or video)
- `POST /api/community/tutorials/[id]/steps/[stepId]/video` - Upload video for step
- `POST /api/community/tutorials/[id]/progress` - Update progress (including video position)
- `POST /api/community/tutorials/[id]/complete` - Mark tutorial complete
- `POST /api/community/upload/video` - Upload video file (with transcoding)
- `POST /api/community/upload` - Upload files (images, documents)

---

### Courses (Premium Learning Tracks)
**Duration**: 2-3 weeks | **Priority**: Medium-High | **Status**: 📝 Planned

#### Objectives
- Create structured, premium, multi-module learning products that can be purchased and tracked
- Reuse commerce (orders, license) and messaging (Q&A) systems

#### Key Features
- Course entity with metadata (title, summary, difficulty, estimated duration, price_cents, thumbnail)
- Modules and lessons hierarchy (text, video, attachments)
- **Video Lesson Support**:
  - Video-based lessons with upload/embed support
  - Video player with progress tracking (resume from last position)
  - Video quality selection (720p, 1080p, etc.)
  - Video playback speed controls
  - Video transcripts/captions for accessibility
  - Completion tracking based on video watched percentage
- Progress tracking per lesson and module; resume where you left off
- Assessments/quizzes (basic, optional)
- Completion certificate (PDF) generation
- Discussion/Q&A per course (reuses threads or per-course comments)
- Ratings/reviews; fraud/spam reporting integrated
- Purchasing via existing commerce (orders, order_items, license_granted notifications)

#### Deliverables
- ✅ Course catalog UI with filters and search
- ✅ Course detail page with syllabus and purchase CTA
- ✅ Lesson viewer with progress and attachments
- ✅ Video player component for course lessons
- ✅ Video upload and management for course creators
- ✅ Progress tracking and completion (text + video)
- ✅ Commerce integration (buy, license, downloadables)
- ✅ Reporting and moderation hooks

#### Database Tables Needed
- `courses` (id, title, description, price_cents, currency, difficulty, thumbnail_url, owner_id, status, created_at)
- `course_modules` (id, course_id, title, order_index)
- `course_lessons` (id, module_id, title, order_index, lesson_type: 'text' | 'video' | 'hybrid', content_richtext, video_url, video_duration, attachment_refs)
- `course_progress` (user_id, lesson_id, completed_at, last_position_seconds, video_watched_seconds, completion_percentage)
- `course_certificates` (id, user_id, course_id, issued_at, certificate_url)
- Reuse: `orders`, `order_items`, `license_agreements`, `media_attachments`, `video_transcriptions`

#### APIs Needed
- `GET /api/community/courses` - List courses (filters, pagination)
- `GET /api/community/courses/[id]` - Course detail + syllabus
- `POST /api/community/courses` - Create/update (creators/admin)
- `POST /api/community/courses/[id]/lessons/[lessonId]/video` - Upload video for lesson
- `GET /api/community/courses/[id]/progress` - Get user progress (including video positions)
- `POST /api/community/courses/[id]/progress` - Update progress (including video watched time)
- `POST /api/community/courses/[id]/complete` - Complete course and issue certificate
- `POST /api/community/courses/[id]/purchase` - Create order (uses commerce)

#### Integration Notes
- Surface purchased courses in `components/dashboard/user-dashboard.tsx` (existing placeholder) using orders/licensing
- Notifications: reuse `license_granted`, `download_available` after purchase; add `course_completed` (future)
- RLS: learners see purchased content; public previews allowed for free lessons

---

### **Phase 3C: Leaderboards & Gamification**
**Duration**: 1-2 weeks | **Priority**: Medium | **Status**: 📝 Planned

#### **Objectives**
- Implement multiple leaderboard types
- Add tournament system
- Create achievement/badge system
- Integrate reporting for integrity

#### **Key Features**

**1. Leaderboard Types**
- **Top Sellers**: Most model sales ($ earnings)
- **Top Earners**: Highest revenue from content
- **Most Tournaments Won**: Community competitions
- **Tutorial Views**: Most viewed tutorials
- **Most Liked**: Highest thread/blog likes
- **Top Contributors**: Best answers, helpful content
- **Weekly/Monthly/All-Time** time filters

**2. Tournament System**
- Create/manage tournaments (moderators)
- Join tournaments (creators)
- Time-limited competitions
- Specific challenges (e.g., "Best Low-Poly Character")
- Leaderboard rankings
- Rewards distribution
- Entry requirements

**3. Achievement System**
- **Badges**: Contributor, Expert, Mentor, Champion
- **Milestones**: First 10 likes, 100 views, etc.
- **Streaks**: Daily active days
- **Certificates**: Tutorial completion, skills
- **Reputation Points**: Based on helpful content

**4. Reporting Integration for Integrity**
- Report categories: Cheating, Fraud, Fake Wins, Stat Manipulation
- Pattern detection across tournaments
- Fraud investigation workflow
- Sanction system (disqualification, warnings)

**Deliverables**
- ✅ Leaderboard display components
- ✅ Tournament creation/management
- ✅ Entry system for tournaments
- ✅ Achievement tracking
- ✅ Badge display on profiles
- ✅ Report investigation tools
- ✅ Sanction system
- ✅ Reward distribution

**Database Tables Needed**
- `leaderboards` - Leaderboard data
- `tournaments` - Tournament info
- `tournament_entries` - User entries
- `tournament_results` - Final standings
- `achievements` - Achievement definitions
- `user_achievements` - User badge tracking
- `reputation_points` - Points system

**APIs Needed**
- `GET /api/community/leaderboards/[type]` - Get leaderboard
- `POST /api/community/tournaments` - Create tournament
- `POST /api/community/tournaments/[id]/join` - Join tournament
- `GET /api/community/achievements` - List achievements
- `POST /api/community/reports/integrity` - Report cheating

---

### **Phase 3D: Advanced Community Features**
**Duration**: 2-3 weeks | **Priority**: Medium | **Status**: 📝 Planned

#### **Objectives**
- Add real-time updates
- Implement advanced search
- Create smart recommendations
- Build moderation analytics

#### **Key Features**

**1. Real-Time Features**
- Live notifications (new reply, mention)
- Online status indicators
- Typing indicators in threads
- Live comment updates
- Push notifications

**2. Advanced Search**
- Full-text search across threads/blogs/tutorials
- Advanced filters (author, date, tags, category)
- Saved search queries
- Search operators (title:, author:, tag:)
- Recent searches history

**3. Smart Recommendations**
- Personalized content feed
- "You might be interested in..."
- Based on your activity
- Trending content
- Users to follow
- Similar content suggestions

**4. Reporting Analytics**
- Pattern detection across reports
- Trending issues monitoring
- Community health metrics
- Abuse prevention
- Early warning system

**Deliverables**
- ✅ Real-time WebSocket integration
- ✅ Advanced search interface
- ✅ Recommendation engine
- ✅ Analytics dashboard
- ✅ Pattern detection system
- ✅ Community health metrics
- ✅ Abusive behavior alerts

**Database Tables Needed**
- `search_history` - User search queries
- `user_recommendations` - Personalized suggestions
- `report_patterns` - Behavioral patterns
- `community_analytics` - Metrics tracking
- `notification_subscriptions` - Push subscriptions

**APIs Needed**
- `GET /api/community/search?q=query` - Search
- `GET /api/community/recommendations` - Get suggestions
- `GET /api/community/analytics` - Get metrics
- WebSocket: `/api/ws/community` - Real-time updates

---

## 🔄 **Phase 3 Reporting System Integration**

### **How Reporting Works**

#### **For Users**
```
1. User sees inappropriate content
2. Clicks "Report" button
3. Selects report category (harassment, spam, etc.)
4. Adds description (optional)
5. Attaches evidence (screenshots)
6. Submits report
7. Receives confirmation notification
8. Gets status updates
9. Receives resolution notification
10. Can appeal if needed
```

#### **For Moderators**
```
1. Moderator sees report in queue
2. Views reported content + context
3. Checks user's report history
4. Investigates pattern (if multiple reports)
5. Makes decision:
   - Dismiss (false alarm)
   - Warn user (minor violation)
   - Remove content (clear violation)
   - Temporary suspension (repeated violations)
   - Ban user (severe violations)
6. Adds resolution notes
7. System notifies reporter
8. Report archived
```

### **Report Categories by Content Type**

| **Content Type** | **Report Categories** |
|-----------------|----------------------|
| **Threads** | Harassment, Spam, Off-Topic, Trolling, Impersonation, Copyright |
| **Comments** | Harassment, Spam, Hate Speech, Impersonation, Offensive |
| **Blogs** | Plagiarism, Misinformation, Spam, Scam, Copyright, Broken |
| **Tutorials** | Scam, Broken Content, Fraud, Copyright, Misleading, Incomplete |
| **Users** | Harassment Pattern, Multiple Accounts, Platform Abuse, Suspicious |
| **Leaderboards** | Cheating, Fake Wins, Fraud, Stat Manipulation, Unfair Advantage |

### **Auto-Priority Assignment**

```typescript
// Priority calculation
if (report.type === 'harassment' && hasPattern) → URGENT
if (report.type === 'scam' && isVerified) → URGENT
if (report.type === 'spam') → LOW
if (multipleReportsOnSameUser) → HIGH
if (firstTimeReport) → NORMAL
```

---

## 📊 **Development Timeline**

### **Week 1-2: Phase 3A**
- Database tables creation
- Thread system APIs
- Comment system APIs
- Basic reporting integration
- UI components for threads

### **Week 3-5: Phase 3B**
- Blog creation system
- Tutorial builder
- File upload system
- Enhanced reporting features
- Payment integration

### **Week 6-7: Phase 3C**
- Leaderboard system
- Tournament system
- Achievement tracking
- Reporting for integrity
- Reward distribution

### **Week 8-10: Phase 3D**
- Real-time features
- Advanced search
- Recommendations
- Analytics dashboard
- Testing & polish

---

## 🎯 **Success Criteria**

### **Must Have (MVP)**
- ✅ Users can create/read threads
- ✅ Users can comment/reply
- ✅ Users can vote on content
- ✅ Users can report issues
- ✅ Moderators can review reports
- ✅ Search functionality works

### **Should Have**
- ✅ Blogs with rich editor
- ✅ Tutorials with step-by-step format
- ✅ Leaderboards display
- ✅ Basic achievement system
- ✅ Real-time notifications

### **Nice to Have**
- ✅ Tournaments
- ✅ Advanced analytics
- ✅ AI recommendations
- ✅ WebSocket real-time updates

---

## 📝 **Notes**

- **Founder Approval**: Phase 3 requires founder approval before development begins
- **Reporting Integration**: Phase 3 Report System will be developed alongside community features
- **Testing Strategy**: Each phase will be tested with real content before moving forward
- **Future Phases**: Phase 4 (AI-assisted reporting) and Phase 5 (self-moderation) are future enhancements

---

## 🔗 **Related Documents**

- [Future Development Roadmap](./FUTURE_DEVELOPMENT_ROADMAP.md) - Overall roadmap
- [Moderator System Status](./MODERATOR_SYSTEM_STATUS.md) - Current implementation status
- [Phase 2 Completion Plan](./PHASE_2_COMPLETION_PLAN.md) - Notification system details

---

**Last Updated**: January 16, 2025  
**Next Review**: Before Phase 3A development begins  
**Document Owner**: Development Team  
**Approval Required By**: Founder


