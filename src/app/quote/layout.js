import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Request a quote",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
