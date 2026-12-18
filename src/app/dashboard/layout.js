import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Dashboard",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
