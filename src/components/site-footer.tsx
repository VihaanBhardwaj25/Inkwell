import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog";

export function SiteFooter() {
  return (
    <footer className="mt-28 bg-tile text-[12px] leading-[1.6] text-ink-2">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6">
        <div className="space-y-2 border-b border-black/[0.1] py-5">
          <p>
            1. Bulk pricing: buy 10 or more of the same item and that line is automatically 10% off. Applies in cart, at checkout and on your receipt.
          </p>
          <p>2. This is a demo store. Checkout uses a simulated payment step and no real money is ever charged.</p>
          <p>Product images are studio renders created for InkWell. Brand names belong to their respective owners.</p>
        </div>
        <div className="grid grid-cols-2 gap-8 py-8 sm:grid-cols-3 lg:grid-cols-5">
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
          <FooterCol title="InkWell Store">
            <span>Free delivery over ₹499</span>
            <span>Name labels from ₹99</span>
            <span>Ships across India</span>
            <span>Bengaluru, Karnataka</span>
          </FooterCol>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.1] py-5">
          <p>Copyright © {new Date().getFullYear()} InkWell Stationery Pvt. Ltd. All rights reserved.</p>
          <p className="text-ink">India</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 font-semibold text-ink">{title}</p>
      <div className="flex flex-col gap-2 [&_a:hover]:text-ink [&_a:hover]:underline">{children}</div>
    </div>
  );
}
