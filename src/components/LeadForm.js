'use client';
import { useState } from 'react';
import { CITIES } from '@/lib/cities';
import { SubmitButton } from '@/components/MicroInteractions';

const PRO_CATEGORIES = [
  { value: 'architect', label: 'Architecture' },
  { value: 'interior',  label: 'Interior design' },
  { value: 'decor',     label: 'Decor / styling' },
  { value: 'plans',     label: 'Ready home plans' },
  { value: 'other',     label: 'Something else' },
];

const PROJECTS = [
  { value: 'full-home',    label: 'Full home interior' },
  { value: 'kitchen',      label: 'Modular kitchen' },
  { value: 'single-room',  label: 'One room' },
  { value: 'new-build',    label: 'Building a new house' },
  { value: 'renovation',   label: 'Renovation' },
  { value: 'decor',        label: 'Decor and styling only' },
];

const BUDGETS = [
  'Under ₹2 lakh', '₹2–5 lakh', '₹5–10 lakh', '₹10–25 lakh', '₹25 lakh+', 'Not sure yet',
];

export default function LeadForm({ kind, source, cta = 'Submit', done }) {
  const isPro = kind === 'professional';
  const [state, setState] = useState('idle'); // idle | sending | success | sent | error
  const [err, setErr] = useState('');
  const [f, setF] = useState({
    name: '', phone: '', email: '', city: '', category: '',
    portfolio_url: '', budget: '', message: '', company: '',
  });

  const set = (k) => (e) => setF(prev => ({ ...prev, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setState('sending');
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, kind, source }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'Something went wrong.');
      // Checkmark on the button first, then the thank-you panel.
      setState('success');
      setTimeout(() => setState('sent'), 900);
    } catch (e2) {
      setErr(e2.message || 'Something went wrong.');
      setState('error');
    }
  }


  // Endowed progress (honest): opening the form counts as step 1 done,
  // so studios start at 20% instead of 0. Remaining steps tick live.
  const steps = isPro ? [
    { label: 'Studio basics — started', done: true },
    { label: 'Name & mobile', done: !!(f.name.trim() && f.phone.trim()) },
    { label: 'City & category', done: !!(f.city && f.category) },
    { label: 'Portfolio link', done: !!f.portfolio_url.trim() },
  ] : [];
  const pct = isPro ? Math.round((steps.filter(x => x.done).length / steps.length) * 100) : 0;

  if (state === 'sent') {
    return (
      <div className="lead-done">
        <div className="lead-done-tick">✓</div>
        <h2>{done?.title || "You're on the list"}</h2>
        <p>{done?.body || "We'll be in touch soon."}</p>
      </div>
    );
  }

  return (
    <form className="lead-form" onSubmit={submit}>
      {err && <div className="lead-err">{err}</div>}
      {isPro && (
        <div className="lead-progress" aria-label={`Profile setup ${pct}% complete`}>
          <div className="lead-progress-top">
            <span>Your profile is {pct}% set up</span>
            <span>{pct === 100 ? 'Ready to send' : 'Takes about a minute'}</span>
          </div>
          <div className="lead-progress-bar"><div style={{ width: pct + '%' }} /></div>
          <ul className="lead-steps">
            {steps.map(st => (
              <li key={st.label} className={st.done ? 'done' : ''}>
                <span aria-hidden="true">{st.done ? '✓' : '○'}</span> {st.label}
              </li>
            ))}
          </ul>
          <p className="lead-progress-note">Start now, account later — no signup or card needed to begin.</p>
        </div>
      )}


      <div className="lead-f">
        <label htmlFor="lf-name">{isPro ? 'Your name or firm name' : 'Your name'}</label>
        <input id="lf-name" required value={f.name} onChange={set('name')} placeholder="Enter your name" autoComplete="name" />
      </div>

      <div className="lead-f">
        <label htmlFor="lf-phone">Mobile number</label>
        <input id="lf-phone" required type="tel" inputMode="numeric" value={f.phone} onChange={set('phone')} placeholder="Enter phone number" autoComplete="tel" />
        <span className="lead-hint">We call or WhatsApp on this. Never shown publicly.</span>
      </div>

      <div className="lead-f">
        <label htmlFor="lf-city">City</label>
        <select id="lf-city" value={f.city} onChange={set('city')}>
          <option value="">Select your city</option>
          {CITIES.map(c => <option key={c.slug} value={c.name}>{c.name}</option>)}
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="lead-f">
        <label htmlFor="lf-cat">{isPro ? 'What do you do?' : 'What do you need?'}</label>
        <select id="lf-cat" value={f.category} onChange={set('category')}>
          <option value="">Select</option>
          {(isPro ? PRO_CATEGORIES : PROJECTS).map(o => (
            <option key={o.value} value={o.label}>{o.label}</option>
          ))}
        </select>
      </div>

      {isPro ? (
        <div className="lead-f">
          <label htmlFor="lf-port">Instagram or website <span className="lead-opt">(optional)</span></label>
          <input id="lf-port" value={f.portfolio_url} onChange={set('portfolio_url')} placeholder="instagram.com/yourstudio" />
          <span className="lead-hint">Fastest way for us to see your work and get you listed.</span>
        </div>
      ) : (
        <div className="lead-f">
          <label htmlFor="lf-budget">Rough budget <span className="lead-opt">(optional)</span></label>
          <select id="lf-budget" value={f.budget} onChange={set('budget')}>
            <option value="">Select</option>
            {BUDGETS.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
      )}

      <div className="lead-f">
        <label htmlFor="lf-msg">Anything else <span className="lead-opt">(optional)</span></label>
        <textarea id="lf-msg" rows={3} value={f.message} onChange={set('message')} placeholder={isPro ? 'Years of experience, team size, typical project…' : 'Size of the home, timeline, what you have in mind…'} />
      </div>

      {/* honeypot */}
      <input
        type="text" name="company" tabIndex={-1} autoComplete="off"
        value={f.company} onChange={set('company')}
        style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, width: 0 }}
        aria-hidden="true"
      />

      <SubmitButton
        type="submit"
        className="lead-btn"
        state={state === 'sending' ? 'busy' : state === 'success' ? 'success' : 'idle'}
        idleLabel={cta}
        busyLabel="Sending…"
        successLabel="Sent"
        disabled={!f.name.trim() || !f.phone.trim()}
        disabledReason="Add your name and mobile number first"
      />
      {(!f.name.trim() || !f.phone.trim()) && state === 'idle' && (
        <p className="mi-hint">Add your name and mobile number to send.</p>
      )}
      <p className="lead-legal">No payment. No account needed. Takes about a minute.</p>
    </form>
  );
}
