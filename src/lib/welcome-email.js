import { Resend } from 'resend';
import { createAdmin } from '@/lib/supabase-server';
import { escapeHTML } from '@/lib/utils';

/**
 * "Welcome to Homeizz" email — sent exactly once per account.
 *
 * Trigger points (all fire-and-forget from the caller's perspective):
 *   - /verify after OTP verification (email/password homeowner + pro-signup)
 *   - /auth/callback after Google OAuth code exchange (first login)
 *   - dashboard / pro-dashboard mount (safety net if an earlier trigger
 *     was lost; the once-only flag makes repeat calls no-ops)
 *   - pro-signup "upgrade existing account" path
 *
 * Once-only enforcement, in order:
 *   1. profiles.welcome_email_sent (added by supabase/06_*.sql) — claimed
 *      atomically (UPDATE ... WHERE welcome_email_sent = false) before
 *      sending, rolled back if the send fails, so concurrent triggers
 *      cannot double-send and a failed send can retry on next login.
 *   2. If that column does not exist yet (migration not run), fall back to
 *      auth app_metadata.welcome_email_sent (server-only, not editable by
 *      the client like user_metadata).
 * Accounts older than 30 days never get a welcome email, so existing users
 * are not surprised by one on their next login after this ships.
 */

const MAX_ACCOUNT_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const FROM = 'Homeizz <notifications@homeizz.in>';

let _resend = null;
function getResend() {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  _resend = new Resend(key);
  return _resend;
}

function isProfessional(profile, user) {
  const t = profile?.user_type || user?.user_metadata?.role;
  return ['professional', 'architect', 'designer'].includes(t);
}

function welcomeHtml({ name, professional }) {
  const e = escapeHTML;
  const firstName = (name || '').trim().split(/\s+/)[0];
  const greeting = firstName ? `Welcome to Homeizz, ${e(firstName)}!` : 'Welcome to Homeizz!';
  const cta = professional
    ? { href: 'https://www.homeizz.in/pro-dashboard/add-listing', label: 'List your studio' }
    : { href: 'https://www.homeizz.in/browse', label: 'Browse studios' };
  const body = professional
    ? 'Your professional account is ready, with a 90-day free Starter trial — no payment at signup. Set up UPI/card autopay from your dashboard during the trial; the first charge is after 90 days and you can cancel anytime before that. Add your first listing so homeowners can find your studio and send you enquiries directly, with no commission on your projects.'
    : 'Your account is ready. Browse architects and interior designers, compare their portfolios, and send enquiries directly — free for homeowners, with no commission in between.';
  return `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#FAF6F0;border-radius:16px;">
  <div style="text-align:center;margin-bottom:8px;">
    <img src="https://www.homeizz.in/favicon.svg" alt="Homeizz" width="48" height="48" style="display:inline-block;" />
    <a href="https://www.homeizz.in" style="font-size:28px;font-weight:700;color:#B05324;text-decoration:none;">Home<span style="color:#2C1508;">izz</span></a>
    <div style="font-family:sans-serif;font-size:13px;color:#8C6444;margin-top:4px;">India's home design marketplace — architects &amp; interior designers, direct.</div>
  </div>
  <div style="background:#fff;border-radius:12px;padding:28px 24px;border:1px solid #E2CDB8;margin:20px 0;">
    <h1 style="color:#2C1508;font-size:24px;margin:0 0 14px;">${greeting}</h1>
    <p style="font-family:sans-serif;color:#4A3423;line-height:1.65;margin:0 0 22px;font-size:15px;">${body}</p>
    <div style="text-align:center;">
      <a href="${cta.href}" style="display:inline-block;padding:14px 30px;background:#B05324;color:#fff;text-decoration:none;border-radius:10px;font-family:sans-serif;font-weight:700;font-size:15px;">${cta.label}</a>
    </div>
  </div>
  <p style="font-family:sans-serif;text-align:center;color:#8C6444;font-size:12px;line-height:1.6;margin:0;">
    Questions? Just reply to this email or write to <a href="mailto:hello@homeizz.in" style="color:#B05324;">hello@homeizz.in</a>.<br/>
    You're receiving this because you created a Homeizz account.
  </p>
</div>`;
}

/**
 * Send the welcome email if this account has not had one yet.
 * Never throws: returns { sent: boolean, reason?: string }.
 * @param {object} user Supabase auth user (id, email, created_at, metadata)
 */
export async function sendWelcomeEmailIfNeeded(user) {
  try {
    if (!user?.id || !user?.email) return { sent: false, reason: 'no-user' };

    const createdAt = user.created_at ? new Date(user.created_at).getTime() : NaN;
    if (Number.isFinite(createdAt) && Date.now() - createdAt > MAX_ACCOUNT_AGE_MS) {
      return { sent: false, reason: 'existing-account' };
    }
    if (user.app_metadata?.welcome_email_sent) {
      return { sent: false, reason: 'already-sent' };
    }

    const admin = createAdmin();

    // Profile lookup; tolerate the welcome_email_sent column not existing
    // yet (migration 06 not run) by retrying without it.
    let profile = null;
    let hasFlagColumn = true;
    {
      const { data, error } = await admin
        .from('profiles')
        .select('id, full_name, user_type, welcome_email_sent')
        .eq('id', user.id)
        .maybeSingle();
      if (error) {
        hasFlagColumn = false;
        const retry = await admin
          .from('profiles')
          .select('id, full_name, user_type')
          .eq('id', user.id)
          .maybeSingle();
        profile = retry.data || null;
      } else {
        profile = data || null;
      }
    }

    if (profile?.welcome_email_sent) return { sent: false, reason: 'already-sent' };

    // Claim the send atomically when the flag column exists so concurrent
    // triggers (e.g. verify page + dashboard mount) cannot double-send.
    let claimed = false;
    if (hasFlagColumn && profile) {
      const { data: updated, error } = await admin
        .from('profiles')
        .update({ welcome_email_sent: true })
        .eq('id', user.id)
        .eq('welcome_email_sent', false)
        .select('id');
      if (error) return { sent: false, reason: 'claim-failed' };
      if (!updated || updated.length === 0) return { sent: false, reason: 'already-sent' };
      claimed = true;
    }

    const professional = isProfessional(profile, user);
    const name =
      profile?.full_name ||
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      '';

    const { error: sendError } = await getResend().emails.send({
      from: FROM,
      to: user.email,
      replyTo: 'hello@homeizz.in',
      subject: 'Welcome to Homeizz',
      html: welcomeHtml({ name, professional }),
    });

    if (sendError) {
      // Roll the claim back so a later login can retry.
      if (claimed) {
        await admin
          .from('profiles')
          .update({ welcome_email_sent: false })
          .eq('id', user.id)
          .then(() => {}, () => {});
      }
      console.error('[welcome-email] send failed:', sendError.message || sendError);
      return { sent: false, reason: 'send-failed' };
    }

    // Record in app_metadata too (covers the no-column fallback and keeps
    // the flag even if the profile row is recreated).
    try {
      await admin.auth.admin.updateUserById(user.id, {
        app_metadata: { ...(user.app_metadata || {}), welcome_email_sent: true },
      });
    } catch (e) {
      console.error('[welcome-email] app_metadata update failed:', e);
    }

    return { sent: true };
  } catch (e) {
    console.error('[welcome-email]', e);
    return { sent: false, reason: 'error' };
  }
}
