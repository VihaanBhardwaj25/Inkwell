"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryLabel } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import type { ProductCardData } from "@/lib/types";
import { ProductImage } from "./product-image";
import { Modal } from "./ui";

const SUGGESTIONS = ["Gel pen", "Watercolour", "Geometry box", "Kokuyo", "Sketchbook", "Faber-Castell"];

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<ProductCardData[] | null>(null);
  const [loading, setLoading] = useState(false);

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

  const showResults = q.trim().length >= 2 ? results : null;
  const submit = (term: string) => {
    onClose();
    router.push(`/shop?q=${encodeURIComponent(term)}`);
  };

  return (
    <Modal open={open} onClose={onClose} label="Search InkWell" className="max-w-xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) submit(q.trim());
        }}
        className="flex items-center gap-3 border-b border-[color:var(--color-ink)]/10 px-5 py-4 pr-14"
      >
        <Search size={20} className="shrink-0 text-[color:var(--color-graphite)]" />
        <input
          data-autofocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by product, brand or description"
          className="w-full bg-transparent text-lg outline-none placeholder:text-[color:var(--color-faint)]"
          aria-label="Search products"
          data-testid="search-input"
        />
      </form>
      <div className="max-h-[60vh] overflow-y-auto p-2">
        {!showResults && !loading && (
          <div className="p-3">
            <p className="mb-3 text-sm text-[color:var(--color-graphite)]">Popular searches</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="chip" onClick={() => setQ(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {loading && !showResults && (
          <div className="space-y-2 p-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="skeleton h-14 w-14" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3 w-2/3" />
                  <div className="skeleton h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        )}
        {showResults && showResults.length === 0 && (
          <p className="p-4 text-[color:var(--color-graphite)]">
            Nothing matches “{q}”. Try a brand like Camlin or a type like “brush”.
          </p>
        )}
        {showResults?.map((p) => (
          <Link
            key={p.id}
            href={`/products/${p.slug}`}
            onClick={onClose}
            className="flex items-center gap-3 rounded-[14px] p-2 transition hover:bg-[color:var(--color-ink)]/5"
          >
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-[color:var(--color-linen)]">
              <ProductImage src={p.imageUrl} alt="" sizes="56px" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{p.name}</span>
              <span className="block text-sm text-[color:var(--color-graphite)]">
                {p.brand} · {categoryLabel(p.category)}
              </span>
            </span>
            <span className="font-semibold" data-tabular>
              {formatINR(p.price)}
            </span>
          </Link>
        ))}
        {showResults && showResults.length > 0 && (
          <button type="button" onClick={() => submit(q.trim())} className="mt-1 w-full rounded-[14px] p-3 text-left text-sm font-semibold text-[color:var(--color-cobalt)] hover:bg-[color:var(--color-ink)]/5">
            See all results for “{q.trim()}”
          </button>
        )}
      </div>
    </Modal>
  );
}
