import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";
import { whatsappMessage } from "@/data/store";

export function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.17-1.14l-.3-.18-3.07.89.9-2.99-.2-.31a8.18 8.18 0 1 1 6.84 3.73Zm4.5-6.12c-.25-.13-1.46-.72-1.69-.8-.22-.08-.39-.13-.55.12-.17.25-.63.8-.78.97-.14.16-.29.18-.53.06a6.73 6.73 0 0 1-3.35-2.93c-.25-.44.25-.4.72-1.35.08-.17.04-.31-.02-.43-.06-.13-.55-1.34-.76-1.83-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.43.06-.65.31-.23.25-.86.84-.86 2.05s.88 2.38 1 2.54c.13.17 1.74 2.66 4.22 3.73 1.57.68 2.18.73 2.97.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

/** Header, footer and WhatsApp button around every customer page. */
export default function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="store">
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <a
        className="wa"
        href={whatsappMessage("Assalam o Alaikum, I have a question about Raanae.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Raanae on WhatsApp"
      >
        <WhatsAppIcon />
      </a>
    </div>
  );
}
