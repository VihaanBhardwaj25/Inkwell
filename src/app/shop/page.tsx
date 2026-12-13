import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductCard } from "@/components/product-card";
import { ShopShell } from "@/components/shop-controls";
import { categoryEnum, type Category } from "@/db/schema";
import { CATEGORIES, SORTS, type SortValue } from "@/lib/catalog";
import { getBrands, searchProducts } from "@/lib/queries";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const cat = CATEGORIES.find((c) => c.slug === sp.category);
  return { title: cat ? `${cat.label} supplies` : "Shop all" };
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 80);
  const catRaw = one(sp.category);
  const category = (categoryEnum.enumValues as readonly string[]).includes(catRaw) ? (catRaw as Category) : null;
  const sortRaw = one(sp.sort);
  const sort = (SORTS.some((s) => s.value === sortRaw) ? sortRaw : "featured") as SortValue;
  const brands = one(sp.brands).split(",").filter(Boolean).slice(0, 20);
  const inStock = one(sp.stock) === "1";

  const [results, allBrands] = await Promise.all([searchProducts({ q, category, brands, sort, inStock }), getBrands(category)]);
  const cat = CATEGORIES.find((c) => c.slug === category);

  return (
    <div className="mx-auto max-w-[76rem] px-5 pt-10">
      <header className="mb-8 max-w-2xl">
        <h1 className="text-[2.6rem] leading-tight">{cat ? cat.label : "Shop all"}</h1>
        <p className="mt-2 text-[color:var(--color-graphite)]">
          {cat ? cat.blurb : "Every pen, page and pigment we stock"} — prices in rupees, with 10% off any item you buy 10 or more of.
        </p>
      </header>
      <Suspense>
        <ShopShell brands={allBrands} total={results.length}>
          {results.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3" data-testid="product-grid">
              {results.map((p, i) => (
                <ProductCard key={p.id} product={p} priority={i < 3} />
              ))}
            </div>
          ) : (
            <div className="paper-card p-10 text-center" data-testid="no-results">
              <p className="font-display text-2xl">No products match</p>
              <p className="mx-auto mt-2 max-w-md text-[color:var(--color-graphite)]">
                Try a different word, remove a brand filter, or ask the AI Kit Builder to put together what you need.
              </p>
              <Link href="/shop" className="btn btn-ink mt-6">
                Clear search and filters
              </Link>
            </div>
          )}
        </ShopShell>
      </Suspense>
    </div>
  );
}
