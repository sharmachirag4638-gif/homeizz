import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import LeadForm from '@/components/LeadForm';

export const metadata = {
  title: 'Get listed on Homeizz | For architects, designers and decorators',
  description:
    'List your architecture, interior design or decor practice on Homeizz and get homeowner enquiries. Free to join, no payment, takes a minute.',
  alternates: { canonical: '/get-listed' },
};

const POINTS = [
  { t: 'Free for the first 3 months', d: 'No card, no commitment. Pay only if the enquiries are worth it to you.' },
  { t: 'We build your profile for you', d: 'Send us your Instagram or a few photos. We write the profile and put it live.' },
  { t: 'Enquiries come straight to you', d: 'Name, number and project details. No commission on anything you win.' },
];

export default function GetListedPage() {
  return (
    <>
      <Nav />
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
                  body: "We'll call you within 24 hours to collect your photos and put your profile live. Keep an eye on WhatsApp.",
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
              <Link href="/pro-signup">Use the full signup instead</Link>.
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
