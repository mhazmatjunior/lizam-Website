import Link from "next/link";
import StoreShell from "@/app/components/StoreShell";
import { Faq } from "@/app/components/store-ui";
import { getContent } from "@/lib/content";
import { jsonLdScript } from "@/lib/seo";
import { pageMeta } from "@/lib/page-meta";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Questions and answers",
  description: "Delivery times, cash on delivery, returns, the Momin discount, who Oct 7 is for and what the name means.",
  path: "/pages/faq",
});

export default async function FaqPage() {
  const { faqs } = await getContent();
  const items = faqs.filter((f) => f.q && f.a);
  return (
    <StoreShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }),
        }}
      />
      <section className="hero">
        <div className="wrap split top">
          <h1 className="title">Questions, <em className="turn">answered.</em></h1>
          <div className="stack">
            <Faq items={items} />
            <p>Not here? <Link className="text-link" href="/pages/contact">Ask us directly</Link>, or read the <Link className="text-link" href="/policies/shipping-returns">full shipping and returns policy</Link>.</p>
          </div>
        </div>
      </section>
    </StoreShell>
  );
}
