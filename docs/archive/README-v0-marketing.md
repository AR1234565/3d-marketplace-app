# 🎨 TVS Cube - 3D Marketplace Platform

A modern, full-stack 3D marketplace built with Next.js 14, TypeScript, and Supabase. Discover, share, and monetize 3D models with a beautiful, responsive interface.

## ✨ Features

### 🛍️ **Marketplace**
- Browse and discover 3D models
- Advanced filtering and search
- Model previews and detailed views
- Secure payment processing
- Download tracking and analytics

### 👥 **Community**
- User profiles and avatars
- Model reviews and ratings
- Community discussions
- Creator showcases

### 🎯 **Creator Tools**
- Upload and manage 3D models
- Analytics dashboard
- Revenue tracking
- Model publishing workflow

### 🔐 **Authentication & Security**
- Secure user authentication
- Role-based access control
- Protected routes and API endpoints
- Row-level security (RLS)
- **Private Avatar Storage**: Signed URLs for secure avatar access

### ❤️ **Social Features**
- Favorite models with heart toggle
- Like/helpful reactions on comments
- User interactions and engagement
- **Display Name System**: Unique usernames for comments and reviews
- **Review System**: One review per user per model with ratings

## 🚀 Quick Start

### Prerequisites
- Node.js 20+ 
- npm or pnpm
- Supabase account

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd 3d-marketplace-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   pnpm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env.local
   ```
   
   Fill in your Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   ```

4. **Database Setup**
   ```bash
   # Apply the current database schema
   # Run the SQL files in db/sql/ in order:
   # 1. phase_a_v3_additive.sql
   # 2. merge_reviews_into_comments.sql
   # 3. phase1_rls_policies.sql
   # 4. Display name system constraints (see Database Schema section)
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   # or
   pnpm dev
   ```

6. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
3d-marketplace-app/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── dashboard/         # User dashboard
│   ├── marketplace/       # Marketplace pages
│   └── ...
├── components/            # React components
│   ├── ui/               # Reusable UI components
│   ├── dashboard/         # Dashboard-specific components
│   └── dev/              # Development/debug components
├── lib/                   # Utility libraries
├── db/                    # Database files
│   ├── sql/              # Current schema files
│   └── archive/          # Archived migration files
├── docs/                  # Documentation
└── public/               # Static assets
```

## 🧪 Development & Testing

### Test Pages (development / staging)
Test routes are **disabled in production** by default (404). To enable on a server, set `ALLOW_DEV_TEST_ROUTES=true` (see `.env.example`).

- `/test-authedfetch` - Test authenticated API calls
- `/test-cookies` - Test cookie handling
- `/test-phase1` - Test Phase 1 features (favorites, likes)
- `/test-phase3` - Test Phase 3 features

### Debug Components
Development components are located in `components/dev/`:
- `Phase1DebugPanel.tsx` - Debug panel for Phase 1 features

### API Testing
Use the test pages to verify:
- Authentication flows
- API endpoint functionality
- Database operations
- File uploads and downloads

## 🗄️ Database Schema

### Core Tables
- `profiles` - User profiles and settings (includes display_name system)
- `models` - 3D model metadata
- `model_files` - Model file storage references
- `model_comments` - Comments and reviews
- `comment_likes` - Polymorphic reactions (likes, helpful, favorites)
- `model_downloads` - Download tracking
- `model_views` - View analytics

### Key Features
- **Polymorphic Reactions**: Single table handles likes, helpful votes, and favorites
- **Row Level Security**: Users can only access their own data
- **Automatic Counters**: Triggers maintain favorite counts and other metrics
- **File Management**: Secure file storage with signed URLs
- **Display Name System**: Unique usernames with one-time change policy
- **Review System**: One review per user per model with database constraints
- **Dummy Comment Filtering**: Hidden placeholder comments for favorites

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript checks

# Local Supabase (CLI)
npm run supabase:start
npm run supabase:stop
npm run supabase:status
```

## 🐧 Linux server deployment (no Supabase Cloud)

See [docs/setup/LINUX_SERVER_DEPLOYMENT_LOCAL_SUPABASE.md](docs/setup/LINUX_SERVER_DEPLOYMENT_LOCAL_SUPABASE.md).

## 🎉 Recent Achievements & Fixes

### ✅ **Phase 1 Features (Completed)**
- **Favorites System**: Heart toggle on model cards, dashboard integration
- **Comment Reactions**: Like/helpful buttons on comments and reviews
- **Basic Analytics**: Dashboard charts with mock data
- **Review System**: One review per user per model with ratings

### ✅ **Display Name System (Completed)**
- **Unique Usernames**: Optional display names during signup
- **One-Time Change**: Users can set display name once if skipped during signup
- **User Dropdown Integration**: Manage display name directly from user menu
- **Database Constraints**: Unique constraint with proper validation
- **Fallback System**: Graceful handling of missing display names

### ✅ **Critical Fixes (Completed)**
- **Build Errors**: Fixed missing UI components and import issues
- **Authentication Stability**: Enhanced session handling with defensive programming
- **Image Loading**: Added fallback handling for missing avatars and thumbnails
- **Database Constraints**: Fixed foreign key violations in favorites system
- **API Robustness**: Enhanced error handling and validation

### ✅ **UI/UX Improvements (Completed)**
- **User Experience**: Display name management in contextual location
- **Error Handling**: Real-time validation and user-friendly error messages
- **Responsive Design**: Mobile-friendly dropdown menus and forms
- **Performance**: Optimized image loading and API calls

## 📚 Documentation

- **[Documentation index](./docs/README.md)** — onboarding, APIs, env, ops
- **[Quick Start](./QUICK_START.md)** — install and run locally
- **[Developer handbook](./docs/DEVELOPER_HANDBOOK.md)** — architecture and where to start
- **[API & feature index](./docs/API_FEATURE_INDEX.md)** — routes and endpoints by domain

Historical docs (status snapshots, old plans) live under [`docs/archive/`](./docs/archive/).

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **Radix UI** - Accessible component primitives
- **Recharts** - Data visualization

### Backend
- **Supabase** - Backend-as-a-Service
- **PostgreSQL** - Database
- **Row Level Security** - Database security
- **Supabase Storage** - File storage

### Development
- **ESLint** - Code linting
- **Prettier** - Code formatting
- **TypeScript** - Static type checking

## 🔒 Security Features

- **Authentication**: Supabase Auth with JWT tokens
- **Authorization**: Role-based access control
- **Data Protection**: Row Level Security (RLS) policies
- **File Security**: Signed URLs for secure file access
- **Avatar Security**: Private bucket with signed URLs for user avatars
- **Input Validation**: Zod schema validation

## 🚀 Deployment

### Environment Variables
Ensure all required environment variables are set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### Database Migration
Before deploying, ensure all database migrations are applied:
1. Run SQL files in `db/sql/` in order
2. Verify RLS policies are active
3. Test all API endpoints

### Production Build
```bash
npm run build
npm run start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- See [docs/README.md](./docs/README.md) and [docs/DEVELOPER_HANDBOOK.md](./docs/DEVELOPER_HANDBOOK.md)
- Open an issue for bugs or feature requests

---

**Note**: This is a development version. Test pages and debug components should be removed before production deployment.