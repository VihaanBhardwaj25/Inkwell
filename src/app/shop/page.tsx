import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopShell } from "@/components/shop-controls";
import { ShopEmpty, ShopGrid, ShopKitPrompt } from "@/components/shop-grid";
import { categoryEnum, type Category } from "@/db/schema";
import { CATEGORIES, SORTS, type SortValue } from "@/lib/catalog";
import { pigmentClass } from "@/lib/pigments";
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
      <header className={`px-2 pt-3 sm:px-3 ${pigmentClass(category ?? "writing")}`}>
        <div className="grain relative mx-auto max-w-[1440px] overflow-hidden rounded-[30px] bg-tile sm:rounded-[40px]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-[10%] -top-[40%] h-[160%] w-[55%] rounded-full bg-[radial-gradient(closest-side,var(--pg-tint),transparent)] opacity-90 blur-2xl"
          />
          <div className="relative mx-auto flex max-w-[1240px] flex-wrap items-end justify-between gap-8 px-5 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16">
            <div className="max-w-3xl animate-fade-up">
              <p className="flex items-center gap-2 font-mono text-[13px] text-ink-3">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--pg)]" aria-hidden />
                {results.length} {results.length === 1 ? "product" : "products"}
                {cat ? ` in ${cat.label.toLowerCase()}` : " across four aisles"}
              </p>
              <h1 className="t-display mt-4">{cat ? cat.label : "Shop everything"}</h1>
              <p className="t-lead mt-4 max-w-[40rem]">
                {cat ? `${cat.blurb}.` : "Every pen, page and pigment we stock."} Buy 10 or more of anything and save 10%.
              </p>
            </div>
            <ShopKitPrompt className="hidden shrink-0 animate-fade-up pb-1 [animation-delay:120ms] md:block" />
          </div>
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
