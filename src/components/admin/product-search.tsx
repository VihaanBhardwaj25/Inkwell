"use client";

import clsx from "clsx";
import { Search, X } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

function buildHref(pathname: string, term: string, low: boolean) {
  const p = new URLSearchParams();
  if (term.trim()) p.set("q", term.trim());
  if (low) p.set("filter", "low");
  return `${pathname}${p.toString() ? `?${p}` : ""}`;
}

export function AdminProductSearch({ initial, lowOnly, counts }: { initial: string; lowOnly: boolean; counts?: { all: number; low: number } }) {
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const [q, setQ] = useState(initial);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => start(() => router.replace(buildHref(pathname, q, lowOnly), { scroll: false })), 200);
    return () => clearTimeout(t);
  }, [q, lowOnly, pathname, router]);

  // "/" jumps to search, like most pro tools.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || el?.closest("input, textarea, select, [contenteditable='true']")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const segments = [
    { low: false, label: "All", n: counts?.all },
    { low: true, label: "Low stock", n: counts?.low },
  ];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <label className="relative block w-full sm:max-w-[420px]">
        <span className="sr-only">Filter products</span>
        <Search size={16} strokeWidth={2} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
        <input
          ref={inputRef}
          className="h-10 w-full rounded-[12px] bg-tile pl-10 pr-10 text-[15px] text-ink outline-none transition-[background-color,box-shadow] duration-200 placeholder:text-ink-3 hover:bg-tile-2/70 focus:bg-paper focus:shadow-[0_0_0_1px_var(--color-accent),0_0_0_4px_rgb(232_74_39/0.16)]"
          placeholder="Search by name, brand or category"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setQ("");
              e.currentTarget.blur();
            }
          }}
        />
        {q ? (
          <button
            type="button"
            onClick={() => {
              setQ("");
              inputRef.current?.focus();
            }}
            className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full bg-black/[0.08] text-ink-2 transition hover:bg-black/[0.14] hover:text-ink"
            aria-label="Clear search"
          >
            <X size={13} strokeWidth={2.4} />
          </button>
        ) : (
          <kbd className="pointer-events-none absolute right-3 top-1/2 hidden h-5 -translate-y-1/2 place-items-center rounded-[6px] bg-paper px-1.5 font-sans text-[11px] font-medium text-ink-3 shadow-[0_0_0_1px_rgb(0_0_0/0.08)] sm:grid">
            /
          </kbd>
        )}
      </label>

      <LayoutGroup id="product-filter">
        <div
          role="radiogroup"
          aria-label="Stock filter"
          className={clsx("inline-flex shrink-0 self-start rounded-full bg-tile p-1 sm:self-auto", pending && "opacity-80")}
        >
          {segments.map((s) => {
            const on = s.low === lowOnly;
            return (
              <button
                key={s.label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => !on && start(() => router.replace(buildHref(pathname, q, s.low), { scroll: false }))}
                className={clsx(
                  "relative flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors",
                  on ? "text-ink" : "text-ink-2 hover:text-ink",
                )}
              >
                {on && (
                  <motion.span
                    layoutId="product-filter-thumb"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-paper shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_0.5px_rgb(0_0_0/0.06)]"
                  />
                )}
                <span className="relative">{s.label}</span>
                {s.n != null && (
                  <span className={clsx("relative text-[12px] font-semibold", s.low && s.n > 0 ? "text-warning" : "text-ink-3")} data-tabular>
                    {s.n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </div>
  );
}
