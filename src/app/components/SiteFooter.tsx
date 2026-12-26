import Image from "next/image";
import Link from "next/link";
import { BUSINESS, LEGAL_PAGES, isPlaceholder } from "@/data/legal";
import { OCT7_HREF, whatsappMessage } from "@/data/store";
import MessageForm from "./MessageForm";

const SHOP = [
  { href: OCT7_HREF, label: "Oct 7" },
  { href: "/pages/our-story", label: "Our story" },
  { href: "/pages/whats-your-date", label: "What’s your date?" },
  { href: "/pages/faq", label: "FAQ" },
  { href: "/pages/track", label: "Track order" },
  { href: "/pages/contact", label: "Contact" },
];

/** On every customer page. The payment provider's review needs the policy links here. */
export default function SiteFooter() {
  return (
    <footer className="ink foot">
      <div className="wrap">
        <div className="foot-grid">
          <div className="stack">
            <Link href="/" className="logo" aria-label="Raanae home">
              <Image src="/oct7/logo.webp" alt="Raanae" width={302} height={480} sizes="80px" />
            </Link>
            <p className="sub" style={{ maxWidth: "20ch" }}>First access to Chapter Two and the Ramadan gift box.</p>
            <MessageForm
              form="signup"
              inline
              fields={[{ name: "contact", label: "Email or WhatsApp number", required: true, hideLabel: true }]}
              button="Sign up"
              done="You’re on the list. We’ll be in touch when Chapter Two is close."
            />
          </div>
          <nav aria-label="Footer">
            <ul>{SHOP.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
          <div>
            <ul>
              {LEGAL_PAGES.filter((p) => p.href.startsWith("/policies")).map((p) => (
                <li key={p.href}><Link href={p.href}>{p.short}</Link></li>
              ))}
              <li><a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></li>
              <li><a href={whatsappMessage("Assalam o Alaikum, I have a question about Raanae.")} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
              <li><a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>
              <li><a href={BUSINESS.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></li>
            </ul>
          </div>
        </div>
        <p className="mono muted" style={{ marginTop: 56 }}>
          © {new Date().getFullYear()} Raanae · Made in Pakistan
          {!isPlaceholder(BUSINESS.address) && <> · {BUSINESS.address}</>}
        </p>
      </div>
    </footer>
  );
}
