"use client";

import { motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Shown on the receipt right after checkout: a calm, drawn check and a thank-you. */
export function OrderPlacedBanner({ orderNumber }: { orderNumber: string }) {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration: number) =>
    reduce ? { initial: false as const } : { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration, ease: EASE, delay } };
  return (
    <motion.section
      role="status"
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: EASE }}
      className="flex flex-col items-center rounded-[28px] bg-tile px-6 py-10 text-center sm:py-14"
      data-testid="order-placed"
    >
      <motion.svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        aria-hidden
        initial={reduce ? false : { scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 320, damping: 22, delay: 0.1 }}
      >
        <motion.circle cx="32" cy="32" r="29" fill="none" stroke="var(--color-success)" strokeWidth="3" strokeLinecap="round" {...draw(0.2, 0.7)} />
        <motion.path
          d="M20.5 33.5l7.5 7.5L44 25"
          fill="none"
          stroke="var(--color-success)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          {...draw(0.75, 0.45)}
        />
      </motion.svg>
      <h2 className="t-title mt-6">Thank you. Your order is placed.</h2>
      <p className="mx-auto mt-2 max-w-[480px] text-[17px] text-ink-2">
        Order <span className="font-medium text-ink">{orderNumber}</span> is reserved and will be packed shortly. This was a test payment, so
        nothing was charged.
      </p>
    </motion.section>
  );
}
