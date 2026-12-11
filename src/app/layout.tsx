import type { Metadata } from "next";
import localFont from "next/font/local";
import { CartProvider } from "@/components/storefront/CartProvider";
import "./globals.css";

const cormorantGaramond = localFont({
  src: "../fonts/cormorant-garamond-latin.woff2",
  weight: "400 700",
  variable: "--font-serif",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: "../fonts/plus-jakarta-sans-latin.woff2",
  weight: "400 700",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Case & Pillow — Decorative Throw Pillow Inserts & Interchangeable Covers",
  description:
    "Invest once in tailored, heirloom-quality throw pillow inserts and refresh your living room every season with interchangeable covers guaranteed to fit.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable}`}
    >
      <body className="bg-ivory text-charcoal font-sans antialiased selection:bg-olive/20 overflow-x-clip">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
