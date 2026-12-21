import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import BrowseFilters from '@/components/BrowseFilters';
import { getBrowseListings } from '@/lib/public-data';
import { pageMeta, jsonLdScript, breadcrumbJsonLd, absoluteUrl } from '@/lib/seo';


export const metadata = pageMeta({
  title: 'Architects & Interior Designers in India',
  description:
    'Browse verified architects, interior designers, modular kitchen experts and ready-to-build home plans across India. Compare portfolios and send free enquiries.',
  path: '/browse',
});

function ListingCard({ listing }) {
  return (
    <Link href={`/listing/${listing.id}`} className="lcard">
      <div className="lcard-img">
        {listing.cover_image
          ? <Image src={listing.cover_image} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px" alt={`${listing.title}${listing.city ? ' in ' + listing.city : ''}`} style={{objectFit:'cover'}} />
          : <div className="lcard-ph"></div>
        }
      </div>
      <div className="lcard-body">
        <div className="lcard-city">{listing.city}</div>
        <div className="lcard-title">{listing.title}</div>
        <div className="lcard-price">{listing.price_paise ? `₹${Math.round(listing.price_paise / 100).toLocaleString('en-IN')}${listing.price_unit ? ' ' + listing.price_unit : ''}` : 'Price on request'}</div>
      </div>
    </Link>
  );
}

// Data layer caches for 120s (lib/public-data); normalising params below
// keeps cache keys bounded so random query strings can't bust the cache.
export const revalidate = 120;

export default async function BrowsePage({ searchParams }) {
  const norm = (v, max) => String(v || '').trim().toLowerCase().slice(0, max);
  const city = norm(searchParams.city, 40);
  const style = norm(searchParams.style, 40);
  const type = ['interior', 'architecture', 'plan'].includes(norm(searchParams.type, 20))
    ? norm(searchParams.type, 20) : '';
  const q = norm(searchParams.q, 60);
  const filtered = Boolean(city || style || type || q);

  let listings = [];
  let failed = false;
  try {
    listings = await getBrowseListings(city, style, type, q);
  } catch (e) {
    console.error('Browse error:', e);
    failed = true;
  }

  const browseJsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Browse', path: '/browse' }]),
      {
        '@type': 'ItemList',
        name: 'Architects, interior designers and home plans on Homeizz',
        numberOfItems: listings.length,
        itemListElement: listings.slice(0, 30).map((listing, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: absoluteUrl(`/listing/${listing.id}`),
          name: listing.title,
        })),
      },
    ],
  };

  return (
    <>
      <Nav />
      <script {...jsonLdScript(browseJsonLd)} />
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
