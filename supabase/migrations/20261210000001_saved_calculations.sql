-- Migration: Create saved_calculations table with Row Level Security (RLS)
-- Run this in the Supabase SQL Editor or via Supabase CLI (`supabase db push`).

create extension if not exists pgcrypto;

create table if not exists public.saved_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  commodity text not null,
  variety text,
  quantity_quintals numeric not null check (quantity_quintals > 0),
  transport_rate_per_km numeric not null default 0.30 check (transport_rate_per_km >= 0),
  hamali_per_qtl numeric not null default 25 check (hamali_per_qtl >= 0),
  best_market text not null,
  net_profit_per_qtl numeric not null,
  total_net_profit numeric not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_saved_calculations_user_created
  on public.saved_calculations (user_id, created_at desc);

alter table public.saved_calculations enable row level security;

-- Authenticated users can only view their own saved calculations
drop policy if exists "Users can view their own saved calculations" on public.saved_calculations;
create policy "Users can view their own saved calculations"
  on public.saved_calculations
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Authenticated users can only insert rows owned by themselves
drop policy if exists "Users can insert their own saved calculations" on public.saved_calculations;
create policy "Users can insert their own saved calculations"
  on public.saved_calculations
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Authenticated users can only delete their own saved calculations
drop policy if exists "Users can delete their own saved calculations" on public.saved_calculations;
create policy "Users can delete their own saved calculations"
  on public.saved_calculations
  for delete
  to authenticated
  using (auth.uid() = user_id);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, delete on public.saved_calculations to authenticated;
grant all on public.saved_calculations to service_role;
