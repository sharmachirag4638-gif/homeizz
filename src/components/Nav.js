'use client';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase-browser';
import { useRouter, usePathname } from 'next/navigation';

const LINKS = [
  { href: '/browse', label: 'Browse' },
  { href: '/architects/mumbai/modern', label: 'Architects' },
  { href: '/interior-designer/mumbai/modular-kitchen', label: 'Interior' },
  { href: '/pricing', label: 'Pricing' },
];

export default function Nav() {
  const sb = createClient();
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    sb.auth.getUser().then(({ data }) => setUser(data.user || null));
    const { data: { subscription } } = sb.auth.onAuthStateChange((_, session) => {
      setUser(session?.user || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const meta = user?.user_metadata || {};
  const initials = meta.full_name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  const dashHref = meta.role === 'professional' ? '/pro-dashboard' : '/dashboard';

  return (
    <>
      <nav className="nav">
        <Link href="/" className="nav-logo">Home<span>izz</span></Link>

        <div className="nav-links">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} className="nl">{l.label}</Link>
          ))}
          {user ? (
            <div
              onClick={() => router.push(dashHref)}
              className="nav-av"
              title={meta.full_name || 'Account'}
              role="button"
              tabIndex={0}
              onKeyDown={e => { if (e.key === 'Enter') router.push(dashHref); }}
            >
              {initials}
            </div>
          ) : (
            <>
              <Link href="/get-listed" className="nl">List your work</Link>
              <Link href="/auth" className="nl nl-cta">Sign in</Link>
            </>
          )}
        </div>

        <div className="nav-mobile">
          {user && (
            <div onClick={() => router.push(dashHref)} className="nav-av" title={meta.full_name || 'Account'}>
              {initials}
            </div>
          )}
          <button
            type="button"
            className="nav-burger"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(v => !v)}
          >
            <span className={open ? 'burger open' : 'burger'}>
              <i /><i /><i />
            </span>
          </button>
        </div>
      </nav>

      <div
        className={open ? 'nav-scrim show' : 'nav-scrim'}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      <div className={open ? 'nav-drawer open' : 'nav-drawer'}>
        {LINKS.map(l => (
          <Link key={l.href} href={l.href} className="nd-link" onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <div className="nd-sep" />
        {user ? (
          <>
            <Link href={dashHref} className="nd-link" onClick={() => setOpen(false)}>My dashboard</Link>
            <button
              type="button"
              className="nd-link nd-signout"
              onClick={async () => { await sb.auth.signOut(); setOpen(false); router.push('/'); }}
            >
              Sign out
            </button>
          </>
        ) : (
          <>
            <Link href="/get-listed" className="nd-link" onClick={() => setOpen(false)}>List your work</Link>
            <Link href="/auth" className="nd-cta" onClick={() => setOpen(false)}>Sign in</Link>
          </>
        )}
      </div>
    </>
  );
}
