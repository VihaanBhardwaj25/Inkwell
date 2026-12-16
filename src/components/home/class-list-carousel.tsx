"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { formatINR } from "@/lib/money";
import { AddClassListButton } from "../class-list-actions";

type L = { id: number; slug: string; name: string; gradeLabel: string; description: string; imageUrl: string; pieces: number; products: number; total: number; savings: number };

export function ClassListCarousel({ lists }: { lists: L[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.8, 440), behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div
        ref={scroller}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-2 sm:gap-5 sm:px-[max(1.5rem,calc((100vw-1240px)/2+1.5rem))]"
      >
        {lists.map((l) => (
          <article key={l.id} className="group/card flex w-[84vw] max-w-[420px] shrink-0 snap-start flex-col overflow-hidden rounded-[30px] bg-paper p-2.5 shadow-[inset_0_0_0_1px_var(--color-hair)] transition-shadow duration-500 hover:shadow-[var(--shadow-lift)] sm:w-[400px]">
            <Link href={`/class-lists/${l.slug}`} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-tile">
                <Image src={l.imageUrl} alt={`What's in the ${l.name}`} fill sizes="420px" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]" />
                <span className="absolute left-3 top-3 rounded-full bg-night/85 px-3 py-1 font-mono text-[12px] text-canvas backdrop-blur">{l.gradeLabel}</span>
                {l.savings > 0 && (
                  <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 font-mono text-[12px] font-semibold text-accent-ink">
                    saves {formatINR(l.savings)}
                  </span>
                )}
              </div>
              <div className="px-3.5 pt-5">
                <h3 className="text-[26px] font-medium leading-[1.08] tracking-[-0.03em]">{l.name}</h3>
                <p className="mt-2 line-clamp-2 text-[15px] text-ink-2">{l.description}</p>
              </div>
            </Link>
            <div className="mt-auto flex items-end justify-between gap-3 px-3.5 pb-3.5 pt-5">
              <div>
                <p className="text-[22px] font-semibold" data-tabular>{formatINR(l.total)}</p>
                <p className="font-mono text-[12px] text-ink-3">
                  {l.products} products, {l.pieces} pieces
                </p>
              </div>
              <AddClassListButton classListId={l.id} label="Add whole list" className="btn-sm" />
            </div>
          </article>
        ))}
      </div>
      <div className="mx-auto mt-5 hidden max-w-[1240px] justify-end gap-2 px-6 sm:flex">
        <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous" className="grid h-10 w-10 place-items-center rounded-full bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-night hover:text-canvas">
          <ChevronLeft size={20} />
        </button>
        <button type="button" onClick={() => scrollBy(1)} aria-label="Next" className="grid h-10 w-10 place-items-center rounded-full bg-paper text-ink shadow-[inset_0_0_0_1px_var(--color-hair)] transition hover:bg-night hover:text-canvas">
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
