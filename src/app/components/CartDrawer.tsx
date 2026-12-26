"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart } from "@/context/CartContext";
import { OCT7_HREF } from "@/data/store";
import { Price } from "./store-ui";

export default function CartDrawer() {
  const { cart, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart, subtotal } = useCart();
  const panel = useRef<HTMLDivElement>(null);

  // Keyboard: focus moves in, stays in, and returns to what opened the bag.
  useEffect(() => {
    if (!isCartOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setIsCartOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>("a, button:not(:disabled)");
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;
  const close = () => setIsCartOpen(false);

  return (
    <div className="store overlay">
      <div className="drawer-back" onClick={close} />
      <div ref={panel} className="drawer" role="dialog" aria-modal="true" aria-label="Your bag">
        <div className="sum" style={{ alignItems: "center", borderBottom: "1px solid var(--rule)" }}>
          <h2 className="sub">Your bag</h2>
          <button type="button" className="plain mono" onClick={close}>Close</button>
        </div>
        <div className="items">
          {cart.length === 0 && (
            <div className="stack">
              <p>There’s nothing in your bag yet.</p>
              <Link className="btn" href={OCT7_HREF} onClick={close}>See Oct 7</Link>
            </div>
          )}
          {cart.map((item) => (
            <div key={item.id} className="bag-item">
              <Image src={item.image} alt="" width={184} height={230} />
              <div className="stack-s">
                <h3 className="sub">{item.name}</h3>
                <Price price={item.price} offer={item.offer} qty={item.quantity} />
                <div className="sum" style={{ alignItems: "center" }}>
                  <div className="qty" role="group" aria-label={`Quantity of ${item.name}`}>
                    <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="One fewer">−</button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label="One more">+</button>
                  </div>
                  <button type="button" className="plain text-link" onClick={() => removeFromCart(item.id)}>Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {cart.length > 0 && (
          <div className="stack-s" style={{ borderTop: "1px solid var(--rule)" }}>
            <p className="sum"><span>Subtotal</span><span className="price"><span className="now">Rs {subtotal.toLocaleString("en-US")}</span></span></p>
            <Link href="/checkout" className="btn wide" onClick={close}>Checkout</Link>
          </div>
        )}
      </div>
    </div>
  );
}
