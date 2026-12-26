import Image from "next/image";
import StoreShell from "@/app/components/StoreShell";
import MessageForm from "@/app/components/MessageForm";
import { getContent } from "@/lib/content";
import { pageMeta } from "@/lib/page-meta";

export const revalidate = 60;

export const metadata = pageMeta({
  title: "What’s your date?",
  description: "Oct 7 is ours. Tell us the day your business became real, and read the dates of other founders in Pakistan.",
  path: "/pages/whats-your-date",
});

export default async function WhatsYourDatePage() {
  const copy = await getContent();
  const founders = copy.founders.filter((f) => f.name && f.story);
  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap stack">
          <h1 className="display">What’s <em className="turn">your date?</em></h1>
          <p className="prose">{copy.dateText}</p>
          <a className="btn" href="#share">Share your date</a>
        </div>
      </section>

      {founders.length > 0 && (
        <section className="section ink" aria-labelledby="founders-title">
          <div className="wrap">
            <h2 id="founders-title" className="title" style={{ marginBottom: 48 }}>Their dates</h2>
            <div className="three">
              {founders.map((f) => (
                <article key={`${f.name}-${f.date}`} className="stack-s">
                  {f.photo && <Image src={f.photo} alt={`${f.name} of ${f.business}`} width={800} height={1000} sizes="(max-width: 860px) 90vw, 30vw" style={{ width: "100%", height: "auto", aspectRatio: "4 / 5", objectFit: "cover" }} />}
                  <p className="mono">{f.date}</p>
                  <h3 className="sub">{f.name}, {f.business}</h3>
                  <p className="muted">{f.story}</p>
                  {/^https:\/\//.test(f.instagram) && <a className="text-link" href={f.instagram} target="_blank" rel="noopener noreferrer">{f.name} on Instagram</a>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section bone" id="share" aria-labelledby="share-title">
        <div className="wrap split top">
          <div className="stack">
            <h2 id="share-title" className="title">Share <em className="turn">yours.</em></h2>
            <p className="prose muted">We read every one. If we’d like to feature you, we’ll message you on Instagram for a photo first.</p>
          </div>
          <MessageForm
            form="date"
            button="Send my date"
            done="Thank you. We have your date, and we’ll message you on Instagram if we feature it."
            fields={[
              { name: "name", label: "Your name", required: true },
              { name: "business", label: "Business name", required: true },
              { name: "instagram", label: "Instagram", required: true, placeholder: "@yourbusiness" },
              { name: "date", label: "Your date", required: true, placeholder: "e.g. 14 March 2023" },
              { name: "story", label: "What happened that day?", required: true, type: "textarea", placeholder: "Two or three lines is plenty" },
              { name: "consent", label: "Raanae may publish my name, business, date and story on this website and on Instagram.", required: true, type: "check" },
            ]}
          />
        </div>
      </section>
    </StoreShell>
  );
}
