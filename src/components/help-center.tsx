"use client";

import clsx from "clsx";
import {
  BadgeIndianRupee,
  CreditCard,
  Layers,
  MessageCircleQuestion,
  PackageSearch,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Tag,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useState, type ComponentType } from "react";
import type { FaqEntry, FaqSection } from "@/lib/faq";
import { openSupport } from "@/lib/support-events";

const SECTION_STYLE: Record<string, { icon: ComponentType<{ size?: number; strokeWidth?: number }>; pigment: string }> = {
  orders: { icon: Truck, pigment: "pigment-writing" },
  stock: { icon: PackageSearch, pigment: "pigment-school" },
  pricing: { icon: BadgeIndianRupee, pigment: "pigment-paper" },
  payments: { icon: CreditCard, pigment: "pigment-writing" },
  "class-lists": { icon: Layers, pigment: "pigment-school" },
  "kit-builder": { icon: Sparkles, pigment: "pigment-art" },
  labels: { icon: Tag, pigment: "pigment-art" },
  account: { icon: UserRound, pigment: "pigment-writing" },
  reviews: { icon: Star, pigment: "pigment-paper" },
  returns: { icon: RotateCcw, pigment: "pigment-art" },
};

const EASE = [0.22, 1, 0.36, 1] as const;

function norm(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}₹%@ ]+/gu, " ");
}

function matches(e: FaqEntry, tokens: string[]) {
  const hay = norm(`${e.q} ${e.a} ${e.keywords.join(" ")}`);
  return tokens.every((t) => hay.includes(t));
}

