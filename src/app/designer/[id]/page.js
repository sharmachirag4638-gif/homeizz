import Nav from "@/components/Nav";
import Link from "next/link";
import Footer from "@/components/Footer";
import { notFound } from "next/navigation";
import { getPublicProfile, getOwnerListings } from "@/lib/public-data";

// No ISR here: with revalidate + generateStaticParams, Next served the
// not-found UI with HTTP 200 (soft-404) for invalid ids. Data is still
// cached via unstable_cache in lib/public-data, so rendering stays fast
// and invalid ids return a real 404.
import { absoluteUrl, truncateMeta, jsonLdScript, breadcrumbJsonLd, NOINDEX } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const data = await getPublicProfile(params.id);
  if (!data) return { title: "Designer not found", robots: NOINDEX };
  const role = data.role || "designer";
  const title = `${data.full_name}${data.city ? ` - ${role} in ${data.city}` : ""}`;
  const description = truncateMeta(
    data.bio ||
      `${data.full_name} is a ${role} on Homeizz${data.city ? ` in ${data.city}` : ""}. View portfolio and request a quote.`,
  );
  return {
    title,
    description,
    alternates: { canonical: `/designer/${params.id}` },
    openGraph: {
      type: "profile",
      title,
      description,
      url: absoluteUrl(`/designer/${params.id}`),
    },
    twitter: { card: "summary", title, description },
  };
}

export default async function DesignerPage({ params }) {
  const profile = await getPublicProfile(params.id);
  if (!profile) notFound();
  const projects = await getOwnerListings(params.id);

  const personJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        name: profile.full_name,
        url: absoluteUrl(`/designer/${params.id}`),
        address: {
          "@type": "PostalAddress",
          addressLocality: profile.city,
          addressCountry: "IN",
        },
        description: profile.bio || undefined,
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Browse", path: "/browse" },
        { name: profile.full_name, path: `/designer/${params.id}` },
      ]),
    ],
  };

  return (
    <>
      <Nav />
      <script {...jsonLdScript(personJsonLd)} />
      <div className="profile-pg">
        <div className="prof-cover">
          <div className="pc-in">
            <div className="pc-av">
              {(profile.full_name || "?").charAt(0).toUpperCase()}
            </div>
            <div className="pc-info">
              <h1>{profile.full_name}</h1>
              <div className="pc-meta">
                <span className="pc-m"> {profile.role || "Designer"}</span>
                {profile.city && <span className="pc-m"> {profile.city}</span>}
              </div>
            </div>
          </div>
        </div>
        <div className="prof-body">
          <div className="prof-main">
            <div className="ptab-body">
              <p className="about-t">
                {profile.bio || "Professional on Homeizz. Browse their projects below and enquire directly."}
              </p>
              <h3 style={{ marginTop: 24 }}>
                Projects ({projects?.length || 0})
              </h3>
              {(projects || []).length === 0 ? (
                <p style={{ color: "var(--tlt)", fontSize: ".92rem", lineHeight: 1.7 }}>
                  No live projects listed yet. You can still enquire about your
                  project below.
                </p>
              ) : (
                <div className="proj-grid">
                  {(projects || []).map((p) => (
                    <Link key={p.id} href={`/listing/${p.id}`} className="pj-card" style={{ textDecoration: "none", display: "block" }}>
                      <div className="pj-thumb" style={{ background: "#F5DDD0", overflow: "hidden" }}>
                        {p.cover_image && (
                          <img src={p.cover_image} width={600} height={440} loading="lazy"
                            alt={`${p.title}${p.city ? " in " + p.city : ""}`}
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        )}
                      </div>
                      <div className="pj-info">
                        <h4>{p.title}</h4>
                        <div className="pj-meta">{p.city}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap" }}>
                {(projects || []).length > 0 && (
                  <Link href={`/quote/${projects[0].id}`}
                    style={{ padding: "13px 28px", background: "var(--t)", color: "#fff", borderRadius: 50, fontWeight: 700, fontSize: ".92rem", textDecoration: "none" }}>
                    Request a quote
                  </Link>
                )}
                <Link href="/browse"
                  style={{ padding: "13px 28px", background: "transparent", color: "var(--t)", border: "1.5px solid var(--t)", borderRadius: 50, fontWeight: 700, fontSize: ".92rem", textDecoration: "none" }}>
                  Browse more professionals
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
