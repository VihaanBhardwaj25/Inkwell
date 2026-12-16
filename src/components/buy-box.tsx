"use client";

import clsx from "clsx";
import { Check, Layers, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY, priceLine } from "@/lib/pricing";
import { useCart } from "./providers";
import { NotifyButton, WishlistButton } from "./wishlist";
import { QuantityStepper } from "./ui";

const noopSubscribe = () => () => {};

export function BuyBox({ productId, price, stock, name }: { productId: number; price: number; stock: number; name: string }) {
  const { add, cart, pendingIds } = useCart();
  const reduce = useReducedMotion();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const [typing, setTyping] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const inCart = cart.lines.find((l) => l.productId === productId)?.quantity ?? 0;
  const out = stock <= 0;
  const max = Math.max(1, Math.min(99, stock));
  const p = priceLine(price, qty);
  const ten = priceLine(price, BULK_MIN_QTY);
  const busy = pendingIds.has(productId);

  const addToCart = async () => {
    const ok = await add(productId, qty, { openDrawer: true });
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    }
  };

  // Phones: a frosted bar stands in whenever the main button is off-screen (and steps aside for the footer).
  useEffect(() => {
    const cta = ctaRef.current;
    if (!cta || out) return;
    let ctaGone = false;
    let footerIn = false;
    const sync = () => setShowBar(ctaGone && !footerIn);
    const ctaIo = new IntersectionObserver(([e]) => {
      ctaGone = !e.isIntersecting;
      sync();
    });
    ctaIo.observe(cta);
    const footer = document.querySelector("footer");
    const footerIo = new IntersectionObserver(([e]) => {
      footerIn = e.isIntersecting;
      sync();
    });
    if (footer) footerIo.observe(footer);
    // Step aside while someone is typing elsewhere on the page (e.g. the review form).
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as HTMLElement | null;
      setTyping(Boolean(t?.matches("input:not([type=checkbox]):not([type=radio]), textarea, select") && !boxRef.current?.contains(t)));
    };
    const onFocusOut = () => setTyping(false);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      ctaIo.disconnect();
      footerIo.disconnect();
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [out]);

  const label = out ? "Out of stock" : justAdded ? "Added" : `Add to cart · ${formatINR(p.total)}`;

  return (
    <div ref={boxRef}>
      {/* Bulk pricing */}
      <div
        className={clsx(
          "rounded-[24px] bg-tile p-5 transition-shadow duration-500 sm:p-6",
          p.bulkApplied && "shadow-[inset_0_0_0_1.5px_rgb(29_138_78/0.35)]",
        )}
        data-testid="bulk-callout"
      >
        <div className="flex items-start gap-3.5">
          <span
            className={clsx(
              "grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors duration-500",
              p.bulkApplied ? "bg-success text-white" : "bg-paper text-accent-deep shadow-[0_1px_2px_rgb(0_0_0/0.06)]",
            )}
          >
            {p.bulkApplied ? <Check size={18} strokeWidth={2.6} /> : <Layers size={18} strokeWidth={2} />}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[17px] font-semibold leading-snug tracking-[-0.016em]">Buy 10 or more, save 10%.</p>
            <p className="t-small mt-0.5 text-ink-2">Applied automatically to this item in your cart.</p>
          </div>
        </div>
        <div className="mt-4" aria-hidden>
          <div className="flex gap-1">
            {Array.from({ length: BULK_MIN_QTY }, (_, i) => (
              <span key={i} className={clsx("h-2 flex-1 rounded-full transition-colors duration-300", i < qty ? (p.bulkApplied ? "bg-success" : "bg-accent") : "bg-ink/10")} />
            ))}
          </div>
          <p className="mt-1.5 font-mono text-[12px] text-ink-3">
            {p.bulkApplied ? "Bulk tier reached: 10% off this line" : `${Math.min(qty, BULK_MIN_QTY)} of ${BULK_MIN_QTY} for the bulk tier`}
          </p>
        </div>
        <dl className="mt-4 grid grid-cols-3 overflow-hidden rounded-[14px] bg-paper text-center" data-tabular>
          <div className="px-2 py-3">
            <dt className="t-micro text-ink-3">10 × {formatINR(price)}</dt>
            <dd className="mt-0.5 text-[15px] font-medium text-ink-3 line-through decoration-ink-3/60">{formatINR(ten.gross)}</dd>
          </div>
          <div className="border-x border-hair px-2 py-3">
            <dt className="t-micro text-ink-3">You pay</dt>
            <dd className="mt-0.5 text-[15px] font-semibold text-ink">{formatINR(ten.total)}</dd>
          </div>
          <div className="px-2 py-3">
            <dt className="t-micro text-ink-3">You save</dt>
            <dd className="mt-0.5 text-[15px] font-semibold text-success">{formatINR(ten.discount)}</dd>
          </div>
        </dl>
        {!out && stock >= BULK_MIN_QTY && qty < BULK_MIN_QTY && (
          <button type="button" onClick={() => setQty(BULK_MIN_QTY)} className="link link-chevron mt-3.5 text-[14px] font-medium">
            Set quantity to 10
          </button>
        )}
      </div>

      {/* Quantity + add */}
      <div className="mt-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-[17px] font-semibold tracking-[-0.016em]">Quantity</p>
          <p className="t-small text-ink-2" data-tabular>
            {formatINR(price)} each
          </p>
        </div>
        <QuantityStepper value={qty} onChange={setQty} max={max} disabled={out} />
      </div>

      <div className="mt-5 flex gap-2.5" data-testid="buy-actions">
        {out ? (
          <NotifyButton productId={productId} className="flex-1" />
        ) : (
          <button
            ref={ctaRef}
            type="button"
            className="btn btn-primary h-14 flex-1 text-[17px]"
            disabled={busy}
            onClick={addToCart}
            data-testid="add-to-cart"
          >
            {justAdded ? <Check size={19} strokeWidth={2.4} /> : <ShoppingBag size={18} strokeWidth={2} />}
            <span data-tabular>{label}</span>
          </button>
        )}
        <WishlistButton productId={productId} name={name} className="!h-14 !w-14 shrink-0 !bg-tile !shadow-none hover:!bg-tile-2" />
      </div>
      {out && <p className="t-small mt-2.5 text-center text-ink-2">Sold out right now. We&apos;ll email you once it&apos;s restocked.</p>}

      <div className="t-small mt-3 min-h-5 space-y-1 text-center" data-tabular aria-live="polite">
        {p.bulkApplied ? (
          <p className="text-success" data-testid="pdp-bulk-applied">
            <span className="mr-1.5 text-ink-3 line-through">{formatINR(p.gross)}</span>
            10% bulk discount applied — you save {formatINR(p.discount)}
          </p>
        ) : !out && qty >= 5 ? (
          <p className="text-ink-2">{p.unitsToBulk} more to unlock the bulk discount.</p>
        ) : null}
        {inCart > 0 && <p className="text-ink-2">{inCart} already in your cart.</p>}
      </div>
      <span className="sr-only">{name}</span>

      {/* Mobile sticky purchase bar — portalled so ancestor transforms can't trap `position: fixed` */}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {showBar && !typing && (
              <motion.div
                className="glass-strong fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.08] px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:hidden"
                initial={reduce ? { opacity: 0 } : { y: "110%" }}
                animate={reduce ? { opacity: 1 } : { y: 0 }}
                exit={reduce ? { opacity: 0 } : { y: "110%" }}
                transition={{ type: "spring", stiffness: 380, damping: 38 }}
              >
                <div className="mx-auto flex max-w-[600px] items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.012em]">{name}</p>
                    <p className="t-small text-ink-2" data-tabular>
                      {qty > 1 ? `${qty} × ${formatINR(price)} · ` : ""}
                      <span className={clsx(p.bulkApplied && "font-medium text-success")}>{formatINR(p.total)}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary h-11 shrink-0 px-5 text-[15px]"
                    disabled={busy}
                    onClick={addToCart}
                    data-testid="add-to-cart-sticky"
                  >
                    {justAdded ? <Check size={17} strokeWidth={2.4} /> : <ShoppingBag size={16} strokeWidth={2} />}
                    {justAdded ? "Added" : "Add to cart"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
