import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: `${BRAND} · Giv rejsen, hold destinationen hemmelig`,
  description:
    "Pak en rejse ind som en rigtig flyrejse: printet boardingpas, personligt pas og en online check-in, der først afslører destinationen til sidst. 149 kr.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1e2a44" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <head>
        {/* Stripe.js skal hentes direkte fra Stripe (PCI). Dahlia kræves til initCheckoutFormSdk. */}
        <script src="https://js.stripe.com/dahlia/stripe.js" async />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=DM+Serif+Display&family=Inter:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
