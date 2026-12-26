// ---------------------------------------------------------------------------
// Business identity and policy commitments, shared by every legal page.
//
// These values are published to customers and to the payment gateway's
// compliance reviewer, so they must be true. Anything still carrying an "X"
// or the word PLACEHOLDER has NOT been confirmed by the client -- see
// UNCONFIRMED below. Fill those in before go-live; `isPlaceholder()` keeps a
// half-filled value from being rendered as a live tel:/mailto: link, and
// LegalPage shows a warning banner in development while any remain.
//
// The delivery figures are NOT repeated here on purpose. They are read from
// /api/settings, so the shipping policy can never quote a price that checkout
// no longer charges.
// ---------------------------------------------------------------------------

export const BUSINESS = {
  /** Trading name, as shown across the site. */
  brandName: "Raanae",

  /** Name the business is registered under. PLACEHOLDER — confirm with client. */
  legalName: "Raanae Fragrances",

  /** Branded address from the redesign brief. The mailbox must exist before launch. */
  email: "hello@raanae.com",

  /** Confirmed: customer-service mobile (0337 4006780). */
  phone: "+92 337 4006780",

  /** WhatsApp number for order support — the same line as `phone`. */
  whatsapp: "+92 337 4006780",

  /** PLACEHOLDER — registered/business address required on a contact page. */
  address: "PLACEHOLDER — registered business address, City, Pakistan",

  /** When a customer can expect a human to answer. */
  hours: "Monday to Saturday, 10:00 AM – 7:00 PM (PKT)",

  country: "Pakistan",

  /** Official Social Media Links */
  instagram: "https://www.instagram.com/raanae.official?stkn=bm5rZndhanlmNjZn",
  facebook: "https://www.facebook.com/share/1BzEu2hYFS/",
} as const;

export const SOCIAL_LINKS = {
  instagram: BUSINESS.instagram,
  facebook: BUSINESS.facebook,
} as const;

/**
 * Service-level commitments quoted on the complaints and contact pages.
 *
 * A published timeline is a promise the business has to be able to keep, so
 * these are deliberately conservative. Shorten them only if the client says
 * they can meet the shorter window every time.
 */
export const RESPONSE_TIMES = {
  /** Acknowledgement that a complaint has been received and logged. */
  acknowledgement: "2 working days",
  /** Ordinary complaints closed out within this window. */
  resolution: "7 working days",
  /** Complex cases: the outer limit, with progress updates in the meantime. */
  escalated: "15 working days",
  /** General enquiries that are not complaints. */
  enquiry: "2 working days",
} as const;

/**
 * Order lifecycle windows.
 *
 * `paymentVerification` matches VERIFICATION_WINDOW in src/data/bank-details.ts
 * — the same 24 hours is already promised to customers who upload a receipt at
 * checkout, and the two must not disagree.
 */
export const ORDER_POLICY = {
  /** Manual bank / wallet receipts are checked within this window. */
  paymentVerification: "24 hours",
  /** Time from a confirmed order to handing the parcel to the courier. */
  dispatch: "1–2 working days",
  /** Courier transit, major cities. */
  deliveryMajorCities: "2–4 working days",
  /** Courier transit, smaller towns and remote areas. */
  deliveryRemote: "4–7 working days",
  /** A customer may cancel freely inside this window, or any time pre-dispatch. */
  cancellation: "24 hours",
  /** Deadline for raising a damaged / wrong / faulty item claim, from delivery. */
  claimWindow: "48 hours",
  /** Deadline for returning an unopened, sealed order, from delivery. */
  returnWindow: "7 days",
  /** Deadline for requesting an exchange, from delivery. */
  exchangeWindow: "7 days",
  /** Once a return is approved and received, refunds are issued within this. */
  refundProcessing: "7–10 working days",
} as const;

/**
 * Default "Last updated" date, shown on any legal page that does not pass its
 * own. Bump when the text changes.
 *
 * All five legal pages have now been revised against the client's policy
 * documents of this date, so they all inherit it. If a future revision touches
 * only some of them, give the untouched pages their own earlier `updated` date
 * rather than letting them claim a review that never happened — a legal page
 * must not claim to be newer than its text.
 */
export const POLICY_UPDATED = "20 September 2026";

/**
 * Third parties that receive customer data, for the privacy policy's
 * disclosure section. Kept here so adding a processor means editing one list.
 */
export const DATA_PROCESSORS: Array<{ name: string; purpose: string }> = [
  { name: "Safepay", purpose: "Processing online card and wallet payments. Card details are entered on Safepay's own secure page and are never stored by us." },
  { name: "Supabase", purpose: "Hosting our database and the private storage buckets that hold payment receipts and review photographs." },
  { name: "Vercel", purpose: "Hosting and serving this website." },
  { name: "Email delivery providers", purpose: "Sending order confirmations, dispatch notices and replies to your enquiries." },
  { name: "Courier and delivery partners", purpose: "Delivering your order. They receive your name, address and phone number only." },
  { name: "Meta Platforms (Facebook, Instagram)", purpose: "Measuring how well our advertising works, through the Meta Pixel on this website and, for completed orders, directly from our server with your email address and phone number in hashed (scrambled) form. Meta is told which pages you viewed and which actions you took, and may combine that with information it already holds about you for advertising purposes." },
  { name: "Google Analytics", purpose: "Understanding how visitors use this website: pages viewed, items added to the bag and orders placed." },
  { name: "TikTok", purpose: "Measuring how well our TikTok advertising works, when the TikTok Pixel is active on this website." },
];

/** Every legal page, in the order they appear in the site footer. */
export const LEGAL_PAGES: Array<{ href: string; label: string; short: string }> = [
  { href: "/policies/terms", label: "Terms & Conditions", short: "Terms" },
  { href: "/policies/privacy", label: "Privacy Policy", short: "Privacy" },
  { href: "/policies/shipping-returns", label: "Shipping, Returns & Refunds", short: "Shipping & Returns" },
  { href: "/policies/complaints", label: "Complaint Handling", short: "Complaints" },
  { href: "/pages/contact", label: "Contact Us", short: "Contact" },
];

/**
 * True while a value is still an unconfirmed placeholder.
 *
 * Callers use this to render the value as plain text instead of a working
 * tel:/mailto: link — a live link to a fake number is worse than no link,
 * because it looks correct.
 */
export function isPlaceholder(value: string): boolean {
  return /X{2,}|PLACEHOLDER/.test(value);
}

/** `tel:` href for a phone number, or null while the number is a placeholder. */
export function telHref(phone: string): string | null {
  if (isPlaceholder(phone)) return null;
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

/** `wa.me` href for a WhatsApp number, or null while it is a placeholder. */
export function whatsappHref(phone: string): string | null {
  if (isPlaceholder(phone)) return null;
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

/** Field names still awaiting a real value, for the development-only warning. */
export function unconfirmedFields(): string[] {
  return (["legalName", "phone", "whatsapp", "address"] as const).filter((key) =>
    isPlaceholder(BUSINESS[key])
  );
}
