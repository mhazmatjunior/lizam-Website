"use client";

import { useState } from "react";
import { uploadPhoto } from "./upload-photo";

type Photo = { src: string; alt: string };

const btn = "px-3 min-h-9 text-xs border border-white/15 rounded-lg text-white/80 hover:text-gold hover:border-gold/40 disabled:opacity-30";

/** Shop photos for one product: add, describe, reorder, remove. */
export default function PhotoEditor({ photos, onChange }: { photos: Photo[]; onChange: (p: Photo[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    const next = [...photos];
    try {
      for (const f of Array.from(files)) next.push({ src: await uploadPhoto(f), alt: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "The photo did not upload.");
    }
    onChange(next);
    setBusy(false);
  };

  const move = (i: number, by: number) => {
    const next = [...photos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };

  return (
    <div className="rounded-xl border border-white/10 p-4 space-y-4">
      <p className="text-sm text-white/80">Shop photos. The first one shows on the home page and in the bag.</p>
      {photos.map((p, i) => (
        <div key={p.src} className="flex gap-3">
          <img src={p.src} alt="" className="w-16 h-20 object-cover shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <input
              value={p.alt}
              onChange={(e) => onChange(photos.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
              placeholder="Describe the photo for people who can’t see it"
              aria-label={`Description of photo ${i + 1}`}
              className="w-full bg-white/[0.02] border border-white/10 focus:border-gold/30 rounded-lg px-3 py-2 text-xs text-white outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} disabled={i === 0} onClick={() => move(i, -1)}>Move up</button>
              <button type="button" className={btn} disabled={i === photos.length - 1} onClick={() => move(i, 1)}>Move down</button>
              <button type="button" className={btn} onClick={() => onChange(photos.filter((_, j) => j !== i))}>Remove</button>
            </div>
          </div>
        </div>
      ))}
      <label className="block text-xs text-white/70">
        Add photos
        <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { add(e.target.files); e.target.value = ""; }} className="block mt-2 text-white/70" />
      </label>
      {busy && <p className="text-xs text-white/60">Uploading…</p>}
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
