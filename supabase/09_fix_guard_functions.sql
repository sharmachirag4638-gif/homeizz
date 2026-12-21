-- ============================================================
-- HOMEIZZ CONSOLIDATED SECURITY + TRIAL FIX (run this one file)
-- Date: 2026-12-18
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> paste all -> Run.
-- Safe to re-run (idempotent). This supersedes 05/06/07/08: if you run
-- this, you do not need to run those separately.
--
-- CRITICAL BUG FIXED HERE: the guard functions are SECURITY DEFINER,
-- so inside them current_user is always the function owner (postgres).
-- The old checks `current_user IN ('service_role','postgres',...)`
-- therefore bypassed the guards for EVERY caller, including a logged-in
-- user editing their own plan to 'pro' for free. The checks below use
-- auth.role() (the caller's JWT role: anon / authenticated /
-- service_role) and session_user (original login role; 'postgres' /
-- 'supabase_admin' / 'supabase_auth_admin' only for the dashboard SQL
-- editor and the auth trigger, where auth.role() is NULL).
--
-- Also fixed: the free trial is always Starter (3 listings). Signup
-- metadata / legacy rows carrying plan='growth'/'pro' no longer grant
-- paid limits before a charge has actually happened, and existing
-- uncharged accounts are moved back to Starter (their chosen plan is
-- kept in subscription_pending_plan).
-- ============================================================

-- 0. QUOTE TABLES (dashboard needs these, safe to re-run) ------------
-- ──────────────────────────────────────────────────────────────────────
-- QUOTES + PAYMENTS SCHEMA — paste this into Supabase → SQL Editor → Run.
-- Safe to re-run: every CREATE uses "IF NOT EXISTS".
-- ──────────────────────────────────────────────────────────────────────

-- A "quote request" is a homeowner asking one or more designers for a quote.
create table if not exists quote_requests (
  id              uuid primary key default gen_random_uuid(),
  homeowner_id    uuid references auth.users(id) on delete cascade,
  listing_id      uuid,                             -- optional: specific listing they're asking about
  city            text,
  scope           text,                             -- what they want (free-text)
  bedrooms        int,
  sqft            int,
  budget_paise    bigint,                           -- store everything in paise (integer)
  vastu_required  boolean default false,
  target_date     date,
  status          text default 'open',              -- open | closed | hired
  created_at      timestamptz default now()
);

-- A "quote" is a designer's response to a quote_request.
create table if not exists quotes (
  id                uuid primary key default gen_random_uuid(),
  quote_request_id  uuid references quote_requests(id) on delete cascade,
  designer_id       uuid references auth.users(id) on delete cascade,
  total_paise       bigint not null,
  timeline_weeks    int,
  scope_summary     text,
  milestones        jsonb,                          -- [{title, paise, due_weeks}]
  status            text default 'sent',            -- sent | accepted | rejected | expired
  created_at        timestamptz default now(),
  responded_at      timestamptz
);

-- A "payment" is a single Razorpay transaction against an accepted quote.
-- Used for milestone-based payments (escrow-style).
create table if not exists payments (
  id                    uuid primary key default gen_random_uuid(),
  quote_id              uuid references quotes(id) on delete cascade,
  homeowner_id          uuid references auth.users(id),
  amount_paise          bigint not null,
  milestone_index       int,
  razorpay_order_id     text unique,
  razorpay_payment_id   text,
  razorpay_signature    text,
  status                text default 'created',     -- created | paid | failed | refunded
  created_at            timestamptz default now(),
  paid_at               timestamptz
);

-- ──────────────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY — without this, your anon key is a free pass.
-- ──────────────────────────────────────────────────────────────────────

alter table quote_requests enable row level security;
alter table quotes          enable row level security;
alter table payments        enable row level security;

-- quote_requests: homeowner sees their own; designer sees ones in their city (adjust to match your matching rule)
drop policy if exists "quote_requests_select_own" on quote_requests;
create policy "quote_requests_select_own" on quote_requests
  for select using (auth.uid() = homeowner_id);

drop policy if exists "quote_requests_insert_own" on quote_requests;
create policy "quote_requests_insert_own" on quote_requests
  for insert with check (auth.uid() = homeowner_id);

-- quotes: designer sees their own (what they sent), homeowner sees quotes on their request
drop policy if exists "quotes_select_participants" on quotes;
create policy "quotes_select_participants" on quotes
  for select using (
    auth.uid() = designer_id
    or exists (
      select 1 from quote_requests qr
      where qr.id = quotes.quote_request_id and qr.homeowner_id = auth.uid()
    )
  );

drop policy if exists "quotes_insert_designer" on quotes;
create policy "quotes_insert_designer" on quotes
  for insert with check (auth.uid() = designer_id);

