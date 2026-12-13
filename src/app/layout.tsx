import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Kalam, Young_Serif } from "next/font/google";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { CartDrawer } from "@/components/cart-drawer";
import { KitBuilderModal } from "@/components/kit-builder";
import { CartProvider, KitModalProvider } from "@/components/providers";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCurrentUser } from "@/lib/auth";
import { getCart } from "@/lib/cart";
import "./globals.css";

const display = Young_Serif({ weight: "400", subsets: ["latin"], variable: "--font-young-serif", display: "swap" });
const sans = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });
const hand = Kalam({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-kalam", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkwell-stationery-eta.vercel.app"),
  title: { default: "InkWell — Stationery & Art Supplies", template: "%s · InkWell" },
  description:
    "Pens, notebooks, paints and ready-made class lists from Camlin, Faber-Castell, Classmate, Staedtler, Pilot, Kokuyo and more — with 10% off when you buy 10 or more.",
  openGraph: { siteName: "InkWell", type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  themeColor: "#efe8da",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  const cart = user ? await getCart(user.id) : { lines: [], labelName: null };
  return (
    <html lang="en-IN" className={`${display.variable} ${sans.variable} ${hand.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-[color:var(--color-ink)] focus:px-4 focus:py-2 focus:text-white">
          Skip to content
        </a>
        <CartProvider user={user} initialCart={cart}>
          <KitModalProvider>
            <SiteHeader />
            <main id="main" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <CartDrawer />
            <KitBuilderModal />
            <Toaster
              position="bottom-center"
              toastOptions={{
                classNames: {
                  toast: "!rounded-[16px] !bg-[color:var(--color-paper)] !text-[color:var(--color-ink)] !shadow-[var(--shadow-lift)] !border-[color:var(--color-ink)]/10 whitespace-pre-line",
                  description: "!text-[color:var(--color-ink-soft)]",
                  actionButton: "!bg-[color:var(--color-ink)] !text-white !rounded-full",
                },
              }}
            />
          </KitModalProvider>
        </CartProvider>
      </body>
    </html>
  );
}
