"use client";

import clsx from "clsx";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { CATEGORIES, SORTS } from "@/lib/catalog";
import { Sheet } from "./ui";

export function ShopShell({ brands, total, children }: { brands: string[]; total: number; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const first = useRef(true);

  const category = params.get("category");
  const selectedBrands = (params.get("brands") ?? "").split(",").filter(Boolean);
  const sort = params.get("sort") ?? "featured";
  const inStock = params.get("stock") === "1";

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Live search: debounce keystrokes into the URL; the server re-renders results.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => update({ q: q.trim() || null }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const toggleBrand = (b: string) => {
    const set = new Set(selectedBrands);
    if (set.has(b)) set.delete(b);
    else set.add(b);
    update({ brands: Array.from(set).join(",") || null });
  };

  const activeCount = (category ? 1 : 0) + selectedBrands.length + (inStock ? 1 : 0);

  const filters = (
    <div className="space-y-7">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Category</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="chip" data-active={!category} onClick={() => update({ category: null, brands: null })}>
            All
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c.slug}
              type="button"
              className="chip"
              data-active={category === c.slug}
              onClick={() => update({ category: category === c.slug ? null : c.slug, brands: null })}
              data-testid={`filter-category-${c.slug}`}
            >
              <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: c.pigment }} />
              {c.label}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">Brand</legend>
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 lg:grid-cols-1">
          {brands.map((b) => (
            <label key={b} className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem]">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[color:var(--color-cobalt)]"
                checked={selectedBrands.includes(b)}
                onChange={() => toggleBrand(b)}
                data-testid={`filter-brand-${b}`}
              />
              {b}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-center gap-2.5 text-[0.9375rem]">
        <input type="checkbox" className="h-4 w-4 accent-[color:var(--color-cobalt)]" checked={inStock} onChange={() => update({ stock: inStock ? null : "1" })} />
        In stock only
      </label>
      {activeCount > 0 && (
        <button type="button" className="text-sm font-semibold text-[color:var(--color-cobalt)] hover:underline" onClick={() => update({ category: null, brands: null, stock: null })}>
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr]">
      <aside className="hidden lg:block">
        <div className="glass sticky top-24 rounded-[22px] p-5">{filters}</div>
      </aside>

      <div>
        <div className="glass sticky top-[4.6rem] z-30 -mx-1 flex flex-wrap items-center gap-2 rounded-[20px] p-2 sm:top-24">
          <label className="relative min-w-0 flex-1 basis-56">
            <span className="sr-only">Search products</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[color:var(--color-graphite)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, brand or description"
              className="field !rounded-[14px] !border-transparent !bg-white/80 !py-2.5 pl-10 pr-9"
              data-testid="shop-search"
              type="search"
            />
            {q && (
              <button type="button" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 hover:bg-black/5" aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </label>
          <button type="button" onClick={() => setSheetOpen(true)} className="btn btn-ghost btn-sm !bg-white/70 lg:hidden">
            <SlidersHorizontal size={16} /> Filters{activeCount ? ` (${activeCount})` : ""}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="hidden text-[color:var(--color-graphite)] sm:inline">Sort</span>
            <select
              value={sort}
              onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
              className="field !w-auto !rounded-[14px] !border-transparent !bg-white/80 !py-2.5 pr-8 text-sm"
              data-testid="shop-sort"
              aria-label="Sort products"
            >
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="mt-4 text-sm text-[color:var(--color-graphite)]" aria-live="polite" data-testid="result-count">
          {pending ? "Searching…" : `${total} product${total === 1 ? "" : "s"}`}
          {params.get("q") && !pending ? ` matching “${params.get("q")}”` : ""}
        </p>

        <div className={clsx("mt-4 transition-opacity duration-200", pending && "pointer-events-none opacity-50")} aria-busy={pending}>
          {children}
        </div>
      </div>

      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Filters" side="left" width="max-w-sm">
        <div className="p-5">{filters}</div>
        <div className="sticky bottom-0 p-5">
          <button type="button" className="btn btn-ink w-full" onClick={() => setSheetOpen(false)}>
            Show {total} results
          </button>
        </div>
      </Sheet>
    </div>
  );
}
