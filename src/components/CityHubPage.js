import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import CityGuideSections from "@/components/CityGuideSections";
import { CITIES } from "@/lib/cities";
import { ARCHITECTURE_STYLES, INTERIOR_CATEGORIES } from "@/lib/styles";
import { SITE_URL, absoluteUrl, jsonLdScript, breadcrumbJsonLd, faqJsonLd } from "@/lib/seo";
import { cityFaqs } from "@/lib/city-guide";

// City hub: /architects/[city] and /interior-designer/[city].
// Targets the head local query ("architects in Delhi") and links down to
// style/category pages, instead of forcing that intent onto a style page.
export default function CityHubPage({ kind, city, listings }) {
  const isArch = kind === "architect";
  const plural = isArch ? "Architects" : "Interior Designers";
  const base = isArch ? "architects" : "interior-designer";
  const canonical = `/${base}/${city.slug}`;
  const pageTitle = `${plural} in ${city.name}`;
  const place = city.name === city.state ? city.name : `${city.name}, ${city.state}`;
  const description = isArch
    ? `Find architects in ${place} on Homeizz. Compare portfolios and home plans, and send enquiries directly to studios. No agents, no commission, free for homeowners.`
    : `Find interior designers in ${place} on Homeizz. Compare portfolios and quotes, and send enquiries directly to studios. No agents, no commission, free for homeowners.`;
  const styles = isArch ? ARCHITECTURE_STYLES : INTERIOR_CATEGORIES;

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${absoluteUrl(canonical)}#webpage`,
        url: absoluteUrl(canonical),
        name: pageTitle,
        description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        about: {
          "@type": "Service",
          name: isArch ? "Architecture services" : "Interior design services",
          areaServed: { "@type": "City", name: city.name },
        },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: plural, path: `/browse?type=${isArch ? "architecture" : "interior"}` },
        { name: city.name, path: canonical },
      ]),
      faqJsonLd(cityFaqs(kind, city, null)),
      {
        "@type": "ItemList",
        name: pageTitle,
        numberOfItems: listings.length,
        itemListElement: listings.slice(0, 20).map((listing, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`/listing/${listing.id}`),
          name: listing.title,
        })),
      },
    ],
  };

  return (
    <>
      <Nav />
      <script {...jsonLdScript(schema)} />
      <div style={{ background: "var(--c)", minHeight: "100vh", paddingTop: 64 }}>
        <main style={{ maxWidth: 1100, margin: "0 auto", padding: "56px 44px 80px" }}>
          <div style={{ fontSize: ".72rem", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", color: "var(--tlt)", marginBottom: 12 }}>
            <Link href="/" style={{ color: "var(--tlt)" }}>Home</Link> / {plural} / {city.name}
          </div>
          <h1 style={{ fontFamily: "var(--fd)", color: "var(--b)", fontSize: "clamp(2rem,5vw,3.2rem)", marginBottom: 14, lineHeight: 1.1 }}>
            {pageTitle}
          </h1>
          <p style={{ color: "var(--tm)", fontSize: "1rem", maxWidth: 680, lineHeight: 1.75, marginBottom: 28 }}>
            {description}
          </p>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 40 }}>
            {styles.map((option) => (
              <Link key={option.slug} href={`/${base}/${city.slug}/${option.slug}`} style={{ padding: "8px 18px", borderRadius: 50, border: "1.5px solid var(--borderl)", background: "#fff", color: "var(--tm)", fontSize: ".82rem", fontWeight: 600, textDecoration: "none" }}>
                {option.name}
              </Link>
            ))}
          </div>

          {listings.length === 0 ? (
            <div style={{ textAlign: "center", padding: "56px 24px", background: "#fff", borderRadius: 20, border: "2px dashed var(--borderl)", marginBottom: 40 }}>
              <h2 style={{ fontFamily: "var(--fd)", color: "var(--b)", marginBottom: 8 }}>
                No listed {plural.toLowerCase()} in {city.name} yet
              </h2>
              <p style={{ color: "var(--tlt)", fontSize: ".9rem", marginBottom: 24, maxWidth: 560, marginLeft: "auto", marginRight: "auto", lineHeight: 1.7 }}>
                We are adding studios city by city, starting with Delhi NCR. Browse live
                professionals, or list your studio to appear here first.
              </p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <Link href="/browse" style={{ padding: "12px 28px", background: "var(--t)", color: "#fff", borderRadius: 50, textDecoration: "none", fontWeight: 700, fontSize: ".9rem" }}>
                  Browse live studios
                </Link>
                <Link href="/get-listed" style={{ padding: "12px 28px", border: "1.5px solid var(--t)", color: "var(--t)", borderRadius: 50, textDecoration: "none", fontWeight: 700, fontSize: ".9rem" }}>
                  List your studio
                </Link>
              </div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 24, marginBottom: 44 }}>
              {listings.map((listing) => (
                <Link key={listing.id} href={`/listing/${listing.id}`} style={{ textDecoration: "none", display: "block", background: "#fff", borderRadius: 20, overflow: "hidden", border: "1.5px solid var(--borderl)", boxShadow: "var(--sh)" }}>
                  <div style={{ height: 220, background: "linear-gradient(135deg,#F5DDD0,#FBF0E8)", overflow: "hidden" }}>
                    {listing.cover_image ? (
                      <img src={listing.cover_image} width={600} height={440} loading="lazy" alt={`${listing.title} in ${listing.city || city.name}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--tlt)" }}>Project photo coming soon</div>
                    )}
                  </div>
                  <div style={{ padding: "18px 20px" }}>
                    <div style={{ fontSize: ".75rem", color: "var(--tlt)", marginBottom: 6 }}>{listing.city || city.name}</div>
                    <div style={{ fontWeight: 700, color: "var(--b)", fontSize: ".95rem", lineHeight: 1.35 }}>{listing.title}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          <CityGuideSections kind={kind} city={city} style={null} />

          <section>
            <h2 style={{ fontFamily: "var(--fd)", color: "var(--b)", marginBottom: 18 }}>
              {plural} in other cities
            </h2>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {CITIES.filter((c) => c.tier === 1 && c.slug !== city.slug).map((option) => (
                <Link key={option.slug} href={`/${base}/${option.slug}`} style={{ padding: "8px 16px", borderRadius: 50, border: "1.5px solid var(--borderl)", background: "#fff", color: "var(--tm)", fontSize: ".82rem", fontWeight: 600, textDecoration: "none" }}>
                  {option.name}
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>
      <Footer />
    </>
  );
}

export function cityHubMetadata(kind, city) {
  const isArch = kind === "architect";
  const plural = isArch ? "Architects" : "Interior Designers";
  const base = isArch ? "architects" : "interior-designer";
  const title = `${plural} in ${city.name}`;
  const place = city.name === city.state ? city.name : `${city.name}, ${city.state}`;
  const description = isArch
    ? `Find architects in ${place}. Compare portfolios and home plans and enquire directly. No agents, no commission, free for homeowners.`
    : `Find interior designers in ${place}. Compare portfolios and quotes and enquire directly. No agents, no commission, free for homeowners.`;
  const canonical = `/${base}/${city.slug}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      siteName: "Homeizz",
      locale: "en_IN",
      title: `${title} | Homeizz`,
      description,
      url: absoluteUrl(canonical),
    },
    twitter: { card: "summary_large_image", title: `${title} | Homeizz`, description },
  };
}
