# Kassenblick - Budget Tracker

A modern budgeting web app to track spending, categorize expenses, set budgets, and monitor your finances.

## Features

- **User Authentication** — Sign up / sign in with email & password
- **Expense Tracking** — Log every purchase with place, amount, date, and category
- **Smart Categories** — 12 default categories (Housing, Transport, Groceries, Dining Out, etc.) + create your own
- **Budget Management** — Set monthly or weekly budgets per category with progress tracking
- **Dashboard** — Overview cards, pie chart, bar chart, budget progress, recent transactions
- **Reports** — Monthly breakdown, daily trend line, top places, weekly comparison, category analysis
- **Search & Filter** — Find expenses by place, description, or category

## Tech Stack

- **Next.js 16** (App Router)
- **Supabase** (Auth + PostgreSQL database)
- **TailwindCSS 4**
- **Recharts** (Charts)
- **Radix UI** (Accessible components)
- **Lucide React** (Icons)

---

## Setup Instructions

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a free account
2. Click **New Project**, give it a name, set a database password, and pick a region
3. Wait for the project to finish setting up

### 2. Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the entire contents of `supabase-schema.sql` and paste it into the editor
4. Click **Run** — this creates all tables, policies, indexes, and the trigger that auto-creates default categories for new users

### 3. Configure Environment Variables

1. In your Supabase dashboard, go to **Settings → API**
2. Copy your **Project URL** and **anon/public key**
3. Create a `.env.local` file in the project root:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Disable Email Confirmation (Recommended for Testing)

1. In Supabase dashboard, go to **Authentication → Providers → Email**
2. Toggle **off** "Confirm email" so users can sign up and immediately log in

### 5. Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to the login page.

---

## Deploy to Vercel

1. Push this project to a **GitHub repository**
2. Go to [vercel.com](https://vercel.com), sign in, and click **Add New → Project**
3. Import your GitHub repo
4. In the **Environment Variables** section, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase anon key
5. Click **Deploy**

Your app will be live at `https://your-project.vercel.app`

---

## Project Structure

```
src/
  app/
    (app)/              # Authenticated pages (with sidebar)
      dashboard/        # Main overview
      expenses/         # Add/list/filter expenses
      budgets/          # Set weekly/monthly budgets
      categories/       # Manage spending categories
      reports/          # Monthly analysis & charts
    login/              # Login page
    signup/             # Signup page
    auth/callback/      # Supabase auth callback
  components/
    ui/                 # Reusable UI components
    sidebar.tsx         # App navigation
    category-icon.tsx   # Dynamic category icons
    login-form.tsx      # Login form (client)
    signup-form.tsx     # Signup form (client)
  lib/
    supabase/           # Supabase client (browser + server + middleware)
    types.ts            # TypeScript interfaces
    utils.ts            # Utilities (currency formatting, etc.)
  middleware.ts         # Auth middleware (redirect unauthenticated users)
supabase-schema.sql     # Database schema (run in Supabase SQL Editor)
```
