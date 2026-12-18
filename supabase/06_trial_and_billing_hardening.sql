-- ============================================================
-- HOMEIZZ TRIAL + BILLING HARDENING
-- Date: 2026-12-18 (Phase D QA fixes)
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> paste all -> Run.
-- Safe to re-run (idempotent). Run AFTER 05_security_fixes_2026_12_18.sql.
-- The website code works before this runs (trial falls back to
-- account creation + 90 days), but these protections only become
-- database-enforced once this migration is applied:
--   1. profiles.trial_started_at / trial_ends_at (90-day free trial)
--   2. New/converted professional profiles get a trial automatically;
--      billing + trial columns cannot be set by the account owner.
--   3. Owners can no longer DELETE their profile row (delete +
--      re-insert was a way to reset billing/trial state).
--   4. Listings: a live listing requires an active subscription or
--      an active trial, and live listings are capped at the plan
--      limit (Starter 3 / Growth 10 / Pro 25; the free trial is
--      always Starter = 3, whatever plan was chosen for later).
--   5. Enquiries: anonymous inserts no longer allowed; the
--      homeowner_id must be the signed-in user.
-- ============================================================

-- 1. TRIAL COLUMNS ----------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS trial_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz;

-- Backfill existing professionals: 90 days from profile creation.
UPDATE public.profiles
SET trial_started_at = COALESCE(trial_started_at, created_at),
    trial_ends_at = COALESCE(trial_ends_at, created_at + interval '90 days')
WHERE user_type IN ('professional', 'architect', 'designer')
  AND trial_ends_at IS NULL;

-- 2. INSERT GUARD: owners cannot create a profile with billing state --
CREATE OR REPLACE FUNCTION public.guard_profile_insert()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    -- Server / auth-trigger path: still start the trial for professionals,
    -- and never let an uncharged account hold a paid plan.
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

-- 3. UPDATE GUARD: extend 05's billing trigger with trial protection --
-- Replaces protect_profile_billing_columns() from migration 05.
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

  -- Converting a homeowner account to professional starts the trial once,
  -- on Starter (any paid plan in metadata/legacy rows does not carry over).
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

-- 4. NO OWNER DELETE (prevents delete + re-insert billing reset) -------
DROP POLICY IF EXISTS "profiles_owner_delete" ON public.profiles;

-- 5. LISTINGS ENTITLEMENT ---------------------------------------------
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

  -- Owner identity cannot be reassigned.
  IF TG_OP = 'UPDATE' THEN
    NEW.owner_id := OLD.owner_id;
    NEW.user_id := OLD.user_id;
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

  -- Paid-plan limits only once a charge has actually happened (active
  -- subscription, or a billing period that has started). A trial or a
  -- deferred autopay mandate is always Starter limits, even if a legacy
  -- row still carries plan = 'growth'/'pro'.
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

-- 6. ENQUIRIES: signed-in homeowners only ------------------------------
DROP POLICY IF EXISTS "enquiries_public_insert" ON public.enquiries;
DROP POLICY IF EXISTS "enquiries_homeowner_insert" ON public.enquiries;
CREATE POLICY "enquiries_homeowner_insert" ON public.enquiries
  FOR INSERT WITH CHECK (
    (select auth.uid()) IS NOT NULL
    AND homeowner_id = (select auth.uid())
  );

-- 7. VERIFY (optional, run separately) ---------------------------------
-- SELECT id, user_type, plan, subscription_status, trial_ends_at
--   FROM public.profiles ORDER BY created_at DESC LIMIT 10;
-- SELECT policyname, cmd FROM pg_policies
--   WHERE schemaname = 'public' AND tablename IN ('profiles','listings','enquiries');

-- 8. ENQUIRY / QUOTE SPAM RATE LIMIT (per homeowner, per hour) ---------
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

-- 7. WELCOME EMAIL once-per-account flag --------------------------------
-- App sends "Welcome to Homeizz" via Resend after signup verification /
-- first Google login. This flag (claimed atomically server-side) prevents
-- duplicates. Until this migration runs, the app falls back to auth
-- app_metadata.welcome_email_sent, so code is safe either way.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS welcome_email_sent boolean NOT NULL DEFAULT false;

-- Existing accounts should not receive a welcome email retroactively
-- (the app also skips accounts older than 30 days).
UPDATE public.profiles SET welcome_email_sent = true
WHERE welcome_email_sent = false
  AND created_at < now() - interval '30 days';
