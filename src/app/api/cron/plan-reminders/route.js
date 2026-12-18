import { NextResponse } from 'next/server';
import { createAdmin } from '@/lib/supabase-server';
import { accessState } from '@/lib/trial';
import { sendPlanReminderEmail } from '@/lib/plan-reminders';
import { logEvent, logError } from '@/lib/log';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Daily job (Vercel Cron, see vercel.json):
//  - email professionals 7/3/1 days before trial/plan expiry, on expiry,
//    during the 7-day grace buffer, and once when listings are hidden
//  - hide listings (status 'live' -> 'hidden') only after the grace buffer
//  - restore hidden listings when a plan is active again
// Dedupe uses profiles.plan_reminder_log (supabase/08_*.sql); without that
// column the dated reminders still only fire on their exact day, and the
// grace reminders are intentionally daily.
export async function GET(request) {
  // Fail closed: without CRON_SECRET this endpoint (which hides/restores
  // listings and sends email) must not be callable by anyone. Set
  // CRON_SECRET in Vercel env; Vercel Cron sends it as a Bearer token.
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    logError('plan-reminders: CRON_SECRET is not set; refusing to run', new Error('CRON_SECRET missing'));
    return NextResponse.json({ ok: false, error: 'cron not configured' }, { status: 503 });
  }
  const auth = request.headers.get('authorization') || '';
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const sb = createAdmin();
  const summary = { checked: 0, emailed: 0, hidden: 0, restored: 0, errors: [] };

  const { data: profiles, error } = await sb
    .from('profiles')
    .select('*')
    .eq('user_type', 'professional')
    .limit(1000);
  if (error) {
    logError('plan-reminders profiles query failed', error);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  // Emails live on auth users, not profiles.
  const emailById = new Map();
  try {
    const { data } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
    for (const u of data?.users || []) emailById.set(u.id, u.email);
  } catch (e) {
    summary.errors.push(`listUsers: ${e.message}`);
  }

  for (const profile of profiles || []) {
    summary.checked += 1;
    try {
      const state = accessState(profile, { created_at: profile.created_at });

      if (state.phase === 'expired') {
        // Tag why we hid them so renewal only restores expiry hides,
        // never a moderation/manual hide. hidden_reason arrives with
        // supabase/09; until then fall back to hiding without the tag.
        let hideRes = await sb
          .from('listings')
          .update({ status: 'hidden', hidden_reason: 'expiry' })
          .eq('owner_id', profile.id)
          .eq('status', 'live')
          .select('id');
        if (hideRes.error && /hidden_reason/.test(hideRes.error.message || '')) {
          hideRes = await sb
            .from('listings')
            .update({ status: 'hidden' })
            .eq('owner_id', profile.id)
            .eq('status', 'live')
            .select('id');
        }
        if (hideRes.error) throw hideRes.error;
        summary.hidden += hideRes.data?.length || 0;
      } else {
        // Only restore listings this cron hid for expiry. Unknown-reason
        // hides are left alone (safe fallback; supabase/09 backfills
        // pre-existing cron hides to 'expiry').
        const restoreRes = await sb
          .from('listings')
          .update({ status: 'live', hidden_reason: null })
          .eq('owner_id', profile.id)
          .eq('status', 'hidden')
          .eq('hidden_reason', 'expiry')
          .select('id');
        if (restoreRes.error && /hidden_reason/.test(restoreRes.error.message || '')) {
          summary.errors.push(`${profile.id}: restore skipped, run supabase/09 (hidden_reason missing)`);
        } else if (restoreRes.error) {
          throw restoreRes.error;
        } else {
          summary.restored += restoreRes.data?.length || 0;
        }
      }

      if (!state.reminder) continue;
      const email = profile.email || emailById.get(profile.id);
      if (!email) continue;

      const logKey = `${state.reminder}:${state.endsAt ? state.endsAt.toISOString().slice(0, 10) : 'na'}${state.reminder === 'grace' ? `:${new Date().toISOString().slice(0, 10)}` : ''}`;
      const sentLog = profile.plan_reminder_log || {};
      if (sentLog[logKey]) continue;

      await sendPlanReminderEmail({ email, name: profile.full_name, reminder: state.reminder, state });
      summary.emailed += 1;

      // Best-effort dedupe record; column arrives with supabase/08_*.sql.
      await sb.from('profiles')
        .update({ plan_reminder_log: { ...sentLog, [logKey]: new Date().toISOString() } })
        .eq('id', profile.id);
    } catch (e) {
      summary.errors.push(`${profile.id}: ${e.message}`);
    }
  }

  logEvent('info', 'plan-reminders run', summary);
  return NextResponse.json({ ok: true, ...summary });
}
