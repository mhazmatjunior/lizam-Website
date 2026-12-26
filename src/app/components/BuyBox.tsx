"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { trackViewItem } from "@/lib/analytics";
import { useStickyBuyBar } from "@/lib/use-sticky-buy-bar";
import { OCT7_ID, TRUST_BAR, WHATSAPP_ORDER_TEXT, whatsappMessage } from "@/data/store";
import type { StoreProduct } from "@/lib/storefront";
import { Price } from "./store-ui";

/**
 * Price, quantity, Add to bag, WhatsApp and the sticky mobile bar.
 * `children` sit between the price and the buttons.
 */
export default function BuyBox({ product, children, moreHref }: {
  product: Pick<StoreProduct, "id" | "name" | "price" | "offer" | "stock" | "category" | "photos">;
  children?: React.ReactNode;
  moreHref?: string;
}) {
  const { addToCart, isCartOpen } = useCart();
  const { shown, ctaVisible, ctaRef } = useStickyBuyBar(isCartOpen);
  const [qty, setQty] = useState(1);
  const soldOut = product.stock <= 0;

  const viewed = useRef(false);
  useEffect(() => {
    if (viewed.current) return;
    viewed.current = true;
    trackViewItem({ id: product.id, name: product.name, price: product.price });
  }, [product]);

  const add = () => addToCart(
    { id: product.id, name: product.name, price: product.price, offer: product.offer, category: product.category, image: product.photos[0]?.src },
    qty,
  );
  const orderText = product.id === OCT7_ID ? WHATSAPP_ORDER_TEXT : `Assalam o Alaikum, I’d like to order ${product.name} by Raanae.`;

  return (
    <div className="stack-s buy" data-cta={ctaVisible ? "visible" : undefined}>
      <Price price={product.price} offer={product.offer} />
      {children}
      <div className="buy-row">
        <div className="qty" role="group" aria-label="Quantity">
          <button type="button" onClick={() => setQty(qty - 1)} disabled={qty <= 1} aria-label="One fewer">−</button>
          <span aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty(qty + 1)} disabled={qty >= 10} aria-label="One more">+</button>
        </div>
        <button ref={ctaRef} type="button" className="btn" onClick={add} disabled={soldOut}>
          {soldOut ? "Sold out" : "Add to bag"}
        </button>
      </div>
      <a className="btn line wide" href={whatsappMessage(orderText)} target="_blank" rel="noopener noreferrer">
        Order on WhatsApp
      </a>
      <ul className="trust mono muted" aria-label="Delivery, payment and returns" style={{ marginTop: 20 }}>
        {TRUST_BAR.map((t) => <li key={t}>{t}</li>)}
      </ul>
      {moreHref && <Link className="text-link" href={moreHref} style={{ display: "inline-flex", alignItems: "center", minHeight: 44 }}>See photos and full details</Link>}
      <div className={`sticky-buy${shown && !soldOut ? " on" : ""}`} aria-hidden={!shown}>
        <div>
          <span>{product.name}</span>
          <Price price={product.price} qty={qty} />
        </div>
        <button type="button" className="btn" onClick={add} tabIndex={shown ? 0 : -1}>Add to bag</button>
      </div>
    </div>
  );
}
