"use client";

import { Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Star distribution bars that draw in once, left to right, as they scroll into view. */
export function PdpRatingBars({ dist, total }: { dist: { s: number; n: number }[]; total: number }) {
  const reduce = useReducedMotion();
  return (
    <ul className="space-y-2.5" aria-label="Rating distribution">
      {dist.map((d, i) => {
        const frac = total ? d.n / total : 0;
        return (
          <li key={d.s} className="flex items-center gap-3 text-[13px]" data-tabular>
            <span className="flex w-7 shrink-0 items-center gap-[3px] text-ink-2">
              {d.s}
              <Star aria-hidden size={10} fill="currentColor" strokeWidth={0} className="text-ink-3" />
            </span>
            <span className="relative h-[6px] flex-1 overflow-hidden rounded-full bg-black/[0.07]" aria-hidden>
              <motion.span
                className="absolute inset-0 origin-left rounded-full bg-ink"
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: frac }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 1.1, ease: EASE, delay: 0.15 + i * 0.07 }}
                style={reduce ? { scaleX: frac } : undefined}
              />
            </span>
            <span className="w-6 shrink-0 text-right text-ink-3">
              {d.n}
              <span className="sr-only"> {d.s}-star review{d.n === 1 ? "" : "s"}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
