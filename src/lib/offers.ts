import { supabaseAdmin } from '@/lib/supabase';

// ---------------------------------------------------------------------------
// The "Momin discount": a full price shown struck through beside the selling
// price.
//
// products.price stays the one amount customers are charged; every order,
// receipt and email already reads it. What is stored here (app_settings, key
// "offers") is only the full price to compare it with, so a mistake in an
// offer can never change what someone pays.
// ---------------------------------------------------------------------------

const KEY = 'offers';

export interface OfferInput {
  listPrice: number;
  percent: number;
  enabled: boolean;
}

/** What the storefront shows. Absent when there is no saving to show. */
export interface Offer {
  listPrice: number;
  percent: number;
}

type OfferMap = Record<string, { listPrice: number }>;

export async function readOffers(): Promise<OfferMap> {
  const { data, error } = await supabaseAdmin
    .from('app_settings')
    .select('value')
    .eq('key', KEY)
    .maybeSingle();
  if (error || !data || typeof data.value !== 'object' || data.value === null) return {};
  return data.value as OfferMap;
}

/** The percentage comes from the two real prices, so it always adds up. */
export function offerFor(offers: OfferMap, productId: number, price: number): Offer | undefined {
  const listPrice = Number(offers[String(productId)]?.listPrice);
  if (!Number.isFinite(listPrice) || listPrice <= price || price <= 0) return undefined;
  return { listPrice, percent: Math.round((1 - price / listPrice) * 100) };
}

/** Selling price for an offer, in whole rupees. Null when the input is not usable. */
export function sellingPrice({ listPrice, percent, enabled }: OfferInput): number | null {
  if (!Number.isFinite(listPrice) || listPrice <= 0) return null;
  if (!enabled) return Math.round(listPrice);
  if (!Number.isFinite(percent) || percent < 1 || percent > 90) return null;
  return Math.round(listPrice * (1 - percent / 100));
}

/** Records (or clears) a product's full price. Returns an error message, or null. */
export async function saveOffer(productId: number, input: OfferInput): Promise<string | null> {
  const offers = await readOffers();
  if (input.enabled) offers[String(productId)] = { listPrice: input.listPrice };
  else delete offers[String(productId)];
  const { error } = await supabaseAdmin
    .from('app_settings')
    .upsert({ key: KEY, value: offers, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  return error ? error.message : null;
}
