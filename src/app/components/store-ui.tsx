import { OFFER_LABEL, type Content } from "@/data/store";

const rs = (n: number) => `Rs ${Number(n).toLocaleString("en-US")}`;

/** Selling price, with the full price struck through while a discount runs. */
export function Price({ price, offer, qty = 1 }: { price: number; offer?: { listPrice: number; percent: number }; qty?: number }) {
  return (
    <p className="price">
      {offer && <s><span className="sr-only">Full price </span>{rs(offer.listPrice * qty)}</s>}
      <span className="now">{offer && <span className="sr-only">Now </span>}{rs(price * qty)}</span>
      {offer && <span className="offer">{OFFER_LABEL} · {offer.percent}% off</span>}
    </p>
  );
}

const Star = ({ filled }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" strokeWidth="1.5" fill={filled ? "currentColor" : "none"}>
    <path d="m12 2.6 2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.5l-6 3.4 1.3-6.7-5-4.6 6.8-.8z" />
  </svg>
);

/** Partly filled for averages, so 4.5 never looks like a perfect 5. */
export function Stars({ value }: { value: number }) {
  return (
    <span className="stars" role="img" aria-label={`${value} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((n) => {
        const part = Math.min(1, Math.max(0, value - n));
        return <span key={n}><Star />{part > 0 && <span className="part" style={{ width: `${part * 100}%` }}><Star filled /></span>}</span>;
      })}
    </span>
  );
}

export function Faq({ items }: { items: Content["faqs"] }) {
  return (
    <div className="faq">
      {items.filter((f) => f.q && f.a).map((f) => (
        <details key={f.q}>
          <summary>{f.q}</summary>
          <p className="pre">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
