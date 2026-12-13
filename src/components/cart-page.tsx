"use client";

import { Lock, RotateCcw, ShoppingBag, Truck } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import Link from "next/link";
import { formatINR } from "@/lib/money";
import { CartLineRow, SavingsMeter, TotalsRows } from "./cart-drawer";
import { NameLabelEditor } from "./name-label";
import { useCart } from "./providers";
import { Container } from "./section";

const EASE = [0.22, 1, 0.36, 1] as const;

export function CartPageView() {
  const { cart, totals } = useCart();
  const empty = cart.lines.length === 0;

  return (
    <MotionConfig reducedMotion="user">
      <div data-testid="cart-page" className="pb-24 pt-10 sm:pb-32 sm:pt-16">
        <Container>
          {empty ? (
            <EmptyState />
          ) : (
            <>
              <motion.header
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: EASE }}
                className="flex flex-col gap-6 border-b border-hair pb-9 sm:pb-12 lg:flex-row lg:items-end lg:justify-between"
              >
                <div className="max-w-[760px]">
                  <h1 className="t-headline" data-tabular>
                    Your cart total is {formatINR(totals.total)}.
                  </h1>
                  <p className="mt-3 text-[17px] text-ink-2 sm:text-[19px]" data-tabular>
                    {totals.amountToFreeShipping > 0
                      ? `Add ${formatINR(totals.amountToFreeShipping)} more for free delivery.`
                      : "Free delivery on this order."}
                    {totals.bulkDiscount > 0 && (
                      <>
                        {" "}
                        You&apos;re saving <span className="font-medium text-success">{formatINR(totals.bulkDiscount)}</span> with bulk pricing.
                      </>
                    )}
                  </p>
                </div>
                <Link href="/checkout" className="btn btn-primary btn-lg min-h-[52px] w-full sm:w-auto sm:min-w-[220px]">
                  Check out
                </Link>
              </motion.header>

              <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_380px]">
                <section aria-label="Items in your cart">
                  <ul>
                    <AnimatePresence initial={false}>
                      {cart.lines.map((l) => (
                        <CartLineRow key={l.productId} line={l} />
                      ))}
                    </AnimatePresence>
                  </ul>
                  <p className="t-small mt-6 text-ink-3">Prices include GST. Buy 10 or more of any item and that line is 10% off.</p>
                </section>

                <aside className="space-y-4 lg:sticky lg:top-[76px] lg:self-start lg:pt-9" aria-label="Order summary">
                  <section className="card rounded-[28px] p-6 sm:p-7">
                    <h2 className="text-[21px] font-semibold tracking-[-0.022em]">Summary</h2>
                    <TotalsRows className="mt-5" size="lg" />
                    <Link href="/checkout" className="btn btn-primary mt-6 min-h-[52px] w-full" data-testid="cart-checkout">
                      Check out
                    </Link>
                    <ul className="t-small mt-5 space-y-2.5 text-ink-2">
                      <li className="flex items-center gap-2.5">
                        <Truck size={16} strokeWidth={1.8} className="shrink-0 text-ink-3" aria-hidden />
                        {totals.amountToFreeShipping > 0 ? "Free delivery on orders over ₹499" : "Free delivery included"}
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Lock size={16} strokeWidth={1.8} className="shrink-0 text-ink-3" aria-hidden />
                        Test checkout. No real money is charged.
                      </li>
                      <li className="flex items-center gap-2.5">
                        <RotateCcw size={16} strokeWidth={1.8} className="shrink-0 text-ink-3" aria-hidden />
                        Reorder any time with Buy again
                      </li>
                    </ul>
                  </section>
                  <NameLabelEditor variant="page" />
                  <SavingsMeter className="!rounded-[28px] !p-6" />
                </aside>
              </div>
            </>
          )}
        </Container>
      </div>
    </MotionConfig>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
      className="mx-auto flex max-w-[560px] flex-col items-center py-10 text-center sm:py-20"
    >
      <span className="grid h-20 w-20 place-items-center rounded-full bg-tile">
        <ShoppingBag size={32} strokeWidth={1.5} className="text-ink-2" />
      </span>
      <h1 className="t-headline mt-7">Your cart is empty.</h1>
      <p className="t-lead mt-3">Your cart is saved to your account and follows you across devices.</p>
      <div className="mt-9 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Link href="/shop" className="btn btn-primary btn-lg min-h-[52px] sm:min-w-[200px]">
          Start shopping
        </Link>
        <Link href="/class-lists" className="btn btn-secondary btn-lg min-h-[52px] sm:min-w-[200px]">
          Browse class lists
        </Link>
      </div>
      <Link href="/orders" className="link link-chevron mt-7 text-[17px]">
        Buy again from a past order
      </Link>
    </motion.div>
  );
}
