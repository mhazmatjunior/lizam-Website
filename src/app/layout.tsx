import type { Metadata } from "next";
import { Alata, Castoro, Montserrat, Playfair_Display, Syne_Mono } from "next/font/google";
import "./globals.css";
import "./store.css";
import { siteUrl } from "@/data/site";
import { SHARE_IMAGE } from "@/lib/page-meta";
import { CartProvider } from "@/context/CartContext";
import { ProductProvider } from "@/context/ProductContext";
import CartDrawer from "./components/CartDrawer";
import MetaPixel from "./components/MetaPixel";
import TikTokPixel from "./components/TikTokPixel";
import AttributionCapture from "./components/AttributionCapture";
import GoogleAnalytics from "./components/GoogleAnalytics";

// Storefront.
const castoro = Castoro({ variable: "--font-castoro", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
const syneMono = Syne_Mono({ variable: "--font-syne-mono", subsets: ["latin"], weight: "400" });

// Admin only, so customers do not preload them.
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin"], preload: false });
const playfair = Playfair_Display({ variable: "--font-serif", subsets: ["latin"], preload: false });
const alata = Alata({ variable: "--font-alata", subsets: ["latin"], weight: "400", preload: false });

export const metadata: Metadata = {
  // Resolves relative canonical and Open Graph URLs against the live domain.
  metadataBase: new URL(siteUrl()),
  title: { default: "Raanae", template: "%s | Raanae" },
  description: "Raanae is a Pakistani fragrance house. Oct 7 is our first chapter.",
  openGraph: { type: "website", siteName: "Raanae", locale: "en_PK", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", images: [SHARE_IMAGE.url] },
  icons: { icon: "/oct7/icon.png", apple: "/oct7/icon.png" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Font variables live on <html> so the :root design font stacks in
  // globals.css can resolve them.
  return (
    <html
      lang="en"
      className={[castoro, syneMono, montserrat, playfair, alata].map((f) => f.variable).join(" ")}
    >
      <body className="antialiased">
        <MetaPixel />
        <GoogleAnalytics />
        <TikTokPixel />
        <AttributionCapture />
        <ProductProvider>
          <CartProvider>
            {children}
            <CartDrawer />
          </CartProvider>
        </ProductProvider>
      </body>
    </html>
  );
}
