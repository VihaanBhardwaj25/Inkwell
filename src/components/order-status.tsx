"use client";

import clsx from "clsx";
import { Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { OrderStatus } from "@/db/schema";

const STEPS: OrderStatus[] = ["placed", "packed", "shipped", "delivered"];

const LABEL: Record<OrderStatus, string> = {
  placed: "Placed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[5px] text-[12px] font-semibold leading-none",
        status === "placed" && "bg-ink/[0.07] text-ink",
        status === "packed" && "bg-warning/[0.08] text-warning",
        status === "shipped" && "bg-accent/[0.08] text-accent-deep",
        status === "delivered" && "bg-success/[0.09] text-success",
        status === "cancelled" && "bg-danger/[0.08] text-danger",
      )}
      data-testid="order-status"
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {LABEL[status]}
    </span>
  );
}

/** A refined progress line: Placed → Packed → Shipped → Delivered. */
export function StatusTrack({ status }: { status: OrderStatus }) {
  const reduce = useReducedMotion();
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-3">
        <StatusPill status={status} />
        <p className="t-small text-ink-2">This order was cancelled. Nothing will be shipped.</p>
      </div>
    );
  }
  const at = STEPS.indexOf(status);
  const ratio = at / (STEPS.length - 1);
  return (
    <ol className="relative grid grid-cols-4" aria-label={`Order status: ${LABEL[status]}`}>
      {/* track: runs from the centre of the first column to the centre of the last */}
      <span aria-hidden className="absolute left-[12.5%] right-[12.5%] top-[9px] h-[2px] rounded-full bg-tile-2" />
      <motion.span
        aria-hidden
        className="absolute left-[12.5%] top-[9px] h-[2px] w-[75%] origin-left rounded-full bg-accent"
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: ratio }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
      />
      {STEPS.map((s, i) => {
        const done = i < at;
        const current = i === at;
        return (
          <li key={s} className="relative flex flex-col items-center text-center" aria-current={current ? "step" : undefined}>
            <span
              className={clsx(
                "relative z-[1] grid h-5 w-5 place-items-center rounded-full transition-colors",
                done && "bg-accent text-accent-ink",
                current && "bg-accent text-accent-ink shadow-[0_0_0_5px_rgb(232_74_39/0.14)]",
                !done && !current && "bg-paper shadow-[inset_0_0_0_2px_var(--color-tile-2)]",
              )}
            >
              {done ? <Check size={11} strokeWidth={3.2} aria-hidden /> : current ? <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-paper" /> : null}
            </span>
            <span className={clsx("mt-2.5 text-[13px] leading-tight", i <= at ? "font-semibold text-ink" : "text-ink-3")}>{LABEL[s]}</span>
          </li>
        );
      })}
    </ol>
  );
}
