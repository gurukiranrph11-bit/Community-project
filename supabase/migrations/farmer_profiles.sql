-- Migration: Create farmer_profiles table with Row Level Security (RLS)
-- Stores farmer phone identity, home Karnataka district, tracked crops, and 8:00 AM daily alert opt-in.

create table if not exists public.farmer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text unique,
  email text,
  full_name text,
  preferred_district text,
  preferred_commodities text[] not null default '{}',
  daily_alerts_enabled boolean not null default true,
  preferred_language text not null default 'kn' check (preferred_language in ('kn', 'en')),
  updated_at timestamptz not null default now()
);

create index if not exists idx_farmer_profiles_alerts_enabled
  on public.farmer_profiles (daily_alerts_enabled)
  where daily_alerts_enabled = true;

alter table public.farmer_profiles enable row level security;

drop policy if exists "Farmers can view their own profile" on public.farmer_profiles;
create policy "Farmers can view their own profile"
  on public.farmer_profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Farmers can insert their own profile" on public.farmer_profiles;
create policy "Farmers can insert their own profile"
  on public.farmer_profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Farmers can update their own profile" on public.farmer_profiles;
create policy "Farmers can update their own profile"
  on public.farmer_profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update on public.farmer_profiles to authenticated;
grant all on public.farmer_profiles to service_role;
