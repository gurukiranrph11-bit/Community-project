-- Migration: Add optional email column to public.farmer_profiles for Resend daily alerts

alter table public.farmer_profiles
  add column if not exists email text;
