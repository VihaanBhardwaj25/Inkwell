import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Familjen_Grotesk, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CartDrawer } from "@/components/cart-drawer";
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

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", axes: ["opsz"] });
// Headings: a grotesk with ink traps (notches where strokes meet so ink doesn't pool).
const familjen = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-familjen", display: "swap", style: ["normal", "italic"] });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkwell-stationery-eta.vercel.app"),
  title: { default: "InkWell — Stationery & Art Supplies", template: "%s · InkWell" },
  description:
    "Pens, paper and paints from Camlin, Faber-Castell, Classmate, Staedtler, Pilot, Kokuyo and more — with ready-made class lists, an AI Kit Builder and 10% off when you buy 10 or more.",
  openGraph: { siteName: "InkWell", type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const [cart, wishlistIds, alertIds] = user
    ? await Promise.all([getCart(user.id), getWishlistIds(user.id), getStockAlertIds(user.id)])
    : [{ lines: [], labelName: null }, [], []];
  return (
    <html lang="en-IN" className={`${inter.variable} ${familjen.variable}`}>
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
            <Toaster
              position="bottom-center"
              offset={24}
              toastOptions={{
                classNames: {
                  toast:
                    "!rounded-[18px] !border-0 !bg-white/85 !backdrop-blur-2xl !text-ink !shadow-[0_12px_40px_-8px_rgb(0_0_0/0.22)] !px-4 !py-3.5 whitespace-pre-line !text-[15px] !font-medium",
                  description: "!text-ink-2 !font-normal",
                  actionButton: "!bg-accent !text-white !rounded-full !px-3 !font-medium",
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
