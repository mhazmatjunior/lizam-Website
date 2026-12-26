"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Star, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Stars } from "./store-ui";

interface Review {
  id: number;
  authorName: string;
  rating: number;
  title: string | null;
  body: string | null;
  photos: string[];
  isVerified: boolean;
  createdAt: string;
}

interface Summary {
  average: number;
  count: number;
  distribution: Record<string, number>;
}

const MAX_PHOTOS = 3;

// The host rejects request bodies over ~4.5 MB with a plain-text "Request
// Entity Too Large" page, and two straight-off-the-camera phone photos are
// already past that. So photos are shrunk in the browser before upload.
const PHOTO_MAX_EDGE = 1600;
const PHOTO_QUALITY = 0.82;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

/** Downscales an image to a JPEG. Falls back to the original if the browser cannot decode it. */
async function shrinkPhoto(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, PHOTO_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    // JPEG has no transparency; without this a transparent PNG turns black.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", PHOTO_QUALITY));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Pick a rating. Radio buttons, so it works from the keyboard. */
const StarPicker = ({ value, onPick }: { value: number; onPick: (n: number) => void }) => (
  <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
    <legend className="mono" style={{ marginBottom: 8 }}>Your rating</legend>
    <div style={{ display: "flex" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} style={{ display: "grid", placeItems: "center", width: 44, height: 44, cursor: "pointer" }}>
          <input type="radio" name="rating" className="sr-only peer" checked={value === n} onChange={() => onPick(n)} aria-label={`${n} star${n > 1 ? "s" : ""}`} />
          <Star className="w-7 h-7 peer-focus-visible:outline-2" strokeWidth={1.25} fill={n <= value ? "currentColor" : "none"} aria-hidden="true" />
        </label>
      ))}
    </div>
  </fieldset>
);