drop policy if exists "quotes_update_designer" on quotes;
create policy "quotes_update_designer" on quotes
  for update using (auth.uid() = designer_id);

-- payments: homeowner can see + create their own
drop policy if exists "payments_select_own" on payments;
create policy "payments_select_own" on payments
  for select using (auth.uid() = homeowner_id);

drop policy if exists "payments_insert_own" on payments;
create policy "payments_insert_own" on payments
  for insert with check (auth.uid() = homeowner_id);

-- Webhook / server must update payment status using the service role key,
-- which bypasses RLS. No policy needed for that path.

-- Indexes
create index if not exists idx_qr_homeowner on quote_requests(homeowner_id);
create index if not exists idx_qr_city on quote_requests(city);
create index if not exists idx_q_request on quotes(quote_request_id);
create index if not exists idx_p_homeowner on payments(homeowner_id);
create index if not exists idx_p_quote on payments(quote_id);


-- 1. COLUMNS ----------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS welcome_email_sent boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS plan_reminder_log jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Why a listing is hidden: 'expiry' (cron, after trial/plan + grace) vs
-- anything else (moderation / manual). The cron only auto-restores
-- hidden_reason = 'expiry', so moderated listings never come back alone.
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS hidden_reason text;

-- Listings already hidden before this column existed were hidden by the
-- expiry cron (there is no moderation hide in the app), so mark them
-- 'expiry' — they will restore on renewal. Any future moderation hide
-- must set a different hidden_reason (e.g. 'moderation') in the dashboard.
UPDATE public.listings SET hidden_reason = 'expiry'
WHERE status = 'hidden' AND hidden_reason IS NULL;

DO $$
BEGIN
  ALTER TABLE public.profiles ALTER COLUMN plan SET DEFAULT 'starter';
EXCEPTION WHEN undefined_column THEN NULL;
END $$;

-- Backfill trials for existing professionals (90 days from creation).
UPDATE public.profiles
SET trial_started_at = COALESCE(trial_started_at, created_at),
    trial_ends_at = COALESCE(trial_ends_at, created_at + interval '90 days')
WHERE user_type IN ('professional', 'architect', 'designer')
  AND trial_ends_at IS NULL;

-- Existing accounts should not get a retroactive welcome email.
UPDATE public.profiles SET welcome_email_sent = true
WHERE welcome_email_sent = false
  AND created_at < now() - interval '30 days';

-- Uncharged accounts must not hold a paid plan. Keep their chosen plan
-- as pending so autopay/upgrade intent is not lost.
UPDATE public.profiles
SET subscription_pending_plan = COALESCE(subscription_pending_plan, plan),
    plan = 'starter'
WHERE plan IN ('growth', 'pro')
  AND coalesce(subscription_status, 'inactive') <> 'active'
  AND (subscription_current_start IS NULL OR subscription_current_start > now());

-- 2. SAFE PUBLIC VIEW + PROFILES RLS ----------------------------------
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, full_name, role, city, bio, user_type, created_at, updated_at
FROM public.profiles;

REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

DROP POLICY IF EXISTS "profiles_public_read"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_read"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_delete" ON public.profiles;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_owner_read" ON public.profiles
  FOR SELECT USING ((select auth.uid()) = id);
CREATE POLICY "profiles_owner_insert" ON public.profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "profiles_owner_update" ON public.profiles
  FOR UPDATE USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);
-- No owner DELETE: delete + re-insert was a billing/trial reset.

-- 3. NEW-USER TRIGGER: plan is never taken from signup metadata -------
CREATE OR REPLACE FUNCTION public.handle_new_user()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, user_type, plan)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'phone',
    CASE WHEN COALESCE(NEW.raw_user_meta_data->>'role',
                       NEW.raw_user_meta_data->>'user_type', 'homeowner')
              IN ('professional', 'architect', 'designer')
         THEN 'professional' ELSE 'homeowner' END,
    'starter'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. INSERT GUARD ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_insert()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    IF NEW.user_type IN ('professional', 'architect', 'designer')
       AND NEW.trial_ends_at IS NULL THEN
      NEW.trial_started_at := COALESCE(NEW.trial_started_at, now());
      NEW.trial_ends_at := NEW.trial_started_at + interval '90 days';
    END IF;
    IF coalesce(NEW.subscription_status, 'inactive') <> 'active'
       AND (NEW.subscription_current_start IS NULL OR NEW.subscription_current_start > now()) THEN
      IF NEW.plan IN ('growth', 'pro') AND NEW.subscription_pending_plan IS NULL THEN
        NEW.subscription_pending_plan := NEW.plan;
      END IF;
      NEW.plan := 'starter';
    END IF;
    RETURN NEW;
  END IF;

  -- Authenticated owner inserting own row: strip any billing state.
  NEW.plan := 'starter';
  NEW.subscription_status := 'inactive';
  NEW.razorpay_subscription_id := NULL;
  NEW.razorpay_plan_id := NULL;
  NEW.razorpay_customer_id := NULL;
  NEW.subscription_current_start := NULL;
  NEW.subscription_current_end := NULL;
  NEW.subscription_cancel_at_cycle_end := false;
  NEW.subscription_cancelled_at := NULL;
  NEW.subscription_pending_plan := NULL;
  NEW.subscription_pending_interval := NULL;
  NEW.subscription_last_payment_id := NULL;
  NEW.subscription_last_event := NULL;
  IF NEW.user_type IN ('professional', 'architect', 'designer') THEN
    NEW.trial_started_at := now();
    NEW.trial_ends_at := now() + interval '90 days';
  ELSE
    NEW.trial_started_at := NULL;
    NEW.trial_ends_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_insert ON public.profiles;
