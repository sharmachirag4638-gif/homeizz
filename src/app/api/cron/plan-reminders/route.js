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
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get('authorization') || '';
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
    }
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
        const { data: hiddenRows } = await sb
          .from('listings')
          .update({ status: 'hidden' })
          .eq('owner_id', profile.id)
          .eq('status', 'live')
          .select('id');
        summary.hidden += hiddenRows?.length || 0;
      } else {
        const { data: restoredRows } = await sb
          .from('listings')
          .update({ status: 'live' })
          .eq('owner_id', profile.id)
          .eq('status', 'hidden')
          .select('id');
        summary.restored += restoredRows?.length || 0;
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
