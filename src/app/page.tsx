import { and, count, desc, eq, gt, gte, sql } from "drizzle-orm";
import { ArrowRight, Tag, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AddClassListButton } from "@/components/class-list-actions";
import { Hero } from "@/components/hero";
import { ProductCard } from "@/components/product-card";
import { db } from "@/db";
import { products } from "@/db/schema";
import { CATEGORIES } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import { priceCart } from "@/lib/pricing";
import { cardColumns, getClassListsWithItems } from "@/lib/queries";

export default async function HomePage() {
  const [topRated, newest, counts, lists] = await Promise.all([
    db
      .select(cardColumns)
      .from(products)
      .where(and(eq(products.isActive, true), gte(products.reviewCount, 2)))
      // Weighted rating: a single 5★ review shouldn't outrank twenty 4.7★ ones
      .orderBy(desc(sql`(${products.ratingAvg} * ${products.reviewCount} + 3.8 * 3) / (${products.reviewCount} + 3)`))
      .limit(8),
    db.select(cardColumns).from(products).where(and(eq(products.isActive, true), gt(products.stock, 0))).orderBy(desc(products.createdAt)).limit(4),
    db.select({ category: products.category, n: count() }).from(products).where(eq(products.isActive, true)).groupBy(products.category),
    getClassListsWithItems(),
  ]);
  const countOf = (c: string) => counts.find((x) => x.category === c)?.n ?? 0;
  const pins = [
    { src: "/products/camlin-artist-watercolour-cakes-18.webp", alt: "Camlin watercolour cakes" },
    { src: "/products/classmate-notebook-single-line-172.webp", alt: "Classmate notebooks" },
    { src: "/products/staedtler-triplus-fineliner-10.webp", alt: "Staedtler fineliners" },
  ];
  const categoryImage: Record<string, string> = {
    writing: "/products/pilot-kakuno-fountain-pen-fine.webp",
    paper: "/products/brustro-artists-sketchbook-a4-160gsm.webp",
    art: "/products/brustro-artists-watercolour-tubes-12.webp",
    school: "/products/camlin-scholar-geometry-box.webp",
  };

  return (
    <>
      <Hero pins={pins} />

      {/* Aisles */}
      <section className="mx-auto mt-16 max-w-[76rem] px-5" aria-labelledby="aisles">
        <div className="flex items-end justify-between gap-4">
          <h2 id="aisles" className="text-[2rem] leading-tight">
            Shop by aisle
          </h2>
          <Link href="/shop" className="text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">
            All {counts.reduce((s, c) => s + c.n, 0)} products
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              href={`/shop?category=${c.slug}`}
              className="paper-card group relative flex min-h-[13rem] flex-col overflow-hidden p-5 transition hover:shadow-[var(--shadow-lift)] sm:min-h-[15rem]"
            >
              <span aria-hidden className="block h-3 w-14 rounded-full" style={{ background: c.pigment }} />
              <span className="mt-4 font-display text-[1.6rem] leading-none">{c.label}</span>
              <span className="mt-2 max-w-[14ch] text-sm text-[color:var(--color-graphite)]">{c.blurb}</span>
              <span className="mt-auto pt-3 text-sm font-semibold" data-tabular>
                {countOf(c.slug)} items
              </span>
              <span className="absolute -bottom-6 -right-6 h-32 w-32 overflow-hidden rounded-full transition duration-500 group-hover:scale-110 sm:h-40 sm:w-40">
                <Image src={categoryImage[c.slug]} alt="" fill sizes="160px" className="object-cover" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Class lists */}
      <section className="mx-auto mt-20 max-w-[76rem] px-5" aria-labelledby="lists">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="lists" className="text-[2rem] leading-tight">
              Ready-made class lists
            </h2>
            <p className="mt-1 max-w-xl text-[color:var(--color-graphite)]">Curated with teachers. Add the whole school list to your cart in one click.</p>
          </div>
          <Link href="/class-lists" className="text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">
            Compare all lists
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {lists.map((l) => {
            const t = priceCart(l.items.map((i) => ({ unitPrice: i.product.price, quantity: i.quantity })));
            return (
              <article key={l.id} className="paper-card flex flex-col overflow-hidden">
                <Link href={`/class-lists/${l.slug}`} className="relative block aspect-[4/3] bg-[color:var(--color-linen-deep)]">
                  <Image src={l.imageUrl} alt={`Items in the ${l.name}`} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
                  <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 font-[family-name:var(--font-hand)] text-base text-[color:var(--color-ink)] backdrop-blur">
                    {l.gradeLabel}
                  </span>
                </Link>
                <div className="flex flex-1 flex-col p-4">
                  <Link href={`/class-lists/${l.slug}`} className="font-display text-xl leading-tight hover:underline">
                    {l.name}
                  </Link>
                  <p className="mt-1 text-sm text-[color:var(--color-graphite)]" data-tabular>
                    {l.items.length} products, {t.itemCount} pieces
                  </p>
                  <p className="mt-auto pt-3 text-lg font-semibold" data-tabular>
                    {formatINR(t.merchandiseTotal)}
                    {t.bulkDiscount > 0 && <span className="ml-2 text-xs font-semibold text-[color:var(--color-viridian)]">incl. bulk savings</span>}
                  </p>
                  <div className="mt-4">
                    <AddClassListButton classListId={l.id} className="w-full" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bulk discount band */}
      <section className="mx-auto mt-20 max-w-[76rem] px-5">
        <div className="relative overflow-hidden rounded-[28px] bg-[color:var(--color-ink)] px-6 py-10 text-[color:var(--color-paper)] sm:px-10 lg:grid lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:gap-10">
          <div>
            <h2 className="text-[2rem] leading-tight sm:text-[2.4rem]">
              Buying for the whole class? <span className="highlight text-[color:var(--color-ink)]">10% off at 10+</span>
            </h2>
            <p className="mt-4 max-w-[52ch] text-white/80">
              Set any item to 10 or more and that line drops by 10% automatically, in your cart, at checkout and on your receipt. No codes to remember.
            </p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/80">
              <span className="inline-flex items-center gap-2">
                <Truck size={16} /> Free delivery over ₹499
              </span>
              <span className="inline-flex items-center gap-2">
                <Tag size={16} /> Printed name labels for ₹99
              </span>
            </div>
          </div>
          <div className="mt-8 rounded-[18px] bg-[color:var(--color-paper)] p-5 text-[color:var(--color-ink)] shadow-[var(--shadow-lift)] lg:mt-0" data-tabular>
            <p className="font-[family-name:var(--font-hand)] text-lg text-[color:var(--color-cobalt)]">For example</p>
            <div className="mt-2 flex justify-between text-sm">
              <span>Classmate notebook × 10</span>
              <span className="text-[color:var(--color-faint)] line-through">{formatINR(62000)}</span>
            </div>
            <div className="mt-1 flex justify-between text-sm text-[color:var(--color-viridian)]">
              <span>Bulk discount, 10%</span>
              <span>−{formatINR(6200)}</span>
            </div>
            <div className="mt-3 flex justify-between border-t border-dashed border-[color:var(--color-ink)]/20 pt-3 text-lg font-semibold">
              <span>You pay</span>
              <span>{formatINR(55800)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Best rated */}
      <section className="mx-auto mt-20 max-w-[76rem] px-5" aria-labelledby="loved">
        <div className="flex items-end justify-between gap-4">
          <h2 id="loved" className="text-[2rem] leading-tight">
            Loved by students and artists
          </h2>
          <Link href="/shop?sort=rating" className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">
            Top rated <ArrowRight size={15} />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {topRated.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 4} />
          ))}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-[76rem] px-5" aria-labelledby="new">
        <div className="flex items-end justify-between gap-4">
          <h2 id="new" className="text-[2rem] leading-tight">
            New on the shelves
          </h2>
          <Link href="/shop?sort=newest" className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline">
            Newest <ArrowRight size={15} />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {newest.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
