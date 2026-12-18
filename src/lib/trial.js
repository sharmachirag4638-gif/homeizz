// Free-trial logic for professional accounts.
// 90 days free on Starter, no payment at signup; autopay set up during
// trial, first charge at trial end, cancel anytime. Trial end stored on
// profiles.trial_ends_at (supabase/06_trial_and_billing_hardening.sql).
// Until that migration runs, we fall back to profile/account creation + 90
// days so the dashboard never paywalls a new studio by mistake.

export const TRIAL_DAYS = 90;
// Buffer after a trial/plan ends: listings stay visible and the dashboard
// stays open for this many extra days, with reminder notifications, before
// listings are hidden until renewal.
export const GRACE_DAYS = 7;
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

// A charge has actually happened for this profile's subscription.
// 'authenticated' alone only means the autopay mandate was authorised —
// with a deferred start_at the first charge is still in the future.
export function hasChargedSubscription(profile) {
  const status = String(profile?.subscription_status || "").trim().toLowerCase();
  if (status === "active") return true;
  const start = profile?.subscription_current_start;
  if (!start) return false;
  const d = new Date(start);
  return !Number.isNaN(d.getTime()) && d.getTime() <= Date.now();
}

// Plan whose limits apply right now. Trial and deferred autopay are
// always Starter, even if a legacy row / signup metadata says otherwise.
export function effectivePlanId(profile) {
  if (!hasChargedSubscription(profile)) return "starter";
  return ["starter", "growth", "pro"].includes(profile?.plan) ? profile.plan : "starter";
}

export function hasLiveSubscription(profile) {
  const id = String(profile?.razorpay_subscription_id || "").trim();
  const status = String(profile?.subscription_status || "").trim().toLowerCase();
  return !!id && ["authenticated", "active"].includes(status);
}

// When the current paid period ends (if a subscription exists but is no
// longer live — e.g. cancelled / payment missed).
export function subscriptionEndsAt(profile) {
  const raw = profile?.subscription_current_end;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Full access picture for a professional:
//   phase: 'paid' | 'trial' | 'grace' | 'expired'
//   endsAt: when the trial/paid period ends (null while paid)
//   graceEndsAt: when listings get hidden if not renewed
//   daysLeft: days left in trial/paid period
//   graceDaysLeft: days left in the grace buffer
//   reminder: which notification is due today ('7d'|'3d'|'1d'|'expiry'|'grace'|'hidden'|null)
export function accessState(profile, user) {
  const trial = trialState(profile, user);
  if (hasLiveSubscription(profile)) {
    // Autopay mandate set up during the trial: subscription is live but the
    // first charge is deferred to trial end. Keep trial reminders (7/3/1
    // days before first charge) instead of treating it as plain paid.
    if (trial.active) {
      const reminder = trial.daysLeft === 7 ? '7d' : trial.daysLeft === 3 ? '3d' : trial.daysLeft === 1 ? '1d' : null;
      return { phase: 'trial', autopay: true, endsAt: trial.endsAt, graceEndsAt: null, daysLeft: trial.daysLeft, graceDaysLeft: GRACE_DAYS, reminder };
    }
    return { phase: 'paid', autopay: true, endsAt: subscriptionEndsAt(profile), graceEndsAt: null, daysLeft: null, graceDaysLeft: 0, reminder: null };
  }
  const trialEnd = trialEndsAt(profile, user);
  const subEnd = subscriptionEndsAt(profile);
  // Whichever entitlement ran out last is the one the grace buffer follows.
  const endsAt = [trialEnd, subEnd].filter(Boolean).sort((a, b) => b - a)[0] || null;
  if (!endsAt) {
    return { phase: 'expired', endsAt: null, graceEndsAt: null, daysLeft: 0, graceDaysLeft: 0, reminder: null };
  }
  const graceEndsAt = new Date(endsAt.getTime() + GRACE_DAYS * DAY_MS);
  const now = Date.now();
  if (now < endsAt.getTime()) {
    const daysLeft = Math.ceil((endsAt.getTime() - now) / DAY_MS);
    const reminder = daysLeft === 7 ? '7d' : daysLeft === 3 ? '3d' : daysLeft === 1 ? '1d' : null;
    return { phase: 'trial', autopay: false, endsAt, graceEndsAt, daysLeft, graceDaysLeft: GRACE_DAYS, reminder };
  }
  if (now < graceEndsAt.getTime()) {
    const graceDaysLeft = Math.ceil((graceEndsAt.getTime() - now) / DAY_MS);
    // Notify on the expiry day itself, then during the buffer.
    const reminder = graceDaysLeft === GRACE_DAYS ? 'expiry' : 'grace';
    return { phase: 'grace', endsAt, graceEndsAt, daysLeft: 0, graceDaysLeft, reminder };
  }
  return { phase: 'expired', endsAt, graceEndsAt, daysLeft: 0, graceDaysLeft: 0, reminder: 'hidden' };
}

// Dashboard / listing access: paid subscription, active trial, or the
// grace buffer after either ends. Listings are hidden only once the
// grace buffer runs out without renewal.
export function hasProAccess(profile, user) {
  return accessState(profile, user).phase !== 'expired';
}
