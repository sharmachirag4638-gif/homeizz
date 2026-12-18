import { NOINDEX } from "@/lib/seo";

export const metadata = {
  title: "Verify your account",
  robots: NOINDEX,
};

export default function Layout({ children }) {
  return children;
}
