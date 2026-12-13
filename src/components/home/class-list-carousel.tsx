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
          <article key={l.id} className="w-[84vw] max-w-[420px] shrink-0 snap-start overflow-hidden rounded-[28px] bg-tile sm:w-[400px]">
            <Link href={`/class-lists/${l.slug}`} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image src={l.imageUrl} alt={`What's in the ${l.name}`} fill sizes="420px" className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]" />
              </div>
              <div className="px-6 pt-5">
                <p className="text-[13px] font-semibold text-warning">{l.gradeLabel}</p>
                <h3 className="mt-1 text-[24px] font-semibold leading-tight tracking-[-0.025em]">{l.name}</h3>
                <p className="mt-2 line-clamp-2 text-[15px] text-ink-2">{l.description}</p>
              </div>
            </Link>
            <div className="flex items-end justify-between gap-3 px-6 pb-6 pt-5">
              <div data-tabular>
                <p className="text-[21px] font-semibold tracking-[-0.02em]">{formatINR(l.total)}</p>
                <p className="text-[13px] text-ink-2">
                  {l.products} products · {l.pieces} pieces
                  {l.savings > 0 && <span className="text-success"> · saves {formatINR(l.savings)}</span>}
                </p>
              </div>
              <AddClassListButton classListId={l.id} label="Add list" className="btn-sm" />
            </div>
          </article>
        ))}
      </div>
      <div className="mx-auto mt-5 hidden max-w-[1240px] justify-end gap-2 px-6 sm:flex">
        <button type="button" onClick={() => scrollBy(-1)} aria-label="Previous" className="grid h-10 w-10 place-items-center rounded-full bg-tile text-ink-2 transition hover:bg-tile-2 hover:text-ink">
          <ChevronLeft size={20} />
        </button>
        <button type="button" onClick={() => scrollBy(1)} aria-label="Next" className="grid h-10 w-10 place-items-center rounded-full bg-tile text-ink-2 transition hover:bg-tile-2 hover:text-ink">
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
