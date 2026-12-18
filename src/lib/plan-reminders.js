import { Resend } from 'resend';
import { escapeHTML } from '@/lib/utils';
import { GRACE_DAYS } from '@/lib/trial';

// Reminder emails for trial/plan expiry. Sent by the daily cron at
// /api/cron/plan-reminders at 7 / 3 / 1 days before expiry, on the expiry
// day, during the grace buffer, and once when listings are hidden.

const FROM = 'Homeizz <notifications@homeizz.in>';

let _resend = null;
function getResend() {
  if (_resend) return _resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not set');
  _resend = new Resend(key);
  return _resend;
}

function fmt(date) {
  return date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

const COPY = {
  '7d': (s) => s.autopay ? ({
    subject: 'Homeizz autopay: first charge in 7 days — cancel anytime',
    heading: 'First autopay charge in 7 days',
    body: `Your 90-day free trial ends on ${fmt(s.endsAt)} and your autopay will charge your selected plan then. Nothing has been charged yet. Want to stop? Cancel autopay from your dashboard anytime before ${fmt(s.endsAt)} and pay nothing.`,
  }) : ({
    subject: 'Your Homeizz free trial ends in 7 days',
    heading: '7 days left on your free Starter trial',
    body: `Your trial ends on ${fmt(s.endsAt)}. Set up autopay (UPI/card) now to stay visible without a break — first charge only after the trial, cancel anytime before that. Miss the date and you still get a ${GRACE_DAYS}-day grace buffer with reminders before your listings are hidden.`,
  }),
  '3d': (s) => s.autopay ? ({
    subject: 'Homeizz autopay: first charge in 3 days — cancel anytime',
    heading: 'First autopay charge in 3 days',
    body: `Your free trial ends on ${fmt(s.endsAt)}; autopay charges your selected plan after that. Cancel from your dashboard anytime before then to pay nothing.`,
  }) : ({
    subject: 'Your Homeizz free trial ends in 3 days',
    heading: '3 days left on your free Starter trial',
    body: `Your trial ends on ${fmt(s.endsAt)}. Set up autopay in two minutes from your dashboard so enquiries keep coming directly to you, with no commission.`,
  }),
  '1d': (s) => s.autopay ? ({
    subject: 'Tomorrow: first Homeizz autopay charge — cancel today to pay nothing',
    heading: 'First autopay charge tomorrow',
    body: `Your 90-day free trial ends on ${fmt(s.endsAt)} and autopay will charge your selected plan. Cancel autopay from your dashboard today if you do not want to continue — no charge will be made.`,
  }) : ({
    subject: 'Tomorrow: your Homeizz trial/plan ends',
    heading: 'Your trial/plan ends tomorrow',
    body: `It ends on ${fmt(s.endsAt)}. Set up autopay today to avoid any break. After that your listings stay visible for a ${GRACE_DAYS}-day grace buffer, then they are hidden until you renew.`,
  }),
  expiry: (s) => ({
    subject: 'Your Homeizz trial/plan has ended — grace period started',
    heading: 'Grace period started',
    body: `Your trial/plan has ended, but your listings are still visible until ${fmt(s.graceEndsAt)} (${GRACE_DAYS}-day buffer). Renew before then and nothing changes for homeowners. After that, listings are hidden until you renew — your data stays saved.`,
  }),
  grace: (s) => ({
    subject: `Homeizz: ${s.graceDaysLeft} day${s.graceDaysLeft === 1 ? '' : 's'} of grace left before listings are hidden`,
    heading: `${s.graceDaysLeft} grace day${s.graceDaysLeft === 1 ? '' : 's'} left`,
    body: `Your listings will be hidden on ${fmt(s.graceEndsAt)} if you do not renew. Renew now to stay visible and keep receiving direct enquiries.`,
  }),
  hidden: () => ({
    subject: 'Your Homeizz listings are now hidden — renew to go live again',
    heading: 'Your listings are hidden',
    body: 'Your trial/plan and grace buffer have ended, so your listings are no longer visible to homeowners. Nothing is deleted — renew any plan and your listings go live again instantly.',
  }),
};

export async function sendPlanReminderEmail({ email, name, reminder, state }) {
  const copy = COPY[reminder]?.(state);
  if (!copy || !email) return { sent: false, reason: 'no-copy-or-email' };
  const firstName = (name || '').trim().split(/\s+/)[0];
  const greeting = firstName ? `Hi ${escapeHTML(firstName)},` : 'Hi,';
  const html = `<div style="font-family:Georgia,serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#FAF6F0;border-radius:16px;">
  <div style="text-align:center;margin-bottom:8px;">
    <a href="https://www.homeizz.in" style="font-size:28px;font-weight:700;color:#1A0E06;text-decoration:none;">Home<span style="color:#C4622D;">izz</span></a>
  </div>
  <div style="background:#fff;border-radius:12px;padding:28px 24px;border:1px solid #E2CDB8;margin:20px 0;">
    <h1 style="color:#2C1508;font-size:22px;margin:0 0 14px;">${escapeHTML(copy.heading)}</h1>
    <p style="font-family:sans-serif;color:#4A3423;line-height:1.65;margin:0 0 14px;font-size:15px;">${greeting}</p>
    <p style="font-family:sans-serif;color:#4A3423;line-height:1.65;margin:0 0 22px;font-size:15px;">${escapeHTML(copy.body)}</p>
    <div style="text-align:center;">
      <a href="https://www.homeizz.in/pro-dashboard" style="display:inline-block;padding:14px 30px;background:#B05324;color:#fff;text-decoration:none;border-radius:10px;font-family:sans-serif;font-weight:700;font-size:15px;">Renew / choose plan</a>
    </div>
  </div>
  <p style="font-family:sans-serif;text-align:center;color:#8C6444;font-size:12px;line-height:1.6;margin:0;">
    Questions? Reply to this email or write to <a href="mailto:hello@homeizz.in" style="color:#B05324;">hello@homeizz.in</a>.
  </p>
</div>`;
  const { error } = await getResend().emails.send({ from: FROM, to: email, subject: copy.subject, html });
  if (error) throw new Error(error.message || 'Resend send failed');
  return { sent: true };
}
