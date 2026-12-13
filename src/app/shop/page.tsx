import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopShell } from "@/components/shop-controls";
import { ShopEmpty, ShopGrid, ShopKitPrompt } from "@/components/shop-grid";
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
    <div className="pb-4">
      <header className="mx-auto w-full max-w-[1240px] px-5 pt-10 sm:px-6 sm:pt-14 lg:pt-16">
        <div className="flex items-end justify-between gap-8 pb-4 sm:pb-6">
          <div className="max-w-2xl animate-fade-up">
            <h1 className="t-headline">{cat ? cat.label : "Shop all"}</h1>
            <p className="t-lead mt-2.5">
              {cat ? `${cat.blurb}.` : "Every pen, page and pigment we stock."} <br className="hidden sm:block" />
              Buy 10 or more of anything and save 10%.
            </p>
          </div>
          <ShopKitPrompt className="hidden shrink-0 animate-fade-up pb-1 [animation-delay:120ms] md:block" />
        </div>
      </header>
      <Suspense>
        <ShopShell brands={allBrands} total={results.length}>
          {results.length ? <ShopGrid products={results} /> : <ShopEmpty q={q} />}
        </ShopShell>
      </Suspense>
    </div>
  );
}
