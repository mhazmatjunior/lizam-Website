"use client";

import { useEffect, useState } from "react";
import type { Content, Founder } from "@/data/store";
import { uploadPhoto } from "../upload-photo";

type TextKey = { [K in keyof Content]: Content[K] extends string ? K : never }[keyof Content];

const GROUPS: Array<{ title: string; fields: Array<{ key: TextKey; label: string; long?: boolean }> }> = [
  { title: "Home and product page", fields: [
    { key: "announcement", label: "Announcement bar (empty hides it)" },
    { key: "heroText", label: "Text under “The new Oct 7.”", long: true },
    { key: "productText", label: "Product introduction", long: true },
    { key: "storyShort", label: "Story, short version", long: true },
  ] },
  { title: "Fragrance notes", fields: [
    { key: "topTitle", label: "Top notes" }, { key: "topText", label: "Top notes, description", long: true },
    { key: "heartTitle", label: "Heart notes" }, { key: "heartText", label: "Heart notes, description", long: true },
    { key: "baseTitle", label: "Base notes" }, { key: "baseText", label: "Base notes, description", long: true },
  ] },
  { title: "Our story page", fields: [
    { key: "storyLong", label: "What Oct 7 means", long: true },
    { key: "profitText", label: "Profit-sharing promise", long: true },
    { key: "cleanText", label: "No harmful chemicals", long: true },
    { key: "founderName", label: "Founder’s name" },
    { key: "founderLetter", label: "Founder’s letter (the section appears once this is filled in)", long: true },
  ] },
  { title: "What’s your date?", fields: [{ key: "dateText", label: "Introduction", long: true }] },
];

const FOUNDER_FIELDS: Array<{ key: Exclude<keyof Founder, "photo">; label: string; long?: boolean }> = [
  { key: "name", label: "Name" }, { key: "business", label: "Business" }, { key: "date", label: "Date" },
  { key: "instagram", label: "Instagram link (https://…)" }, { key: "story", label: "Two-line story", long: true },
];

const input = "w-full bg-white/[0.03] border border-white/15 focus:border-gold/50 rounded-xl px-4 py-3 text-sm text-white outline-none";
const button = "px-4 min-h-11 text-sm border border-white/15 rounded-xl text-white/80 hover:text-gold hover:border-gold/40";

function Text({ label, value, long, onChange }: { label: string; value: string; long?: boolean; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm text-white/70 space-y-2">
      <span className="block">{label}</span>
      {long ? <textarea rows={4} value={value} onChange={(e) => onChange(e.target.value)} className={input} /> : <input value={value} onChange={(e) => onChange(e.target.value)} className={input} />}
    </label>
  );
}

function PhotoInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [status, setStatus] = useState("");
  return (
    <div className="text-sm text-white/70 space-y-2">
      <label className="block">
        {label}
        <input
          type="file"
          accept="image/*"
          className="block mt-2"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setStatus("Uploading…");
            try { onChange(await uploadPhoto(file)); setStatus(""); } catch (err) { setStatus(err instanceof Error ? err.message : "The photo did not upload."); }
          }}
        />
      </label>
      {value && <div className="flex items-end gap-3"><img src={value} alt="" className="w-20 h-24 object-cover" /><button type="button" className={button} onClick={() => onChange("")}>Remove photo</button></div>}
      {status && <p>{status}</p>}
    </div>
  );
}

export default function ContentPage() {
  const [content, setContent] = useState<Content | null>(null);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => (d.content ? setContent(d.content) : setStatus(d.error || "Could not load the site text.")))
      .catch(() => setStatus("Could not load the site text."));
  }, []);

  if (!content) return <p className="text-white/60">{status || "Loading…"}</p>;

  const set = <K extends keyof Content>(key: K, value: Content[K]) => { setContent({ ...content, [key]: value }); setStatus(""); };

  const save = async () => {
    setSaving(true);
    const res = await fetch("/api/content", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(content) }).catch(() => null);
    const data = await res?.json().catch(() => ({}));
    setStatus(res?.ok ? "Saved. The shop is updated." : data?.error || "That did not save. Please try again.");
    setSaving(false);
  };

  return (
    <div className="space-y-10 max-w-3xl pb-24">
      <h1 className="text-4xl font-black">Site text</h1>
      {GROUPS.map((g) => (
        <section key={g.title} className="space-y-5">
          <h2 className="text-xl text-gold">{g.title}</h2>
          {g.fields.map((f) => <Text key={f.key} label={f.label} long={f.long} value={content[f.key]} onChange={(v) => set(f.key, v)} />)}
          {g.title === "Our story page" && <PhotoInput label="Founder’s photo" value={content.founderPhoto} onChange={(v) => set("founderPhoto", v)} />}
        </section>
      ))}

      <section className="space-y-5">
        <h2 className="text-xl text-gold">Featured founders</h2>
        {content.founders.map((f, i) => {
          const update = (patch: Partial<Founder>) => set("founders", content.founders.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="border border-white/10 rounded-xl p-5 space-y-4">
              {FOUNDER_FIELDS.map((x) => <Text key={x.key} label={x.label} long={x.long} value={f[x.key]} onChange={(v) => update({ [x.key]: v })} />)}
              <PhotoInput label="Photo" value={f.photo} onChange={(v) => update({ photo: v })} />
              <button type="button" className={button} onClick={() => set("founders", content.founders.filter((_, j) => j !== i))}>Remove {f.name || "founder"}</button>
            </div>
          );
        })}
        <button type="button" className={button} onClick={() => set("founders", [...content.founders, { name: "", business: "", date: "", story: "", instagram: "", photo: "" }])}>Add a founder</button>
      </section>

      <section className="space-y-5">
        <h2 className="text-xl text-gold">Questions and answers</h2>
        {content.faqs.map((f, i) => {
          const update = (patch: Partial<typeof f>) => set("faqs", content.faqs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
          return (
            <div key={i} className="border border-white/10 rounded-xl p-5 space-y-4">
              <Text label="Question" value={f.q} onChange={(q) => update({ q })} />
              <Text label="Answer" long value={f.a} onChange={(a) => update({ a })} />
              <button type="button" className={button} onClick={() => set("faqs", content.faqs.filter((_, j) => j !== i))}>Remove question</button>
            </div>
          );
        })}
        <button type="button" className={button} onClick={() => set("faqs", [...content.faqs, { q: "", a: "" }])}>Add a question</button>
      </section>

      <div className="sticky bottom-4 flex items-center gap-4 bg-black border border-white/15 rounded-2xl p-4">
        <button type="button" onClick={save} disabled={saving} className="btn-premium-gold px-6 min-h-11 rounded-xl text-sm font-bold">{saving ? "Saving…" : "Save changes"}</button>
        <p role="status" className="text-sm text-white/70">{status}</p>
      </div>
    </div>
  );
}
