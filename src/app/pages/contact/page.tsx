import StoreShell from "@/app/components/StoreShell";
import MessageForm from "@/app/components/MessageForm";
import { BUSINESS, RESPONSE_TIMES, isPlaceholder, telHref } from "@/data/legal";
import { whatsappMessage } from "@/data/store";
import { pageMeta } from "@/lib/page-meta";

export const metadata = pageMeta({
  title: "Contact",
  description: "Message Raanae on WhatsApp, by email or on Instagram about an order, a return or anything you’d like to know before you buy.",
  path: "/pages/contact",
});

export default function ContactPage() {
  const tel = telHref(BUSINESS.phone);
  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap split top">
          <div className="stack">
            <h1 className="title">Talk <em className="turn">to us.</em></h1>
            <p className="prose">WhatsApp is quickest. We answer every message within {RESPONSE_TIMES.enquiry}.</p>
            <a className="btn" href={whatsappMessage("Assalam o Alaikum, I have a question about Raanae.")} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>
            <dl className="facts">
              <div><dt className="mono">Email</dt><dd><a className="text-link" href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a></dd></div>
              {tel && <div><dt className="mono">Phone</dt><dd><a className="text-link" href={tel}>{BUSINESS.phone}</a></dd></div>}
              <div><dt className="mono">Instagram</dt><dd><a className="text-link" href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">@raanae.official</a></dd></div>
              <div><dt className="mono">Hours</dt><dd>{BUSINESS.hours}</dd></div>
              {!isPlaceholder(BUSINESS.address) && <div><dt className="mono">Address</dt><dd>{BUSINESS.address}</dd></div>}
            </dl>
          </div>
          <div className="box stack">
            <h2 className="sub">Or send a message here</h2>
            <MessageForm
              form="contact"
              button="Send message"
              done="Thank you. We have your message and will get back to you."
              fields={[
                { name: "name", label: "Your name", required: true, full: true },
                { name: "contact", label: "Email or WhatsApp number", required: true, full: true },
                { name: "message", label: "Message", required: true, type: "textarea", placeholder: "Add your order number if you have one" },
              ]}
            />
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
