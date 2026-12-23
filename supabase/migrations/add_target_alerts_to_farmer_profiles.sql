-- Add optional target price trigger alerts JSONB column to public.farmer_profiles.
-- Additive and non-breaking: keeps existing daily alert columns and RLS policies intact.
-- Entry format: { crop: string, target_price_per_qtl: number, last_triggered_date?: string }
alter table public.farmer_profiles
  add column if not exists target_alerts jsonb default '[]'::jsonb;
