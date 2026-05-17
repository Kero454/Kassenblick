-- =============================================
-- Kassenblick - Budget Tracking App Schema
-- Run this in your Supabase SQL Editor
-- =============================================

-- Enable Row Level Security
-- Profiles table
create table public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Categories table
create table public.categories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  icon text not null default 'MoreHorizontal',
  color text not null default '#6b7280',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.categories enable row level security;

create policy "Users can view own categories" on public.categories
  for select using (auth.uid() = user_id);

create policy "Users can insert own categories" on public.categories
  for insert with check (auth.uid() = user_id);

create policy "Users can update own categories" on public.categories
  for update using (auth.uid() = user_id);

create policy "Users can delete own categories" on public.categories
  for delete using (auth.uid() = user_id);

-- Expenses table
create table public.expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  category_id uuid references public.categories on delete set null,
  amount decimal(12,2) not null,
  description text not null default '',
  place text not null default '',
  date date not null default current_date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.expenses enable row level security;

create policy "Users can view own expenses" on public.expenses
  for select using (auth.uid() = user_id);

create policy "Users can insert own expenses" on public.expenses
  for insert with check (auth.uid() = user_id);

create policy "Users can update own expenses" on public.expenses
  for update using (auth.uid() = user_id);

create policy "Users can delete own expenses" on public.expenses
  for delete using (auth.uid() = user_id);

-- Budgets table
create table public.budgets (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  category_id uuid references public.categories on delete cascade not null,
  amount decimal(12,2) not null,
  period text not null check (period in ('weekly', 'monthly')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(user_id, category_id, period)
);

alter table public.budgets enable row level security;

create policy "Users can view own budgets" on public.budgets
  for select using (auth.uid() = user_id);

create policy "Users can insert own budgets" on public.budgets
  for insert with check (auth.uid() = user_id);

create policy "Users can update own budgets" on public.budgets
  for update using (auth.uid() = user_id);

create policy "Users can delete own budgets" on public.budgets
  for delete using (auth.uid() = user_id);

-- Function to create default categories for new users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data->>'username');

  insert into public.categories (user_id, name, icon, color) values
    (new.id, 'Housing', 'Home', '#6366f1'),
    (new.id, 'Transportation', 'Car', '#f59e0b'),
    (new.id, 'Groceries', 'ShoppingCart', '#10b981'),
    (new.id, 'Dining Out', 'UtensilsCrossed', '#ef4444'),
    (new.id, 'Entertainment', 'Gamepad2', '#8b5cf6'),
    (new.id, 'Shopping', 'ShoppingBag', '#ec4899'),
    (new.id, 'Health', 'Heart', '#14b8a6'),
    (new.id, 'Utilities', 'Zap', '#f97316'),
    (new.id, 'Subscriptions', 'CreditCard', '#6b7280'),
    (new.id, 'Education', 'GraduationCap', '#3b82f6'),
    (new.id, 'Personal Care', 'Sparkles', '#d946ef'),
    (new.id, 'Other', 'MoreHorizontal', '#78716c');

  return new;
end;
$$ language plpgsql security definer;

-- Trigger to auto-create profile and categories on signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Index for faster queries
create index idx_expenses_user_date on public.expenses (user_id, date);
create index idx_expenses_category on public.expenses (category_id);
create index idx_budgets_user on public.budgets (user_id);
create index idx_categories_user on public.categories (user_id);
