-- ──────────────────────────────────────────────────────────────────────
-- LEADS — express onboarding for professionals + homeowner match requests.
-- Paste into Supabase → SQL Editor → Run. Safe to re-run.
--
-- Why this exists: /pro-signup is a 7-step form that ends in a payment.
-- Cold professionals will not finish it. This table captures a 5-field
-- signup in under a minute so you can onboard them yourself, and captures
-- homeowner demand even when no listings exist yet in their city.
-- ──────────────────────────────────────────────────────────────────────

create table if not exists leads (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('professional','homeowner')),
  name          text not null,
  phone         text not null,
  email         text,
  city          text,
  -- professional: 'architect' | 'interior' | 'decor' | 'other'
  -- homeowner:    free text describing the project
  category      text,
  portfolio_url text,                       -- instagram / website (professionals)
  budget        text,                       -- homeowners
  message       text,
  source        text,                       -- which page / campaign it came from
  status        text default 'new',          -- new | contacted | onboarded | dropped
  notes         text,                        -- your own notes while working the lead
  created_at    timestamptz default now()
);

create index if not exists leads_kind_created_idx on leads (kind, created_at desc);
create index if not exists leads_status_idx       on leads (status);

-- Dedupe repeat submissions from the same phone for the same kind.
create unique index if not exists leads_kind_phone_uniq on leads (kind, phone);

-- ──────────────────────────────────────────────────────────────────────
-- RLS: locked shut. The /api/lead route writes with the service role key,
-- which bypasses RLS. No anon or authenticated policy is created, so the
-- public anon key can neither read nor write this table. Read your leads
-- in the Supabase dashboard (or add an admin-only policy later).
-- ──────────────────────────────────────────────────────────────────────
alter table leads enable row level security;

revoke all on leads from anon, authenticated;
