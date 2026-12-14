"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import Link from "next/link";
import { stockState } from "@/lib/catalog";
import { pigmentClass } from "@/lib/pigments";
import { formatINR } from "@/lib/money";
import type { ProductCardData } from "@/lib/types";
import { ProductImage } from "./product-image";
import { useCart } from "./providers";
import { NotifyButton, WishlistButton } from "./wishlist";
import { Stars } from "./ui";

export function ProductCard({ product, priority, isNew }: { product: ProductCardData; priority?: boolean; isNew?: boolean }) {
  const { add, pendingIds } = useCart();
  const stock = stockState(product.stock);
  const out = product.stock <= 0;

  return (
    <div className="group relative" data-testid="product-card">
      <Link href={`/products/${product.slug}`} className="block" aria-label={`${product.brand} ${product.name}`}>
        <div className={clsx("relative aspect-square overflow-hidden rounded-[24px] bg-[var(--pg-tint)]", pigmentClass(product.category))}>
          <ProductImage
            src={product.imageUrl}
            alt={`${product.brand} ${product.name}`}
            priority={priority}
            className={clsx("transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]", out && "opacity-50 grayscale")}
          />
          {stock.tone !== "ok" && (
            <span
              className={clsx(
                "absolute left-4 top-4 rounded-full px-2.5 py-1 text-[12px] font-semibold backdrop-blur-xl",
                stock.tone === "out" ? "bg-night/80 text-white" : "bg-white/80 text-warning",
              )}
            >
              {stock.label}
            </span>
          )}
        </div>
        <div className="px-1 pt-4">
          {isNew && <p className="mb-0.5 text-[12px] font-semibold text-warning">New</p>}
          <p className="text-[13px] text-ink-2">{product.brand}</p>
          <h3 className="mt-0.5 line-clamp-2 text-[17px] font-semibold leading-snug tracking-[-0.018em]">{product.name}</h3>
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-[17px]" data-tabular>
              {formatINR(product.price)}
            </p>
            {product.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-[13px] text-ink-2" data-tabular>
                <Stars value={product.ratingAvg} size={11} />
                {product.ratingAvg.toFixed(1)}
              </span>
            )}
          </div>
        </div>
      </Link>
      {/* Controls sit on an overlay the size of the image, outside the link (no nested interactive elements). */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <WishlistButton productId={product.id} name={product.name} size="sm" className="pointer-events-auto absolute right-3 top-3" />
        {out ? (
          <NotifyButton productId={product.id} compact className="pointer-events-auto absolute bottom-3 right-3" />
        ) : (
          <button
            type="button"
            disabled={pendingIds.has(product.id)}
            onClick={() => add(product.id, 1)}
            className="pointer-events-auto absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white/85 text-ink shadow-[0_2px_10px_rgb(0_0_0/0.08)] backdrop-blur-xl transition duration-300 hover:bg-accent hover:text-white disabled:cursor-not-allowed sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
            aria-label={`Add ${product.name} to cart`}
            data-testid="quick-add"
          >
            <Plus size={18} strokeWidth={2.2} />
          </button>
        )}
      </div>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <div className="skeleton aspect-square !rounded-[24px]" />
      <div className="space-y-2 px-1 pt-4">
        <div className="skeleton h-3 w-1/4" />
        <div className="skeleton h-4 w-4/5" />
        <div className="skeleton h-4 w-1/3" />
      </div>
    </div>
  );
}
