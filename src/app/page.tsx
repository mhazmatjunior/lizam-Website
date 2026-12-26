import Image from "next/image";
import Link from "next/link";
import StoreShell from "./components/StoreShell";
import BuyBox from "./components/BuyBox";
import { Faq, Stars } from "./components/store-ui";
import { getContent } from "@/lib/content";
import { getRatingSummary } from "@/lib/seo";
import { getStoreProduct, getTopReviews } from "@/lib/storefront";
import { pageMeta } from "@/lib/page-meta";
import { HOW_TO_WEAR, OCT7_HREF, OCT7_ID, OCT7_PHOTOS, notesFrom } from "@/data/store";

// Served from cache and refreshed every minute, or at once after an admin edit.
export const revalidate = 60;

export const metadata = pageMeta({
  absoluteTitle: true,
  title: "Raanae — Oct 7, fragrance for the ones building something",
  description: "Meet Oct 7, the first fragrance from Raanae. A sweet, powdery woody gourmand, made in Pakistan. Free delivery and cash on delivery nationwide.",
  path: "/",
});

export default async function Home() {
  // The page still renders, without the price block, if the catalogue is down.
  const [copy, product, rating, reviews] = await Promise.all([
    getContent(),
    getStoreProduct(OCT7_ID).catch(() => null),
    getRatingSummary(OCT7_ID),
    getTopReviews(OCT7_ID),
  ]);
  const photos = product?.photos.length ? product.photos : OCT7_PHOTOS;
  const second = photos[1] ?? photos[0];

  return (

      <StoreShell>
        {copy.announcement && <p className="announce mono">{copy.announcement}</p>}

        <section className="hero" aria-labelledby="hero-title">
          <div className="wrap split">
            <div className="stack">
              <h1 id="hero-title" className="display">The new <em className="turn">Oct&nbsp;7.</em></h1>
              <p className="prose" style={{ maxWidth: "46ch" }}>{copy.heroText}</p>
              <div className="btn-row">
                <Link href={OCT7_HREF} className="btn">Shop Oct 7</Link>
                <Link href="/#notes" className="btn line">See the notes</Link>
              </div>
            </div>
            <div className="print">
              <Image src={photos[0].src} alt={photos[0].alt} width={1100} height={1375} priority sizes="(max-width: 860px) 90vw, 42vw" />
            </div>
          </div>
        </section>

        <section className="section bone" id="shop" aria-labelledby="shop-title">
          <div className="wrap split">
            <div className="print">
              <Image src={second.src} alt={second.alt} width={1100} height={1375} sizes="(max-width: 860px) 90vw, 45vw" />
            </div>
            <div className="stack">
              <h2 id="shop-title" className="title">Oct 7</h2>
              <p className="prose">{copy.productText}</p>
              {product && (
                <BuyBox product={product} moreHref={OCT7_HREF}>
                  {rating.count > 0 && (
                    <Link className="rating" href={`${OCT7_HREF}#reviews`}>
                      <Stars value={rating.average} />
                      <span>{rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? "review" : "reviews"}</span>
                    </Link>
                  )}
                </BuyBox>
              )}
              {!product && <Link href={OCT7_HREF} className="btn">See Oct 7</Link>}
            </div>
          </div>
        </section>

        <section className="ink bleed" id="notes" aria-labelledby="notes-title" style={{ scrollMarginTop: 76 }}>
          <div className="bleed-photo">
            <Image src="/oct7/atomizer.webp" alt="Fine mist leaving the gold atomizer of Oct 7" fill sizes="(max-width: 860px) 100vw, 50vw" />
          </div>
          <div className="section">
            <h2 id="notes-title" className="title" style={{ marginBottom: 40 }}>What it <em className="turn">smells like.</em></h2>
            {notesFrom(copy).map((n) => (
              <div className="note" key={n.layer}>
                <span className="mono muted">{n.layer}</span>
                <div className="stack-s">
                  <h3 className="sub">{n.title}</h3>
                  <p className="muted">{n.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="section" aria-labelledby="wear-title">
          <div className="wrap split top">
            <div>
              <h2 id="wear-title" className="title" style={{ marginBottom: 40 }}>How to <em className="turn">wear it.</em></h2>
              {HOW_TO_WEAR.map((s, i) => (
                <div className="note" key={s.title}>
                  <span className="mono muted">{i + 1}</span>
                  <div className="stack-s">
                    <h3 className="sub">{s.title}</h3>
                    <p className="muted">{s.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="two">
              <div className="print"><Image src="/oct7/wear-her.webp" alt="A woman spraying Oct 7 on her wrist at a wooden table" width={614} height={768} sizes="(max-width: 860px) 45vw, 24vw" /></div>
              <div className="print" style={{ marginTop: 56 }}><Image src="/oct7/wear-him.webp" alt="A man in black spraying Oct 7 on his wrist" width={714} height={893} sizes="(max-width: 860px) 45vw, 24vw" /></div>
            </div>
          </div>
        </section>

        <section className="section ink cover" aria-labelledby="story-title">
          <Image src="/oct7/story-wide.webp" alt="" fill sizes="100vw" />
          <div className="wrap">
            <div className="stack" style={{ maxWidth: 680 }}>
              <h2 id="story-title" className="title">The day it <em className="turn">became real.</em></h2>
              <p className="prose pre">{copy.storyShort}</p>
              <Link href="/pages/our-story" className="btn">Read our story</Link>
            </div>
          </div>
        </section>

        <section className="section bone" aria-labelledby="date-title">
          <div className="wrap split">
            <h2 id="date-title" className="title">What’s <em className="turn">your date?</em></h2>
            <div className="stack">
              <p className="prose">{copy.dateText}</p>
              <Link href="/pages/whats-your-date" className="btn">Share your date</Link>
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="reviews-title">
          <div className="wrap">
            <h2 id="reviews-title" className="title" style={{ marginBottom: 48 }}>From people <em className="turn">who wear it.</em></h2>
            {reviews.length > 0 ? (
              <div className="three">
                {reviews.map((r) => (
                  <article key={r.id} className="stack-s">
                    <Stars value={r.rating} />
                    {r.title && <h3 className="sub">{r.title}</h3>}
                    <p>{r.body}</p>
                    <p className="muted">{r.author}{r.verified && ", verified buyer"}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="prose">No reviews yet. If you own a bottle, yours could be the first.</p>
            )}
            <Link href={`${OCT7_HREF}#reviews`} className="btn line" style={{ marginTop: 48 }}>
              {reviews.length > 0 ? "Read or write a review" : "Write a review"}
            </Link>
          </div>
        </section>

        <section className="section bone" aria-labelledby="faq-title">
          <div className="wrap split top">
            <h2 id="faq-title" className="title">Before you <em className="turn">order.</em></h2>
            <Faq items={copy.faqs} />
          </div>
        </section>
      </StoreShell>

  );
}
