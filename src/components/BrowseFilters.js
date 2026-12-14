'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { CITIES } from '@/lib/cities';
import { ARCHITECTURE_STYLES, INTERIOR_CATEGORIES } from '@/lib/styles';

const TYPES = [
  { value: 'architecture', label: 'Architects' },
  { value: 'interior',     label: 'Interior designers' },
  { value: 'plan',         label: 'Home plans' },
];

export default function BrowseFilters({ count = 0 }) {
  const router = useRouter();
  const sp = useSearchParams();
  const city  = sp.get('city')  || '';
  const type  = sp.get('type')  || '';
  const style = sp.get('style') || '';
  const q     = sp.get('q')     || '';

  function set(key, value) {
    const p = new URLSearchParams(sp.toString());
    if (value) p.set(key, value); else p.delete(key);
    if (key === 'type') p.delete('style');
    const qs = p.toString();
    router.push(qs ? `/browse?${qs}` : '/browse');
  }

  const styleOpts =
      type === 'interior'     ? INTERIOR_CATEGORIES
    : type === 'architecture' ? ARCHITECTURE_STYLES
    : [...ARCHITECTURE_STYLES, ...INTERIOR_CATEGORIES];

  const active = Boolean(city || type || style);

  return (
    <div className="bfilt-wrap">
      <div className="bfilt">
        <form
          className="bfilt-search"
          onSubmit={e => { e.preventDefault(); set('q', new FormData(e.currentTarget).get('q')?.toString().trim() || ''); }}
        >
          <input name="q" defaultValue={q} placeholder="Search by name or project" aria-label="Search listings" />
        </form>

        <select className="bfilt-s" value={type} onChange={e => set('type', e.target.value)} aria-label="Type of professional">
          <option value="">All professionals</option>
          {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>

        <select className="bfilt-s" value={city} onChange={e => set('city', e.target.value)} aria-label="City">
          <option value="">All cities</option>
          {CITIES.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
        </select>

        <select className="bfilt-s" value={style} onChange={e => set('style', e.target.value)} aria-label="Style or room">
          <option value="">Any style or room</option>
          {styleOpts.map(s => <option key={s.slug} value={s.slug}>{s.name}</option>)}
        </select>

        {active && (
          <button type="button" className="bfilt-clear" onClick={() => router.push('/browse')}>
            Clear filters
          </button>
        )}
      </div>
      <div className="bfilt-count">
        {count === 1 ? '1 result' : `${count} results`}
      </div>
    </div>
  );
}
