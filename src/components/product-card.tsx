"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { categoryLabel, stockState } from "@/lib/catalog";
import { formatINR } from "@/lib/money";
import type { ProductCardData } from "@/lib/types";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { Stars } from "./ui";

export function ProductCard({ product, priority }: { product: ProductCardData; priority?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const { add, pendingIds } = useCart();
  const stock = stockState(product.stock);
  const out = product.stock <= 0;

  // Cursor-reactive: a soft light follows the pointer and the card tilts a few degrees.
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
    el.style.setProperty("--rx", `${(0.5 - y) * 4}deg`);
    el.style.setProperty("--ry", `${(x - 0.5) * 5}deg`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="group relative [perspective:900px]"
      data-testid="product-card"
    >
      <div className="paper-card relative overflow-hidden transition-[transform,box-shadow] duration-300 ease-out [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] group-hover:shadow-[var(--shadow-lift)]">
        <Link href={`/products/${product.slug}`} className="block" aria-label={`${product.brand} ${product.name}`}>
          <div className="relative aspect-square overflow-hidden bg-[color:var(--color-linen-deep)]">
            <ProductImage
              src={product.imageUrl}
              alt={`${product.brand} ${product.name}`}
              priority={priority}
              className={clsx("transition duration-500 ease-out group-hover:scale-[1.04]", out && "opacity-60 grayscale-[35%]")}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: "radial-gradient(420px circle at var(--mx,50%) var(--my,50%), rgb(255 255 255 / 0.28), transparent 45%)" }}
            />
            {stock.tone !== "ok" && (
              <span
                className={clsx(
                  "absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-md",
                  stock.tone === "out" ? "bg-[color:var(--color-ink)]/80 text-white" : "bg-white/80 text-[#8a5a00]",
                )}
              >
                {stock.label}
              </span>
            )}
          </div>
          <div className="px-4 pb-4 pt-3.5">
            <p className="text-xs font-semibold text-[color:var(--color-graphite)]">
              {product.brand}
              <span className="font-normal text-[color:var(--color-faint)]"> · {categoryLabel(product.category)}</span>
            </p>
            <h3 className="mt-1 line-clamp-2 min-h-[2.6em] font-sans text-[0.9375rem] font-medium leading-snug">{product.name}</h3>
            <div className="mt-2 flex items-center gap-1.5 text-xs text-[color:var(--color-graphite)]">
              {product.reviewCount > 0 ? (
                <>
                  <Stars value={product.ratingAvg} size={12} />
                  <span data-tabular>
                    {product.ratingAvg.toFixed(1)} ({product.reviewCount})
                  </span>
                </>
              ) : (
                <span>No reviews yet</span>
              )}
            </div>
            <p className="mt-2.5 text-lg font-semibold" data-tabular>
              {formatINR(product.price)}
            </p>
          </div>
        </Link>
        <button
          type="button"
          disabled={out || pendingIds.has(product.id)}
          onClick={() => add(product.id, 1)}
          className="absolute bottom-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-[color:var(--color-ink)] text-white shadow-md transition hover:scale-105 hover:bg-[color:var(--color-cobalt)] disabled:cursor-not-allowed disabled:bg-[color:var(--color-faint)]"
          aria-label={out ? `${product.name} is out of stock` : `Add ${product.name} to cart`}
          data-testid="quick-add"
        >
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="paper-card overflow-hidden">
      <div className="skeleton aspect-square !rounded-none" />
      <div className="space-y-2.5 p-4">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-5 w-1/4" />
      </div>
    </div>
  );
}
