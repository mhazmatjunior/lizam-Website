import type { Metadata } from "next";
import Link from "next/link";
import StoreShell from "./components/StoreShell";
import { OCT7_HREF } from "@/data/store";

export const metadata: Metadata = { title: "Page not found | Raanae", robots: { index: false } };

export default function NotFound() {
  return (
    <StoreShell>
      <section className="section">
        <div className="wrap narrow stack">
          <h1 className="title">We can’t find <em>that page.</em></h1>
          <p>The link may be old, or the page may have moved.</p>
          <div className="btn-row">
            <Link href={OCT7_HREF} className="btn">Shop Oct 7</Link>
            <Link href="/pages/contact" className="btn line">Contact us</Link>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