CREATE TRIGGER trg_guard_profile_insert
  BEFORE INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_insert();

-- 5. UPDATE GUARD ------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_profile_billing_columns()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  converting boolean := false;
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    RETURN NEW;
  END IF;

  IF OLD.trial_ends_at IS NULL
     AND NEW.user_type IN ('professional', 'architect', 'designer')
     AND COALESCE(OLD.user_type, '') NOT IN ('professional', 'architect', 'designer') THEN
    converting := true;
    NEW.trial_started_at := now();
    NEW.trial_ends_at := now() + interval '90 days';
    NEW.plan := 'starter';
  ELSIF NEW.trial_started_at IS DISTINCT FROM OLD.trial_started_at
     OR NEW.trial_ends_at IS DISTINCT FROM OLD.trial_ends_at THEN
    RAISE EXCEPTION 'Trial dates can only be changed by the server';
  END IF;

  IF (NOT converting AND NEW.plan IS DISTINCT FROM OLD.plan)
     OR NEW.billing_interval IS DISTINCT FROM OLD.billing_interval
     OR NEW.subscription_status IS DISTINCT FROM OLD.subscription_status
     OR NEW.razorpay_subscription_id IS DISTINCT FROM OLD.razorpay_subscription_id
     OR NEW.razorpay_plan_id IS DISTINCT FROM OLD.razorpay_plan_id
     OR NEW.razorpay_customer_id IS DISTINCT FROM OLD.razorpay_customer_id
     OR NEW.subscription_current_start IS DISTINCT FROM OLD.subscription_current_start
     OR NEW.subscription_current_end IS DISTINCT FROM OLD.subscription_current_end
     OR NEW.subscription_cancel_at_cycle_end IS DISTINCT FROM OLD.subscription_cancel_at_cycle_end
     OR NEW.subscription_cancelled_at IS DISTINCT FROM OLD.subscription_cancelled_at
     OR NEW.subscription_pending_plan IS DISTINCT FROM OLD.subscription_pending_plan
     OR NEW.subscription_pending_interval IS DISTINCT FROM OLD.subscription_pending_interval
     OR NEW.subscription_last_payment_id IS DISTINCT FROM OLD.subscription_last_payment_id
     OR NEW.subscription_last_event IS DISTINCT FROM OLD.subscription_last_event
     OR NEW.subscription_updated_at IS DISTINCT FROM OLD.subscription_updated_at
     OR NEW.welcome_email_sent IS DISTINCT FROM OLD.welcome_email_sent
     OR NEW.plan_reminder_log IS DISTINCT FROM OLD.plan_reminder_log
  THEN
    RAISE EXCEPTION 'Billing columns can only be changed by the server';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_billing ON public.profiles;
CREATE TRIGGER trg_protect_profile_billing
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_billing_columns();

