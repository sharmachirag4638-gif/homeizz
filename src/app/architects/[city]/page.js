import { notFound } from "next/navigation";
import CityHubPage, { cityHubMetadata } from "@/components/CityHubPage";
import { CITIES, findCity } from "@/lib/cities";
import { getCityHubListings } from "@/lib/public-data";

export const revalidate = 3600;

export async function generateStaticParams() {
  return CITIES.filter((c) => c.tier === 1).map((c) => ({ city: c.slug }));
}

export async function generateMetadata({ params }) {
  const city = findCity(decodeURIComponent(params.city).toLowerCase());
  if (!city) return { title: "Architects not found", robots: { index: false, follow: false } };
  return cityHubMetadata("architect", city);
}

export default async function ArchitectsCityPage({ params }) {
  const city = findCity(decodeURIComponent(params.city).toLowerCase());
  if (!city) notFound();
  let listings = [];
  try { listings = await getCityHubListings(city.name, "architecture"); } catch (e) { listings = []; }
  return <CityHubPage kind="architect" city={city} listings={listings} />;
}
