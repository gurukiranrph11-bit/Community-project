-- Add last_emailed_date to public.farmer_profiles so daily email alerts are
-- sent at most once per published APMC arrival_date (across both Vercel Cron
-- and GitHub Actions dispatchers).
alter table public.farmer_profiles
  add column if not exists last_emailed_date date;

create index if not exists idx_farmer_profiles_last_emailed_date
  on public.farmer_profiles (last_emailed_date);
