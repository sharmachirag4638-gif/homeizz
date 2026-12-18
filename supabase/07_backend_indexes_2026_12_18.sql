-- Homeizz backend hardening: indexes for common queries (2026-12-18)
-- Run in Supabase SQL Editor. Safe/idempotent (IF NOT EXISTS).
-- Browse / city pages: live listings by city, newest first
create index if not exists idx_listings_status_city_created
  on public.listings (status, city, created_at desc);
create index if not exists idx_listings_status_created
  on public.listings (status, created_at desc);
-- Pro dashboard: own listings + enquiries newest first
create index if not exists idx_listings_owner_created
  on public.listings (owner_id, created_at desc);
create index if not exists idx_enquiries_professional_created
  on public.enquiries (professional_id, created_at desc);
create index if not exists idx_enquiries_homeowner_created
  on public.enquiries (homeowner_id, created_at desc);
-- Billing lookups by Razorpay ids (webhook/sync)
create index if not exists idx_profiles_razorpay_subscription
  on public.profiles (razorpay_subscription_id);
create index if not exists idx_profiles_razorpay_customer
  on public.profiles (razorpay_customer_id);
-- Webhook idempotency: one row per Razorpay event
create unique index if not exists idx_subscription_events_event_id_unique
  on public.subscription_events (event_id);
-- Trial expiry scans
create index if not exists idx_profiles_trial_ends
  on public.profiles (trial_ends_at);
