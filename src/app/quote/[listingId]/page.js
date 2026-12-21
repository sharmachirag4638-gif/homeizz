'use client';
import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase-browser';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import { toPaise } from '@/lib/utils';
import { SubmitButton, ToggleSwitch } from '@/components/MicroInteractions';

// ──────────────────────────────────────────────────────────────
// Quote request form — homeowner side.
// ──────────────────────────────────────────────────────────────

export default function RequestQuotePage() {
  const { listingId } = useParams();
  const router = useRouter();
  const sb = createClient();

  const [form, setForm] = useState({
    city: '', scope: '', bedrooms: 3, sqft: '',
    budget: '', vastuRequired: false, targetDate: '',
  });
  const [user, setUser] = useState(null);
  const [listing, setListing] = useState(undefined); // undefined=loading, null=not found
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    sb.auth.getUser().then(({ data }) => setUser(data?.user || null));
    if (listingId && listingId !== 'new') {
      sb.from('listings').select('id, title, city, status').eq('id', listingId).single()
        .then(({ data }) => setListing(data && data.status === 'live' ? data : null));
    } else {
      setListing(null);
    }
  }, [listingId]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    if (!user) {
      router.push('/auth?redirect=' + encodeURIComponent('/quote/' + listingId));
      return;
    }
    const { error } = await sb.from('quote_requests').insert({
      homeowner_id: user.id,
      listing_id: listingId === 'new' ? null : listingId,
      city: form.city,
      scope: form.scope,
      bedrooms: Number(form.bedrooms) || null,
      sqft: Number(form.sqft) || null,
      budget_paise: form.budget ? toPaise(form.budget) : null,
      vastu_required: form.vastuRequired,
      target_date: form.targetDate || null,
    });
    setBusy(false);
    if (error) { setMsg('Could not submit your quote request right now. Please try again in a few minutes.'); return; }
    setSent(true);
    setMsg('Quote request submitted. You can track it in your dashboard; the professional will contact you directly.');
    setTimeout(() => router.push('/dashboard'), 1500);
  }

  if (listing === null && listingId !== 'new') {
    return (
      <>
        <Nav />
        <div className="pay-pg">
          <div className="pay-wrap" style={{ gridTemplateColumns: '1fr' }}>
            <div className="pay-hd">
              <h2>Listing not found</h2>
              <p>This listing may have been removed. Browse current professionals instead.</p>
              <p style={{ marginTop: 16 }}><a href="/browse" style={{ color: 'var(--t)', fontWeight: 700 }}>Browse architects & designers</a></p>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Nav />
      <div className="pay-pg">
        <div className="pay-wrap" style={{ gridTemplateColumns: '1fr' }}>
          <div>
            <div className="pay-hd">
              <h2>Request a quote</h2>
              <p>Tell us about your project and the professional will contact you directly with a quote. Free for homeowners.</p>
            </div>
            {msg && (
              <div className="payblk" style={{ background: '#EAF2E6', color: '#6B7F5E' }}>
                {msg}
              </div>
            )}
            <form onSubmit={submit}>
              <div className="payblk">
                <div className="payblk-t"> Project details</div>
                <div className="pfields">
                  <div className="prow2">
                    <div className="fi">
                      <label htmlFor="q-city">City</label>
                      <input id="q-city" required value={form.city} onChange={e=>setForm({...form, city: e.target.value})} placeholder="e.g. Bangalore" />
                    </div>
                    <div className="fi">
                      <label htmlFor="q-bhk">BHK</label>
                      <select id="q-bhk" value={form.bedrooms} onChange={e=>setForm({...form, bedrooms: e.target.value})}>
                        {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} BHK</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="prow2">
                    <div className="fi">
                      <label htmlFor="q-sqft">Built-up area (sqft)</label>
                      <input id="q-sqft" type="number" inputMode="numeric" value={form.sqft} onChange={e=>setForm({...form, sqft: e.target.value})} placeholder="e.g. 1200" />
                    </div>
                    <div className="fi">
                      <label htmlFor="q-budget">Your budget (₹)</label>
                      <input id="q-budget" type="number" inputMode="numeric" value={form.budget} onChange={e=>setForm({...form, budget: e.target.value})} placeholder="e.g. 500000" />
                    </div>
                  </div>
                  <div className="fi">
                    <label htmlFor="q-scope">What do you want designed?</label>
                    <textarea id="q-scope" required value={form.scope} onChange={e=>setForm({...form, scope: e.target.value})} placeholder="e.g. Full-home interior for a 3BHK apartment. Modern minimal style, with kid-friendly living room and Vastu-compliant pooja room." />
                  </div>
                  <div className="prow2">
                    <div className="fi">
                      <label htmlFor="q-date">Target move-in date</label>
                      <input id="q-date" type="date" value={form.targetDate} onChange={e=>setForm({...form, targetDate: e.target.value})} />
                    </div>
                    <div className="fi" style={{ justifyContent: 'flex-end' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ToggleSwitch
                          checked={form.vastuRequired}
                          onChange={v => setForm({ ...form, vastuRequired: v })}
                          label="Vastu-compliant design required"
                        />
                        <span>Vastu-compliant design required</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <SubmitButton
                type="submit"
                className="pay-btn"
                state={sent ? 'success' : busy ? 'busy' : 'idle'}
                idleLabel="Send quote request"
                busyLabel="Submitting…"
                successLabel="Request sent"
                disabled={!form.city.trim() || !form.scope.trim()}
                disabledReason="Add your city and what you want designed first"
              />
              {(!form.city.trim() || !form.scope.trim()) && (
                <p className="mi-hint">Add your city and what you want designed to send.</p>
              )}
              <p className="pay-secure">Free to request. Homeizz does not handle project payments — you pay the professional directly, on terms you agree with them.</p>
            </form>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
