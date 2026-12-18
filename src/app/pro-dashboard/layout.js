import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Professional dashboard",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
