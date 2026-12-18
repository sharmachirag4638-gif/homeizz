import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Test payment",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
