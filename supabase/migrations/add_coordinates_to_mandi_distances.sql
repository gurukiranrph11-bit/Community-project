-- Migration: Cache optional APMC latitude and longitude coordinates on public.mandi_distances
-- so newly synced Karnataka APMCs can compute exact OSRM / Haversine distances dynamically.

alter table public.mandi_distances
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;
