import Link from "next/link";
import StoreShell from "./StoreShell";
import { POLICY_UPDATED, unconfirmedFields } from "@/data/legal";

/** Shared shell for the policy pages. Server components only. */
export default function LegalPage({
  eyebrow,
  title,
  intro,
  updated = POLICY_UPDATED,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: React.ReactNode;
  /** This page's own revision date, where it differs from the site-wide one. */
  updated?: string;
  children: React.ReactNode;
}) {
  // Values the client still has to supply. Shown only in development so the
  // gap is impossible to miss while working, and never leaks to a customer.
  const unconfirmed = process.env.NODE_ENV === "production" ? [] : unconfirmedFields();

  return (
    <StoreShell>
      <section className="hero">
        <div className="wrap policy">
          <div className="narrow stack">
            <p className="mono muted">{eyebrow}</p>
            <h1 className="title">{title}</h1>
            <p className="muted">Last updated {updated}</p>
            {intro && <div className="prose">{intro}</div>}
            {unconfirmed.length > 0 && (
              <p className="box">
                Development notice, not shown to customers. Still placeholders in src/data/legal.ts: {unconfirmed.join(", ")}.
              </p>
            )}
          </div>
          <article className="narrow" style={{ marginTop: 64, display: "grid", gap: 56 }}>{children}</article>
        </div>
      </section>
    </StoreShell>
  );
}

/** A numbered top-level clause. */
export function Section({ n, title, children }: { n?: number; title: string; children: React.ReactNode }) {
  return (
    <section className="stack-s">
      <h2 className="sub">{n !== undefined && `${n}. `}{title}</h2>
      <div className="stack-s">{children}</div>
    </section>
  );
}

/** A sub-heading inside a clause. */
export function SubHeading({ children }: { children: React.ReactNode }) {
  return <h3 style={{ fontSize: 20, paddingTop: 12 }}>{children}</h3>;
}

export function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="stack-s" style={{ listStyle: "disc", paddingLeft: 22 }}>
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

/** Ordered steps, used for the complaint-handling stages. */
export function Steps({ items }: { items: Array<{ title: string; body: React.ReactNode; meta?: string }> }) {
  return (
    <ol className="stack">
      {items.map((step, i) => (
        <li key={i} className="box stack-s">
          <h3 style={{ fontSize: 20 }}>{i + 1}. {step.title}</h3>
          {step.meta && <p className="muted">{step.meta}</p>}
          <div>{step.body}</div>
        </li>
      ))}
    </ol>
  );
}

/** Highlighted aside for the points a customer must not miss. */
export function Callout({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="box bone stack-s">
      {title && <h3 style={{ fontSize: 20 }}>{title}</h3>}
      <div>{children}</div>
    </div>
  );
}

/** Inline link styled for body copy. */
export function PolicyLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href}>{children}</Link>;
}
