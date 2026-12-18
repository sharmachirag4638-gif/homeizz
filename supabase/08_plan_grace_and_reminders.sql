-- 08: plan grace period + reminder dedupe (2026-12-18)
-- Run after 05, 06, 07 in the Supabase SQL Editor.
-- Code already works without this; the column only prevents duplicate
-- reminder emails if the daily cron runs more than once.

alter table public.profiles
  add column if not exists plan_reminder_log jsonb not null default '{}'::jsonb;

comment on column public.profiles.plan_reminder_log is
  'Dedupe log for trial/plan reminder emails sent by /api/cron/plan-reminders';

-- Listings hidden after trial/plan + 7-day grace use status = 'hidden'
-- (public pages only show status = 'live'). Index for the cron sweep.
create index if not exists listings_owner_status_idx
  on public.listings (owner_id, status);
