import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <>
      <Nav />
      <div style={{ minHeight: "100vh", background: "var(--c)", paddingTop: 64, display: "flex", alignItems: "center", justifyContent: "center", padding: "96px 24px 64px" }}>
        <div style={{ textAlign: "center", maxWidth: 520 }}>
          <a href="/" aria-label="Homeizz home" style={{ fontFamily: "var(--fd)", fontSize: "1.4rem", fontWeight: 700, color: "var(--t)", marginBottom: 20, display: "inline-block", textDecoration: "none" }}>
            Home<span style={{ color: "var(--b)" }}>izz</span>
          </a>
          <h1 style={{ fontFamily: "var(--fd)", color: "var(--b)", fontSize: "clamp(2rem,5vw,3rem)", marginBottom: 12 }}>
            This page could not be found
          </h1>
          <p style={{ color: "var(--tm)", lineHeight: 1.7, marginBottom: 28 }}>
            The page may have moved, or the listing is no longer live. Browse
            architects and interior designers, or head back home.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/browse" style={{ padding: "13px 28px", background: "var(--t)", color: "#fff", borderRadius: 50, fontWeight: 700, textDecoration: "none" }}>
              Browse professionals
            </Link>
            <Link href="/" style={{ padding: "13px 28px", background: "transparent", color: "var(--t)", border: "1.5px solid var(--t)", borderRadius: 50, fontWeight: 700, textDecoration: "none" }}>
              Go home
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
