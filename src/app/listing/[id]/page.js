import { notFound } from "next/navigation";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { getListing, getPublicProfile } from "@/lib/public-data";

export const revalidate = 300;

export async function generateStaticParams() {
  return [];
}
import ListingDetailClient from "./ListingDetailClient";
import { absoluteUrl, truncateMeta, jsonLdScript, breadcrumbJsonLd, NOINDEX } from "@/lib/seo";

export async function generateMetadata({ params }) {
  const data = await getListing(params.id);
  if (!data) return { title: "Listing not found", robots: NOINDEX };
  const description = truncateMeta(
    data.description ||
      `${data.title} on Homeizz. Compare this home design project and request a quote from a verified professional.`,
  );
  return {
    title: `${data.title}${data.city ? " in " + data.city : ""}`,
    description,
    alternates: { canonical: `/listing/${params.id}` },
    openGraph: {
      title: data.title,
      description,
      url: absoluteUrl(`/listing/${params.id}`),
      images: data.cover_image ? [{ url: data.cover_image, alt: data.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: data.title,
      description,
      images: data.cover_image ? [data.cover_image] : undefined,
    },
  };
}

export default async function ListingDetailPage({ params }) {
  const listing = await getListing(params.id);
  if (!listing) notFound();
  const professional = await getPublicProfile(listing.owner_id);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: listing.title,
        description: listing.description || undefined,
        url: absoluteUrl(`/listing/${listing.id}`),
        image: listing.cover_image || undefined,
        brand: { "@type": "Brand", name: "Homeizz" },
        offers: listing.price_paise
          ? {
              "@type": "Offer",
              priceCurrency: "INR",
              price: Math.round(listing.price_paise / 100),
              availability: "https://schema.org/InStock",
            }
          : undefined,
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Browse", path: "/browse" },
        { name: listing.title, path: `/listing/${listing.id}` },
      ]),
    ],
  };
  return (
    <>
      <Nav />
      <script {...jsonLdScript(productJsonLd)} />
      <ListingDetailClient listing={listing} professional={professional} />
      <Footer />
    </>
  );
}
