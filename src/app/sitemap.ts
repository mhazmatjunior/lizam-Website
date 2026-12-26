import type { MetadataRoute } from "next";
import { siteUrl } from "@/data/site";
import { listSeoProducts } from "@/lib/seo";
import { productHref } from "@/data/store";

// Rebuilt hourly so a product added in the admin appears without a redeploy.
export const revalidate = 3600;

const STATIC_PATHS: Array<{ path: string; priority: number }> = [
  { path: "/", priority: 1 },
  { path: "/pages/our-story", priority: 0.7 },
  { path: "/pages/whats-your-date", priority: 0.6 },
  { path: "/pages/faq", priority: 0.6 },
  { path: "/pages/contact", priority: 0.5 },
  { path: "/pages/track", priority: 0.4 },
  { path: "/policies/shipping-returns", priority: 0.4 },
  { path: "/policies/terms", priority: 0.2 },
  { path: "/policies/privacy", priority: 0.2 },
  { path: "/policies/complaints", priority: 0.2 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await listSeoProducts();

  return [
    ...STATIC_PATHS.map(({ path, priority }) => ({ url: `${base}${path}`, priority })),
    ...products.map((p) => ({ url: `${base}${productHref(p.id)}`, priority: 0.9 })),
  ];
}
