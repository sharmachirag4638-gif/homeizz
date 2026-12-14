import { Suspense } from 'react';
import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import BrowseFilters from '@/components/BrowseFilters';
import { createServer } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Browse Architects, Interior Designers & Home Plans',
  description:
    'Browse verified architects, interior designers, modular kitchen experts, and ready-to-build home plans across India on Homeizz.',
  alternates: { canonical: '/browse' },
  openGraph: {
    title: 'Browse Architects, Interior Designers & Home Plans',
    description:
      'Compare portfolios, styles, budgets, and quotes from verified home design professionals across India.',
  },
};

function ListingCard({ listing }) {
  return (
    <Link href={`/listing/${listing.id}`} className="lcard">
      <div className="lcard-img">
        {listing.cover_image
          ? <img src={listing.cover_image} alt={listing.title} />
          : <div className="lcard-ph">🏠</div>
        }
      </div>
      <div className="lcard-body">
        <div className="lcard-city">📍 {listing.city}</div>
        <div className="lcard-title">{listing.title}</div>
        <div className="lcard-price">{listing.min_budget || 'Price on request'}</div>
      </div>
    </Link>
  );
}

export default async function BrowsePage({ searchParams }) {
  const { city, style, type, q } = searchParams;
  const filtered = Boolean(city || style || type || q);

  let listings = [];
  let failed = false;
  try {
    const sb = createServer();
    let query = sb.from('listings').select('*').eq('status', 'live');
    if (city)  query = query.ilike('city', city);
    if (style) query = query.ilike('style', style);
    if (type)  query = query.eq('listing_type', type);
    if (q)     query = query.ilike('title', `%${q}%`);
    query = query.order('created_at', { ascending: false });
    const { data, error } = await query;
    if (error) throw error;
    listings = data || [];
  } catch (e) {
    console.error('Browse error:', e);
    failed = true;
  }

  return (
    <>
      <Nav />
      <div className="browse-page">
        <div className="browse-hd">
          <div className="browse-hd-inner">
            <h1>Find an architect or interior designer</h1>
            <p>Verified home design professionals across India. Browsing and enquiries are free.</p>
          </div>
        </div>

        <Suspense fallback={null}>
          <BrowseFilters count={listings.length} />
        </Suspense>

        <div className="browse-body">
          {failed ? (
            <div className="browse-empty">
              <h2>Something went wrong</h2>
              <p>We couldn&apos;t load listings just now. Please refresh in a moment.</p>
            </div>
          ) : listings.length > 0 ? (
            <div className="browse-grid">
              {listings.map(l => <ListingCard key={l.id} listing={l} />)}
            </div>
          ) : filtered ? (
            <div className="browse-empty">
              <h2>No matches for these filters</h2>
              <p>Try a different city or widen the style, or tell us what you need and we&apos;ll match you with a professional ourselves.</p>
              <div className="browse-empty-btns">
                <Link href="/browse" className="btn btn-p">Clear filters</Link>
                <Link href="/get-matched" className="btn btn-o">Tell us what you need</Link>
              </div>
            </div>
          ) : (
            <div className="browse-empty">
              <h2>We&apos;re onboarding professionals in your city</h2>
              <p>Tell us what you&apos;re building or redesigning and we&apos;ll match you with a verified architect or designer directly. It&apos;s free.</p>
              <div className="browse-empty-btns">
                <Link href="/get-matched" className="btn btn-p">Tell us what you need</Link>
                <Link href="/get-listed" className="btn btn-o">I&apos;m a professional — list my work</Link>
              </div>
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
}