export default function ReviewSection({ productId }: { productId: number }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<Summary>({ average: 0, count: 0, distribution: {} });
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);

  // Form state
  const [rating, setRating] = useState(0);
  const [authorName, setAuthorName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [orderId, setOrderId] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Full-size photo viewer. Holds the whole photo list so arrows can step
  // through one reviewer's images without closing.
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number; author: string } | null>(null);

  // Escape to close, arrows to move between photos.
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((l) => (l ? { ...l, index: (l.index + 1) % l.photos.length } : l));
      if (e.key === "ArrowLeft") setLightbox((l) => (l ? { ...l, index: (l.index - 1 + l.photos.length) % l.photos.length } : l));
    };
    window.addEventListener("keydown", onKey);
    // Stop the page scrolling behind the overlay.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [lightbox]);

  const load = async () => {
    try {
      const res = await fetch(`/api/reviews?productId=${productId}`);
      const data = await res.json();
      setReviews(data.reviews || []);
      if (data.summary) setSummary(data.summary);
    } catch {
      /* a failed load just shows the empty state */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [productId]);

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    setError(null);
    const next = [...photos, ...Array.from(files)].slice(0, MAX_PHOTOS);
    setPhotos(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rating < 1) return setError("Please choose a star rating.");
    if (!authorName.trim()) return setError("Please enter your name.");

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("productId", String(productId));
      fd.append("rating", String(rating));
      fd.append("authorName", authorName.trim());
      if (title.trim()) fd.append("title", title.trim());
      if (body.trim()) fd.append("body", body.trim());
      if (orderId.trim()) fd.append("orderId", orderId.trim());
      const shrunk = await Promise.all(photos.map(shrinkPhoto));
      if (shrunk.reduce((s, p) => s + p.size, 0) > MAX_UPLOAD_BYTES) {
        throw new Error("Your photos are too large. Please remove one or choose smaller images.");
      }
      shrunk.forEach((p) => fd.append("photos", p));

      const res = await fetch("/api/reviews", { method: "POST", body: fd });
      // Errors from the host itself (e.g. 413) come back as text, not JSON.
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.error ||
            (res.status === 413
              ? "Your photos are too large. Please remove one or choose smaller images."
              : "Could not submit your review. Please try again.")
        );
      }

      setSubmitted(true);
      setFormOpen(false);
      setRating(0); setAuthorName(""); setTitle(""); setBody(""); setOrderId(""); setPhotos([]);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const step = (dir: number) =>
    setLightbox((l) => (l ? { ...l, index: (l.index + dir + l.photos.length) % l.photos.length } : l));

  return (
    <div className="split top">
      <div className="stack">
        <h2 id="reviews-title" className="title">From people <em className="turn">who wear it.</em></h2>
        {summary.count > 0 && (
          <div className="stack-s" style={{ maxWidth: 340 }}>
            <p style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span className="sub">{summary.average.toFixed(1)}</span>
              <Stars value={summary.average} />
              <span>{summary.count} {summary.count === 1 ? "review" : "reviews"}</span>
            </p>
            {[5, 4, 3, 2, 1].map((star) => {
              const n = summary.distribution?.[String(star)] || 0;
              return (
                <div key={star} style={{ display: "grid", gridTemplateColumns: "64px 1fr 28px", gap: 12, alignItems: "center" }}>
                  <span className="muted">{star} star</span>
                  <div className="bar"><i style={{ width: `${(n / summary.count) * 100}%` }} /></div>
                  <span className="muted">{n}</span>
                </div>
              );
            })}
          </div>
        )}
        {submitted ? (
          <p role="status">Thank you. Your review will appear once we’ve checked it.</p>
        ) : (
          !formOpen && <button type="button" className="btn" onClick={() => setFormOpen(true)}>Write a review</button>
        )}
      </div>

      <div className="stack">
        {formOpen && (
          <form onSubmit={submit} className="box stack">
            <div className="sum" style={{ alignItems: "center" }}>
              <h3 className="sub">Your review</h3>
              <button type="button" className="plain text-link" onClick={() => setFormOpen(false)}>Cancel</button>
            </div>
            <StarPicker value={rating} onPick={(n) => { setRating(n); setError(null); }} />
            <div className="field">
              <label htmlFor="rv-name">Your name</label>
              <input id="rv-name" type="text" autoComplete="name" value={authorName} onChange={(e) => setAuthorName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="rv-title">Headline (optional)</label>
              <input id="rv-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="rv-body">Your review (optional)</label>
              <textarea id="rv-body" value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="rv-photos">Photos (optional, up to {MAX_PHOTOS})</label>
              {photos.length < MAX_PHOTOS && (
                <input id="rv-photos" type="file" accept="image/jpeg,image/png,image/webp" multiple style={{ minHeight: 44 }} onChange={(e) => addPhotos(e.target.files)} />
              )}
              {photos.map((p, i) => (
                <p key={`${p.name}-${i}`} className="sum" style={{ alignItems: "center" }}>
                  <span style={{ overflowWrap: "anywhere" }}>{p.name}</span>
                  <button type="button" className="plain text-link" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}>Remove</button>
                </p>
              ))}
            </div>
            <div className="field">
              <label htmlFor="rv-order">Order number (optional)</label>
              <input id="rv-order" type="text" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="OCT-1787234049226" />
              <p className="hint">Add it and we’ll mark you as a verified buyer.</p>
            </div>
            {error && <p className="err" role="alert">{error}</p>}
            <button type="submit" className="btn" disabled={submitting}>{submitting ? "Sending…" : "Send review"}</button>
            <p className="hint">We check every review before it appears.</p>
          </form>
        )}

        {loading && <p className="muted">Loading reviews…</p>}
        {!loading && reviews.length === 0 && !formOpen && <p>No reviews yet. If you own a bottle, yours could be the first.</p>}
        {reviews.map((r) => (
          <article key={r.id} className="stack-s" style={{ borderTop: "1px solid var(--rule)", paddingTop: 24 }}>
            <Stars value={r.rating} />
            {r.title && <h3 className="sub">{r.title}</h3>}
            {r.body && <p>{r.body}</p>}
            <p className="muted">{r.authorName}{r.isVerified && ", verified buyer"}</p>
            {r.photos.length > 0 && (
              <div className="btn-row">
                {r.photos.map((src, i) => (
                  <button key={src} type="button" className="plain" onClick={() => setLightbox({ photos: r.photos, index: i, author: r.authorName })} aria-label={`Open photo ${i + 1} from ${r.authorName}`}>
                    <img src={src} alt={`Photo ${i + 1} from ${r.authorName}’s review`} loading="lazy" width={96} height={120} style={{ width: 96, height: 120, objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {lightbox && createPortal(
        <div className="store overlay">
          <div role="dialog" aria-modal="true" aria-label={`Photo from ${lightbox.author}`} onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(15,13,10,.95)", display: "grid", placeItems: "center", padding: 24 }}>
            <img src={lightbox.photos[lightbox.index]} alt={`From ${lightbox.author}’s review`} onClick={(e) => e.stopPropagation()} style={{ maxWidth: "100%", maxHeight: "calc(100dvh - 48px)", objectFit: "contain" }} />
            <button type="button" autoFocus className="g-btn" style={{ top: 0, right: 0 }} aria-label="Close" onClick={() => setLightbox(null)}><X className="w-5 h-5" /></button>
            {lightbox.photos.length > 1 && (
              <>
                <button type="button" className="g-btn" style={{ left: 0, top: "50%" }} aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); step(-1); }}><ChevronLeft className="w-5 h-5" /></button>
                <button type="button" className="g-btn" style={{ right: 0, top: "50%" }} aria-label="Next photo" onClick={(e) => { e.stopPropagation(); step(1); }}><ChevronRight className="w-5 h-5" /></button>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
