import Link from "next/link";
import { CATEGORIES } from "@/lib/catalog";
import { Wordmark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[color:var(--color-ink)]/10 bg-[color:var(--color-linen-deep)]/60">
      <div className="mx-auto grid max-w-[76rem] gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Wordmark />
          <p className="mt-3 max-w-xs text-sm text-[color:var(--color-graphite)]">
            Stationery and art supplies for students, schools and artists, shipped across India from our Bengaluru studio.
          </p>
          <p className="mt-4 max-w-xs rounded-[12px] bg-[color:var(--color-paper)] p-3 text-xs text-[color:var(--color-graphite)]">
            Demo store: checkout uses a simulated payment step. No real money is ever charged.
          </p>
        </div>
        <FooterCol title="Shop">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} href={`/shop?category=${c.slug}`}>
              {c.label}
            </Link>
          ))}
          <Link href="/class-lists">Class lists</Link>
        </FooterCol>
        <FooterCol title="Help">
          <Link href="/kit-builder">AI Kit Builder</Link>
          <span>Free delivery over ₹499</span>
          <span>10+ of an item = 10% off</span>
          <span>Name labels from ₹99</span>
        </FooterCol>
        <FooterCol title="Account">
          <Link href="/orders">My orders</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/login">Log in</Link>
          <Link href="/signup">Create account</Link>
        </FooterCol>
      </div>
      <div className="border-t border-[color:var(--color-ink)]/10 py-5 text-center text-xs text-[color:var(--color-faint)]">
        © {new Date().getFullYear()} InkWell Stationery. Product illustrations drawn in-house. Brand names belong to their owners.
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-3 font-semibold">{title}</p>
      <div className="flex flex-col gap-2 text-sm text-[color:var(--color-graphite)] [&_a:hover]:text-[color:var(--color-ink)] [&_a:hover]:underline">{children}</div>
    </div>
  );
}
