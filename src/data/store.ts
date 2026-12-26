// ---------------------------------------------------------------------------
// Storefront constants from the redesign brief (Dec 2026): links, photos and
// the short copy shared by several pages.
// ---------------------------------------------------------------------------

import { BUSINESS, ORDER_POLICY, whatsappHref } from "./legal";

/** products-table id of the launch fragrance. */
export const OCT7_ID = 71099;

/** Pretty URLs for products that have one; the rest use their id. */
const PRODUCT_SLUGS: Record<number, string> = { [OCT7_ID]: "oct-7" };

/** Names as the brand writes them, whatever older rows in the database say. */
const PRODUCT_NAMES: Record<number, string> = { [OCT7_ID]: "Oct 7" };

export function productHref(id: number): string {
  return `/products/${PRODUCT_SLUGS[id] ?? id}`;
}

/** Product id from a URL segment: "oct-7" or a plain id. NaN when unknown. */
export function productIdFromParam(param: string): number {
  const hit = Object.entries(PRODUCT_SLUGS).find(([, slug]) => slug === param);
  return hit ? Number(hit[0]) : Number(param);
}

export function productName(id: number, stored: string): string {
  return PRODUCT_NAMES[Number(id)] ?? stored;
}

/** Shown beside a discounted price. */
export const OFFER_LABEL = "Momin discount";

export const OCT7_HREF = productHref(OCT7_ID);

export const NAV_LINKS = [
  { href: OCT7_HREF, label: "Shop" },
  { href: "/#notes", label: "Notes" },
  { href: "/pages/our-story", label: "Our story" },
  { href: "/pages/whats-your-date", label: "What’s your date?" },
  { href: "/pages/faq", label: "FAQ" },
];

/** A WhatsApp chat with the shop, with `text` already typed in. */
export function whatsappMessage(text: string): string {
  return `${whatsappHref(BUSINESS.whatsapp) ?? "/pages/contact"}?text=${encodeURIComponent(text)}`;
}

export const WHATSAPP_ORDER_TEXT = "Assalam o Alaikum, I’d like to order Oct 7 by Raanae.";

/** Under the buy buttons. The dispatch window follows the shipping policy. */
export const TRUST_BAR = [
  "Dispatched in 1–2 days",
  "Cash on delivery nationwide",
  `${ORDER_POLICY.returnWindow.replace(" days", "-day")} returns`,
  "Made in Pakistan",
];

export interface Photo { src: string; alt: string }

/** Photos of the current bottle: 4:5 WebP, under 200 KB each. */
export const OCT7_PHOTOS: Photo[] = [
  { src: "/oct7/bottle.webp", alt: "The Oct 7 bottle standing on warm terracotta ground with dark branches behind" },
  { src: "/oct7/box-and-bottle.webp", alt: "Oct 7 beside its black and gold Raanae box" },
  { src: "/oct7/cap.webp", alt: "Close view of the ribbed black cap with its gold ring" },
  { src: "/oct7/bottle-angle.webp", alt: "Oct 7 from above, framed by dark branches" },
  { src: "/oct7/atomizer.webp", alt: "The gold atomizer of Oct 7 with the cap removed" },
  { src: "/oct7/box.webp", alt: "The black presentation box with the gold Raanae mark" },
  { src: "/oct7/studio.webp", alt: "Oct 7 and its box photographed in a dark studio" },
];

// ---------------------------------------------------------------------------
// Editable text. These are the defaults; the founder can change any of it in
// the admin under "Site text", which is saved over the top (lib/content.ts).
// ---------------------------------------------------------------------------

export interface Founder {
  name: string;
  business: string;
  date: string;
  story: string;
  instagram: string;
  photo: string;
}

export const CONTENT_DEFAULTS = {
  announcement: "Free delivery across Pakistan · Cash on delivery",
  heroText: "Crisp apple and davana open onto rose and cedarwood, then settle into warm vanilla, tonka and patchouli. For the ones building something.",
  productText: "Our first fragrance. A woody gourmand, sweet and powdery, for him and for her.",
  topTitle: "Crisp apple, rich davana",
  topText: "The first few minutes: bright and expressive, with davana giving the apple depth.",
  heartTitle: "Damask rose, cedarwood, osmanthus",
  heartText: "Rose and osmanthus open against cedarwood. This is the part people notice.",
  baseTitle: "Vanilla absolute, tonka bean, patchouli",
  baseText: "Warm vanilla and tonka settle into earthy patchouli and stay close to the skin.",
  storyShort: "Oct 7 is the day our vision became real. We put the date on the bottle to remember what it asked of us: dignity, resilience and hope.",
  storyLong: "Raanae is a Pakistani fragrance house, and Oct 7 is our first chapter.\n\nIt is named after the day our vision became real. Until then it was an idea we kept coming back to. After it, there was a bottle, a name and something to answer for.\n\nFor us the date stands for three things: dignity, in how we work and who we work with; resilience, because nothing worth building comes easily; and hope, which is the reason to begin at all.",
  profitText: "A share of Raanae’s profit goes to supporting oppressed communities. When you buy a bottle, you are part of that.",
  cleanText: "We make our fragrances without harmful chemicals, and use gentler alternatives in their place.",
  founderName: "",
  founderPhoto: "",
  founderLetter: "",
  dateText: "Ours is Oct 7. Yours might be the day you registered the business, quit the job or made the first sale. Tell us, and we may feature you here.",
  faqs: [
    { q: "How long does delivery take?", a: `We dispatch in ${ORDER_POLICY.dispatch}. Major cities take ${ORDER_POLICY.deliveryMajorCities} after that, and smaller towns ${ORDER_POLICY.deliveryRemote}. Delivery is free across Pakistan.` },
    { q: "Can I pay cash on delivery?", a: "Yes, nationwide. You pay the courier when your order arrives, at the same price as paying online. We may message you on WhatsApp to confirm the order before we send it." },
    { q: "What if I want to return it?", a: `You have ${ORDER_POLICY.returnWindow} from delivery to return a sealed, unused bottle. If it arrives damaged or wrong, tell us within ${ORDER_POLICY.claimWindow} and we will put it right.` },
    { q: "What is the Momin discount?", a: "It is our early-bird price for the people who back Raanae from its first chapter. When it is on, it is already taken off the price you see, so there is no code to enter." },
    { q: "Is Oct 7 for men or women?", a: "Both. Oct 7 is unisex: a woody gourmand, sweet and powdery, rich and intense." },
    { q: "What does Oct 7 mean?", a: "It is the day our vision became real. For us the date stands for dignity, resilience and hope." },
  ] as Array<{ q: string; a: string }>,
  founders: [] as Founder[],
};

export type Content = typeof CONTENT_DEFAULTS;

export const HOW_TO_WEAR = [
  { title: "Spray on pulse points", body: "Wrists, neck and behind the ears, on clean, dry skin." },
  { title: "Let it settle", body: "Don’t rub it in. Give the top notes a few minutes to open." },
  { title: "Keep it cool", body: "Store the bottle away from direct sunlight and heat." },
];

export const notesFrom = (c: Content) => [
  { layer: "Top", title: c.topTitle, body: c.topText },
  { layer: "Heart", title: c.heartTitle, body: c.heartText },
  { layer: "Base", title: c.baseTitle, body: c.baseText },
];
