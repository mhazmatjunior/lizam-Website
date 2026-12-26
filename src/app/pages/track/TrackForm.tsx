"use client";

import { useState } from "react";
import { whatsappMessage } from "@/data/store";

interface Result { ref: string; placed: string; updated: string; label: string; detail: string }

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function TrackForm() {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<Result[] | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setOrders(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOrders(data.orders);
    } catch (err) {
      setError((err instanceof Error && err.message) || "We could not check that just now. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <form onSubmit={submit} className="stack-s">
        <div className="field">
          <label htmlFor="track-query">Order number or mobile number</label>
          <input id="track-query" value={query} onChange={(e) => setQuery(e.target.value)} required maxLength={60} placeholder="OCT-1787234049226 or 0300 1234567" />
        </div>
        <button className="btn" disabled={busy}>{busy ? "Checking…" : "Check status"}</button>
      </form>
      <div aria-live="polite" className="stack">
        {error && <p className="err">{error}</p>}
        {orders?.map((o) => (
          <div key={o.ref + o.placed} className="box stack-s">
            <p className="mono muted">Order {o.ref}</p>
            <h2 className="sub">{o.label}</h2>
            <p>{o.detail}</p>
            <p className="muted">Ordered {day(o.placed)}. Last update {day(o.updated)}.</p>
          </div>
        ))}
        {orders?.length === 0 && (
          <p>
            We can’t find an order with that. Check the number, or{" "}
            <a className="text-link" href={whatsappMessage("Assalam o Alaikum, I need help finding my order.")} target="_blank" rel="noopener noreferrer">message us on WhatsApp</a>.
          </p>
        )}
      </div>
    </div>
  );
}
