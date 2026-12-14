"use client";

import clsx from "clsx";
import { ArrowRight, CornerDownLeft, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { CATEGORIES, categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import type { ProductCardData } from "@/lib/types";
import { ProductImage } from "./product-image";
import { useKitModal } from "./providers";
import { Modal } from "./ui";

const SUGGESTIONS = ["Gel pen", "Watercolour", "Geometry box", "Kokuyo", "Sketchbook", "Faber-Castell"];

const QUICK_LINKS: { label: string; href: string | null }[] = [
  { label: "Shop all products", href: "/shop" },
  ...CATEGORIES.map((c) => ({ label: c.label, href: `/shop?category=${c.slug}` })),
  { label: "Class lists", href: "/class-lists" },
  { label: "AI Kit Builder", href: null }, // opens the Kit Builder modal
];

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { openKitBuilder } = useKitModal();
  const listId = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductCardData[] | null>(null);
  const [loading, setLoading] = useState(false);
  // Keyboard highlight, scoped to the query it was set for so it resets as you type.
  const [active, setActive] = useState<{ q: string; i: number }>({ q: "", i: -1 });

  useEffect(() => {
    if (!open) return;
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { results: ProductCardData[] };
        setResults(json.results);
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 140);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, open]);

  const term = q.trim();
  const showResults = term.length >= 2 ? results : null;
  const submit = (value: string) => {
    onClose();
    router.push(`/shop?q=${encodeURIComponent(value)}`);
  };
  const openKit = () => {
    onClose();
    openKitBuilder(term);
  };
  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  // Everything the arrow keys can land on, in visual order.
  type Item = { key: string; go: () => void };
  const items: Item[] = showResults
    ? [
        ...showResults.map((p) => ({ key: `p-${p.id}`, go: () => go(`/products/${p.slug}`) })),
        ...(showResults.length ? [{ key: "all", go: () => submit(term) }] : []),
      ]
    : !loading
      ? QUICK_LINKS.map((l) => ({ key: `l-${l.label}`, go: () => (l.href ? go(l.href) : openKit()) }))
      : [];
  const activeIndex = active.q === q ? Math.min(active.i, items.length - 1) : -1;
  const optionId = (key: string) => `${listId}-${key}`;
  const isActive = (key: string) => activeIndex >= 0 && items[activeIndex]?.key === key;

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!items.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const dir = e.key === "ArrowDown" ? 1 : -1;
      const next = activeIndex < 0 ? (dir === 1 ? 0 : items.length - 1) : (activeIndex + dir + items.length) % items.length;
      setActive({ q, i: next });
      document.getElementById(optionId(items[next].key))?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      items[activeIndex].go();
    }
  };
  const hover = (key: string) => () => {
    const i = items.findIndex((it) => it.key === key);
    if (i !== activeIndex) setActive({ q, i });
  };

  return (
    <Modal open={open} onClose={onClose} label="Search InkWell" className="max-w-[680px] overflow-hidden">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (term) submit(term);
        }}
        className="flex h-[68px] items-center gap-3 border-b border-black/[0.07] pl-5 pr-16 sm:h-[76px] sm:pl-7"
        role="search"
      >
        <span className="grid h-6 w-6 shrink-0 place-items-center text-ink-2">
          {loading ? (
            <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-ink-3/30 border-t-ink-2" aria-hidden />
          ) : (
            <Search size={22} strokeWidth={2} />
          )}
        </span>
        <input
          data-autofocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search InkWell"
          className="h-full w-full min-w-0 bg-transparent text-[21px] font-medium tracking-[-0.02em] text-ink outline-none placeholder:font-normal placeholder:text-ink-3 sm:text-[24px] [&::-webkit-search-cancel-button]:appearance-none"
          aria-label="Search products"
          data-testid="search-input"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? optionId(items[activeIndex].key) : undefined}
        />
      </form>

      <div id={listId} className="max-h-[min(62vh,560px)] overflow-y-auto overscroll-contain px-2.5 pb-3 pt-2 sm:px-4 sm:pb-4">
        {/* Empty: quick links + popular searches */}
        {!showResults && !loading && (
          <div className="grid gap-x-8 gap-y-6 px-0 pt-3 sm:grid-cols-[1.1fr_1fr] sm:px-3">
            <section>
              <p className="t-micro mb-1.5 px-3 font-medium text-ink-3">Quick links</p>
              <ul role="listbox" aria-label="Quick links">
                {QUICK_LINKS.map((l) => {
                  const key = `l-${l.label}`;
                  const cls = clsx(
                    "-mx-0 flex h-11 w-full items-center gap-3 rounded-[12px] px-3 text-left text-[15px] font-medium transition-colors",
                    isActive(key) ? "bg-black/[0.05] text-ink" : "text-ink hover:bg-black/[0.04]",
                  );
                  const inner = (
                    <>
                      <ArrowRight size={15} strokeWidth={2} className={clsx("shrink-0 transition-transform", isActive(key) ? "translate-x-0.5 text-ink-2" : "text-ink-3")} />
                      {!l.href ? (
                        <span className="inline-flex items-center gap-1.5">
                          <span className="ai-text">{l.label}</span>
                          <Sparkles size={13} className="text-[#7b3cf0]" />
                        </span>
                      ) : (
                        l.label
                      )}
                    </>
                  );
                  return (
                    <li key={key} id={optionId(key)} role="option" aria-selected={isActive(key)} onMouseMove={hover(key)}>
                      {l.href ? (
                        <Link href={l.href} tabIndex={-1} onClick={onClose} className={cls}>
                          {inner}
                        </Link>
                      ) : (
                        <button type="button" tabIndex={-1} onClick={openKit} className={cls}>
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            <section className="order-first px-3 sm:order-none sm:border-l sm:border-black/[0.06] sm:pl-8 sm:pr-0">
              <p className="t-micro mb-3 font-medium text-ink-3">Popular searches</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[14px] font-medium text-ink transition-colors hover:bg-black/[0.09]"
                    onClick={() => setQ(s)}
                  >
                    <Search size={13} strokeWidth={2.2} className="text-ink-3" />
                    {s}
                  </button>
                ))}
              </div>
              <p className="t-small mt-6 hidden text-ink-2 sm:block">
                Buy 10 or more of any item and save 10%. Applied automatically in your cart.
              </p>
            </section>
          </div>
        )}

        {/* First load for a query */}
        {loading && !showResults && (
          <div className="space-y-1 px-1 pt-2" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4 p-2">
                <div className="skeleton h-14 w-14 shrink-0 !rounded-[14px]" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3.5 w-2/3" />
                  <div className="skeleton h-3 w-1/3" />
                </div>
                <div className="skeleton h-3.5 w-12" />
              </div>
            ))}
          </div>
        )}

        {/* No matches */}
        {showResults && showResults.length === 0 && (
          <div className="px-4 py-10 text-center">
            <p className="text-[17px] font-semibold tracking-[-0.016em]">No results for “{term}”.</p>
            <p className="t-small mx-auto mt-1.5 max-w-sm text-ink-2">Try a brand like Camlin or a type like “brush”.</p>
            <button type="button" onClick={openKit} className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-black/[0.05] px-4 text-[14px] font-medium transition-colors hover:bg-black/[0.09]">
              <Sparkles size={14} className="text-[#5a35eb]" />
              <span className="ai-text">Ask the AI Kit Builder</span>
            </button>
          </div>
        )}

        {/* Results */}
        {showResults && showResults.length > 0 && (
          <div className={clsx("transition-opacity duration-200", loading && "opacity-60")}>
            <p className="t-micro px-3 pb-1.5 pt-2 font-medium text-ink-3 sm:px-4">Products</p>
            <ul role="listbox" aria-label="Products">
              {showResults.map((p) => {
                const key = `p-${p.id}`;
                return (
                  <li key={p.id} id={optionId(key)} role="option" aria-selected={isActive(key)} onMouseMove={hover(key)}>
                    <Link
                      href={`/products/${p.slug}`}
                      onClick={onClose}
                      tabIndex={-1}
                      className={clsx("flex items-center gap-4 rounded-[16px] p-2 pr-3 transition-colors sm:pr-4", isActive(key) ? "bg-black/[0.05]" : "hover:bg-black/[0.035]")}
                    >
                      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[14px] bg-tile">
                        <ProductImage src={p.imageUrl} alt="" sizes="56px" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 text-[15px] leading-snug tracking-[-0.012em] text-ink sm:line-clamp-1">
                          <Highlight text={p.name} term={term} />
                        </span>
                        <span className="t-small block truncate text-ink-2">
                          {p.brand} · {categoryLabel(p.category)}
                        </span>
                      </span>
                      <span className="shrink-0 text-[15px] font-medium text-ink" data-tabular>
                        {formatINR(p.price)}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li id={optionId("all")} role="option" aria-selected={isActive("all")} onMouseMove={hover("all")} className="mt-1 border-t border-black/[0.06] pt-1">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => submit(term)}
                  className={clsx(
                    "flex h-12 w-full items-center gap-3 rounded-[14px] px-3 text-left text-[15px] font-medium text-link transition-colors sm:px-4",
                    isActive("all") ? "bg-black/[0.05]" : "hover:bg-black/[0.035]",
                  )}
                >
                  <Search size={16} strokeWidth={2.2} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">See all results for “{term}”</span>
                  <CornerDownLeft size={15} className="hidden shrink-0 text-ink-3 sm:block" aria-hidden />
                </button>
              </li>
            </ul>
          </div>
        )}
      </div>

      <div className="hidden items-center gap-5 border-t border-black/[0.06] px-7 py-3 text-[12px] text-ink-3 sm:flex" aria-hidden>
        <Hint keys={["↑", "↓"]}>to navigate</Hint>
        <Hint keys={["↵"]}>to open</Hint>
        <Hint keys={["esc"]}>to close</Hint>
      </div>
    </Modal>
  );
}

function Hint({ keys, children }: { keys: string[]; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {keys.map((k) => (
        <kbd key={k} className="grid h-5 min-w-5 place-items-center rounded-[6px] bg-black/[0.06] px-1 font-sans text-[11px] font-medium text-ink-2">
          {k}
        </kbd>
      ))}
      {children}
    </span>
  );
}

/** Emphasises the part of a product name that matches what was typed. */
function Highlight({ text, term }: { text: string; term: string }) {
  const i = term.length >= 2 ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="font-semibold">{text.slice(i, i + term.length)}</span>
      {text.slice(i + term.length)}
    </>
  );
}
