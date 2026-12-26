import type { Metadata } from "next";

export const SHARE_IMAGE = { url: "/oct7/share.jpg", width: 1200, height: 630, alt: "The Oct 7 bottle by Raanae on dark silk" };

/**
 * Title, description, canonical link and share image for one page. Next
 * replaces the whole openGraph object when a page sets its own, so the image
 * has to be repeated for each page.
 */
export function pageMeta(opts: { title: string; description: string; path: string; absoluteTitle?: boolean }): Metadata {
  const title = opts.absoluteTitle ? opts.title : `${opts.title} | Raanae`;
  return {
    title: { absolute: title },
    description: opts.description,
    alternates: { canonical: opts.path },
    openGraph: { type: "website", siteName: "Raanae", locale: "en_PK", url: opts.path, title, description: opts.description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description: opts.description, images: [SHARE_IMAGE.url] },
  };
}
