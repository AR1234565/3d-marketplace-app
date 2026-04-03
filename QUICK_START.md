# Quick Start Guide

After you are running, use **[`docs/README.md`](docs/README.md)** (index) and **[`docs/DEVELOPER_HANDBOOK.md`](docs/DEVELOPER_HANDBOOK.md)** (architecture).

## Prerequisites
- Node.js 20+ (check with: `node --version`)
- npm (comes with Node.js)
- Supabase account and project

## Step 1: Install Dependencies
```bash
npm install
```
✅ **Already done!**

## Step 2: Set Up Environment Variables

### For Local Supabase (Docker) ✅
If you're running Supabase locally in Docker, the `.env.local` file has been created with default local credentials:
- **URL**: `http://localhost:54321`
- **Keys**: get them from `supabase status` (recommended)

**Note**: If your local Supabase uses different keys, you can find them by:
1. Running `supabase status` in your Supabase project directory
2. Or checking the Supabase Docker container logs
3. Or looking at the output when you started Supabase locally

### For Cloud Supabase
If you're using Supabase cloud, update `.env.local` with your project credentials:

```env
# Required: Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

**How to get Supabase cloud credentials:**
1. Go to [supabase.com](https://supabase.com) and sign in
2. Select your project (or create a new one)
3. Go to **Settings** → **API**
4. Copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon/public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

### Optional: Stripe Configuration (for payments)
```env
STRIPE_SECRET_KEY=your_stripe_secret_key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
```

## Step 3: Run the Development Server

```bash
npm run dev
```

The app will start at: **http://localhost:3000**

## Available Commands

- `npm run dev` - Start development server (hot reload)
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Troubleshooting

### "Environment variables not found"
- Make sure `.env.local` exists in the root directory
- Check that variable names match exactly (case-sensitive)
- Restart the dev server after adding/changing env variables

### "Cannot connect to Supabase"
- Verify your Supabase project is active
- Check that the URL and keys are correct
- Ensure your Supabase project has the database schema set up

## Linux server (self-hosted)

If you want to run this on a Linux server without Supabase Cloud, see:
[`docs/setup/LINUX_SERVER_DEPLOYMENT_LOCAL_SUPABASE.md`](docs/setup/LINUX_SERVER_DEPLOYMENT_LOCAL_SUPABASE.md)

### Database Setup
If you need to set up the database, check the SQL files in `db/sql/` directory and run them in your Supabase SQL editor.

