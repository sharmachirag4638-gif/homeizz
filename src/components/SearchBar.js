'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CITIES } from '@/lib/cities';

const NEEDS = [
  { value: 'architecture', label: 'An architect' },
  { value: 'interior',     label: 'An interior designer' },
  { value: 'plan',         label: 'A ready home plan' },
];

export default function SearchBar({ variant = 'hero' }) {
  const router = useRouter();
  const [city, setCity] = useState('');
  const [need, setNeed] = useState('');

  function go(e) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (city) p.set('city', city);
    if (need) p.set('type', need);
    const qs = p.toString();
    router.push(qs ? `/browse?${qs}` : '/browse');
  }

  return (
    <form className={`sbar sbar-${variant}`} onSubmit={go}>
      <div className="sbar-f">
        <label className="sbar-l" htmlFor="sbar-city">Where</label>
        <select id="sbar-city" className="sbar-s" value={city} onChange={e => setCity(e.target.value)}>
          <option value="">Any city</option>
          {CITIES.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
        </select>
      </div>
      <div className="sbar-div" aria-hidden="true" />
      <div className="sbar-f">
        <label className="sbar-l" htmlFor="sbar-need">I need</label>
        <select id="sbar-need" className="sbar-s" value={need} onChange={e => setNeed(e.target.value)}>
          <option value="">Anyone</option>
          {NEEDS.map(n => <option key={n.value} value={n.value}>{n.label}</option>)}
        </select>
      </div>
      <button type="submit" className="sbar-btn">Search</button>
    </form>
  );
}
