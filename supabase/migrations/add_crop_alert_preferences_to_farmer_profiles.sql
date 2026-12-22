-- Add crop-specific daily email alert preference columns to public.farmer_profiles.
-- Keeps existing last_emailed_date deduplication column intact.
alter table public.farmer_profiles
  add column if not exists last_searched_crop text,
  add column if not exists alert_crops text[] default null;
