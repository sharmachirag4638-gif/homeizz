import { NextResponse } from 'next/server';
import { createAdmin } from '@/lib/supabase-server';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Lightweight health check for uptime monitors (UptimeRobot etc.).
// Returns 200 when app + DB respond, 503 when DB ping fails.
export async function GET() {
  const started = Date.now();
  let db = 'skipped';
  try {
    const admin = createAdmin();
    const { error } = await admin.from('profiles').select('id').limit(1);
    db = error ? 'error' : 'ok';
    if (error) logError('health.db_ping_failed', error);
  } catch (e) {
    db = 'error';
    logError('health.db_ping_failed', e);
  }
  const ok = db !== 'error';
  return NextResponse.json(
    { ok, db, ms: Date.now() - started, ts: new Date().toISOString() },
    { status: ok ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
