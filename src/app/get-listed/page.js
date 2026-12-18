import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import LeadForm from '@/components/LeadForm';
import { pageMeta, jsonLdScript, faqJsonLd, breadcrumbJsonLd } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'Get Listed — For Architects, Interior Designers & Studios',
  description:
    'List your architecture or interior design studio on Homeizz. Direct homeowner enquiries, no commission, no lead resale. Free for the first 3 months for the first batch of studios.',
  path: '/get-listed',
});

const POINTS = [
  { t: 'Free for the first 3 months', d: 'Every studio starts with a 90-day free trial on the Starter plan — no payment at signup. Set up UPI/card autopay during the trial; first charge is after 90 days (Starter ₹499/month) and you can cancel anytime before that to pay nothing.' },
  { t: 'We build your profile for you', d: 'Send us your Instagram or a few photos. We write the profile and put it live for you to approve.' },
  { t: 'Direct enquiries, no commission', d: 'Name, number and project details come straight to you. No commission on anything you win, and we never resell your enquiries.' },
];

const FAQS = [
  { q: 'How much does it cost to list my studio on Homeizz?', a: 'The first batch of studios is free for the first 3 months. After that, plans are Starter ₹499/month, Growth ₹1,499/month and Pro ₹3,999/month, with no commission on projects you win. See the pricing page for what each plan includes.' },
  { q: 'Does Homeizz take a commission on projects?', a: 'No. Homeowners enquire with you directly and you keep everything you earn. Homeizz charges only the flat monthly listing plan after the free period.' },
  { q: 'What do I need to get listed?', a: 'Your studio name, city, and a few photos of your work or your Instagram handle. We build the profile and show you a preview before it goes live.' },
];

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Get listed', path: '/get-listed' }]),
    faqJsonLd(FAQS),
  ],
};

export default function GetListedPage() {
  return (
    <>
      <Nav />
      <script {...jsonLdScript(jsonLd)} />
      <div className="lead-page">
        <div className="lead-hd">
          <div className="lead-hd-inner">
            <div className="lead-eyebrow">For professionals</div>
            <h1>Get your work in front of homeowners</h1>
            <p>Tell us who you are and we&apos;ll build your Homeizz profile and put it live. One minute, no payment, no forms to wrestle with.</p>
          </div>
        </div>

        <div className="lead-split">
          <div className="lead-col-form">
            <div className="lead-card">
              <h2 className="lead-card-h">Join Homeizz</h2>
              <LeadForm
                kind="professional"
                source="get-listed"
                cta="Get me listed"
                done={{
                  title: "You're in",
                  body: "We'll call you to collect your photos and put your profile live, with a preview for your approval first. Keep an eye on WhatsApp.",
                }}
              />
            </div>
          </div>

          <div className="lead-col-why">
            {POINTS.map(p => (
              <div key={p.t} className="lead-point">
                <div className="lead-point-t">{p.t}</div>
                <div className="lead-point-d">{p.d}</div>
              </div>
            ))}
            <div className="lead-aside">
              Already know you want a plan and want to set everything up yourself?{' '}
              <Link href="/pro-signup">Use the full signup instead</Link>, or compare{' '}
              <Link href="/pricing">plans from ₹499/month</Link> first.
            </div>
            <div style={{ marginTop: 28 }}>
              <h2 style={{ fontFamily: 'var(--fd)', color: 'var(--b)', fontSize: '1.3rem', marginBottom: 14 }}>Questions studios ask</h2>
              {FAQS.map(f => (
                <details key={f.q} style={{ background: '#fff', border: '1.5px solid var(--borderl)', borderRadius: 12, padding: '14px 18px', marginBottom: 10 }}>
                  <summary style={{ fontFamily: 'var(--fd)', fontWeight: 600, color: 'var(--b)', cursor: 'pointer' }}>{f.q}</summary>
                  <p style={{ color: 'var(--tm)', fontSize: '.92rem', lineHeight: 1.7, marginTop: 10 }}>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
