import Link from "next/link";
import { S } from "./styles";

export const meta = {
  slug: "questions-ask-interior-designer",
  title: "10 Questions to Ask Your Interior Designer Before Hiring",
  excerpt:
    "The ten questions that reveal how a designer prices, supervises and delivers — plus the answers that should make you walk away. Use this before signing anything.",
  category: "Tips",
  time: "6 min read",
  publishedAt: "2026-04-29",
  updatedAt: "2026-12-18",
  img: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=75&auto=format&fit=crop",
  keywords: [
    "questions to ask interior designer",
    "hiring interior designer india",
    "interior designer interview questions",
  ],
  faqs: [
    {
      q: "What is the most important question to ask an interior designer?",
      a: "Ask for a room-wise, line-item quote with material brands and GST clearly stated, and ask what is excluded. Vague lump-sum quotes are where budgets quietly explode.",
    },
    {
      q: "How much advance should I pay an interior designer?",
      a: "A modest booking amount, then milestone-linked payments — design approval, material delivery, mid-execution, handover. Be cautious with anyone asking for half or more of the project value upfront.",
    },
    {
      q: "Should I visit a designer's completed project?",
      a: "Yes, if at all possible. Photos and renders hide finishing quality. A completed, lived-in home and a conversation with that client tell you more than any portfolio.",
    },
    {
      q: "What should be in the contract with an interior designer?",
      a: "Scope of work, line-item pricing, material brands, payment milestones, timeline, warranty terms, and how changes are priced and approved. If it is not written, it is not agreed.",
    },
  ],
  related: ["interior-design-cost-india", "top-interior-designers-mumbai", "architect-vs-interior-designer"],
};

const QUESTIONS = [
  ["Can I see completed projects like mine — and speak to a client?",
   "You want homes similar in size and budget to yours, finished and lived in. A designer who cannot produce one verifiable client is a risk, however good the Instagram looks."],
  ["Will you give me a room-wise, line-item quote?",
   "Kitchen, wardrobes, ceiling, electrical, painting — each priced, with material brands named. This is the only way to compare two designers fairly."],
  ["What is excluded from this quote?",
   "Curtains, appliances, civil work, society charges, GST — exclusions are where the real budget hides. Get the exclusion list in writing."],
  ["Does the quote include GST?",
   "At 18%, this single line can differ by lakhs between two quotes that look similar. Compare GST-inclusive numbers only."],
  ["Who supervises execution, and how often?",
   "Design is the easy part. Ask who is on site, how many days a week, and who coordinates carpenters, electricians and vendors."],
  ["Is your team in-house or subcontracted?",
   "Either can work, but you should know who actually builds your home and who is accountable when something is wrong."],
  ["What is the payment schedule?",
   "Milestone-linked payments protect you. Large upfront demands — especially before designs are approved — are a red flag."],
  ["What warranty do I get, and on what?",
   "Modular work, hardware and finishes should carry written warranty terms. Ask what is covered, for how long, and how claims are handled."],
  ["What timeline are you committing to, and what delays it?",
   "A realistic designer talks about society permissions, material lead times and custom items. One who promises an unusually fast handover is selling, not planning."],
  ["How are changes handled mid-project?",
   "Changes will happen. Ask how they are priced and approved — ideally in writing, before the changed work is done, never as a surprise in the final bill."],
];

export default function QuestionsBody() {
  return (
    <article>
      <p style={S.p}>
        Hiring an interior designer is mostly about trust, and trust should be
        earned with specifics. These ten questions take twenty minutes to ask
        and reveal how a designer prices, supervises and behaves when things
        go wrong — which is when it matters.
      </p>

      {QUESTIONS.map(([q, a], i) => (
        <div key={q}>
          <h2 style={S.h2}>{i + 1}. {q}</h2>
          <p style={S.p}>{a}</p>
        </div>
      ))}

      <div style={S.callout}>
        <strong>Walk away if:</strong> the quote is a single lump sum, GST is
        &quot;we will see later&quot;, half the money is due upfront, or there
        is no written contract. None of these get better after you sign.
      </div>

      <h2 style={S.h2}>Before you ask: know your numbers</h2>
      <p style={S.p}>
        Designers quote better when you state a real budget range. Our{" "}
        <Link href="/blog/interior-design-cost-india" style={S.link}>
          interior design cost guide for India
        </Link>{" "}
        gives indicative ranges by home size and city, and the{" "}
        <Link href="/blog/2bhk-3bhk-interior-cost-breakdown" style={S.link}>
          2BHK and 3BHK cost breakdown
        </Link>{" "}
        shows where the money typically goes room by room.
      </p>
      <p style={S.p}>
        Then{" "}
        <Link href="/browse?type=interior" style={S.link}>
          compare interior designers on Homeizz
        </Link>
        , enquire with two or three whose work fits your home, and ask every
        one of them these questions. Enquiries are free for homeowners and
        Homeizz takes no commission. Designers who want homeowners asking them
        these questions can{" "}
        <Link href="/get-listed" style={S.link}>get listed</Link> — first
        batch free for three months,{" "}
        <Link href="/pricing" style={S.link}>plans from ₹499/month</Link>{" "}
        after that.
      </p>
    </article>
  );
}
