import { createServer } from '@/lib/supabase-server';
import { sendWelcomeEmailIfNeeded } from '@/lib/welcome-email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/welcome-email
 *
 * Sends the once-per-account "Welcome to Homeizz" email to the signed-in
 * user (never to a client-supplied address — no open relay). Safe to call
 * on every dashboard mount: the server-side flag makes repeat calls no-ops,
 * and accounts older than 30 days are skipped entirely.
 */
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const hits = new Map();
function rateLimited(userId) {
  const now = Date.now();
  const recent = (hits.get(userId) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) { hits.set(userId, recent); return true; }
  recent.push(now);
  hits.set(userId, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function POST() {
  try {
    const sb = createServer();
    const { data: userData } = await sb.auth.getUser();
    if (!userData?.user) {
      return Response.json({ error: 'unauthenticated' }, { status: 401 });
    }
    if (rateLimited(userData.user.id)) {
      return Response.json({ ok: true, sent: false, reason: 'rate-limited' });
    }
    const result = await sendWelcomeEmailIfNeeded(userData.user);
    return Response.json({ ok: true, ...result });
  } catch (e) {
    // Welcome email must never break signup/login flows.
    console.error('[welcome-email]', e);
    return Response.json({ ok: true, sent: false, reason: 'error' });
  }
}
