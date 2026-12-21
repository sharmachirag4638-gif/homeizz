import { Resend } from 'resend';
import { createHash, timingSafeEqual } from 'crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Temporary one-off admin route: sends the group DCA welcome letter from the
// official domain. Recipient and subject are fixed; caller must present the
// admin token (only its SHA-256 is stored here). Remove after use.
const TOKEN_HASH = '1ca59e48b8a3d43e52b313da6f1b987f9730c21c62507c264c772b5bedd721a6';
const TO = 'info@groupdca.in';
const SUBJECT = 'Welcome to Homeizz \u2014 your group DCA listing is now live';

export async function POST(request) {
  const given = request.headers.get('x-admin-token') || '';
  const givenHash = createHash('sha256').update(given).digest();
  const expected = Buffer.from(TOKEN_HASH, 'hex');
  if (givenHash.length !== expected.length || !timingSafeEqual(givenHash, expected)) {
    return Response.json({ error: 'unauthorized' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  if (!body?.html || typeof body.html !== 'string' || body.html.length > 200000) {
    return Response.json({ error: 'invalid html' }, { status: 400 });
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ error: 'RESEND_API_KEY is not set' }, { status: 500 });
  const { data, error } = await new Resend(key).emails.send({
    from: 'Homeizz <notifications@homeizz.in>',
    to: TO,
    replyTo: 'hello@homeizz.in',
    subject: SUBJECT,
    html: body.html,
  });
  if (error) return Response.json({ error: error.message || 'send failed' }, { status: 502 });
  return Response.json({ ok: true, id: data?.id, to: TO });
}
