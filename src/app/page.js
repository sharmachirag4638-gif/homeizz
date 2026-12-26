import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import SearchBar from '@/components/SearchBar';
import ListingCard from '@/components/ListingCard';
import { getFeaturedListings } from '@/lib/public-data';
import { SITE_URL, jsonLdScript, OG_IMAGE } from '@/lib/seo';

export const metadata = {
  title: { absolute: 'Homeizz — Architects & Interior Designers in India' },
  description:
    'Find verified architects and interior designers across India. Compare portfolios, send direct enquiries and get quotes — free for homeowners, no commission.',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'Homeizz',
    locale: 'en_IN',
    title: 'Homeizz — Architects & Interior Designers in India',
    description:
      'Compare verified architects and interior designers near you, see their work, and get quotes. Free for homeowners.',
    url: SITE_URL,
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Modern Indian home design on Homeizz' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Homeizz — Architects & Interior Designers in India',
    description: 'Verified architects and interior designers across India. Free for homeowners, no commission.',
    images: [OG_IMAGE],
  },
};

const CITIES = [
  { slug: 'mumbai', name: 'Mumbai', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=800&q=80&auto=format' },
  { slug: 'delhi', name: 'Delhi', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=800&q=80&auto=format' },
  { slug: 'bangalore', name: 'Bangalore', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=800&q=80&auto=format' },
  { slug: 'hyderabad', name: 'Hyderabad', img: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=800&q=80&auto=format' },
  { slug: 'chennai', name: 'Chennai', img: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&q=80&auto=format' },
  { slug: 'pune', name: 'Pune', img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80&auto=format' },
];

const CATEGORIES = [
  { name: 'Architecture', desc: 'House plans, villas and renovations', href: '/browse?type=architecture', img: 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=800&q=80&auto=format' },
  { name: 'Interior Design', desc: 'Transform your spaces', href: '/browse?type=interior', img: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=800&q=80&auto=format' },
  { name: 'Home Plans', desc: 'Ready-to-build designs', href: '/browse?type=plan', img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80&auto=format' },
];

const INSPIRATION = [
  { src: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&q=80&auto=format', alt: 'Open plan living room with grey sofa and wood panelled TV wall' },
  { src: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=600&q=80&auto=format', alt: 'Boho style living room with cream sofa, poufs and wall decor' },
  { src: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=600&q=80&auto=format', alt: 'Modern house exterior with wood cladding and glass entrance' },
  { src: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?w=600&q=80&auto=format', alt: 'Neutral living room with grey sectional sofa and round wooden tables' },
  { src: 'https://images.unsplash.com/photo-1600121848594-d8644e57abab?w=600&q=80&auto=format', alt: 'Grey living room with dark wood flooring and TV unit' },
  { src: 'https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=600&q=80&auto=format', alt: 'Cream living room with rattan mirrors and boucle armchair' },
];

const BLOGS = [
  { title: 'How to Choose an Interior Designer in Mumbai: A 2026 Guide', category: 'City Guide', time: '7 min read', img: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&q=80&auto=format', href: '/blog/top-interior-designers-mumbai' },
  { title: 'Modern vs Minimalist: Which Style is Right for You?', category: 'Design Guide', time: '7 min read', img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80&auto=format', href: '/blog/modern-vs-minimalist' },
  { title: 'How Much Does Interior Design Cost in India 2026?', category: 'Cost Guide', time: '8 min read', img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=600&q=80&auto=format', href: '/blog/interior-design-cost-india' },
];

const STEPS = [
  { n: '01', title: 'Browse & Discover', desc: 'Explore verified architects and interior designers in your city and compare their portfolios.' },
  { n: '02', title: 'Connect & Compare', desc: 'Send enquiries to multiple professionals. Compare their portfolios and quotes.' },
  { n: '03', title: 'Build with Confidence', desc: 'Choose your designer and start your dream project.' },
];

const FAQS = [
  {
    q: 'How do I find architects near me on Homeizz?',
    a: 'Start with your city, choose a design style, compare portfolios, and send enquiries to verified architects who match your budget and project type.',
  },
  {
    q: 'Can I compare interior designer quotes?',
    a: 'Yes. Homeizz is built so homeowners can compare multiple designers, review portfolios, and request quotes before choosing a professional.',
  },
  {
    q: 'Is Homeizz free for homeowners? Do you take a commission?',
    a: 'Yes, browsing and enquiries are free for homeowners. Homeizz takes no commission on your project — professionals pay a flat listing plan, and enquiries go to them directly.',
  },
  {
    q: 'Is Homeizz available outside metro cities?',
    a: 'Yes. Homeizz covers major Indian metros and expanding tier-2 cities for architecture, interiors, modular kitchens, and home plans.',
  },
];

const homeJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: 'Homeizz - Architects & Interior Designers in India',
      description: metadata.description,
      isPartOf: { '@id': `${SITE_URL}/#website` },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQS.map(faq => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    },
  ],
};

// ISR: homepage is static HTML, refreshed every 5 minutes (featured listings).
export const revalidate = 300;

export default async function HomePage() {
  let featured = [];
  try { featured = await getFeaturedListings(); } catch (e) { featured = []; }
  return (
    <>
      <Nav />
      <script {...jsonLdScript(homeJsonLd)} />
      <main>
        <section className="hhero">
          <img className="hhero-img" src="https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1200&q=70&auto=format&fit=crop" srcSet="https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=768&q=65&auto=format&fit=crop 768w, https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1200&q=70&auto=format&fit=crop 1200w, https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1600&q=75&auto=format&fit=crop 1600w" sizes="100vw" width={1600} height={1067} fetchPriority="high" alt="Modern luxury home exterior in India" />
          <div className="hhero-scrim" />
          <div className="hhero-inner">
            <div className="hhero-eyebrow">Verified studios · No agents · No confusion</div>
            <h1 className="hhero-h1">Find architects and interior designers for your dream home.</h1>
            <p className="hhero-p">Compare verified professionals near you, see their work, and get quotes. Free for homeowners.</p>
            <SearchBar />
            <div className="hhero-btns">
              <Link href="/browse" className="hhero-b1">Browse all designers</Link>
              <Link href="/get-listed" className="hhero-b2">List your work</Link>
            </div>
            <div className="hhero-chips">
              <span className="hhero-chip">Free for homeowners</span>
              <span className="hhero-chip">Direct enquiries</span>
              <span className="hhero-chip">No commission</span>
            </div>
          </div>
        </section>

        <section className="h-sec" style={{background:'var(--c)'}}>
          <div className="h-cont">
            <div style={{textAlign:'center',marginBottom:48}}>
              <h2 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:12}}>Find the right professional</h2>
            </div>
            <div className="cat-grid">
              {CATEGORIES.map((cat,i)=>(
                <Link key={cat.name} href={cat.href} className={`premium-card reveal${i===0?' cat-lead':''}`} style={{textDecoration:'none',display:'block',borderRadius:14,overflow:'hidden',position:'relative'}}>
                  <img src={cat.img} width={800} height={600} loading="lazy" alt={`${cat.name} projects on Homeizz`} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  <div style={{position:'absolute',inset:0,background:'linear-gradient(to top,rgba(0,0,0,.75) 0%,rgba(0,0,0,.1) 60%)'}}/>
                  <div style={{position:'absolute',bottom:24,left:24,right:24}}>
                    <h3 style={{fontFamily:'var(--fd)',color:'#fff',fontSize:'1.5rem',marginBottom:4}}>{cat.name}</h3>
                    <p style={{color:'rgba(255,255,255,.7)',fontSize:'.82rem'}}>{cat.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {featured.length > 0 && (
        <section className="h-sec" style={{background:'#fff',borderTop:'1px solid var(--borderl)'}}>
          <div className="h-cont">
            <div className="h-row-between" style={{alignItems:'flex-end',marginBottom:36}}>
              <div>
                <div style={{fontSize:'.72rem',fontWeight:700,letterSpacing:'2px',textTransform:'uppercase',color:'var(--tlt)',marginBottom:12}}>Live on Homeizz</div>
                <h2 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Studios you can enquire with today</h2>
              </div>
              <Link href="/browse" style={{display:'inline-flex',alignItems:'center',gap:8,padding:'12px 24px',background:'transparent',color:'var(--t)',border:'1.5px solid var(--t)',borderRadius:10,fontWeight:600,fontSize:'.88rem',textDecoration:'none',whiteSpace:'nowrap'}}>
                Browse all
              </Link>
            </div>
            <div className="cgrid">
              {featured.map(listing => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          </div>
        </section>
        )}

        <section className="h-sec" style={{background:'var(--b)'}}>
          <div className="h-cont">
            <div style={{textAlign:'center',marginBottom:56}}>
              <h2 style={{fontFamily:'var(--fd)',color:'#fff',marginBottom:12}}>How Homeizz works</h2>
            </div>
            <div className="steps-ed">
              {STEPS.map((step,i)=>(
                <div key={i} className="step-row reveal">
                  <div className="step-row-n">{step.n}</div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="h-sec" style={{background:'var(--c)'}}>
          <div className="h-cont">
            <div style={{marginBottom:40}}>
              <h2 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Beautiful spaces, curated for you</h2>
            </div>
            <div style={{columns:'3 300px',gap:16}}>
              {INSPIRATION.map((img,i)=>(
                <div key={i} style={{breakInside:'avoid',marginBottom:16,borderRadius:14,overflow:'hidden',aspectRatio:['4/5','4/3','1/1','4/3','3/4','16/10'][i%6],background:'#F5DDD0'}}>
                  <img src={img.src} alt={img.alt} style={{width:'100%',height:'100%',display:'block',objectFit:'cover'}} loading="lazy"/>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="h-sec" style={{background:'#fff'}}>
          <div className="h-cont">
            <div style={{textAlign:'center',marginBottom:48}}>
              <h2 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Find designers near you</h2>
            </div>
            <div className="h-grid-3" style={{gap:16}}>
              {CITIES.map(city=>(
                <Link key={city.name} href={`/interior-designer/${city.slug}/modular-kitchen`} className="premium-card reveal" style={{textDecoration:'none',display:'block',borderRadius:14,overflow:'hidden',position:'relative',height:200}}>
                  <img src={city.img} width={800} height={500} loading="lazy" alt={`Interior designers in ${city.name}`} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  <div style={{position:'absolute',inset:0,background:'linear-gradient(to top,rgba(0,0,0,.7) 0%,transparent 60%)'}}/>
                  <div style={{position:'absolute',bottom:16,left:20}}>
                    <div style={{fontFamily:'var(--fd)',color:'#fff',fontSize:'1.4rem',fontWeight:600}}>{city.name}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="h-sec" style={{background:'var(--c)'}}>
          <div className="h-cont">
            <div className="h-row-between" style={{alignItems:'flex-end',marginBottom:40}}>
              <div>
                <div style={{fontSize:'.72rem',fontWeight:700,letterSpacing:'2px',textTransform:'uppercase',color:'var(--tlt)',marginBottom:12}}>From Our Blog</div>
                <h2 style={{fontFamily:'var(--fd)',color:'var(--b)'}}>Design guides and expert advice</h2>
              </div>
              <Link href="/blog" style={{display:'inline-flex',alignItems:'center',gap:8,padding:'12px 24px',background:'transparent',color:'var(--t)',border:'1.5px solid var(--t)',borderRadius:10,fontWeight:600,fontSize:'.88rem',textDecoration:'none',whiteSpace:'nowrap'}}>
                All articles
              </Link>
            </div>
            <div className="h-grid-3">
              {BLOGS.map((blog,i)=>(
                <Link key={i} href={blog.href} className="premium-card reveal" style={{textDecoration:'none',display:'block',background:'#fff',borderRadius:14,overflow:'hidden',border:'1.5px solid var(--borderl)',boxShadow:'var(--sh)'}}>
                  <div style={{height:200,overflow:'hidden'}}>
                    <img src={blog.img} width={600} height={400} loading="lazy" alt={blog.title} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
                  </div>
                  <div style={{padding:'20px'}}>
                    <div style={{display:'flex',gap:8,marginBottom:12}}>
                      <span style={{fontSize:'.7rem',fontWeight:600,color:'var(--t)',background:'var(--tpp)',padding:'3px 10px',borderRadius:6}}>{blog.category}</span>
                      <span style={{fontSize:'.7rem',color:'var(--tlt)'}}>{blog.time}</span>
                    </div>
                    <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',fontSize:'1.1rem',lineHeight:1.3}}>{blog.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>


        <section className="h-sec pro-band">
          <div className="h-cont pro-grid">
            <div className="reveal">
              <div style={{fontSize:'.72rem',fontWeight:700,letterSpacing:'2px',textTransform:'uppercase',color:'var(--tl)',marginBottom:14}}>For architects &amp; designers</div>
              <h2 style={{fontFamily:'var(--fd)',color:'#fff',marginBottom:16}}>Your next client is already searching.</h2>
              <p style={{color:'rgba(255,255,255,.68)',fontSize:'.98rem',lineHeight:1.75,maxWidth:480,marginBottom:26}}>
                Homeowners on Homeizz compare verified studios, portfolios and quotes before they hire. Make sure yours is one of them.
              </p>
              <Link href="/get-listed" className="hhero-b1">List your studio</Link>
            </div>
            <div className="pro-points">
              <div className="pro-point reveal"><div className="pro-dot">01</div><div><strong>No commission</strong><span>Keep everything you win on your projects.</span></div></div>
              <div className="pro-point reveal reveal-d1"><div className="pro-dot">02</div><div><strong>Direct enquiries</strong><span>Homeowners reach you directly. No middlemen.</span></div></div>
              <div className="pro-point reveal reveal-d2"><div className="pro-dot">03</div><div><strong>No agents, no lead resale</strong><span>Your enquiries are yours. We never resell them.</span></div></div>
              <div className="pro-point reveal"><div className="pro-dot">04</div><div><strong>90-day free Starter trial</strong><span>New studios start free on Starter, autopay set up during the trial and cancellable anytime. Plans from ₹499/month after that — <Link href="/pricing" style={{color:'#fff',textDecoration:'underline'}}>see pricing</Link>.</span></div></div>
            </div>
          </div>
        </section>

        <section className="h-sec" style={{background:'#fff'}}>
          <div className="h-cont">
            <div style={{textAlign:'center',marginBottom:36}}>
              <h2 style={{fontFamily:'var(--fd)',color:'var(--b)',marginBottom:10}}>Questions homeowners ask before hiring</h2>
              <p style={{color:'var(--tm)',fontSize:'.95rem',lineHeight:1.7,maxWidth:620,margin:'0 auto'}}>
                Clear answers for comparing architects, interior designers, and home design quotes in India.
              </p>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:16}}>
              {FAQS.map(faq => (
                <div key={faq.q} style={{border:'1px solid var(--borderl)',borderRadius:14,padding:'22px',background:'#fff'}}>
                  <h3 style={{fontFamily:'var(--fd)',color:'var(--b)',fontSize:'1.15rem',lineHeight:1.35,marginBottom:10}}>{faq.q}</h3>
                  <p style={{color:'var(--tm)',fontSize:'.9rem',lineHeight:1.7,margin:0}}>{faq.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="h-sec sunset-cta" style={{textAlign:'center'}}>
          <div style={{maxWidth:600,margin:'0 auto'}}>
            <h2 style={{fontFamily:'var(--fd)',color:'#fff',marginBottom:16}}>Ready to build your dream home?</h2>
            <div style={{display:'flex',gap:14,justifyContent:'center',flexWrap:'wrap'}}>
              <Link href="/get-matched" style={{display:'inline-flex',alignItems:'center',gap:8,padding:'15px 32px',background:'var(--t)',color:'#fff',borderRadius:10,fontWeight:700,fontSize:'1rem',textDecoration:'none'}}>
                Get matched free
              </Link>
              <Link href="/get-listed" style={{display:'inline-flex',alignItems:'center',gap:8,padding:'15px 32px',background:'rgba(255,255,255,.08)',color:'#fff',borderRadius:10,fontWeight:600,fontSize:'1rem',textDecoration:'none',border:'1.5px solid rgba(255,255,255,.2)'}}>
                List as Professional
              </Link>
            </div>
          </div>
        </section>

      </main>
      <Footer />
    </>
  );
}
