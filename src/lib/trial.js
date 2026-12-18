// Free-trial logic for professional accounts.
// First batch of studios: 90 days free, no card. The trial end is stored on
// profiles.trial_ends_at (supabase/06_trial_and_billing_hardening.sql).
// Until that migration runs, we fall back to profile/account creation + 90
// days so the dashboard never paywalls a new studio by mistake.

export const TRIAL_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export function trialEndsAt(profile, user) {
  if (profile?.trial_ends_at) {
    const d = new Date(profile.trial_ends_at);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const created = profile?.created_at || user?.created_at;
  if (created) {
    const d = new Date(created);
    if (!Number.isNaN(d.getTime())) return new Date(d.getTime() + TRIAL_DAYS * DAY_MS);
  }
  return null;
}

export function trialState(profile, user) {
  const ends = trialEndsAt(profile, user);
  if (!ends) return { active: false, endsAt: null, daysLeft: 0 };
  const msLeft = ends.getTime() - Date.now();
  return {
    active: msLeft > 0,
    endsAt: ends,
    daysLeft: Math.max(0, Math.ceil(msLeft / DAY_MS)),
  };
}

export function hasLiveSubscription(profile) {
  const id = String(profile?.razorpay_subscription_id || "").trim();
  const status = String(profile?.subscription_status || "").trim().toLowerCase();
  return !!id && ["authenticated", "active"].includes(status);
}

// Dashboard / listing access: paid subscription OR active trial.
export function hasProAccess(profile, user) {
  return hasLiveSubscription(profile) || trialState(profile, user).active;
}
