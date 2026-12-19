-- Add Daily Email Alerts and farmer crop/district preferences to public.farmer_profiles
alter table public.farmer_profiles
  add column if not exists daily_email_alerts boolean not null default true,
  add column if not exists preferred_crop text,
  add column if not exists preferred_district text,
  add column if not exists email text;

-- Backfill daily_email_alerts from legacy daily_alerts_enabled where needed
update public.farmer_profiles
set daily_email_alerts = coalesce(daily_alerts_enabled, true)
where daily_email_alerts is null;

-- Backfill preferred_crop from first preferred_commodities element if empty
update public.farmer_profiles
set preferred_crop = preferred_commodities[1]
where preferred_crop is null
  and preferred_commodities is not null
  and array_length(preferred_commodities, 1) >= 1;
