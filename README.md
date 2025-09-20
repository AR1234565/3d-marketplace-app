# 3D Marketplace App

A modern 3D marketplace application built with Next.js 14, TypeScript, and Tailwind CSS.

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/anwar4pak-3253s-projects/v0-3-d-marketplace-app)
[![Built with v0](https://img.shields.io/badge/Built%20with-v0.app-black?style=for-the-badge)](https://v0.app/chat/projects/m4LBeXSMH96)

## Features

- 🏪 **Marketplace** - Browse and purchase 3D models
- 👥 **Community** - Connect with other creators and users
- 📅 **Events** - Join 3D modeling events and competitions
- 💬 **Messages** - Direct communication between users
- 📊 **Dashboard** - Manage your account and earnings
- 🎨 **Modern UI** - Built with Radix UI and Tailwind CSS

## Prerequisites

- **Node.js** >= 20.0.0
- **npm** (package manager)

## Getting Started

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd 3d-marketplace-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your actual values
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Tech Stack

- **Framework**: Next.js 14
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Icons**: Lucide React
- **Package Manager**: npm

## Project Structure

```
├── app/                    # Next.js app directory
│   ├── auth/              # Authentication pages
│   ├── marketplace/       # Marketplace pages
│   ├── community/         # Community features
│   └── dashboard/         # User dashboard
├── components/            # Reusable components
│   ├── ui/               # UI components
│   └── navigation.tsx    # Main navigation
├── lib/                  # Utility functions
└── public/               # Static assets
```

## Deployment

This project is automatically deployed on Vercel. Any changes pushed to the main branch will trigger a new deployment.

**Live URL**: [https://vercel.com/anwar4pak-3253s-projects/v0-3-d-marketplace-app](https://vercel.com/anwar4pak-3253s-projects/v0-3-d-marketplace-app)

## Development

This repository is synced with [v0.app](https://v0.app) for rapid prototyping and development.

## Database

### Initial Setup
Run these in Supabase SQL editor:

1) `db/sql/phase_a_v3_additive.sql`   (safe to run now)
2) After code deploy & UI OK with storage_path:
   `db/sql/phase_b_cleanup.sql`       (drops legacy columns)
3) Optional later:
   `db/sql/search.sql`

### Schema Fixes Applied
**✅ COMPLETED**: Database schema issues have been resolved with the following migration:

- **`db/sql/merge_reviews_into_comments.sql`** - Final schema fix
- **`docs/DATABASE_SCHEMA_FIX.md`** - Complete documentation

**What was fixed:**
- Merged reviews into comments table
- Set models to LIVE by default
- Fixed foreign key constraints
- Resolved console errors (500/404)
- Created proper RLS policies

**Verification**: All 9 models are now LIVE, console errors resolved.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## License

This project is private and proprietary.
