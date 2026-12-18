import { createServer } from '@/lib/supabase-server';
import { sendWelcomeEmailIfNeeded } from '@/lib/welcome-email';
import { NextResponse } from 'next/server';

/**
 * Only allow same-origin paths. Reject anything that:
 *   - is empty / not a string
 *   - doesn't start with `/`
 *   - starts with `//` or `/\` (browser-quirk path-confusion phishing vectors)
 */
function safeNext(next) {
  if (typeof next !== 'string' || next.length === 0) return '/dashboard';
  if (!next.startsWith('/')) return '/dashboard';
  if (next.startsWith('//') || next.startsWith('/\\')) return '/dashboard';
  return next === '/' ? '/dashboard' : next;
}

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = createServer();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const meta = data.user?.user_metadata;
      const role = meta?.role;

      // If Google sign in and no role set yet — set as homeowner
      if (!role) {
        await supabase.auth.updateUser({
          data: { role: 'homeowner' }
        });
      }

      // Welcome email on first login only (once-per-account flag inside;
      // never throws, so login is never blocked by email failure).
      await sendWelcomeEmailIfNeeded(data.user);

      if (!role) {
        return NextResponse.redirect(`${origin}/dashboard`);
      }

      if (role === 'professional') {
        return NextResponse.redirect(`${origin}/pro-dashboard`);
      }

      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/auth?error=oauth`);
}
