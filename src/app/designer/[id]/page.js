import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { notFound } from "next/navigation";
import { getPublicProfile, getOwnerListings } from "@/lib/public-data";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}
import { absoluteUrl, truncateMeta, jsonLdScript, breadcrumbJsonLd, NOINDEX } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const data = await getPublicProfile(params.id);
  if (!data) return { title: "Designer not found", robots: NOINDEX };
  const role = data.role || "designer";
  const title = `${data.full_name}${data.city ? ` - ${role} in ${data.city}` : ""}`;
  const description = truncateMeta(
    data.bio ||
      `${data.full_name} is a verified ${role} on Homeizz${data.city ? ` in ${data.city}` : ""}. View portfolio and request a quote.`,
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
                {profile.bio || "Verified professional on Homeizz."}
              </p>
              <h3 style={{ marginTop: 24 }}>
                Projects ({projects?.length || 0})
              </h3>
              <div className="proj-grid">
                {(projects || []).map((p) => (
                  <div key={p.id} className="pj-card">
                    <div
                      className="pj-thumb"
                      style={{ background: "#F5DDD0" }}
                    ></div>
                    <div className="pj-info">
                      <h4>{p.title}</h4>
                      <div className="pj-meta"> {p.city}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
