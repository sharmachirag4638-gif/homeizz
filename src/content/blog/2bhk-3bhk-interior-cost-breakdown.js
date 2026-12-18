import Link from "next/link";
import { S } from "./styles";

export const meta = {
  slug: "2bhk-3bhk-interior-cost-breakdown",
  title: "2BHK and 3BHK Interior Design Cost Breakdown in India",
  excerpt:
    "Room-by-room indicative budgets for 2BHK and 3BHK interiors in India: kitchen, wardrobes, living room, ceilings, and where to save without regret.",
  category: "Cost Guide",
  time: "7 min read",
  publishedAt: "2026-12-18",
  img: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&q=75&auto=format&fit=crop",
  keywords: [
    "2bhk interior cost breakdown",
    "3bhk interior cost breakdown",
    "2bhk interior design cost india",
    "3bhk interior design cost",
    "room wise interior cost",
  ],
  faqs: [
    {
      q: "What is the biggest cost in a 2BHK or 3BHK interior?",
      a: "Usually the modular kitchen first, then wardrobes. Together they commonly take a third or more of a mid-range budget, which is why material and hardware choices there move the total most.",
    },
    {
      q: "How much should I budget for a mid-range 3BHK interior?",
      a: "As an indicative all-India range, roughly ₹14–28 lakh before GST for mid-range work, varying by city and finishes. Mumbai and Delhi NCR sit toward the top; tier-2 cities lower.",
    },
    {
      q: "Where can I save money on interiors without regret?",
      a: "Spend on the kitchen, master bedroom and living room; keep second bedrooms and study areas simpler. Skip false ceilings in bedrooms, choose good laminates over exotic veneers, and phase soft furnishing. Do not skimp on electrical, plumbing or waterproofing.",
    },
    {
      q: "Is GST included in interior cost estimates?",
      a: "Often not. GST at 18% applies to most interior services and materials, so confirm whether every quote you compare includes it. All ranges in this guide are before GST unless stated.",
    },
  ],
  related: ["interior-design-cost-india", "interior-designer-cost-delhi-ncr", "questions-ask-interior-designer"],
};

export default function BhKBreakdownBody() {
  return (
    <article>
      <p style={S.p}>
        A single per-square-foot number does not tell you where your money
        goes. This breakdown splits indicative mid-range budgets for a typical
        2BHK and 3BHK in India room by room, so you can see what to prioritise,
        what to phase, and where quotes are padded. All figures are planning
        ranges before GST, not quotes.
      </p>

      <h2 style={S.h2}>Indicative room-by-room breakdown</h2>
      <table style={S.table}>
        <thead>
          <tr><th style={S.th}>Item</th><th style={S.th}>2BHK (mid-range)</th><th style={S.th}>3BHK (mid-range)</th></tr>
        </thead>
        <tbody>
          <tr><td style={S.td}>Modular kitchen</td><td style={S.td}>₹2.5–4.5 lakh</td><td style={S.td}>₹3–6 lakh</td></tr>
          <tr><td style={S.td}>Wardrobes</td><td style={S.td}>₹1.5–3 lakh</td><td style={S.td}>₹2.5–5 lakh</td></tr>
          <tr><td style={S.td}>Living + dining furniture & TV unit</td><td style={S.td}>₹1.5–3 lakh</td><td style={S.td}>₹2–4 lakh</td></tr>
          <tr><td style={S.td}>Beds and bedroom furniture</td><td style={S.td}>₹1–2 lakh</td><td style={S.td}>₹1.5–3 lakh</td></tr>
          <tr><td style={S.td}>False ceiling + lighting</td><td style={S.td}>₹0.8–1.5 lakh</td><td style={S.td}>₹1.2–2.5 lakh</td></tr>
          <tr><td style={S.td}>Painting and wall finishes</td><td style={S.td}>₹0.5–1 lakh</td><td style={S.td}>₹0.8–1.5 lakh</td></tr>
          <tr><td style={S.td}>Bathroom upgrades</td><td style={S.td}>₹0.5–1.2 lakh</td><td style={S.td}>₹0.8–2 lakh</td></tr>
          <tr><td style={S.td}>Curtains, blinds, soft furnishing</td><td style={S.td}>₹0.4–0.9 lakh</td><td style={S.td}>₹0.6–1.2 lakh</td></tr>
          <tr><td style={S.td}><strong>Indicative total</strong></td><td style={S.td}><strong>₹9–18 lakh</strong></td><td style={S.td}><strong>₹14–28 lakh</strong></td></tr>
        </tbody>
      </table>
      <p style={S.p}>
        Designer fees may be inside these figures or charged separately
        depending on the studio&apos;s model. For city-wise variation, see the{" "}
        <Link href="/blog/interior-design-cost-india" style={S.link}>
          all-India cost guide
        </Link>{" "}
        and the{" "}
        <Link href="/blog/interior-designer-cost-delhi-ncr" style={S.link}>
          Delhi NCR cost guide
        </Link>
        .
      </p>

      <h2 style={S.h2}>Where the money really goes</h2>
      <h3 style={S.h3}>Kitchen and wardrobes</h3>
      <p style={S.p}>
        These two items decide your budget. Carcass material (plywood vs
        particle board), shutter finish (laminate vs acrylic vs PU) and
        hardware brands swing costs by lakhs. Spend on hardware and hinges you
        touch daily; save on internal finishes nobody sees.
      </p>
      <h3 style={S.h3}>Ceilings and lighting</h3>
      <p style={S.p}>
        A full false ceiling everywhere is a common overspend. Ceiling in the
        living room with good lighting design, simpler treatment in bedrooms,
        usually looks better and costs less.
      </p>
      <h3 style={S.h3}>Furniture</h3>
      <p style={S.p}>
        Custom-built everything is expensive. A mix — custom storage,
        well-chosen ready furniture for beds and sofas — is how most
        mid-range budgets stay sane.
      </p>

      <h2 style={S.h2}>What quotes often exclude</h2>
      <ul style={S.ul}>
        <li style={S.li}>GST at 18% on services and materials</li>
        <li style={S.li}>Civil work: wall changes, plumbing shifts, demolition and debris</li>
        <li style={S.li}>Appliances, curtains, mattresses and decor</li>
        <li style={S.li}>Society charges and permissions-related costs</li>
      </ul>
      <p style={S.p}>
        Ask every designer the exclusion question from our{" "}
        <Link href="/blog/questions-ask-interior-designer" style={S.link}>
          ten questions before hiring
        </Link>{" "}
        — it is the fastest way to make two quotes comparable.
      </p>

      <div style={S.callout}>
        <strong>Phasing tip:</strong> do kitchen, wardrobes, electrical and
        painting first — the work that is painful to redo later. Furniture,
        curtains and decor can follow over a few months without reopening
        walls.
      </div>

      <h2 style={S.h2}>Getting real quotes</h2>
      <p style={S.p}>
        Indicative ranges plan the budget; only a measured, line-item quote
        prices your home.{" "}
        <Link href="/browse?type=interior" style={S.link}>
          Compare interior designers on Homeizz
        </Link>
        , share your floor plan and budget range, and enquire directly — free
        for homeowners, no commission on your project. Studios can{" "}
        <Link href="/get-listed" style={S.link}>get listed</Link> to receive
        these enquiries.
      </p>
    </article>
  );
}
