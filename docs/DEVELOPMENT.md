# Development Guide

See also **[`DEVELOPER_HANDBOOK.md`](./DEVELOPER_HANDBOOK.md)** and **[`API_FEATURE_INDEX.md`](./API_FEATURE_INDEX.md)**.

## Test Pages & Debug Components

### Test Pages (gated in production)
These routes exist for local/staging QA. In **production**, they return **404** unless the server sets `ALLOW_DEV_TEST_ROUTES=true` (see `.env.example`). Middleware also blocks `/api/test-*` the same way.

- **`/test-authedfetch`** - Tests authenticated API calls and token handling
- **`/test-cookies`** - Tests cookie management and session persistence  
- **`/test-phase1`** - Tests Phase 1 features (favorites, likes, helpful reactions)
- **`/test-phase3`** - Tests Phase 3 features (when implemented)

### Debug Components
Located in `components/dev/`:

- **`Phase1DebugPanel.tsx`** - Interactive debug panel for testing Phase 1 functionality
  - Test authentication status
  - Test favorite/unfavorite actions
  - Test like/unlike actions on comments
  - Display API responses and errors

### High-risk admin maintenance APIs
Dangerous `/api/admin/*` maintenance and bootstrap handlers require `ALLOW_ADMIN_MAINTENANCE=true` in **production** (in addition to existing role checks). See `lib/routeGuards.ts`.

### Legacy note
- **`/api/debug/`**, **`/api/test-*`** - Blocked in production by middleware when paths exist; prefer not adding new test APIs under `/api/test-*`.

### Archived Files
The following files have been archived in `db/archive/`:

- **Database Migration Files**: Old migration scripts that have been applied
- **Fix Scripts**: One-time database fix scripts
- **Legacy Documentation**: Old documentation files that have been consolidated

## Testing Workflow

### 1. Authentication Testing
- Use `/test-authedfetch` to verify JWT token handling
- Test login/logout flows
- Verify protected route access

### 2. Phase 1 Feature Testing
- Use `/test-phase1` or the debug panel
- Test favorite functionality on models
- Test like/helpful reactions on comments
- Verify optimistic UI updates

### 3. API Endpoint Testing
- Test all CRUD operations
- Verify error handling
- Check response formats

### 4. Database Testing
- Verify RLS policies
- Test data integrity
- Check trigger functions

## Cleanup Checklist

Before production deployment, ensure:

- [ ] Remove all test pages (`/test-*`)
- [ ] Remove debug components from `components/dev/`
- [ ] Remove development API routes (`/api/debug/`, `/api/test-*`)
- [ ] Remove archived files from `db/archive/`
- [ ] Update README.md to remove development references
- [ ] Verify all functionality works without test pages
- [ ] Run full test suite
- [ ] Check for any remaining TODO comments

## Development Commands

```bash
# Start development server
npm run dev

# Run type checking
npm run type-check

# Run linting
npm run lint

# Build for production
npm run build
```

## File Organization

### Keep in Production
- All `app/` pages (except test pages)
- All `components/` (except debug components)
- All `lib/` utilities
- All API routes (except debug/test routes)
- Configuration files
- Main documentation

### Remove Before Production
- Test pages (`/test-*`)
- Debug components (`components/dev/`)
- Development API routes
- Archived files (`db/archive/`)
- Old documentation files
- Test scripts

## Notes

- Test pages are intentionally kept for development purposes
- Debug components provide interactive testing capabilities
- Archived files preserve migration history but are not needed for production
- All functionality should work without test pages
- Documentation should be updated to reflect production state
