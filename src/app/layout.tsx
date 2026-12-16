import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CartDrawer } from "@/components/cart-drawer";
import { Experience } from "@/components/experience";
import { KitBuilderModal } from "@/components/kit-builder";
import { SupportChat } from "@/components/support-chat";
import { WishlistProvider } from "@/components/wishlist";
import { getStockAlertIds, getWishlistIds } from "@/lib/wishlist";
import { CartProvider, KitModalProvider } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import "./globals.css";

// Display: an editorial variable serif (optical size + soft ink-trap axes).
const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces", display: "swap", axes: ["opsz", "SOFT", "WONK"], style: ["normal", "italic"] });
// UI and body: a clean geometric humanist sans.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// Prices, counts, discount maths, order IDs.
const jbmono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkwell-stationery-eta.vercel.app"),
  title: { default: "InkWell — Stationery & Art Supplies", template: "%s · InkWell" },
  description:
    "Pens, paper and paints from Camlin, Faber-Castell, Classmate, Staedtler, Pilot, Kokuyo and more — with ready-made class lists, an AI Kit Builder and 10% off when you buy 10 or more.",
  openGraph: { siteName: "InkWell", type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  themeColor: "#f4efe6",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const [cart, wishlistIds, alertIds] = user
    ? await Promise.all([getCart(user.id), getWishlistIds(user.id), getStockAlertIds(user.id)])
    : [{ lines: [], labelName: null }, [], []];
  return (
    <html lang="en-IN" className={`${fraunces.variable} ${jakarta.variable} ${jbmono.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <CartProvider user={user} initialCart={cart}>
          <WishlistProvider initialIds={wishlistIds} initialAlertIds={alertIds}>
          <KitModalProvider>
            <SiteHeader />
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <CartDrawer />
            <KitBuilderModal />
            <SupportChat />
            <Experience />
            <Toaster
              position="bottom-center"
              offset={24}
              toastOptions={{
                classNames: {
                  toast:
                    "!rounded-[20px] !border-0 !bg-night/90 !backdrop-blur-2xl !text-canvas !shadow-[0_24px_50px_-18px_rgb(17_19_26/0.6)] !px-4 !py-3.5 whitespace-pre-line !text-[15px] !font-medium",
                  description: "!text-canvas/70 !font-normal",
                  actionButton: "!bg-accent !text-accent-ink !rounded-full !px-3 !font-medium",
                },
              }}
            />
          </KitModalProvider>
          </WishlistProvider>
        </CartProvider>
        <Analytics />
      </body>
    </html>
  );
}
