import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Sign in",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