export function HelpCenter({ sections }: { sections: FaqSection[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const reduce = useReducedMotion();

  const tokens = useMemo(() => norm(query).split(/\s+/).filter((t) => t.length > 1), [query]);
  const filtered = useMemo(
    () => sections.map((s) => ({ ...s, entries: tokens.length ? s.entries.filter((e) => matches(e, tokens)) : s.entries })).filter((s) => s.entries.length),
    [sections, tokens],
  );
  const resultCount = filtered.reduce((n, s) => n + s.entries.length, 0);
  const total = sections.reduce((n, s) => n + s.entries.length, 0);
  const autoOpen = tokens.length > 0 && resultCount <= 3;

  // Deep links (/help#delivery-cost) open and reveal that answer, including links followed on this page.
  useEffect(() => {
    const reveal = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id || !sections.some((s) => s.entries.some((e) => e.id === id))) return;
      setQuery("");
      setOpen((o) => new Set(o).add(id));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [sections, reduce]);

  const toggle = (id: string) =>
    setOpen((o) => {
      const next = new Set(o);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="mt-10 sm:mt-12">
      <div className="relative max-w-[640px]">
        <Search size={20} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden />
        <label htmlFor="faq-search" className="sr-only">
          Search help articles
        </label>
        <input
          id="faq-search"
          data-testid="faq-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 80))}
          placeholder="Search delivery, refunds, bulk discount…"
          autoComplete="off"
          className="h-14 w-full rounded-full border border-[#cfc4b2] bg-paper pl-13 pr-12 text-[17px] text-ink outline-none transition placeholder:text-ink-3 focus:border-accent focus:shadow-[0_0_0_4px_rgb(232_74_39/0.16)] [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/[0.06] text-ink-2 hover:bg-black/[0.1]"
          >
            <X size={15} />
          </button>
        )}
      </div>
      <p className="mt-3 text-[14px] text-ink-2" aria-live="polite" data-testid="faq-count">
        {tokens.length ? `${resultCount} of ${total} answers match “${query.trim()}”` : `${total} answers in ${sections.length} topics`}
      </p>

      {/* Topic chips (all sizes) */}
      {!tokens.length && (
        <nav aria-label="Help topics" className="no-scrollbar -mx-5 mt-6 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0 lg:hidden">
          {sections.map((s) => (
            <a key={s.id} href={`#topic-${s.id}`} className="pill shrink-0">
              {s.title}
            </a>
          ))}
        </nav>
      )}

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Help topics" className="hidden lg:block">
          <ul className="sticky top-[84px] space-y-0.5">
            {sections.map((s) => {
              const st = SECTION_STYLE[s.id];
              const count = filtered.find((f) => f.id === s.id)?.entries.length ?? 0;
              return (
                <li key={s.id}>
                  <a
                    href={`#topic-${s.id}`}
                    className={clsx(
                      "flex items-center justify-between gap-3 rounded-[12px] px-3 py-2 text-[15px] transition-colors hover:bg-black/[0.04]",
                      count === 0 ? "text-ink-3" : "text-ink",
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className={clsx("h-2 w-2 rounded-full bg-[var(--pg)]", st?.pigment)} aria-hidden />
                      {s.title}
                    </span>
                    <span className="text-[13px] text-ink-3" data-tabular>
                      {count}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="min-w-0">
          {filtered.length === 0 ? (
            <div className="rounded-[28px] bg-tile p-8 text-center sm:p-12" data-testid="faq-empty">
              <p className="t-title">No answers match that yet.</p>
              <p className="mx-auto mt-2 max-w-[28rem] text-ink-2">Try a shorter search, or ask the assistant. It can look up products and your orders too.</p>
              <button type="button" onClick={() => openSupport(query.trim())} className="btn btn-primary mt-6">
                <MessageCircleQuestion size={18} aria-hidden /> Ask the assistant
              </button>
            </div>
          ) : (
            <div className="space-y-14 sm:space-y-16">
              {filtered.map((s) => {
                const st = SECTION_STYLE[s.id];
                const Icon = st?.icon ?? MessageCircleQuestion;
                return (
                  <section key={s.id} id={`topic-${s.id}`} aria-labelledby={`topic-${s.id}-title`} className="scroll-mt-24">
                    <div className="flex items-start gap-4">
                      <span className={clsx("grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--pg-tint)] text-[var(--pg-deep)]", st?.pigment)}>
                        <Icon size={21} strokeWidth={1.8} />
                      </span>
                      <div>
                        <h2 id={`topic-${s.id}-title`} className="t-title">
                          {s.title}
                        </h2>
                        <p className="mt-1 text-[15px] text-ink-2">{s.blurb}</p>
                      </div>
                    </div>
                    <div className="mt-5 border-t border-hair">
                      {s.entries.map((e) => {
                        const isOpen = autoOpen || open.has(e.id);
                        return (
                          <div key={e.id} id={e.id} data-testid="faq-item" className="scroll-mt-24 border-b border-hair">
                            <h3>
                              <button
                                type="button"
                                aria-expanded={isOpen}
                                aria-controls={`${e.id}-answer`}
                                onClick={() => toggle(e.id)}
                                className="group flex w-full items-center justify-between gap-6 py-5 text-left text-[17px] font-semibold tracking-[-0.016em] sm:text-[19px]"
                              >
                                <span className="group-hover:text-accent-deep">{e.q}</span>
                                <span
                                  className={clsx(
                                    "grid h-8 w-8 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-300",
                                    isOpen ? "rotate-45 bg-night text-white" : "bg-tile text-ink group-hover:bg-tile-2",
                                  )}
                                  aria-hidden
                                >
                                  <Plus size={16} strokeWidth={2.2} />
                                </span>
                              </button>
                            </h3>
                            <AnimatePresence initial={false}>
                              {isOpen && (
                                <motion.div
                                  id={`${e.id}-answer`}
                                  role="region"
                                  aria-label={e.q}
                                  initial={reduce ? false : { height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                                  transition={{ duration: 0.4, ease: EASE }}
                                  className="overflow-hidden"
                                >
                                  <div className="max-w-[64ch] pb-6 pr-12 text-[16px] leading-[1.6] text-ink-2 sm:text-[17px]" data-testid="faq-answer">
                                    <p>{e.a}</p>
                                    {e.link && (
                                      <Link href={e.link.href} className="link link-chevron mt-3 font-medium">
                                        {e.link.label}
                                      </Link>
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <div className="relative mt-16 overflow-hidden rounded-[28px] bg-night p-8 text-white sm:mt-20 sm:p-10">
            <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-50 blur-[80px] [background:radial-gradient(closest-side,#2b59ff,transparent)]" />
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="t-title">Still have a question?</p>
                <p className="mt-2 max-w-[30rem] text-[16px] text-white/70">
                  Ask the InkWell assistant. It knows our policies and products, and can check your orders when you&apos;re signed in.
                </p>
              </div>
              <button type="button" onClick={() => openSupport()} className="btn btn-light shrink-0" data-testid="help-ask-assistant">
                <MessageCircleQuestion size={18} aria-hidden /> Ask the assistant
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
