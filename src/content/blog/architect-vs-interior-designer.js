import Link from "next/link";
import { S } from "./styles";

export const meta = {
  slug: "architect-vs-interior-designer",
  title: "Architect vs Interior Designer: Who Do You Need?",
  excerpt:
    "Building a house, renovating, or doing up a flat? Who does what, who can sign drawings, what each indicatively charges, and when you need both.",
  category: "Design Guide",
  time: "6 min read",
  publishedAt: "2026-12-18",
  img: "https://images.unsplash.com/photo-1503387762-592deb58ef4e?w=1200&q=75&auto=format&fit=crop",
  keywords: [
    "architect vs interior designer",
    "difference between architect and interior designer",
    "do i need an architect or interior designer",
  ],
  faqs: [
    {
      q: "What is the difference between an architect and an interior designer?",
      a: "An architect designs the building itself — structure, layout, approvals, and how the home sits on its plot. An interior designer designs the inside of an existing space — layout within walls, furniture, materials, lighting and finishes. Architects are registered with the Council of Architecture; interior design has no equivalent licensing body in India.",
    },
    {
      q: "Do I need an architect for a flat interior?",
      a: "Usually not, if you are not changing structure, plumbing stacks or the building facade. An interior designer is enough for most apartment fit-outs, subject to your housing society's rules.",
    },
    {
      q: "Can an interior designer build my house?",
      a: "No. Designing a new house — structure, sanction drawings, municipal approvals — is an architect's work, and only a registered architect can sign those drawings. Some firms employ both architects and interior designers, which is different from one person doing both roles.",
    },
    {
      q: "Who charges more, an architect or an interior designer?",
      a: "It depends on scope. Architect fees for full services are often quoted around 5–10% of construction cost in large metros. Interior designers may charge per sq ft, a percentage of the interiors budget, or include fees in execution pricing. Compare written scopes, not just percentages.",
    },
  ],
  related: ["top-architects-bangalore", "questions-ask-interior-designer", "interior-design-cost-india"],
};

export default function ArchitectVsDesignerBody() {
  return (
    <article>
      <p style={S.p}>
        Homeowners often hire the wrong professional first — an interior
        designer for a house that needs sanction drawings, or an architect for
        a flat that needs wardrobes and a kitchen. The distinction is simple
        once you see what each role actually covers.
      </p>

      <h2 style={S.h2}>What an architect does</h2>
      <p style={S.p}>
        An architect designs the building: how rooms are arranged, how the
        structure stands up, how light and air move through it, and how it
        complies with municipal rules on setbacks, height and floor area.
        They prepare sanction drawings for approval, coordinate structural
        and services consultants, and visit site during construction. In
        India, only professionals registered with the Council of Architecture
        may call themselves architects and sign architectural drawings.
      </p>

      <h2 style={S.h2}>What an interior designer does</h2>
      <p style={S.p}>
        An interior designer works inside an existing shell: space planning
        within the walls, modular kitchen and wardrobes, furniture, lighting,
        materials, colours and finishes, plus execution supervision for that
        fit-out. Good designers also handle society permissions for interior
        work and coordinate carpenters, electricians and vendors. There is no
        licensing body for interior design in India, which makes portfolios
        and references your main quality check.
      </p>

      <h2 style={S.h2}>Side by side</h2>
      <table style={S.table}>
        <thead>
          <tr><th style={S.th}>Aspect</th><th style={S.th}>Architect</th><th style={S.th}>Interior designer</th></tr>
        </thead>
        <tbody>
          <tr><td style={S.td}>Designs</td><td style={S.td}>The building and its layout</td><td style={S.td}>The inside of existing spaces</td></tr>
          <tr><td style={S.td}>Approvals</td><td style={S.td}>Municipal sanction drawings</td><td style={S.td}>Society NOCs for interior work</td></tr>
          <tr><td style={S.td}>Structure</td><td style={S.td}>Coordinates structural design</td><td style={S.td}>Does not alter structure</td></tr>
          <tr><td style={S.td}>Registration</td><td style={S.td}>Council of Architecture</td><td style={S.td}>No licensing body</td></tr>
          <tr><td style={S.td}>Typical fee basis</td><td style={S.td}>% of construction cost or per sq ft</td><td style={S.td}>Per sq ft, % of interiors budget, or bundled</td></tr>
        </tbody>
      </table>

      <h2 style={S.h2}>Which one do you need?</h2>
      <ul style={S.ul}>
        <li style={S.li}><strong>Building a house on a plot:</strong> architect first. Bring an interior designer in once the shell and layout are settled — or hire a firm that does both.</li>
        <li style={S.li}><strong>New flat interiors:</strong> interior designer. Kitchen, wardrobes, ceiling, lighting and furniture are their home ground.</li>
        <li style={S.li}><strong>Renovating an old house:</strong> architect for structural assessment and any additions; interior designer for the fit-out. Often both, sequenced.</li>
        <li style={S.li}><strong>Moving walls in a flat:</strong> check society rules first, and get structural advice — some walls are load-bearing. This is where an architect or structural engineer should review the designer&apos;s plan.</li>
        <li style={S.li}><strong>Only furniture and styling:</strong> an interior designer or decorator on a design-only basis may be enough.</li>
      </ul>

      <div style={S.callout}>
        <strong>Rule of thumb:</strong> if the work changes the building,
        start with an architect. If it changes how rooms look and function
        inside existing walls, start with an interior designer.
      </div>

      <h2 style={S.h2}>Finding either on Homeizz</h2>
      <p style={S.p}>
        Compare{" "}
        <Link href="/browse?type=architecture" style={S.link}>architects</Link>{" "}
        and{" "}
        <Link href="/browse?type=interior" style={S.link}>
          interior designers
        </Link>{" "}
        in your city on Homeizz and enquire directly — free for homeowners,
        with no commission on your project. Not sure which you need?{" "}
        <Link href="/get-matched" style={S.link}>Tell us about your project</Link>{" "}
        and we will point you the right way. Professionals can{" "}
        <Link href="/get-listed" style={S.link}>get listed</Link> here.
      </p>
    </article>
  );
}
