import Link from "next/link";
import { CITIES } from "@/lib/cities";
import { getCityGuide, indicativeCosts, cityFaqs } from "@/lib/city-guide";

const h2 = { fontFamily: "var(--fd)", color: "var(--b)", fontSize: "1.7rem", marginBottom: 12, lineHeight: 1.2 };
const p = { color: "var(--tm)", fontSize: ".95rem", lineHeight: 1.8, marginBottom: 14 };
const card = { background: "#fff", border: "1.5px solid var(--borderl)", borderRadius: 18, padding: "28px 30px", marginBottom: 40 };
const link = { color: "var(--t)", fontWeight: 600, textDecoration: "underline", textUnderlineOffset: 3 };
const chip = { padding: "8px 16px", borderRadius: 50, border: "1.5px solid var(--borderl)", background: "#fff", color: "var(--tm)", fontSize: ".82rem", fontWeight: 600, textDecoration: "none", display: "inline-block" };

// Shared local-guide content for /architects/[city]/[style] and
// /interior-designer/[city]/[style]. FAQ answers here must match cityFaqs()
// output used for FAQPage schema on those pages.
export default function CityGuideSections({ kind, city, style }) {
  const guide = getCityGuide(city);
  const faqs = cityFaqs(kind, city, style);
  const isArch = kind === "architect";
  const pro = isArch ? "architect" : "interior designer";
  const plural = isArch ? "architects" : "interior designers";
  const nearby = guide.nearby
    .map((slug) => CITIES.find((c) => c.slug === slug))
    .filter(Boolean);
  const otherHref = isArch
    ? `/interior-designer/${city.slug}`
    : `/architects/${city.slug}`;
  const otherLabel = isArch
    ? `interior designers in ${city.name}`
    : `architects in ${city.name}`;

  return (
    <>
      <section style={card}>
        <h2 style={h2}>
          {style ? `${style.name} ${plural}` : plural[0].toUpperCase() + plural.slice(1)} in {city.name}: what to know first
        </h2>
        <p style={p}>{guide.context}</p>
        {guide.areas.length > 0 && (
          <p style={p}>
            Homeowners here commonly search in areas such as {guide.areas.join(", ")}.
            When you enquire, mention your locality — travel time affects site visits,
            supervision and how quickly small issues get fixed.
          </p>
        )}
        <p style={{ ...p, marginBottom: 0 }}>
          Planning a {style ? style.name.toLowerCase() + ' ' : ''}project? Compare portfolios on this page,
          then read our{" "}
          <Link href={isArch ? "/blog/architect-vs-interior-designer" : "/blog/interior-design-cost-india"} style={link}>
            {isArch ? "architect vs interior designer guide" : "interior design cost guide for India"}
          </Link>{" "}
          and{" "}
          <Link href="/blog/questions-ask-interior-designer" style={link}>
            questions to ask before hiring
          </Link>
          . You may also want{" "}
          <Link href={otherHref} style={link}>{otherLabel}</Link> for the other half of the project.
        </p>
      </section>

      <section style={card}>
        <h2 style={h2}>What to look for in a {city.name} {pro}</h2>
        <ul style={{ ...p, paddingLeft: 20, marginBottom: 18 }}>
          {(isArch
            ? [
                "Completed homes in or near " + city.name + " that you can verify, not only renders",
                "A written fee structure: what design stages, drawings and site visits are included",
                "Who prepares and follows up municipal approvals, and what is charged for it",
                "Structural and services coordination — who designs structure, plumbing and electrical",
                "A realistic construction budget range before design begins, not after",
              ]
            : [
                "A room-wise, line-item quote with material brands and GST clearly stated",
                "Completed projects in " + city.name + " you can visit or verify with past clients",
                "Who supervises execution on site, and how often they actually visit",
                "Payment schedule tied to milestones — avoid large upfront payments",
                "Warranty terms for modular work, hardware and finishes, in writing",
              ]
          ).map((item) => (
            <li key={item} style={{ marginBottom: 8 }}>{item}</li>
          ))}
        </ul>
        <h3 style={{ fontFamily: "var(--fd)", color: "var(--b)", fontSize: "1.2rem", marginBottom: 8 }}>
          Indicative cost guidance
        </h3>
        <p style={{ ...p, marginBottom: 0 }}>{indicativeCosts(kind, city)}</p>
      </section>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ ...h2, marginBottom: 18 }}>
          {style ? `${style.name} ${plural}` : plural[0].toUpperCase() + plural.slice(1)} near {city.name}
        </h2>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {nearby.map((option) => (
            <Link
              key={option.slug}
              href={isArch ? `/architects/${option.slug}${style ? '/' + style.slug : ''}` : `/interior-designer/${option.slug}${style ? '/' + style.slug : ''}`}
              style={chip}
            >
              {option.name}
            </Link>
          ))}
          <Link href="/browse" style={chip}>Browse all professionals</Link>
          <Link href="/pricing" style={chip}>For studios: pricing</Link>
        </div>
      </section>

      <section style={{ marginBottom: 44 }}>
        <h2 style={{ ...h2, marginBottom: 18 }}>Frequently asked questions</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {faqs.map((f) => (
            <details key={f.q} style={{ background: "#fff", borderRadius: 12, border: "1.5px solid var(--borderl)", padding: "16px 20px" }}>
              <summary style={{ fontFamily: "var(--fd)", fontSize: "1.05rem", fontWeight: 600, color: "var(--b)", cursor: "pointer" }}>
                {f.q}
              </summary>
              <div style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--borderl)", fontSize: ".95rem", color: "var(--tm)", lineHeight: 1.75 }}>
                {f.a}
              </div>
            </details>
          ))}
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 28 }}>
          <Link href={isArch ? "/browse?type=architecture" : "/browse?type=interior"} style={{ padding: "12px 28px", background: "var(--t)", color: "#fff", borderRadius: 50, textDecoration: "none", fontWeight: 700, fontSize: ".9rem" }}>
            Browse {plural} — free
          </Link>
          <Link href="/get-listed" style={{ padding: "12px 28px", background: "transparent", color: "var(--t)", border: "1.5px solid var(--t)", borderRadius: 50, textDecoration: "none", fontWeight: 700, fontSize: ".9rem" }}>
            Are you a {pro}? Get listed
          </Link>
        </div>
      </section>
    </>
  );
}
