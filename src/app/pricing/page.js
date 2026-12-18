import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import PricingClient from './PricingClient';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta({
  title: 'Pricing — Plans for Architects & Interior Designers',
  description:
    "Simple plans for India's architects and interior designers: Starter ₹499/mo, Growth ₹1,499/mo, Pro ₹3,999/mo. No commission on projects, direct homeowner enquiries.",
  path: '/pricing',
});

export default function PricingPage() {
  return (
    <>
      <Nav />
      <PricingClient />
      <Footer />
    </>
  );
}
