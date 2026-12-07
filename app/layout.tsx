
import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

import Header from "@/components/header/Header";
import Footer from "@/components/Footer";
import WhatsAppButton from "@/components/WhatsAppButton";
import { CartProvider } from "@/components/cart/CartProvider";
import CartDrawer from "@/components/cart/CartDrawer";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Textile wholesale | MyMumbai Fashion & Designs | Ampang",
  description:
    "My Mumbai Fashion & Designs is a Wholesale & retail showroom for Textile, Artificial Jewels, Silver, Copper, Brass items, Cash & Carry, Tailoring, Florist, Pooja Items, Herbal Product & Cosmetic product, Textile wholesale, Rayon kutis, printed kurtis",
  keywords: ["Indian textile", "Wholesale"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} ${poppins.className}`}>
        <CartProvider>
          {/* Storefront header */}
          <div id="storefront-shell">
            <Header />
          </div>

          {/* Main page content */}
          <main id="main" className="w-full min-w-0">
            {children}
          </main>

          {/* Storefront footer and floating components */}
          <div id="storefront-footer">
            <Footer />
            <WhatsAppButton />
            <CartDrawer />
          </div>
        </CartProvider>
      </body>
    </html>
  );
}
