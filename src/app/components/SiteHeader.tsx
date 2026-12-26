"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/context/CartContext";
import { NAV_LINKS } from "@/data/store";

const Logo = () => (
  <Image src="/oct7/logo.webp" alt="Raanae" width={302} height={480} sizes="48px" loading="eager" />
);

export default function SiteHeader() {
  const { itemsCount, setIsCartOpen } = useCart();
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = menuBtn.current;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>("a, button");
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [open]);

  return (
    <>
      <header className="head">
        <div className="head-in">
          <Link href="/" className="logo" aria-label="Raanae home"><Logo /></Link>
          <nav aria-label="Main">
            <ul>
              {NAV_LINKS.map((l) => (
                <li key={l.href}><Link href={l.href} className="tap mono">{l.label}</Link></li>
              ))}
            </ul>
          </nav>
          <div className="head-right">
            <button type="button" className="tap mono" onClick={() => setIsCartOpen(true)}>
              Bag ({itemsCount})
            </button>
            <button ref={menuBtn} type="button" className="tap mono menu-btn" aria-expanded={open} onClick={() => setOpen(true)}>
              Menu
            </button>
          </div>
        </div>
      </header>
      {open && (
        <div ref={panel} className="menu head" role="dialog" aria-modal="true" aria-label="Menu" style={{ position: "fixed" }}>
          <div className="menu-top">
            <Link href="/" className="logo" aria-label="Raanae home" onClick={() => setOpen(false)}><Logo /></Link>
            <button type="button" className="tap mono" onClick={() => setOpen(false)}>Close</button>
          </div>
          <ul>
            {[...NAV_LINKS, { href: "/pages/track", label: "Track order" }, { href: "/pages/contact", label: "Contact" }].map((l) => (
              <li key={l.href}><Link href={l.href} onClick={() => setOpen(false)}>{l.label}</Link></li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
