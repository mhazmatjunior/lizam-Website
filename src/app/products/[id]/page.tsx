import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import StoreShell from "@/app/components/StoreShell";
import BuyBox from "@/app/components/BuyBox";
import ProductGallery from "@/app/components/ProductGallery";
import ReviewSection from "@/app/components/ReviewSection";
import { Faq, Stars } from "@/app/components/store-ui";
import { getContent } from "@/lib/content";
import { getRatingSummary, jsonLdScript, productJsonLd } from "@/lib/seo";
import { getStoreProduct } from "@/lib/storefront";
import { pageMeta } from "@/lib/page-meta";
import { factsFor } from "@/data/product-facts";
import { HOW_TO_WEAR, OCT7_ID, notesFrom, productHref, productIdFromParam } from "@/data/store";

export const revalidate = 60;
/** Built on first visit, then cached. */
export const generateStaticParams = () => [];

type Props = { params: Promise<{ id: string }> };

const load = cache(async (param: string) => getStoreProduct(productIdFromParam(param)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await load((await params).id);
  if (!product) return { title: "Not found", robots: { index: false } };
  if (product.id === OCT7_ID) {
    return pageMeta({
      absoluteTitle: true,
      title: "Oct 7 by Raanae — Woody gourmand perfume · COD Pakistan",
      description: "Crisp apple and davana over rose, cedarwood, vanilla and tonka. Unisex, rich and intense. Free delivery and cash on delivery across Pakistan.",
      path: productHref(product.id),
    });
  }
  return pageMeta({ title: product.name, description: product.description.slice(0, 154), path: productHref(product.id) });
}

export default async function ProductPage({ params }: Props) {
  const product = await load((await params).id);
  if (!product) notFound();

  const [copy, rating] = await Promise.all([getContent(), getRatingSummary(product.id)]);
  const isOct7 = product.id === OCT7_ID;
  const facts = factsFor(product.id);

  const rows = [
    ["Family", facts?.family],
    ["For", facts?.audience],
    ["Strength", facts?.intensity],
    ["Top", isOct7 ? copy.topTitle : product.notes.top],
    ["Heart", isOct7 ? copy.heartTitle : product.notes.heart],
    ["Base", isOct7 ? copy.baseTitle : product.notes.base],
    ["Size", facts?.sizeMl ? `${facts.sizeMl} ml` : null],
    ["Oil", facts?.concentration],
    ["Collection", isOct7 ? "Chapter One" : product.category],
  ].filter((r): r is [string, string] => Boolean(r[1]));

  const seo = {
    ...product,
    description: isOct7 ? copy.heroText : product.description,
    longDescription: isOct7 ? copy.heroText : product.longDescription,
    preorderEnabled: false,
  };

  return (
    <StoreShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(productJsonLd(seo, product.photos.map((p) => p.src), rating)) }}
      />
      <section className="product" aria-label={product.name}>
        <div className="wrap product-grid">
          <div className="gallery-side">
            <ProductGallery photos={product.photos} name={product.name} />
          </div>
          <div className="panel stack-s">
            <h1>{product.name}</h1>
            <a className="rating" href="#reviews">
              {rating.count > 0 ? (
                <>
                  <Stars value={rating.average} />
                  <span>{rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? "review" : "reviews"}</span>
                </>
              ) : (
                <span className="text-link">Be the first to review</span>
              )}
            </a>
            <BuyBox product={product} />
            <p style={{ marginTop: 28 }}>{isOct7 ? copy.productText : product.longDescription || product.description}</p>
            <dl className="facts">
              {rows.map(([label, value]) => (
                <div key={label}><dt className="mono">{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {isOct7 && (
        <section className="section ink" aria-labelledby="notes-title">
          <div className="wrap split top">
            <h2 id="notes-title" className="title">What it <em className="turn">smells like.</em></h2>
            <div>
              {notesFrom(copy).map((n) => (
                <div className="note" key={n.layer}>
                  <span className="mono muted">{n.layer}</span>
                  <div className="stack-s"><h3 className="sub">{n.title}</h3><p className="muted">{n.body}</p></div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="wear-title">
        <div className="wrap">
          <h2 id="wear-title" className="title" style={{ marginBottom: 48 }}>How to <em className="turn">wear it.</em></h2>
          <div className="three">
            {HOW_TO_WEAR.map((s) => (
              <div key={s.title} className="stack-s"><h3 className="sub">{s.title}</h3><p className="muted">{s.body}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section bone" id="reviews" aria-labelledby="reviews-title">
        <div className="wrap"><ReviewSection productId={product.id} /></div>
      </section>

      <section className="section" aria-labelledby="faq-title">
        <div className="wrap split top">
          <div className="stack">
            <h2 id="faq-title" className="title">Before you <em className="turn">order.</em></h2>
            <p>Something else? <Link className="text-link" href="/pages/contact">Ask us</Link>.</p>
          </div>
          <Faq items={copy.faqs} />
        </div>
      </section>
    </StoreShell>
  );
}
