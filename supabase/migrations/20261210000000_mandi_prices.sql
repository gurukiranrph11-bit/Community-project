-- Migration: Create mandi_prices and mandi_distances tables with public SELECT RLS
-- Run this in the Supabase SQL Editor or via Supabase CLI (`supabase db push`).

create table if not exists public.mandi_distances (
  market text primary key,
  district text not null,
  distance_km numeric not null check (distance_km >= 0),
  created_at timestamptz not null default now()
);

alter table public.mandi_distances enable row level security;

drop policy if exists "Public can read mandi_distances" on public.mandi_distances;
create policy "Public can read mandi_distances"
  on public.mandi_distances
  for select
  to anon, authenticated
  using (true);

create table if not exists public.mandi_prices (
  id bigserial primary key,
  arrival_date date not null,
  district text not null,
  market text not null,
  commodity text not null,
  variety text not null default 'Standard',
  min_price numeric not null,
  max_price numeric not null,
  modal_price numeric not null,
  created_at timestamptz not null default now(),
  constraint mandi_prices_unique_entry
    unique (arrival_date, market, commodity, variety)
);

create index if not exists idx_mandi_prices_commodity_date
  on public.mandi_prices (commodity, arrival_date desc);

create index if not exists idx_mandi_prices_arrival_date
  on public.mandi_prices (arrival_date desc);

alter table public.mandi_prices enable row level security;

drop policy if exists "Public can read mandi_prices" on public.mandi_prices;
create policy "Public can read mandi_prices"
  on public.mandi_prices
  for select
  to anon, authenticated
  using (true);

grant usage on schema public to anon, authenticated, service_role;
grant select on public.mandi_distances, public.mandi_prices to anon, authenticated;
grant all on public.mandi_distances, public.mandi_prices to service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
