import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import { CONTENT_DEFAULTS, OCT7_ID, OCT7_PHOTOS, type Content, type Photo } from "@/data/store";

// Founder-editable text and photos, kept in app_settings as JSON. Anything not
// saved there falls back to the defaults in src/data/store.ts.

const CONTENT_KEY = "content";
const PHOTOS_KEY = "photos";

async function readSetting(key: string): Promise<Record<string, unknown>> {
  const { data, error } = await supabaseAdmin.from("app_settings").select("value").eq("key", key).maybeSingle();
  if (error || !data || typeof data.value !== "object" || data.value === null) return {};
  return data.value as Record<string, unknown>;
}

async function writeSetting(key: string, value: unknown): Promise<string | null> {
  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  return error ? error.message : null;
}

/** Keeps only known fields of the right shape, trimmed. */
function clean(input: Record<string, unknown>): Partial<Content> {
  const out: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(CONTENT_DEFAULTS)) {
    const value = input[key];
    if (typeof fallback === "string") {
      if (typeof value === "string") out[key] = value.trim().slice(0, 6000);
      continue;
    }
    if (!Array.isArray(value)) continue;
    const fields = key === "faqs" ? ["q", "a"] : ["name", "business", "date", "story", "instagram", "photo"];
    out[key] = value.slice(0, 60).map((row) =>
      Object.fromEntries(fields.map((f) => [f, String((row as Record<string, unknown>)?.[f] ?? "").trim().slice(0, 2000)]))
    );
  }
  return out as Partial<Content>;
}

export const getContent = cache(async (): Promise<Content> => ({
  ...CONTENT_DEFAULTS,
  ...clean(await readSetting(CONTENT_KEY)),
}));

export const saveContent = (input: Record<string, unknown>) => writeSetting(CONTENT_KEY, clean(input));

export async function readPhotoMap(): Promise<Record<string, Photo[]>> {
  return (await readSetting(PHOTOS_KEY)) as Record<string, Photo[]>;
}

/** Gallery for a product: the founder's photos, else ours for Oct 7, else its one image. */
export function photosFor(map: Record<string, Photo[]>, id: number, image: string, name: string): Photo[] {
  const saved = map[String(id)];
  if (Array.isArray(saved) && saved.length) return saved;
  return id === OCT7_ID ? OCT7_PHOTOS : [{ src: image, alt: name }];
}

export async function savePhotos(id: number, input: unknown): Promise<string | null> {
  if (!Array.isArray(input)) return "Photos were not sent correctly";
  const photos = input
    .map((p) => ({ src: String(p?.src ?? "").trim(), alt: String(p?.alt ?? "").trim().slice(0, 200) }))
    .filter((p) => /^(https:\/\/|\/)/.test(p.src))
    .slice(0, 12);
  const map = await readPhotoMap();
  if (photos.length) map[String(id)] = photos;
  else delete map[String(id)];
  return writeSetting(PHOTOS_KEY, map);
}
