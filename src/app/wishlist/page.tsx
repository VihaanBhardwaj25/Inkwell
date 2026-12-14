import { and, desc, eq } from "drizzle-orm";
import { Heart } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product-card";
import { Container } from "@/components/section";
import { WishlistAddAll } from "@/components/wishlist-add-all";
import { db } from "@/db";
import { products, wishlistItems } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { cardColumns } from "@/lib/queries";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };

export default async function WishlistPage() {
  const user = await requireUser("/wishlist");
  const items = await db
    .select(cardColumns)
    .from(wishlistItems)
    .innerJoin(products, eq(products.id, wishlistItems.productId))
    .where(and(eq(wishlistItems.userId, user.id), eq(products.isActive, true)))
    .orderBy(desc(wishlistItems.createdAt));
  const available = items.filter((p) => p.stock > 0);

  return (
    <Container className="pt-12 sm:pt-20">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="t-headline">Wishlist</h1>
          <p className="t-lead mt-3">
            {items.length ? `${items.length} saved ${items.length === 1 ? "item" : "items"}. Prices and stock are live.` : "Save things for later and they'll wait here."}
          </p>
        </div>
        {available.length > 0 && <WishlistAddAll productIds={available.map((p) => p.id)} />}
      </header>

      {items.length === 0 ? (
        <div className="mt-12 flex flex-col items-center rounded-[32px] bg-tile px-6 py-16 text-center" data-testid="wishlist-empty">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-white text-rose">
            <Heart size={28} strokeWidth={1.8} aria-hidden />
          </span>
          <p className="t-title mt-6">Nothing saved yet</p>
          <p className="mt-2 max-w-[26rem] text-ink-2">Tap the heart on any product to save it here. Out of stock? Tap Notify and we&apos;ll email you when it&apos;s back.</p>
          <Link href="/shop" className="btn btn-primary mt-7">
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-5 lg:grid-cols-4" data-testid="wishlist-grid">
          {items.map((p, i) => (
            <ProductCard key={p.id} product={p} priority={i < 2} />
          ))}
        </div>
      )}
    </Container>
  );
}
