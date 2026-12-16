"use client";

import clsx from "clsx";
import { SearchX, Sparkles } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import type { ProductCardData } from "@/lib/types";
import { ProductCard } from "./product-card";
import { useKitModal } from "./providers";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Product grid with a staggered reveal on load and spring layout moves as results change. */
export function ShopGrid({ products }: { products: ProductCardData[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3" data-testid="product-grid">
      <AnimatePresence mode="popLayout">
        {products.map((p, i) => (
          <motion.div
            key={p.id}
            layout={reduce ? false : "position"}
            initial={reduce ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "0px 0px -40px 0px" }}
            exit={reduce ? undefined : { opacity: 0, scale: 0.97, transition: { duration: 0.18 } }}
            transition={{
              duration: 0.7,
              ease: EASE,
              delay: i < 9 ? i * 0.05 : (i % 3) * 0.06,
              layout: { type: "spring", stiffness: 380, damping: 38 },
            }}
          >
            <ProductCard product={p} priority={i < 4} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ShopEmpty({ q }: { q: string }) {
  const { openKitBuilder } = useKitModal();
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: EASE }}
      className="rounded-[28px] bg-tile px-6 py-16 text-center sm:py-24"
      data-testid="no-results"
    >
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-paper text-ink-2 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-12px_rgb(0_0_0/0.15)]">
        <SearchX size={26} strokeWidth={1.7} />
      </span>
      <p className="t-title mx-auto mt-6 max-w-lg">{q ? `No results for “${q}”.` : "No products match."}</p>
      <p className="mx-auto mt-3 max-w-md text-ink-2">
        Try a different word, remove a brand filter, or ask the AI Kit Builder to put together what you need.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link href="/shop" className="btn btn-primary">
          Clear search and filters
        </Link>
        <button type="button" onClick={() => openKitBuilder(q)} className="btn btn-light shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]">
          <Sparkles size={16} className="text-[#2b59ff]" />
          <span className="ai-text font-medium">Ask the AI Kit Builder</span>
        </button>
      </div>
    </motion.div>
  );
}

export function ShopKitPrompt({ className }: { className?: string }) {
  const { openKitBuilder } = useKitModal();
  return (
    <div className={clsx("text-right", className)}>
      <button
        type="button"
        onClick={() => openKitBuilder()}
        className="group inline-flex items-center gap-3 rounded-[22px] bg-night py-3 pl-3 pr-5 text-left text-canvas shadow-[0_20px_40px_-24px_rgb(17_19_26/0.7)] transition hover:-translate-y-0.5"
        data-magnetic
      >
        <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-cobalt text-white">
          <Sparkles size={18} />
        </span>
        <span>
          <span className="block text-[12.5px] text-canvas/60">Need a whole kit?</span>
          <span className="block text-[15px] font-semibold text-cobalt-soft">Ask the AI Kit Builder</span>
        </span>
      </button>
    </div>
  );
}
