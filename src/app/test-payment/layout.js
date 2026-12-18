import { notFound } from "next/navigation";
import { NOINDEX } from "@/lib/seo";

export const metadata = { title: "Test payment", robots: NOINDEX };

// Test checkout must be a real 404 in production.
export default function Layout({ children }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
