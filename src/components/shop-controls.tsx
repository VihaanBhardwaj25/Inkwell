"use client";

import clsx from "clsx";
import { ArrowUpDown, Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { CATEGORIES, SORTS } from "@/lib/catalog";
import { Sheet } from "./ui";

const SEGMENTS: { slug: string | null; label: string }[] = [{ slug: null, label: "All" }, ...CATEGORIES.map((c) => ({ slug: c.slug, label: c.label }))];

export function ShopShell({ brands, total, children }: { brands: string[]; total: number; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();
  const [pending, start] = useTransition();
  // The URL is the source of truth; the optimistic copy lets controls respond instantly while the server re-renders.
  const [qs, setQs] = useOptimistic(params.toString());
  const latestQs = useRef(qs);
  useEffect(() => {
    latestQs.current = qs;
  }, [qs]);

  const urlQ = params.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const [pushedQ, setPushedQ] = useState(urlQ);
  const [syncedQ, setSyncedQ] = useState(urlQ);
  // Someone else changed ?q= (e.g. the global search) — mirror it into the field.
  if (urlQ !== syncedQ) {
    setSyncedQ(urlQ);
    if (urlQ !== pushedQ) {
      setQ(urlQ);
      setPushedQ(urlQ);
    }
  }

  const [sheetOpen, setSheetOpen] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [scrollingDown, setScrollingDown] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);

  const view = new URLSearchParams(qs);
  const category = view.get("category");
  const selectedBrands = (view.get("brands") ?? "").split(",").filter(Boolean);
  const sort = view.get("sort") ?? "featured";
  const inStock = view.get("stock") === "1";
  const filterCount = selectedBrands.length + (inStock ? 1 : 0);
  const sortLabel = SORTS.find((s) => s.value === sort)?.label ?? "Featured";

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(latestQs.current);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    const nextQs = next.toString();
    latestQs.current = nextQs;
    start(() => {
      setQs(nextQs);
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
    });
  };

  // Live search: debounce keystrokes into the URL; the server re-renders results.
  useEffect(() => {
    const term = q.trim();
    if (term === pushedQ) return;
    const t = setTimeout(() => {
      setPushedQ(term);
      update({ q: term || null });
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Frost the toolbar only once it is pinned under the global nav.
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting), { rootMargin: "-53px 0px 0px 0px", threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // On phones the category row tucks away while scrolling down and returns on the way up.
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 10) return;
      setScrollingDown(narrow.matches && y > last && y > 240);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const tuckSegments = stuck && scrollingDown;

  const toggleBrand = (b: string) => {
    const set = new Set(selectedBrands);
    if (set.has(b)) set.delete(b);
    else set.add(b);
    update({ brands: Array.from(set).join(",") || null });
  };
  const toggleStock = () => update({ stock: inStock ? null : "1" });
  const clearFilters = () => update({ brands: null, stock: null });

  const committedQ = params.get("q");

  return (
    <>
      <div ref={sentinel} aria-hidden className="h-px" />
      <div
        className={clsx(
          "sticky top-[var(--hdr,72px)] z-30 px-2.5 pt-2 sm:px-4",
        )}
      >
        <div
          className={clsx(
            "mx-auto w-full max-w-[1240px] rounded-[26px] px-3 transition-[background-color,box-shadow] duration-300 sm:px-3 md:rounded-full",
            stuck ? "glass shadow-[0_18px_40px_-24px_rgb(17_19_26/0.45)]" : "bg-transparent",
          )}
        >
          <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-2 py-2 md:flex md:items-center md:gap-3">
            {/* Search */}
            <label className="group relative block min-w-0 md:w-[260px] md:flex-none lg:w-[300px]">
              <span className="sr-only">Search products</span>
              <span className="pointer-events-none absolute left-3.5 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center text-ink-3">
                {pending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-[1.75px] border-ink-3/30 border-t-ink-2" aria-hidden />
                ) : (
                  <Search size={17} strokeWidth={2} />
                )}
              </span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search products"
                className="h-11 w-full rounded-full bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)] pl-11 pr-10 text-[16px] text-ink outline-none transition-[background-color,box-shadow] duration-200 placeholder:text-ink-3 hover:shadow-[inset_0_0_0_1px_var(--color-hair-strong)] focus:bg-paper focus:shadow-[inset_0_0_0_1px_var(--color-accent),0_0_0_4px_rgb(232_74_39/0.16)] md:text-[15px] [&::-webkit-search-cancel-button]:appearance-none"
                data-testid="shop-search"
                type="search"
                enterKeyHint="search"
                autoComplete="off"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink-3 transition hover:text-ink"
                  aria-label="Clear search"
                >
                  <span className="grid h-[18px] w-[18px] place-items-center rounded-full bg-ink-3/80 text-white">
                    <X size={11} strokeWidth={3} />
                  </span>
                </button>
              )}
            </label>

            {/* Category segmented control */}
            <div
              className={clsx(
                "col-span-3 row-start-2 transition-[height,padding,opacity] duration-300 ease-[var(--ease-out)] md:col-auto md:row-auto md:h-auto md:pt-0",
                tuckSegments ? "pointer-events-none h-0 overflow-hidden pt-0 opacity-0" : "h-[54px] pt-2.5",
              )}
              inert={tuckSegments ? true : undefined}
            >
            <div role="group" aria-label="Category" className="flex h-11 items-center rounded-full bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)] p-1">
              {SEGMENTS.map((c) => {
                const active = (category ?? null) === c.slug;
                return (
                  <button
                    key={c.label}
                    type="button"
                    aria-pressed={active}
                    data-active={active}
                    onClick={() =>
                      c.slug === null
                        ? update({ category: null, brands: null })
                        : update({ category: category === c.slug ? null : c.slug, brands: null })
                    }
                    data-testid={c.slug ? `filter-category-${c.slug}` : undefined}
                    className={clsx(
                      "relative h-9 min-w-0 flex-1 rounded-full px-2 text-[14px] font-medium transition-colors duration-200 after:absolute after:-inset-y-1 after:inset-x-0 md:flex-none md:px-4",
                      active ? "text-canvas" : "text-ink-2 hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="shop-segment"
                        className="absolute inset-0 rounded-full bg-night"
                        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span className="relative">{c.label}</span>
                  </button>
                );
              })}
            </div>
            </div>

            {/* Sort: a native select (great picker on iOS) wearing a pill */}
            <label className="relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)] text-[14px] font-medium text-ink transition hover:shadow-[inset_0_0_0_1px_var(--color-hair-strong)] focus-within:shadow-[0_0_0_3px_rgb(232_74_39/0.35)] md:ml-auto lg:w-auto lg:px-4">
              <ArrowUpDown size={16} strokeWidth={2} className="text-ink-2" />
              <span className="hidden lg:inline">
                <span className="text-ink-2">Sort by </span>
                {sortLabel}
              </span>
              <ChevronDown size={14} strokeWidth={2.2} className="hidden text-ink-3 lg:block" />
              <select
                value={sort}
                onChange={(e) => update({ sort: e.target.value === "featured" ? null : e.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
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

            {/* Filters (sheet) — below the desktop sidebar breakpoint */}
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-paper shadow-[inset_0_0_0_1px_var(--color-hair)] text-[14px] font-medium text-ink transition hover:shadow-[inset_0_0_0_1px_var(--color-hair-strong)] md:w-auto md:px-4 lg:hidden"
              aria-label={filterCount ? `Filters, ${filterCount} applied` : "Filters"}
            >
              <SlidersHorizontal size={16} strokeWidth={2} />
              <span className="hidden md:inline">Filters</span>
              {filterCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold leading-none text-accent-ink md:static md:h-5 md:min-w-5" data-tabular>
                  {filterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1240px] px-5 sm:px-6">
        <div className="pt-5 sm:pt-7 lg:grid lg:grid-cols-[216px_minmax(0,1fr)] lg:gap-12">
          <aside className="hidden lg:block" aria-label="Filters">
            <div className="sticky top-[148px] pb-10">
              <FilterPanel
                brands={brands}
                selectedBrands={selectedBrands}
                inStock={inStock}
                onToggleBrand={toggleBrand}
                onToggleStock={toggleStock}
                onClear={clearFilters}
                filterCount={filterCount}
                variant="sidebar"
              />
            </div>
          </aside>

          <div className="min-w-0">
            <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-2">
              <p className="t-small text-ink-2" aria-live="polite" data-testid="result-count" data-tabular>
                {pending ? "Searching…" : `${total} product${total === 1 ? "" : "s"}`}
                {committedQ && !pending ? ` matching “${committedQ}”` : ""}
              </p>
              {filterCount > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {selectedBrands.map((b) => (
                    <FilterChip key={b} label={b} onRemove={() => toggleBrand(b)} />
                  ))}
                  {inStock && <FilterChip label="In stock" onRemove={toggleStock} />}
                  <button type="button" onClick={clearFilters} className="px-1.5 text-[13px] font-medium text-link hover:underline">
                    Clear all
                  </button>
                </div>
              )}
            </div>

            <div
              className={clsx("mt-5 transition-[opacity,filter] duration-300 ease-[var(--ease-out)] sm:mt-6", pending && "pointer-events-none opacity-40 saturate-50")}
              aria-busy={pending}
            >
              {children}
            </div>
          </div>
        </div>
      </div>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Filters"
        side="right"
        width="max-w-[400px]"
        footer={
          <div className="flex gap-3 pb-[env(safe-area-inset-bottom)]">
            <button type="button" className="btn btn-secondary flex-1" onClick={clearFilters} disabled={!filterCount}>
              Clear
            </button>
            <button type="button" className="btn btn-primary flex-[2]" onClick={() => setSheetOpen(false)}>
              Show {total} result{total === 1 ? "" : "s"}
            </button>
          </div>
        }
      >
        <div className="px-6 pb-6 pt-2">
          <FilterPanel
            brands={brands}
            selectedBrands={selectedBrands}
            inStock={inStock}
            onToggleBrand={toggleBrand}
            onToggleStock={toggleStock}
            onClear={clearFilters}
            filterCount={filterCount}
            variant="sheet"
          />
        </div>
      </Sheet>
    </>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-tile pl-3 pr-2 text-[13px] font-medium text-ink transition hover:bg-tile-2"
      aria-label={`Remove ${label} filter`}
    >
      {label}
      <X size={13} strokeWidth={2.4} className="text-ink-2" />
    </button>
  );
}

function FilterPanel({
  brands,
  selectedBrands,
  inStock,
  onToggleBrand,
  onToggleStock,
  onClear,
  filterCount,
  variant,
}: {
  brands: string[];
  selectedBrands: string[];
  inStock: boolean;
  onToggleBrand: (b: string) => void;
  onToggleStock: () => void;
  onClear: () => void;
  filterCount: number;
  variant: "sidebar" | "sheet";
}) {
  const sheet = variant === "sheet";
  return (
    <div className={clsx(sheet ? "space-y-8" : "space-y-9")}>
      <fieldset>
        <legend className={clsx("font-semibold text-ink", sheet ? "mb-1 text-[17px]" : "mb-2 text-[14px]")}>Brand</legend>
        {brands.length === 0 ? (
          <p className="t-small text-ink-3">No brands in this category.</p>
        ) : (
          <ul className={clsx(sheet && "divide-y divide-hair")}>
            {brands.map((b) => {
              const checked = selectedBrands.includes(b);
              return (
                <li key={b}>
                  <label
                    className={clsx(
                      "flex cursor-pointer items-center gap-3 text-ink transition-colors",
                      sheet ? "min-h-[52px] justify-between text-[17px]" : "-mx-2 min-h-9 rounded-[10px] px-2 text-[15px] hover:bg-black/[0.035]",
                    )}
                  >
                    {sheet && <span className="truncate">{b}</span>}
                    <span className="relative grid h-[20px] w-[20px] shrink-0 place-items-center">
                      <input
                        type="checkbox"
                        className="peer absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none rounded-[6px] border-[1.5px] border-[#b2a690] bg-paper transition-colors duration-200 checked:border-accent checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        checked={checked}
                        onChange={() => onToggleBrand(b)}
                        data-testid={`filter-brand-${b}`}
                      />
                      <Check size={13} strokeWidth={3.2} className="pointer-events-none relative scale-50 text-white opacity-0 transition duration-200 peer-checked:scale-100 peer-checked:opacity-100" />
                    </span>
                    {!sheet && <span className="truncate">{b}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <fieldset>
        <legend className={clsx("font-semibold text-ink", sheet ? "mb-1 text-[17px]" : "mb-2 text-[14px]")}>Availability</legend>
        <label className={clsx("flex cursor-pointer items-center justify-between gap-4 text-ink", sheet ? "min-h-[52px] text-[17px]" : "min-h-10 text-[15px]")}>
          <span>In stock only</span>
          <span className="relative inline-flex h-[28px] w-[46px] shrink-0">
            <input
              type="checkbox"
              role="switch"
              aria-checked={inStock}
              className="peer absolute inset-0 z-10 m-0 h-full w-full cursor-pointer opacity-0"
              checked={inStock}
              onChange={onToggleStock}
            />
            <span className="absolute inset-0 rounded-full bg-[#ddd2c0] transition-colors duration-300 peer-checked:bg-success peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
            <span className="absolute left-[2px] top-[2px] h-6 w-6 rounded-full bg-paper shadow-[0_2px_5px_rgb(0_0_0/0.16),0_0_0_0.5px_rgb(0_0_0/0.04)] transition-transform duration-300 ease-[var(--ease-out)] peer-checked:translate-x-[18px]" />
          </span>
        </label>
      </fieldset>

      {!sheet && filterCount > 0 && (
        <button type="button" className="text-[14px] font-medium text-link hover:underline" onClick={onClear}>
          Clear filters
        </button>
      )}
    </div>
  );
}
