import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import LeadForm from '@/components/LeadForm';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'Get Matched With an Architect or Interior Designer — Free',
  description:
    'Tell Homeizz about your home project and get matched with verified architects and interior designers in your city. Free for homeowners, no commission, no spam.',
  path: '/get-matched',
});

const POINTS = [
  { t: 'Free for homeowners', d: 'Always. We charge professionals, never you.' },
  { t: 'Matched by hand', d: 'We read your brief and pick people who actually do your kind of project in your city.' },
  { t: 'No spam', d: 'Your number goes only to the professionals you agree to speak with.' },
];

export default function GetMatchedPage() {
  return (
    <>
      <Nav />
      <div className="lead-page">
        <div className="lead-hd">
          <div className="lead-hd-inner">
            <div className="lead-eyebrow">For homeowners</div>
            <h1>Tell us what you&apos;re building</h1>
            <p>We&apos;ll match you with verified architects and interior designers in your city, with work you can actually look at first.</p>
          </div>
        </div>

        <div className="lead-split">
          <div className="lead-col-form">
            <div className="lead-card">
              <h2 className="lead-card-h">Your project</h2>
              <LeadForm
                kind="homeowner"
                source="get-matched"
                cta="Find me a designer"
                done={{
                  title: 'Got it',
                  body: "We read every request ourselves and will come back with options for your city and budget as soon as we can.",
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
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
