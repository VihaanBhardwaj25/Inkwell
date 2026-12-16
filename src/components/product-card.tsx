"use client";

import clsx from "clsx";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useRef } from "react";
import { stockState } from "@/lib/catalog";
import { pigmentClass } from "@/lib/pigments";
import { formatINR } from "@/lib/money";
import { BULK_MIN_QTY } from "@/lib/pricing";
import type { ProductCardData } from "@/lib/types";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { NotifyButton, WishlistButton } from "./wishlist";
import { Stars } from "./ui";

const SPRING = { stiffness: 260, damping: 22, mass: 0.6 };

export function ProductCard({ product, priority, isNew }: { product: ProductCardData; priority?: boolean; isNew?: boolean }) {
  const { add, setQuantity, remove, pendingIds, cart } = useCart();
  const stock = stockState(product.stock);
  const out = product.stock <= 0;
  const qty = cart.lines.find((l) => l.productId === product.id)?.quantity ?? 0;
  const busy = pendingIds.has(product.id);
  const reduce = useReducedMotion();

  // Subtle 3D tilt that follows the pointer over the image well.
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [5, -5]), SPRING);
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-6, 6]), SPRING);
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const b = ref.current.getBoundingClientRect();
    px.set((e.clientX - b.left) / b.width - 0.5);
    py.set((e.clientY - b.top) / b.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  const toBulk = Math.max(0, BULK_MIN_QTY - qty);

  return (
    <div className="group relative" data-testid="product-card" onPointerMove={onMove} onPointerLeave={onLeave} style={{ perspective: 900 }}>
      <motion.div ref={ref} style={reduce ? undefined : { rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} className="relative">
        <Link href={`/products/${product.slug}`} className="block" aria-label={`${product.brand} ${product.name}`}>
          <div
            className={clsx(
              "relative aspect-square overflow-hidden rounded-[26px] bg-[var(--pg-tint)] shadow-[inset_0_0_0_1px_rgb(22_25_37/0.06)] transition-shadow duration-500 group-hover:shadow-[var(--shadow-lift)]",
              pigmentClass(product.category),
            )}
          >
            <div aria-hidden className="absolute inset-x-[12%] bottom-[8%] h-[18%] rounded-[50%] bg-[var(--pg)] opacity-[0.12] blur-xl" />
            <ProductImage
              src={product.imageUrl}
              alt={`${product.brand} ${product.name}`}
              priority={priority}
              className={clsx("transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]", out && "opacity-50 grayscale")}
            />
            {stock.tone !== "ok" && (
              <span
                className={clsx(
                  "absolute left-3.5 top-3.5 rounded-full px-2.5 py-1 font-mono text-[11.5px] font-semibold backdrop-blur-xl",
                  stock.tone === "out" ? "bg-night/85 text-canvas" : "bg-paper/85 text-warning",
                )}
              >
                {stock.label}
              </span>
            )}
          </div>
        </Link>

        {/* Controls sit on an overlay the size of the image, outside the link (no nested interactive elements). */}
        <div className="pointer-events-none absolute inset-0">
          <WishlistButton productId={product.id} name={product.name} size="sm" className="pointer-events-auto absolute right-3 top-3" />
          {out ? (
            <NotifyButton productId={product.id} compact className="pointer-events-auto absolute bottom-3 right-3" />
          ) : (
            <div className="pointer-events-auto absolute bottom-3 right-3">
              <AnimatePresence mode="popLayout" initial={false}>
                {qty === 0 ? (
                  <motion.button
                    key="add"
                    type="button"
                    layout
                    disabled={busy}
                    onClick={() => add(product.id, 1)}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="flex h-10 items-center gap-1.5 rounded-full bg-night pl-3 pr-3.5 text-[13px] font-semibold text-canvas shadow-[0_10px_24px_-12px_rgb(17_19_26/0.6)] transition-colors hover:bg-accent hover:text-accent-ink disabled:cursor-not-allowed"
                    aria-label={`Add ${product.name} to cart`}
                    data-testid="quick-add"
                   
                  >
                    <Plus size={16} strokeWidth={2.4} /> Add
                  </motion.button>
                ) : (
                  <motion.div
                    key="stepper"
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="flex h-10 items-center rounded-full bg-night text-canvas shadow-[0_10px_24px_-12px_rgb(17_19_26/0.6)]"
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => (qty <= 1 ? remove(product.id) : setQuantity(product.id, qty - 1))}
                      aria-label={`One fewer ${product.name}`}
                      className="grid h-10 w-9 place-items-center rounded-full transition hover:text-accent disabled:opacity-50"
                    >
                      <Minus size={15} strokeWidth={2.4} />
                    </button>
                    <span className="min-w-[1.6rem] text-center text-[14px] font-semibold" data-tabular aria-live="polite">
                      {qty}
                    </span>
                    <button
                      type="button"
                      disabled={busy || qty >= Math.min(99, product.stock)}
                      onClick={() => setQuantity(product.id, qty + 1)}
                      aria-label={`One more ${product.name}`}
                      className="grid h-10 w-9 place-items-center rounded-full transition hover:text-accent disabled:opacity-50"
                    >
                      <Plus size={15} strokeWidth={2.4} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>

      <div className="px-1 pt-4">
        <div className="flex items-center gap-2">
          {isNew && <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[10.5px] font-semibold text-accent-ink">New</span>}
          <p className="text-[13px] text-ink-3">{product.brand}</p>
        </div>
        <h3 className="mt-1 line-clamp-2 font-sans text-[16.5px] font-semibold leading-snug tracking-[-0.015em]">
          <Link href={`/products/${product.slug}`} tabIndex={-1} className="hover:underline hover:decoration-1 hover:underline-offset-4">
            {product.name}
          </Link>
        </h3>
        <div className="mt-2 flex items-center justify-between gap-2">
          <p className="text-[16px] font-semibold" data-tabular>
            {formatINR(product.price)}
          </p>
          {product.reviewCount > 0 && (
            <span className="flex items-center gap-1 text-[12.5px] text-ink-2" data-tabular>
              <Stars value={product.ratingAvg} size={11} />
              {product.ratingAvg.toFixed(1)}
            </span>
          )}
        </div>
        {qty > 0 && (
          <div className="mt-2.5" aria-live="polite">
            <div className="flex gap-[3px]" aria-hidden>
              {Array.from({ length: BULK_MIN_QTY }, (_, i) => (
                <span key={i} className={clsx("h-1 flex-1 rounded-full transition-colors duration-300", i < qty ? "bg-accent" : "bg-ink/10")} />
              ))}
            </div>
            <p className="mt-1.5 font-mono text-[11.5px] text-ink-3">
              {toBulk > 0 ? `${toBulk} more for 10% off` : <span className="font-semibold text-accent-deep">10% off unlocked</span>}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-square !rounded-[26px]" />
      <div className="space-y-2 px-1 pt-4">
        <div className="skeleton h-3 w-1/4" />
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-4 w-1/3" />
      </div>
    </div>
  );
}