-- 6. LISTINGS ENTITLEMENT ----------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_listing_entitlement()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE
  owner_profile public.profiles%ROWTYPE;
  live_count integer;
  plan_limit integer;
  entitled boolean;
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.hidden_reason := NULL;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    NEW.owner_id := OLD.owner_id;
    NEW.user_id := OLD.user_id;
    -- Owners cannot clear/change a hide reason, nor un-hide a listing
    -- that was hidden for moderation (expiry hides restore via cron).
    NEW.hidden_reason := OLD.hidden_reason;
    IF OLD.status = 'hidden' AND NEW.status = 'live'
       AND OLD.hidden_reason IS NOT NULL AND OLD.hidden_reason <> 'expiry' THEN
      RAISE EXCEPTION 'This listing was hidden by Homeizz and cannot be re-published directly';
    END IF;
  END IF;

  IF NEW.status IS DISTINCT FROM 'live' THEN
    RETURN NEW;
  END IF;

  SELECT * INTO owner_profile FROM public.profiles
  WHERE id = COALESCE(NEW.owner_id, NEW.user_id);

  entitled := owner_profile.id IS NOT NULL AND (
    (owner_profile.razorpay_subscription_id IS NOT NULL
     AND owner_profile.subscription_status IN ('authenticated', 'active'))
    OR (owner_profile.trial_ends_at IS NOT NULL AND owner_profile.trial_ends_at > now())
  );

  IF NOT entitled THEN
    RAISE EXCEPTION 'An active Homeizz subscription or trial is required to publish a live listing';
  END IF;

  -- Paid limits only after a charge; trial / deferred autopay = Starter.
  IF owner_profile.subscription_status = 'active'
     OR (owner_profile.subscription_current_start IS NOT NULL
         AND owner_profile.subscription_current_start <= now()) THEN
    plan_limit := CASE owner_profile.plan
      WHEN 'growth' THEN 10
      WHEN 'pro' THEN 25
      ELSE 3
    END;
  ELSE
    plan_limit := 3;
  END IF;

  SELECT count(*) INTO live_count FROM public.listings
  WHERE COALESCE(owner_id, user_id) = owner_profile.id
    AND status = 'live'
    AND id IS DISTINCT FROM NEW.id;

  IF live_count >= plan_limit THEN
    RAISE EXCEPTION 'Live listing limit reached for your plan (% listings)', plan_limit;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_listing_entitlement ON public.listings;
CREATE TRIGGER trg_guard_listing_entitlement
  BEFORE INSERT OR UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.guard_listing_entitlement();

-- 7. ENQUIRIES: signed-in homeowners only + rate limit -----------------
DROP POLICY IF EXISTS "enquiries_public_insert" ON public.enquiries;
DROP POLICY IF EXISTS "enquiries_homeowner_insert" ON public.enquiries;
CREATE POLICY "enquiries_homeowner_insert" ON public.enquiries
  FOR INSERT WITH CHECK (
    (select auth.uid()) IS NOT NULL
    AND homeowner_id = (select auth.uid())
  );

CREATE OR REPLACE FUNCTION public.guard_enquiry_rate()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
DECLARE recent integer;
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'enquiries' THEN
    SELECT count(*) INTO recent FROM public.enquiries
    WHERE homeowner_id = NEW.homeowner_id
      AND created_at > now() - interval '1 hour';
  ELSE
    SELECT count(*) INTO recent FROM public.quote_requests
    WHERE homeowner_id = NEW.homeowner_id
      AND created_at > now() - interval '1 hour';
  END IF;
  IF recent >= 20 THEN
    RAISE EXCEPTION 'Too many requests in the last hour. Please try again later.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_enquiry_rate ON public.enquiries;
CREATE TRIGGER trg_guard_enquiry_rate
  BEFORE INSERT ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.guard_enquiry_rate();

DROP TRIGGER IF EXISTS trg_guard_quote_rate ON public.quote_requests;
CREATE TRIGGER trg_guard_quote_rate
  BEFORE INSERT ON public.quote_requests
  FOR EACH ROW EXECUTE FUNCTION public.guard_enquiry_rate();

-- 8. INDEXES + STORAGE LIMITS ------------------------------------------
CREATE INDEX IF NOT EXISTS idx_listings_status_city_created
  ON public.listings (status, city, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_status_created
  ON public.listings (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_owner_created
  ON public.listings (owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS listings_owner_status_idx
  ON public.listings (owner_id, status);
CREATE INDEX IF NOT EXISTS idx_enquiries_professional_created
  ON public.enquiries (professional_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_homeowner_created
  ON public.enquiries (homeowner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_razorpay_subscription
  ON public.profiles (razorpay_subscription_id);
CREATE INDEX IF NOT EXISTS idx_profiles_razorpay_customer
  ON public.profiles (razorpay_customer_id);
CREATE INDEX IF NOT EXISTS idx_profiles_trial_ends
  ON public.profiles (trial_ends_at);

DO $$
BEGIN
  CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_events_event_id_unique
    ON public.subscription_events (event_id);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'subscription_events unique index skipped: %', SQLERRM;
END $$;

UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'listings';

-- 9. VERIFY (optional, run separately) ---------------------------------
-- SELECT id, user_type, plan, subscription_pending_plan,
--        subscription_status, trial_ends_at
--   FROM public.profiles ORDER BY created_at DESC LIMIT 10;
-- SELECT policyname, cmd FROM pg_policies
--   WHERE schemaname = 'public' AND tablename IN ('profiles','listings','enquiries');
