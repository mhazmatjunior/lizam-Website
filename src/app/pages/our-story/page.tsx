import Image from "next/image";
import Link from "next/link";
import StoreShell from "@/app/components/StoreShell";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/page-meta";
import { OCT7_HREF } from "@/data/store";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "Our story",
  description: "Why our first fragrance is called Oct 7: the day our vision became real, and what it asks of us. Dignity, resilience and hope.",
  path: "/pages/our-story",
});

export default async function OurStoryPage() {
  const copy = await getContent();
  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap split">
          <h1 className="display">Our <em className="turn">story.</em></h1>
          <div className="print">
            <Image src="/oct7/story.webp" alt="Two hands holding a small olive branch against a stone wall" width={614} height={768} priority sizes="(max-width: 860px) 90vw, 42vw" />
          </div>
        </div>
      </section>

      <section className="section bone" aria-labelledby="means-title">
        <div className="wrap split top">
          <h2 id="means-title" className="title">What Oct 7 <em className="turn">means.</em></h2>
          <p className="prose pre">{copy.storyLong}</p>
        </div>
      </section>

      {/* Appears once the founder adds their letter in the admin (Site text). */}
      {copy.founderLetter && (
        <section className="section ink" aria-labelledby="letter-title">
          <div className="wrap split top">
            <div className="stack">
              <h2 id="letter-title" className="title">A letter from <em className="turn">the founder.</em></h2>
              {copy.founderPhoto && (
                <Image src={copy.founderPhoto} alt={copy.founderName ? `${copy.founderName}, founder of Raanae` : "The founder of Raanae"} width={800} height={1000} sizes="(max-width: 860px) 90vw, 42vw" style={{ width: "100%", height: "auto", aspectRatio: "4 / 5", objectFit: "cover" }} />
              )}
            </div>
            <div className="stack">
              <p className="prose pre">{copy.founderLetter}</p>
              {copy.founderName && <p className="sub">{copy.founderName}</p>}
            </div>
          </div>
        </section>
      )}

      <section className="section" aria-label="Our promises">
        <div className="wrap two">
          <div className="stack-s">
            <h2 className="sub">We share the profit</h2>
            <p className="prose muted">{copy.profitText}</p>
          </div>
          <div className="stack-s">
            <h2 className="sub">No harmful chemicals</h2>
            <p className="prose muted">{copy.cleanText}</p>
          </div>
        </div>
        <div className="wrap btn-row" style={{ marginTop: 64 }}>
          <Link href={OCT7_HREF} className="btn">Shop Oct 7</Link>
          <Link href="/pages/whats-your-date" className="btn line">What’s your date?</Link>
        </div>
      </section>
    </StoreShell>
  );
}
