# Database Collaboration Guide
**How to Work with Your AI Assistant on Database Changes**

---

## Current State ✓

Your database snapshot from October 28, 2025 is now loaded and I understand:
- ✅ All 20 public tables with RLS enabled
- ✅ All relationships (foreign keys)
- ✅ All indexes for query optimization
- ✅ All RLS policies for security
- ✅ All functions and triggers
- ✅ All enums and constraints
- ✅ Storage bucket configuration

**Reference:** `docs/DATABASE_SCHEMA_SNAPSHOT.md` (just created)

---

## Workflow for Database Changes

### Step 1: You Request a Change
Example: *"Add a new notification type 'model_featured'"*

### Step 2: I Analyze & Propose
- Check current schema (from the Oct 28 snapshot)
- Identify what needs to change
- Draft SQL migration
- Consider RLS policy updates
- Plan index adjustments (if needed)

### Step 3: I Create SQL Files
- Created in: `db/sql/your_change_name.sql`
- Includes: CREATE/ALTER statements, RLS policies, indexes
- Documented: Comments explain each change

### Step 4: You Review
- Open the SQL file
- Check comments
- Understand impact
- Verify RLS security

### Step 5: You Execute in Supabase
- Copy SQL
- Run in Supabase SQL Editor
- Confirm success
- Report any errors

### Step 6: Update Snapshot (If Needed)
- Export new snapshot from Supabase
- Update `28-10-2025` folder (or create new dated folder)
- Update `DATABASE_SCHEMA_SNAPSHOT.md`

---

## What I Can Do

✅ **Analyze** current schema structure  
✅ **Create** SQL migration files  
✅ **Design** RLS policies  
✅ **Optimize** indexes  
✅ **Plan** complex schema changes  
✅ **Document** all changes  
✅ **Troubleshoot** RLS issues  
✅ **Verify** foreign key relationships  

---

## What I Cannot Do

❌ **Cannot** directly connect to your Supabase database  
❌ **Cannot** execute SQL automatically  
❌ **Cannot** see live data  
❌ **Cannot** modify production without approval  
❌ **Cannot** bypass RLS for testing  

---

## Keeping Me Updated

### Option 1: Export New Schema Snapshots
**When:** After significant changes  
**How:**
1. Export from Supabase (as you did Oct 28, 2025)
2. Save to `YYYY-MM-DD/` folder
3. Share results or let me read the files

### Option 2: Share Specific Queries
**When:** Need to verify current state  
**How:**
```
SELECT * FROM information_schema.columns WHERE table_name = 'notifications';
```

### Option 3: Describe Changes
**When:** Quick updates  
**How:** "I added a column X to table Y"

---

## Best Practices

### ✅ DO:
- Request SQL files for all changes
- Review SQL before executing
- Export snapshots after major changes
- Test in development first
- Document custom changes
- Share error messages

### ❌ DON'T:
- Skip reviewing SQL files
- Execute untested migrations
- Modify RLS without reviewing
- Skip backups
- Share database credentials

---

## Example Scenarios

### Scenario 1: Add New Table
**Request:** "I need an `events` table for community events"

**My Response:**
1. Check schema for conflicts
2. Design table structure
3. Add foreign keys to `profiles`
4. Create RLS policies
5. Add indexes
6. Generate SQL file

**Output:** `db/sql/add_events_table.sql`

---

### Scenario 2: Modify Existing Table
**Request:** "Add `featured_at` timestamp to `models` table"

**My Response:**
1. Check current `models` structure
2. Add column definition
3. Create index if needed
4. Update relevant RLS policies
5. Generate SQL file

**Output:** `db/sql/add_featured_at_to_models.sql`

---

### Scenario 3: Add RLS Policy
**Request:** "Users should only see notifications from last 30 days"

**My Response:**
1. Review current notification policies
2. Add time-based filter policy
3. Test policy logic
4. Generate SQL file

**Output:** `db/sql/add_notification_time_filter.sql`

---

## Emergency Rollback

If something goes wrong:

### Option 1: Quick Fix SQL
Share error message → I generate fix SQL

### Option 2: Revert Migration
`ALTER TABLE table_name DROP COLUMN column_name;`

### Option 3: Drop and Restore
Use your backup database

---

## Questions?

**Q: What if you need to see live data?**  
A: You run a query and share results.

**Q: Can you see my password or API keys?**  
A: No, only schema structure (tables, columns, policies).

**Q: What if I modify schema directly in Supabase?**  
A: Export new snapshot so I stay updated.

**Q: How do I keep this in sync?**  
A: Share exported CSVs when structure changes.

---

## Ready to Start?

Just tell me what you want to change, and I'll generate the SQL files for you to review and execute.

**Example:**  
*"I want to add a 'verification_status' column to the profiles table"*

I'll create: `db/sql/add_verification_status_to_profiles.sql`

