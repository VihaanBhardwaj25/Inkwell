import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog";
import { InkWellMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="grain mt-28 overflow-hidden rounded-t-[36px] bg-night text-[14px] leading-[1.6] text-canvas/70 sm:rounded-t-[48px]">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <div className="grid gap-10 pb-10 pt-16 sm:pt-20 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <p className="max-w-[16ch] font-display text-[34px] font-medium leading-[1.05] tracking-[-0.03em] text-canvas sm:text-[44px]">
              Supplies for people who still write things down.
            </p>
            <p className="mt-5 max-w-[34ch] text-canvas/60">
              Pens, paper and paints from Pune, delivered across India. Whole class lists in one tap.
            </p>
            <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-canvas/[0.07] px-4 py-2 font-mono text-[13px] text-canvas">
              <span className="h-2 w-2 rounded-full bg-accent" /> 10+ of an item = 10% off
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            <FooterCol title="Shop">
              <Link href="/shop">All products</Link>
              {CATEGORIES.map((c) => (
                <Link key={c.slug} href={`/shop?category=${c.slug}`}>
                  {c.label}
                </Link>
              ))}
            </FooterCol>
            <FooterCol title="Discover">
              <Link href="/class-lists">Class lists</Link>
              <Link href="/kit-builder">AI Kit Builder</Link>
              <Link href="/shop?sort=rating">Top rated</Link>
              <Link href="/shop?sort=newest">New arrivals</Link>
            </FooterCol>
            <FooterCol title="Account">
              <Link href="/orders">Orders</Link>
              <Link href="/cart">Cart</Link>
              <Link href="/wishlist">Wishlist</Link>
              <Link href="/login">Sign in</Link>
              <Link href="/signup">Create account</Link>
            </FooterCol>
            <FooterCol title="Help">
              <Link href="/help">Help centre</Link>
              <Link href="/help#delivery-time">Delivery</Link>
              <Link href="/help#returns-policy">Returns</Link>
              <Link href="/help#payment-methods">Payments</Link>
              <Link href="/help#contact">Contact us</Link>
            </FooterCol>
          </div>
        </div>

        <div className="space-y-1.5 border-t border-night-line py-6 text-[12.5px] text-canvas/50">
          <p>Bulk pricing: buy 10 or more of the same item and that line is automatically 10% off, in your cart, at checkout and on your receipt.</p>
          <p>This is a demo store. Checkout uses a simulated payment step and no real money is ever charged.</p>
          <p>Product images are studio renders created for InkWell. Brand names belong to their respective owners.</p>
        </div>
      </div>

      <div aria-hidden className="relative select-none px-3">
        <p className="flex items-end justify-center gap-[2vw] whitespace-nowrap font-display text-[25vw] font-semibold leading-[0.78] tracking-[-0.06em] text-canvas/[0.07] [font-variation-settings:'opsz'_144,'SOFT'_100,'WONK'_1] lg:text-[21vw]">
          <InkWellMark className="mb-[3vw] h-[15vw] w-[15vw] text-accent/80" />
          InkWell
        </p>
      </div>

      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-3 border-t border-night-line px-5 py-5 text-[12.5px] text-canvas/50 sm:px-6">
        <p>Copyright © {new Date().getFullYear()} InkWell Stationery Pvt. Ltd. All rights reserved.</p>
        <p className="text-canvas/80">Pune, Maharashtra. Ships across India.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 font-mono text-[12px] text-canvas/45">{title}</p>
      <div className="flex flex-col gap-2 text-canvas/80 [&_a]:w-fit [&_a]:transition-colors [&_a:hover]:text-accent">{children}</div>
    </div>
  );
}
