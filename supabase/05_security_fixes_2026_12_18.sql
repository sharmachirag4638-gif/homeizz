-- ============================================================
-- HOMEIZZ SECURITY FIXES
-- Date: 2026-12-18
-- Fixes (from security audit):
--   1. profiles table was fully public-readable (phone/email/
--      billing ids exposed to anyone with the anon key).
--   2. Logged-in users could update their own billing columns
--      (plan / subscription_status / razorpay ids) = free Pro.
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> paste all -> Run.
-- Safe to re-run (idempotent).
--
-- BEFORE RUNNING, verify in Dashboard -> Authentication -> Policies
-- (or Table Editor -> profiles -> RLS policies) that the current
-- policy names match: profiles_public_read, profiles_owner_insert,
-- profiles_owner_update, profiles_owner_delete. If names differ,
-- adjust the DROP POLICY lines below. Also confirm the profiles
-- columns used here exist: id, full_name, role, city, bio,
-- user_type, created_at, updated_at, plan, billing_interval,
-- subscription_status, razorpay_subscription_id, razorpay_plan_id,
-- razorpay_customer_id, subscription_current_start,
-- subscription_current_end, subscription_cancel_at_cycle_end,
-- subscription_cancelled_at, subscription_pending_plan,
-- subscription_pending_interval, subscription_last_payment_id,
-- subscription_last_event, subscription_updated_at.
--
-- NOTE: the website code already reads public pages from the
-- public_profiles view (with fallback), so deploy order does not
-- matter. After running this, public pages keep working via the
-- view; owners still read/update their own full row; only the
-- service role (server API routes / Razorpay webhook) can change
-- billing columns.
-- ============================================================

-- 1. SAFE PUBLIC VIEW -------------------------------------------------
-- Only non-sensitive columns. No phone, no email, no billing data.
-- (Views run with the view owner's rights, bypassing RLS on the
-- underlying table, which is exactly why the column list matters.)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  full_name,
  role,
  city,
  bio,
  user_type,
  created_at,
  updated_at
FROM public.profiles;

REVOKE ALL ON public.public_profiles FROM PUBLIC;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- 2. PROFILES RLS: remove public read, keep owner access --------------
DROP POLICY IF EXISTS "profiles_public_read"  ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_read"   ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_update" ON public.profiles;
DROP POLICY IF EXISTS "profiles_owner_delete" ON public.profiles;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Owner can read own full row (dashboard/billing screens).
CREATE POLICY "profiles_owner_read" ON public.profiles
  FOR SELECT USING ((select auth.uid()) = id);

CREATE POLICY "profiles_owner_insert" ON public.profiles
  FOR INSERT WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "profiles_owner_update" ON public.profiles
  FOR UPDATE
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "profiles_owner_delete" ON public.profiles
  FOR DELETE USING ((select auth.uid()) = id);

-- 3. BLOCK OWNER EDITS TO BILLING COLUMNS -----------------------------
-- RLS cannot restrict individual columns, so use a trigger.
-- Service role (server code) and postgres (dashboard/SQL editor)
-- bypass; anon/authenticated cannot change billing state.
-- NOTE: this function is SECURITY DEFINER, so current_user inside it is
-- always the function owner (postgres) — checking current_user would
-- bypass the guard for everyone. auth.role() reflects the caller's JWT
-- role and session_user the original login role; use those instead.
CREATE OR REPLACE FUNCTION public.protect_profile_billing_columns()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = public, pg_temp
AS $$
BEGIN
  IF coalesce(auth.role(), '') = 'service_role'
     OR (auth.role() IS NULL AND session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')) THEN
    RETURN NEW;
  END IF;

  IF NEW.plan IS DISTINCT FROM OLD.plan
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

-- 4. VERIFY (optional, run separately) --------------------------------
-- SELECT policyname, cmd FROM pg_policies
--   WHERE schemaname = 'public' AND tablename = 'profiles';
-- SELECT * FROM public.public_profiles LIMIT 5;

-- 5. STORAGE BUCKET LIMITS (listing photo uploads) --------------------
-- Server-side backstop to the client-side JPG/PNG/WebP + 10MB check.
UPDATE storage.buckets
SET file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'listings';
