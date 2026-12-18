export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.homeizz.in"
).replace(/\/$/, "");

export const SITE_NAME = "Homeizz";

export function absoluteUrl(path = "/") {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export function titleCase(value = "") {
  return value
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function truncateMeta(value = "", maxLength = 155) {
  if (value.length <= maxLength) return value;
  const cut = value.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}
export function articleFor(word = "") {
  return /^[aeiou]/i.test(word.trim()) ? "an" : "a";
}

export function jsonLdScript(data) {
  return {
    type: "application/ld+json",
    dangerouslySetInnerHTML: {
      __html: JSON.stringify(data).replace(/</g, "\\u003c"),
    },
  };
}

export const OG_IMAGE =
  "https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=1200&h=630&fit=crop&q=80&auto=format";

// Unique title/description + canonical + OG/Twitter for a static public page.
// Title is passed without the "| Homeizz" suffix; the layout template adds it.
export function pageMeta({ title, description, path, image = OG_IMAGE, type = "website" }) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: SITE_NAME,
      locale: "en_IN",
      title: `${title} | ${SITE_NAME}`,
      description,
      url: absoluteUrl(path),
      images: [{ url: image, width: 1200, height: 630, alt: `${title} on Homeizz` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${SITE_NAME}`,
      description,
      images: [image],
    },
  };
}

export const NOINDEX = { index: false, follow: false };

export function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(faqs) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}
