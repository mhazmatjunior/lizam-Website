import { cache } from "react";
import { supabaseAdmin } from "@/lib/supabase";
import { offerFor, readOffers, type Offer } from "@/lib/offers";
import { photosFor, readPhotoMap } from "@/lib/content";
import { productName, type Photo } from "@/data/store";

/** A product as the customer pages show it. Safe to pass to the browser. */
export interface StoreProduct {
  id: number;
  name: string;
  price: number;
  offer?: Offer;
  stock: number;
  category: string;
  image: string;
  description: string;
  longDescription: string;
  notes: { top?: string; heart?: string; base?: string };
  photos: Photo[];
}

/**
 * Null only when the product does not exist. A failed read throws instead, so
 * a cached page keeps its last good copy rather than turning into a 404.
 */
export const getStoreProduct = cache(async (id: number): Promise<StoreProduct | null> => {
  if (!Number.isFinite(id)) return null;
  const { data, error } = await supabaseAdmin.from("products").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`Product ${id} could not be read: ${error.message}`);
  if (!data) return null;
  const [offers, photoMap] = await Promise.all([readOffers(), readPhotoMap()]);
  const name = productName(data.id, data.name);
  const price = Number(data.price);
  return {
    id: Number(data.id),
    name,
    price,
    offer: offerFor(offers, Number(data.id), price),
    stock: Number(data.stock || 0),
    category: data.category || "",
    image: data.image || "",
    description: data.description || "",
    longDescription: data.long_description || "",
    notes: data.notes || {},
    photos: photosFor(photoMap, Number(data.id), data.image || "", name),
  };
});

export interface StoreReview {
  id: number;
  author: string;
  rating: number;
  title: string;
  body: string;
  verified: boolean;
}

/** Newest approved reviews that say something, for the home page. */
export async function getTopReviews(productId: number, limit = 3): Promise<StoreReview[]> {
  const { data, error } = await supabaseAdmin
    .from("reviews")
    .select("*")
    .eq("product_id", productId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data
    .filter((r) => r.body)
    .slice(0, limit)
    .map((r) => ({ id: r.id, author: r.author_name, rating: Number(r.rating), title: r.title || "", body: r.body, verified: Boolean(r.is_verified) }));
}
