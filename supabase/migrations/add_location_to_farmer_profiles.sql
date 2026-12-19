-- Migration: Store farmer GPS coordinates, district, taluk, and resolved locality in public.farmer_profiles

alter table public.farmer_profiles
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists district text,
  add column if not exists taluk text,
  add column if not exists locality text;
